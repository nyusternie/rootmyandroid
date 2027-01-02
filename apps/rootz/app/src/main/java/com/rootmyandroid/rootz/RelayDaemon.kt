// apps/rootz/app/src/main/java/com/rootmyandroid/rootz/RelayDaemon.kt
package com.rootmyandroid.rootz

import android.content.Context
import android.os.SystemClock
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.security.SecureRandom
import java.util.ArrayDeque
import java.util.concurrent.ExecutorService
import java.util.concurrent.Executors
import java.util.concurrent.RejectedExecutionException
import java.util.concurrent.ScheduledExecutorService
import java.util.concurrent.TimeUnit
import javax.net.ssl.HttpsURLConnection

/**
 * The relay DAEMON lane (owner ruling 2026-11-11: the Rootz APK IS the
 * daemon on non-rooted phones — the device lane). Kotlin mirror of
 * rootzd's relay.rs: pair once per account (POST /v1/relay/devices,
 * marker file in filesDir/relay/paired), then loop
 * challenge (POST /v1/relay/challenge) → wss dial-out → first-message
 * auth → E2E session multiplex (e2e-protocol.md §0/§4).
 *
 * Execution semantics (DIVERGENCE from rootzd, documented honestly):
 * rootzd pipes one persistent /system/bin/sh per session; the APK daemon
 * runs each stdin command LINE as a one-shot through the app's existing
 * wireless-ADB loop (AdbConnection — uid 2000, owner ruling 2026-11-11).
 * A local Runtime sh would execute as the app's own sandboxed uid — a
 * DIFFERENT, lesser privilege than the advertised "shell" tier — so the
 * wireless-ADB path is the only honest executor. Consequence: sessions
 * are stateless per line (no cwd/env persistence across commands).
 *
 * stdin semantics: newline-terminated command lines (the /terminal web
 * client sends one frame per "cmd\n"). A trailing '\r' is stripped;
 * keystroke-streaming clients are unsupported — same as rootzd's piped
 * sh, which would treat a bare '\r' as a literal byte. A line that is
 * exactly `exit` (trimmed) maps rootzd's persistent-sh death onto the
 * one-shot model: emit exit{code:0} and close the session server-side
 * (owner ruling 2026-11-11); lines merely CONTAINING exit stay ordinary
 * one-shot text (no shell-grammar parsing, rule 3).
 *
 * CommandGuard (A6): every inbound SHELL line passes guard.decisionFor
 * BEFORE execution. allow → execute; DESTRUCTIVE is refused outright
 * (never approvable — decide() ignores the stores for that class); uncovered
 * CAUTION/DANGEROUS lines are held PENDING for the device holder's
 * notification tap — ApprovalNotifier actions resolve via
 * [resolveApproval] onto the guard's own recordRunOnce/recordAlways stores
 * (owner order 2026-11-28; rootzd approvals.rs parity, 180 s TTL).
 * Repo rule 6: the guard never executes a gated command without the
 * device holder's decision.
 *
 * Model chat extension: a stdin line starting with `__harness_model__` is a
 * protocol command, not a shell line. It is handled BEFORE the guard and
 * calls the on-device llama-server at 127.0.0.1:8399 (ChatML completion);
 * the assistant content is stdout, followed by exit{0}. The web /harness
 * page uses it for the two-way chat. No shell command is executed.
 *
 * Threading: a single-thread ScheduledExecutorService is the event loop —
 * WsClient reader-thread callbacks are posted onto it, so sessions /
 * backoff / pacing state are only ever touched on that one thread. Per-
 * session single-thread workers run the ADB round-trips (ordered per
 * session, like rootzd's sh) and push plaintext inner frames onto the
 * synchronized outbound deque; the event loop's 50 ms drain encrypts +
 * sends them (pacing 90/s, under the relay's 100/s cap — spec §0).
 * [onStatus]/[onReceipt] fire from background threads — the caller posts
 * to the UI thread itself.
 *
 * Reconnect: exponential backoff 1 s → 60 s (+0–250 ms jitter), reset on
 * `authed` (relay.rs). Kill switch: pairing/challenge 403 or close 4403
 * (revoked) parks the lane; pairing 409 (key bound to another account)
 * parks it as operator-fatal. [start] after [stop] is an explicit user
 * restart and clears the park.
 */
internal class RelayDaemon(
    private val context: Context,
    private val account: String,
    private val identity: RelayIdentity,
    private val tier: String,
    private val version: String,
    private val deviceName: String?,
    private val adbWifi: AdbWifiDiscovery,
    private val guard: CommandGuard,
    private val onStatus: (String) -> Unit,
    private val onReceipt: (String) -> Unit,
) {

    private class SessionEntry(
        val session: E2eSession.DaemonSession,
        @Volatile var lastActiveMs: Long,
        val stdinBuf: ByteArrayOutputStream = ByteArrayOutputStream(),
        val worker: ExecutorService = Executors.newSingleThreadExecutor { r ->
            Thread(r).apply { isDaemon = true; name = "relay-session" }
        },
    ) {
        /** Set by the exact-exit path (owner ruling 2026-11-11): the exit
         *  frame must drain BEFORE the session is removed — the drain drops
         *  frames for unknown sessions. Further stdin is dropped meanwhile
         *  (rootzd parity: stdin after sh death goes nowhere). */
        @Volatile var closing = false
    }

    private val random = SecureRandom()
    private val outbound = ArrayDeque<Pair<String, ByteArray>>()
    private val sessions = LinkedHashMap<String, SessionEntry>()

    private var executor: ScheduledExecutorService? = null
    private var ws: WsClient? = null
    private var pendingAuth: String? = null

    @Volatile private var started = false
    @Volatile private var stopped = false
    @Volatile private var parked = false

    private var backoffMs = BACKOFF_INIT_MS
    private var windowStartMs = 0L
    private var sentInWindow = 0
    private var lastSweepMs = 0L

    /** Label of the device evicted by the last successful pair, if any. */
    @Volatile private var evictedDeviceName: String? = null

    // --- interactive approval (owner order 2026-11-28) ----------------------------

    private class PendingApproval(
        val id: String,
        val line: String,
        val sidKey: String,
        val decision: Decision,
        val createdAtMs: Long,
    )

    private val pendingApprovals = java.util.concurrent.ConcurrentHashMap<String, PendingApproval>()

    /** Approval actions resolve on the notification receiver's thread —
     *  execLine re-entry then happens on this dedicated executor. */
    private val approvalExecutor = Executors.newSingleThreadExecutor { r ->
        Thread(r).apply { isDaemon = true; name = "relay-approval" }
    }

    // --- secure-sync client ceremony (owner orders 2026-12-22) --------------------

    /** One pending NEW client awaiting the device holder's notification tap. */
    private class PendingClient(
        val clientId: String,
        val name: String,
        val type: String,
        val createdAtMs: Long,
    )

    private val pendingClients = java.util.concurrent.ConcurrentHashMap<String, PendingClient>()

    /**
     * Approved sync clients — the daemon-LOCAL trust anchor (approvals
     * live ON THE DEVICE, never server state; server breach cannot
     * silently attach a client, wiping the phone resets trust). Keyed by
     * client_id, value is the display row "name (type)"; persisted in
     * filesDir/relay/clients.json next to the device identity.
     */
    private val knownClients = java.util.concurrent.ConcurrentHashMap<String, String>()

    // --- lifecycle ---------------------------------------------------------------

    fun start() {
        if (started) return
        started = true
        stopped = false
        parked = false
        backoffMs = BACKOFF_INIT_MS
        loadKnownClients()
        activeInstance = this
        val loop = Executors.newSingleThreadScheduledExecutor { r ->
            Thread(r).apply { isDaemon = true; name = "relay-daemon" }
        }
        executor = loop
        loop.execute { connectLane() }
        loop.scheduleWithFixedDelay(
            { drainAndSweep() },
            DRAIN_INTERVAL_MS,
            DRAIN_INTERVAL_MS,
            TimeUnit.MILLISECONDS,
        )
    }

    /** Full teardown: tunnel closed, sessions + queues dropped, event loop
     *  shut down. [start] afterwards is an explicit user restart. */
    fun stop() {
        if (!started) return
        stopped = true
        started = false
        // A stop kills every pending approval — the remote clients get no
        // resolution (session teardown ends their waits anyway).
        for ((id, _) in pendingApprovals) ApprovalNotifier.cancel(context, id)
        pendingApprovals.clear()
        if (activeInstance === this) activeInstance = null
        teardownTunnel()
        approvalExecutor.shutdownNow()
        executor?.shutdown()
        executor = null
    }

    // --- tunnel connection (event-loop thread) -------------------------------------

    private fun connectLane() {
        if (stopped || parked) return
        onStatus("relay: pairing…")
        when (val pair = ensurePaired()) {
            is PostOutcome.Retry -> return scheduleRetry("relay: pairing failed")
            PostOutcome.Revoked ->
                return park("relay: the account removed this device (403) — this identity is permanently retired; tap Switch Account in the app for a fresh one")
            PostOutcome.FatalConfig ->
                return park("relay: this device identity is married to another account (409) — tap Switch Account in the app for a fresh one (bookmarks are kept)")
            PostOutcome.DeviceDropped ->
                return park(DROPPED_MESSAGE)
            // 402 plan_required is PERMANENT until a Rootz plan is bought
            // (r.102: the relay is a Rootz LITE/PRO surface) — park, never
            // loop (the pair-loop incident, 2026-12-21).
            PostOutcome.PlanRequired ->
                return park("relay: this account has no Rootz plan — the relay needs Rootz LITE or Rootz PRO (upgrade at rootmyandroid.com/account, then Disconnect and re-enter your number)")
            // 404 on the pair call = account_not_found: a mistyped
            // 16-digit number is permanent until re-entered — park, never
            // loop (2,356 infinite-retry events in 48h).
            PostOutcome.AccountNotFound ->
                return park("relay: account not found — check your 16-digit account number, then Disconnect and re-enter it")
            // 429 keeps retrying (transient) but the server's retry_after
            // is surfaced AND respected — the local backoff may not retry
            // before the server cap allows (hammering the cap produced
            // 1,969 rate-limit events in 48h).
            is PostOutcome.RateLimited ->
                return scheduleRetry(
                    "relay: rate-limited by the server",
                    minDelayMs = (pair.retryAfterS ?: 0L) * 1000,
                )
            is PostOutcome.Ok -> Unit
        }
        if (stopped || parked) return
        onStatus("relay: authorizing…")
        val challengeBody = when (val out = fetchChallenge()) {
            is PostOutcome.Retry -> return scheduleRetry("relay: challenge failed")
            PostOutcome.Revoked ->
                return park("relay: the account removed this device (403) — this identity is permanently retired; tap Switch Account in the app for a fresh one")
            PostOutcome.FatalConfig ->
                return park("relay: this device identity is married to another account (409) — tap Switch Account in the app for a fresh one (bookmarks are kept)")
            PostOutcome.DeviceDropped -> {
                // The row is gone: a newer pairing hit the 5-device cap. Drop
                // the paired marker, write the dropped marker so a reboot does
                // not auto-repair in a loop, and park until the user taps
                // Start relay (which clears the dropped marker).
                val relayDir = File(context.filesDir, "relay")
                File(relayDir, "paired").delete()
                File(relayDir, "dropped").writeText("$account\n")
                return park(DROPPED_MESSAGE)
            }
            // The challenge's 402 means the plan ENDED since pairing
            // (the pair marker exists) — same permanent class, its own copy.
            PostOutcome.PlanRequired ->
                return park("relay: this account's Rootz plan ended — the relay needs Rootz LITE or Rootz PRO (upgrade at rootmyandroid.com/account, then Disconnect and re-enter your number)")
            // Unreachable from this call (the challenge maps 404 to
            // DeviceDropped above), but the sealed when must be exhaustive —
            // and if the API ever answers differently, parking beats looping.
            PostOutcome.AccountNotFound ->
                return park("relay: account not found — check your 16-digit account number, then Disconnect and re-enter it")
            is PostOutcome.RateLimited ->
                return scheduleRetry(
                    "relay: rate-limited by the server",
                    minDelayMs = (out.retryAfterS ?: 0L) * 1000,
                )
            is PostOutcome.Ok -> out.body
        }
        val challenge = try {
            JSONObject(challengeBody).getString("challenge")
        } catch (e: Exception) {
            return scheduleRetry("relay: malformed challenge response")
        }
        val challengeBytes = E2eSession.decodeAnyB64(challenge)
        if (challengeBytes == null || challengeBytes.size != 32) {
            return scheduleRetry("relay: challenge is not 32 bytes")
        }
        if (stopped || parked) return
        pendingAuth = JSONObject()
            .put("type", "auth")
            .put("device_id", identity.deviceId)
            .put("challenge", challenge) // echo the API's string verbatim
            .put("signature", E2eSession.B64.encode(identity.sign(challengeBytes)))
            .toString()
        onStatus("relay: connecting…")
        val socket = WsClient(RELAY_HOST, "/tunnel?device=${identity.deviceId}")
        ws = socket
        socket.connect(listener)
    }

    private val listener = object : WsClient.Listener {
        override fun onOpen() = post {
            val auth = pendingAuth ?: return@post
            pendingAuth = null
            try {
                ws?.send(auth)
            } catch (e: Exception) {
                teardownTunnel()
                scheduleRetry("relay: auth send failed")
            }
        }

        override fun onMessage(text: String) = post { handleFrame(text) }

        override fun onClosed(code: Int, reason: String) = post {
            teardownTunnel()
            if (code == CLOSE_REVOKED) {
                park("relay: the account removed this device (4403) — this identity is permanently retired; tap Switch Account in the app for a fresh one")
            } else {
                scheduleRetry("relay: tunnel closed ($code${if (reason.isNotEmpty()) ": $reason" else ""})")
            }
        }

        override fun onFailure(error: Exception) = post {
            teardownTunnel()
            scheduleRetry("relay: tunnel failed (${error.message ?: error.javaClass.simpleName})")
        }
    }

    private fun post(block: () -> Unit) {
        try {
            executor?.execute { block() }
        } catch (_: RejectedExecutionException) {
            // Event loop already shut down (stop raced a callback).
        }
    }

    /** Sessions and queued frames are bound to the tunnel's lifetime (the
     *  client re-hellos after a reconnect — e2e-protocol.md §4). */
    private fun teardownTunnel() {
        try {
            ws?.close()
        } catch (_: Exception) {
            // Already gone — nothing left to do.
        }
        ws = null
        pendingAuth = null
        sessions.values.forEach { it.worker.shutdownNow() }
        sessions.clear()
        synchronized(outbound) { outbound.clear() }
    }

    private fun scheduleRetry(why: String, minDelayMs: Long = 0L) {
        if (stopped || parked) return
        val delay = maxOf(backoffMs, minDelayMs) + random.nextLong(JITTER_MAX_MS + 1)
        onStatus("$why — retrying in ${delay / 1000 + 1}s")
        backoffMs = (backoffMs * 2).coerceAtMost(BACKOFF_MAX_MS)
        try {
            executor?.schedule({ connectLane() }, delay, TimeUnit.MILLISECONDS)
        } catch (_: RejectedExecutionException) {
            // Event loop already shut down.
        }
    }

    private fun park(message: String) {
        parked = true
        teardownTunnel()
        onStatus(message)
    }

    // --- session multiplex (event-loop thread) --------------------------------------

    private fun handleFrame(text: String) {
        // Relay-generated control frame (secure sync, owner orders
        // 2026-12-22): a new client finished its Ed25519 key handshake
        // and the node holds the bridge PENDING for the DEVICE HOLDER's
        // decision. Prefix-sniffed exactly like the node sniffs
        // approve_result (relay control frames never collide with the
        // e2e protocol's frames).
        if (text.startsWith("{\"type\":\"approve_request\"")) {
            onApproveRequest(text)
            return
        }
        when (val frame = E2eSession.parseFrame(text)) {
            is E2eSession.Frame.Hello -> onHello(frame)
            is E2eSession.Frame.Enc -> onEnc(frame)
            E2eSession.Frame.Authed -> {
                backoffMs = BACKOFF_INIT_MS
                val dropped = evictedDeviceName
                if (dropped != null) {
                    evictedDeviceName = null
                    onStatus("relay: up — dropped $dropped (5-device limit)")
                } else {
                    onStatus("relay: up — device reachable through the relay ✓")
                }
                onReceipt("✓ relay tunnel authenticated (device ${identity.deviceId.take(12)}…)")
            }
            else -> Unit // Welcome/Err/Other: daemon-originated or noise — ignored
        }
    }

    private fun onHello(hello: E2eSession.Frame.Hello) {
        val sidKey = E2eSession.B64.encode(hello.sid)
        if (sessions.containsKey(sidKey)) {
            enqueueInnerRaw(sidKey, E2eSession.encodeError(hello.sid, "session_exists").toByteArray(Charsets.UTF_8))
            return
        }
        if (sessions.size >= MAX_SESSIONS) {
            enqueueInnerRaw(sidKey, E2eSession.encodeError(hello.sid, "session_limit").toByteArray(Charsets.UTF_8))
            return
        }
        val session = E2eSession.newDaemonSession(
            sid = hello.sid,
            clientEph = hello.eph,
            identitySeed = identity.seed,
            identityPub = identity.pubkey,
        )
        sessions[sidKey] = SessionEntry(session, nowMs())
        // welcome goes out unencrypted FIRST (the client derives the session
        // key from it); session_info is the first ENCRYPTED inner frame
        // (e2e-protocol.md §2.2/§3) — enqueued, sent by the 50 ms drain.
        try {
            ws?.send(session.welcomeJson)
        } catch (e: Exception) {
            sessions.remove(sidKey)?.worker?.shutdownNow()
            teardownTunnel()
            scheduleRetry("relay: welcome send failed")
            return
        }
        enqueueInner(sidKey, E2eSession.encodeInnerSessionInfo(deviceName, tier, version))
        onReceipt("✓ relay session opened (${sessions.size} active)")
    }

    private fun onEnc(frame: E2eSession.Frame.Enc) {
        val sidKey = E2eSession.B64.encode(frame.sid)
        val entry = sessions[sidKey] ?: return // unknown sid: drop (relay.rs parity)
        if (entry.closing) return // exit already queued: the session is over
        when (val inner = entry.session.openInner(frame)) {
            null -> removeSession(sidKey) // AEAD auth failure: reap the session (spec §2.4)
            is E2eSession.Inner.Stdin -> {
                entry.lastActiveMs = nowMs()
                feedStdin(sidKey, entry, inner.d)
            }
            E2eSession.Inner.Close -> removeSession(sidKey) // client closed: silent teardown
            else -> Unit // stdout/stderr/exit/session_info/Other: daemon-originated — ignored
        }
    }

    private fun removeSession(sidKey: String) {
        sessions.remove(sidKey)?.worker?.shutdownNow()
    }

    /** Buffer inbound bytes; run each complete '\n'-terminated line. */
    private fun feedStdin(sidKey: String, entry: SessionEntry, bytes: ByteArray) {
        entry.stdinBuf.write(bytes)
        val buf = entry.stdinBuf.toByteArray()
        var start = 0
        for (i in buf.indices) {
            if (buf[i] != 0x0A.toByte()) continue // '\n' never appears inside a UTF-8 multibyte sequence
            var end = i
            if (end > start && buf[end - 1] == 0x0D.toByte()) end-- // strip one trailing '\r'
            val line = String(buf, start, end - start, Charsets.UTF_8)
            if (line.isNotBlank()) execLine(sidKey, line)
            start = i + 1
        }
        entry.stdinBuf.reset()
        if (start < buf.size) entry.stdinBuf.write(buf, start, buf.size - start)
    }

    // --- command execution (session worker threads) -----------------------------------

    private fun execLine(sidKey: String, line: String) {
        if (line.startsWith(HARNESS_MODEL_PREFIX)) {
            execModel(sidKey, line.substring(HARNESS_MODEL_PREFIX.length))
            return
        }
        val decision = guard.decisionFor(line)
        if (!decision.allow) {
            if (decision.risk == Risk.DESTRUCTIVE) {
                enqueueInner(
                    sidKey,
                    E2eSession.encodeInnerStderr(
                        (
                            "blocked by on-device CommandGuard (risk: DESTRUCTIVE) — destructive " +
                                "commands are never approvable over the relay lane\n"
                            ).toByteArray(Charsets.UTF_8),
                    ),
                )
                onReceipt("! relay-daemon blocked: $line")
                return
            }
            // Uncovered CAUTION/DANGEROUS: hold PENDING for the device
            // holder's notification tap (owner order 2026-11-28).
            requestApproval(sidKey, line, decision)
            return
        }
        if (line.trim() == "exit") { // owner ruling 2026-11-11 — see class doc
            enqueueInner(sidKey, E2eSession.encodeInnerExit(0))
            sessions[sidKey]?.closing = true // drain sends exit, THEN removes
            return
        }
        val endpoint = adbWifi.connectEndpoint
        if (endpoint == null) {
            enqueueInner(
                sidKey,
                E2eSession.encodeInnerStderr(
                    "wireless adb not ready on the device — open Rootz and follow the wireless adb line (turn Wireless debugging on, or toggle it off/on), then retry\n"
                        .toByteArray(Charsets.UTF_8),
                ),
            )
            return
        }
        val worker = sessions[sidKey]?.worker ?: return
        try {
            worker.execute {
                val output = try {
                    AdbConnection(endpoint.first, endpoint.second, AdbKeyStore.get(context)).runShell(line).output
                } catch (e: Exception) {
                    enqueueInner(
                        sidKey,
                        E2eSession.encodeInnerStderr(
                            "adb exec failed: ${e.message ?: e.javaClass.simpleName}\n".toByteArray(Charsets.UTF_8),
                        ),
                    )
                    return@execute
                }
                val bytes = output.toByteArray(Charsets.UTF_8)
                var off = 0
                while (bytes.size - off > 0) {
                    val end = (off + E2eSession.MAX_INNER_CHUNK).coerceAtMost(bytes.size)
                    enqueueInner(sidKey, E2eSession.encodeInnerStdout(bytes.copyOfRange(off, end)))
                    off = end
                }
            }
        } catch (_: RejectedExecutionException) {
            // Session reaped between enqueue and execute — drop the work.
        }
    }

    /**
     * Two-way model chat: the web client sends one JSON line with the
     * conversation messages. The app builds a ChatML prompt, calls the local
     * llama-server, streams the assistant content as stdout, then exit{0}.
     * This is a protocol command, not a shell command; it is handled before
     * CommandGuard. The model cannot run commands from this chat.
     */
    private fun execModel(sidKey: String, jsonText: String) {
        val entry = sessions[sidKey] ?: return
        val worker = entry.worker
        try {
            worker.execute {
                val request = try {
                    JSONObject(jsonText)
                } catch (e: Exception) {
                    enqueueInner(
                        sidKey,
                        E2eSession.encodeInnerStderr("invalid model request\n".toByteArray(Charsets.UTF_8)),
                    )
                    enqueueInner(sidKey, E2eSession.encodeInnerExit(2))
                    sessions[sidKey]?.closing = true
                    return@execute
                }
                val messages = request.optJSONArray("messages")
                if (messages == null || messages.length() == 0 || messages.length() > 20) {
                    enqueueInner(
                        sidKey,
                        E2eSession.encodeInnerStderr("model request needs 1-20 messages\n".toByteArray(Charsets.UTF_8)),
                    )
                    enqueueInner(sidKey, E2eSession.encodeInnerExit(2))
                    sessions[sidKey]?.closing = true
                    return@execute
                }
                val prompt = buildString {
                    append("<|im_start|>system\nYou are the Rootz Agent on this Android device. Answer concisely and do not claim to have run commands. You may explain device evidence.\n<|im_end|>\n")
                    for (i in 0 until messages.length()) {
                        val message = messages.optJSONObject(i) ?: continue
                        val role = if (message.optString("role") == "assistant") "assistant" else "user"
                        val content = message.optString("content").take(4000)
                        append("<|im_start|>$role\n$content<|im_end|>\n")
                    }
                    append("<|im_start|>assistant\n")
                }
                if (prompt.length > 12000) {
                    enqueueInner(
                        sidKey,
                        E2eSession.encodeInnerStderr("conversation too long — clear the chat and retry\n".toByteArray(Charsets.UTF_8)),
                    )
                    enqueueInner(sidKey, E2eSession.encodeInnerExit(2))
                    sessions[sidKey]?.closing = true
                    return@execute
                }
                val temperature = request.optDouble("temperature", 0.6).coerceIn(0.0, 1.5)
                val nPredict = request.optInt("n_predict", 256).coerceIn(16, 512)
                val body = JSONObject()
                    .put("prompt", prompt)
                    .put("temperature", temperature)
                    .put("n_predict", nPredict)
                    .put("cache_prompt", true)
                    .put("stop", JSONArray().put("<|im_end|>").put("\nuser:").put("\nassistant:"))
                onReceipt("model chat: ${messages.length()} messages, ${prompt.length} chars")
                // On-demand llama-server start over the app's wireless-ADB
                // lane (rootzd parity: harness.rs ensure_llama_running — the
                // model is NOT loaded at boot). The unrooted phone has no
                // rootzd; the shell-tier wireless ADB connection spawns the
                // server as uid 2000, the same user the manual adb command
                // runs as.
                if (!ensureLlamaRunning(sidKey)) return@execute
                val raw = try {
                    httpPostJson("http://127.0.0.1:8399/completion", body.toString())
                } catch (e: Exception) {
                    enqueueInner(
                        sidKey,
                        E2eSession.encodeInnerStderr(
                            "model server error: ${e.message ?: e.javaClass.simpleName}\n".toByteArray(Charsets.UTF_8),
                        ),
                    )
                    enqueueInner(sidKey, E2eSession.encodeInnerExit(1))
                    sessions[sidKey]?.closing = true
                    return@execute
                }
                val content = try {
                    JSONObject(raw).optString("content")
                } catch (e: Exception) {
                    ""
                }
                val bytes = content.toByteArray(Charsets.UTF_8)
                var off = 0
                while (bytes.size - off > 0) {
                    val end = (off + E2eSession.MAX_INNER_CHUNK).coerceAtMost(bytes.size)
                    enqueueInner(sidKey, E2eSession.encodeInnerStdout(bytes.copyOfRange(off, end)))
                    off = end
                }
                enqueueInner(sidKey, E2eSession.encodeInnerExit(0))
                sessions[sidKey]?.closing = true
            }
        } catch (_: RejectedExecutionException) {
            // Session reaped between enqueue and execute — drop the work.
        }
    }

    /**
     * On-demand llama-server start (rootzd parity: harness.rs
     * ensure_llama_running — the model is NOT loaded at boot; the first
     * model request starts it, it stays resident). The unrooted phone has
     * no rootzd: the app's shell-tier wireless-ADB connection spawns the
     * server as uid 2000 (the same user the manual adb command runs as).
     * Returns true when the server answers /health; on failure the session
     * already got the honest stderr + exit frame and is marked closing.
     */
    private fun ensureLlamaRunning(sidKey: String): Boolean {
        if (llamaHealthy()) return true
        val endpoint = adbWifi.connectEndpoint
        if (endpoint == null) {
            enqueueInner(
                sidKey,
                E2eSession.encodeInnerStderr(
                    "llama-server is not running and wireless adb is not ready on the device — open Rootz and follow the wireless adb line, then retry\n"
                        .toByteArray(Charsets.UTF_8),
                ),
            )
            enqueueInner(sidKey, E2eSession.encodeInnerExit(1))
            sessions[sidKey]?.closing = true
            return false
        }
        enqueueInner(
            sidKey,
            E2eSession.encodeInnerStderr(
                "llama-server: starting on demand via wireless adb (cold model load — up to $LLAMA_START_TIMEOUT_S s)\n"
                    .toByteArray(Charsets.UTF_8),
            ),
        )
        onReceipt("llama-server: starting on demand (wireless adb)")
        try {
            val model = LlamaSetup.modelFile(context).let {
                if (it.exists()) it.absolutePath else LLAMA_MODEL
            }
            AdbConnection(endpoint.first, endpoint.second, AdbKeyStore.get(context)).runShell(
                "LD_LIBRARY_PATH=/data/local/tmp/llama setsid nohup taskset ff $LLAMA_BIN -m $model -t 8 -c 4096 --host 127.0.0.1 --port 8399 >$LLAMA_LOG 2>&1 </dev/null &",
            )
        } catch (e: Exception) {
            enqueueInner(
                sidKey,
                E2eSession.encodeInnerStderr(
                    "llama-server spawn failed: ${e.message ?: e.javaClass.simpleName}\n".toByteArray(Charsets.UTF_8),
                ),
            )
            enqueueInner(sidKey, E2eSession.encodeInnerExit(1))
            sessions[sidKey]?.closing = true
            return false
        }
        val deadline = System.currentTimeMillis() + LLAMA_START_TIMEOUT_S * 1000L
        while (System.currentTimeMillis() < deadline) {
            if (llamaHealthy()) return true
            try {
                Thread.sleep(1000)
            } catch (_: InterruptedException) {
                break
            }
        }
        enqueueInner(
            sidKey,
            E2eSession.encodeInnerStderr(
                "llama-server did not become healthy within $LLAMA_START_TIMEOUT_S s (see $LLAMA_LOG)\n"
                    .toByteArray(Charsets.UTF_8),
            ),
        )
        enqueueInner(sidKey, E2eSession.encodeInnerExit(1))
        sessions[sidKey]?.closing = true
        return false
    }

    /** GET /health — true when the on-device llama-server answers 200. */
    private fun llamaHealthy(): Boolean {
        return try {
            val conn = (URL("http://127.0.0.1:8399/health").openConnection() as HttpURLConnection).apply {
                connectTimeout = 2_000
                readTimeout = 2_000
                requestMethod = "GET"
            }
            try {
                conn.responseCode == 200
            } finally {
                conn.disconnect()
            }
        } catch (_: Exception) {
            false
        }
    }

    private fun httpPostJson(url: String, body: String): String {
        val conn = (URL(url).openConnection() as HttpURLConnection).apply {
            connectTimeout = 5_000
            readTimeout = 300_000
            requestMethod = "POST"
            doOutput = true
            setRequestProperty("Content-Type", "application/json")
        }
        return try {
            conn.outputStream.use { it.write(body.toByteArray(Charsets.UTF_8)) }
            if (conn.responseCode !in 200..299) {
                throw IllegalStateException("HTTP ${conn.responseCode}")
            }
            conn.inputStream.use { it.readBytes().toString(Charsets.UTF_8) }
        } finally {
            conn.disconnect()
        }
    }

    // --- outbound drain + idle reaper (event-loop thread, every 50 ms) ------------------

    private fun drainAndSweep() {
        if (stopped || parked) return
        val now = nowMs()
        if (now - windowStartMs >= 1000) {
            windowStartMs = now
            sentInWindow = 0
        }
        while (sentInWindow < SEND_PACE_PER_SEC) {
            val (sidKey, inner) = synchronized(outbound) {
                if (outbound.isEmpty()) null else outbound.pollFirst()
            } ?: break
            val socket = ws ?: break
            // Raw queued items are already-complete wire frames (the pre-
            // session error frames) — no session exists to seal them with.
            if (inner.isNotEmpty() && inner[0] == RAW_FRAME_SENTINEL[0]) {
                try {
                    socket.send(String(inner, RAW_FRAME_SENTINEL.size, inner.size - RAW_FRAME_SENTINEL.size, Charsets.UTF_8))
                } catch (e: Exception) {
                    teardownTunnel()
                    scheduleRetry("relay: send failed")
                    return
                }
                sentInWindow++
                continue
            }
            val entry = sessions[sidKey] ?: continue // session reaped before drain: drop
            try {
                socket.send(entry.session.sealInner(inner))
            } catch (e: Exception) {
                teardownTunnel()
                scheduleRetry("relay: send failed")
                return
            }
            sentInWindow++
            if (entry.closing) sessions.remove(sidKey)?.worker?.shutdownNow()
        }
        if (now - lastSweepMs >= SWEEP_INTERVAL_MS) {
            lastSweepMs = now
            sessions.entries.removeIf { now - it.value.lastActiveMs > IDLE_REAP_MS }
            expireApprovals()
            expirePendingClients()
        }
    }

    private fun enqueueInner(sidKey: String, innerJson: ByteArray) {
        synchronized(outbound) { outbound.addLast(sidKey to innerJson) }
    }

    // --- secure-sync client ceremony (owner orders 2026-12-22) ----------------------

    /** The node's fail-close deadline (tunnel.js KEY_APPROVAL_TIMEOUT_MS)
     *  — the daemon-side pending entry mirrors it so notices stay honest
     *  and a decision racing the node's 60 s close still resolves. */
    private fun sendClientResult(clientId: String, approved: Boolean) {
        val frame = JSONObject()
            .put("type", "approve_result")
            .put("client_id", clientId)
            .put("approved", approved)
        try {
            ws?.send(frame.toString())
        } catch (_: Exception) {
            // Tunnel mid-redial: the node already fail-closed its side.
        }
    }

    /** approve_request arrived. KNOWN client → approve immediately
     *  (silent reconnect — trust was already extended); NEW client →
     *  hold PENDING + the notification with Approve/Deny actions.
     *  STRICT policy (owner ruling 2026-12-22): when the holder armed
     *  "prompt on every connect", even KNOWN clients re-ask — no silent
     *  fast path. */
    private fun onApproveRequest(text: String) {
        val frame = try {
            JSONObject(text)
        } catch (_: Exception) {
            return
        }
        if (frame.optString("type") != "approve_request") return
        val clientId = frame.optString("client_id")
        if (!Regex("^[0-9a-f]{64}$").matches(clientId)) return
        val name = frame.optString("client_name", "unknown client")
        val type = frame.optString("client_type", "unknown")
        if (knownClients.containsKey(clientId) && !promptEveryConnect()) {
            sendClientResult(clientId, true)
            onReceipt("✓ sync client ${clientId.take(8)}… reconnected (already approved)")
            return
        }
        pendingClients[clientId] = PendingClient(clientId, name, type, SystemClock.elapsedRealtime())
        ClientNotifier.post(context, clientId, name, type, frame.optString("fingerprint", clientId.take(16)))
        onReceipt("? sync client ${clientId.take(8)}… ($name, $type) asking to connect — the device holder decides")
    }

    /** The notification tap (Approve or Deny). Resolves on the approval
     *  executor; an approval persists the client as KNOWN — it reconnects
     *  silently from now on. */
    fun resolveClientApproval(clientId: String, approved: Boolean) {
        approvalExecutor.execute {
            val pending = pendingClients.remove(clientId) ?: return@execute
            ClientNotifier.cancel(context, clientId)
            if (approved) {
                knownClients[clientId] = "${pending.name} (${pending.type})"
                persistKnownClients()
                sendClientResult(clientId, true)
                onReceipt("✓ sync client ${clientId.take(8)}… approved (${pending.name})")
            } else {
                sendClientResult(clientId, false)
                onReceipt("! sync client ${clientId.take(8)}… denied by the device holder")
            }
        }
    }

    /** TTL sweep on the drain cadence — the node fail-closed at 60 s
     *  governs the client socket; this clears the queue entry, answers
     *  late best-effort, and cancels the stale notification. */
    private fun expirePendingClients() {
        val now = SystemClock.elapsedRealtime()
        val it = pendingClients.entries.iterator()
        while (it.hasNext()) {
            val (clientId, pending) = it.next()
            if (now - pending.createdAtMs > CLIENT_TTL_S * 1000) {
                it.remove()
                ClientNotifier.cancel(context, clientId)
                sendClientResult(clientId, false)
                onReceipt("! sync client ${clientId.take(8)}… approval expired (no decision within ${CLIENT_TTL_S} s)")
            }
        }
    }

    /** One-tap mass revoke (the handoff's "forget clients"): every known
     *  client is forgotten and every pending is denied — the next connect
     *  of ANY client re-asks. Returns the counts for the caller's copy. */
    fun forgetSyncClients(): Pair<Int, Int> {
        // synchronized takes a LAMBDA — captured val initialization is
        // forbidden in Kotlin, so the count returns from the block.
        val knownCount: Int = synchronized(knownClients) {
            val n = knownClients.size
            knownClients.clear()
            persistKnownClients()
            n
        }
        val deniedCount: Int = pendingClients.size
        val it = pendingClients.entries.iterator()
        while (it.hasNext()) {
            val (clientId, _) = it.next()
            it.remove()
            ClientNotifier.cancel(context, clientId)
            sendClientResult(clientId, false)
        }
        onReceipt("! sync clients forgotten: $knownCount revoked, $deniedCount pending denied")
        return knownCount to deniedCount
    }

    /** The approved-client count for the UI row. */
    fun knownClientCount(): Int = knownClients.size

    /** The strict prompt policy (owner ruling 2026-12-22): default OFF —
     *  known clients reconnect silently; ON = every connect re-asks the
     *  holder, even approved clients. App-private prefs, read at ceremony
     *  time so the toggle is instant (no daemon restart). */
    fun promptEveryConnect(): Boolean =
        context.getSharedPreferences("relay", Context.MODE_PRIVATE)
            .getBoolean("prompt_every_connect", false)

    fun setPromptEveryConnect(every: Boolean) {
        context.getSharedPreferences("relay", Context.MODE_PRIVATE)
            .edit().putBoolean("prompt_every_connect", every).apply()
        onReceipt(
            if (every) "! sync policy: every connect now asks for approval"
            else "! sync policy: only new clients ask (default)"
        )
    }

    private fun clientsFile(): File = File(File(context.filesDir, "relay"), "clients.json")

    private fun loadKnownClients() {
        try {
            val file = clientsFile()
            if (!file.exists()) return
            val arr = JSONObject(file.readText(Charsets.UTF_8)).optJSONArray("clients") ?: return
            for (i in 0 until arr.length()) {
                val row = arr.optJSONObject(i) ?: continue
                val id = row.optString("id")
                if (Regex("^[0-9a-f]{64}$").matches(id)) {
                    knownClients[id] = row.optString("row")
                }
            }
        } catch (_: Exception) {
            // Unreadable store = empty store (fail closed, re-ask everyone).
        }
    }

    private fun persistKnownClients() {
        try {
            val dir = File(context.filesDir, "relay")
            if (!dir.exists()) dir.mkdirs()
            val arr = JSONArray()
            for ((id, row) in knownClients) {
                arr.put(JSONObject().put("id", id).put("row", row))
            }
            clientsFile().writeText(JSONObject().put("clients", arr).toString(), Charsets.UTF_8)
        } catch (_: Exception) {
            // Persistence failure = re-ask on next boot (fail closed).
        }
    }

    // --- interactive approval flow (owner order 2026-11-28) ------------------------

    /** Hold a gated line for the device holder: notify with actions,
     *  tell the remote client, expire after the TTL (rootzd approvals.rs
     *  parity: 180 s). */
    private fun requestApproval(sidKey: String, line: String, decision: Decision) {
        val id = newApprovalId()
        pendingApprovals[id] = PendingApproval(id, line, sidKey, decision, SystemClock.elapsedRealtime())
        enqueueInner(sidKey, E2eSession.encodeInnerApprovalRequired(id, decision.risk.name, line, APPROVAL_TTL_S))
        enqueueInner(
            sidKey,
            E2eSession.encodeInnerStderr(
                (
                    "approval required (id $id, risk ${decision.risk}) — the device holder decides " +
                        "on the phone; ${APPROVAL_TTL_S} s to decide\n"
                    ).toByteArray(Charsets.UTF_8),
            ),
        )
        ApprovalNotifier.post(context, id, line, decision.risk)
        onReceipt("? approval $id asked: $line")
    }

    /** The notification tap. Resolves on the daemon's approval executor;
     *  an allowed choice re-runs execLine — the grant now covers it, and
     *  the guard stays the single choke point (rootzd re-feed parity). */
    fun resolveApproval(id: String, choice: ApprovalChoice) {
        approvalExecutor.execute {
            val pending = pendingApprovals.remove(id) ?: return@execute
            ApprovalNotifier.cancel(context, id)
            val sidKey = pending.sidKey
            val line = pending.line
            when (choice) {
                ApprovalChoice.ONCE -> {
                    // recordRunOnce covers CAUTION keys only (Kotlin
                    // parity); the notification never offers ONCE for
                    // DANGEROUS, so a stray broadcast lands as a refusal.
                    guard.recordRunOnce(pending.decision)
                    if (guard.decisionFor(line).allow) {
                        onReceipt("! approval $id allowed (once): $line")
                        execLine(sidKey, line)
                    } else {
                        enqueueInner(
                            sidKey,
                            E2eSession.encodeInnerStderr(
                                "denied by the device holder (id $id) — once-approval does not cover DANGEROUS\n".toByteArray(Charsets.UTF_8),
                            ),
                        )
                        onReceipt("! approval $id denied: $line")
                    }
                }
                ApprovalChoice.ALWAYS -> {
                    guard.recordAlways(pending.decision)
                    if (guard.decisionFor(line).allow) {
                        onReceipt("! approval $id allowed (always): $line")
                        execLine(sidKey, line)
                    } else {
                        enqueueInner(
                            sidKey,
                            E2eSession.encodeInnerStderr(
                                "denied by the device holder (id $id) — destructive commands are never approvable\n".toByteArray(Charsets.UTF_8),
                            ),
                        )
                        onReceipt("! approval $id denied: $line")
                    }
                }
                ApprovalChoice.DENY -> {
                    enqueueInner(
                        sidKey,
                        E2eSession.encodeInnerStderr(
                            "denied by the device holder (id $id)\n".toByteArray(Charsets.UTF_8),
                        ),
                    )
                    onReceipt("! approval $id denied: $line")
                }
            }
        }
    }

    /** TTL sweep — rides the existing drain sweep (rootzd parity: the
     *  remote client gets an explicit expiry, never silence). */
    private fun expireApprovals() {
        val now = SystemClock.elapsedRealtime()
        val it = pendingApprovals.entries.iterator()
        while (it.hasNext()) {
            val (id, pending) = it.next()
            if (now - pending.createdAtMs > APPROVAL_TTL_S * 1000) {
                it.remove()
                ApprovalNotifier.cancel(context, id)
                enqueueInner(
                    pending.sidKey,
                    E2eSession.encodeInnerStderr(
                        ("approval expired — no decision from the device holder within ${APPROVAL_TTL_S} s (id $id)\n").toByteArray(Charsets.UTF_8),
                    ),
                )
                onReceipt("! approval $id expired: ${pending.line}")
            }
        }
    }

    private fun newApprovalId(): String {
        val bytes = ByteArray(3)
        random.nextBytes(bytes)
        return bytes.joinToString("") { "%02x".format(it) }
    }

    /** Queue an already-complete (unencrypted) wire frame — the session-limit
     *  errors that must reach the client before any session exists. */
    private fun enqueueInnerRaw(sidKey: String, frameJson: ByteArray) {
        synchronized(outbound) { outbound.addLast(sidKey to (RAW_FRAME_SENTINEL + frameJson)) }
    }

    // --- HTTP (pairing + challenge — rootmyandroid-api contract, handoff §1) -----------

    private fun ensurePaired(): PostOutcome {
        val relayDir = File(context.filesDir, "relay")
        val dropped = File(relayDir, "dropped")
        if (dropped.isFile && dropped.readText().trimEnd('\n') == account) {
            return PostOutcome.DeviceDropped
        }
        val marker = File(relayDir, "paired")
        val saved = if (marker.isFile) marker.readText().trimEnd('\n') else null
        if (saved == account) return PostOutcome.Ok("")
        val out = postJson(
            "/relay/devices",
            JSONObject()
                .put("account_number", account)
                .put("device_pubkey", E2eSession.B64.encode(identity.pubkey)),
            // 404 on the pair call means account_not_found — a mistyped
            // 16-digit number — NOT the challenge call's device-dropped
            // meaning (the pair-loop fix, 2026-12-21).
            notFound = PostOutcome.AccountNotFound,
        )
        if (out is PostOutcome.Ok) {
            marker.writeText("$account\n")
            dropped.delete()
            if (out.body.isNotEmpty()) {
                try {
                    val json = JSONObject(out.body)
                    val id = json.optString("evicted_device_id")
                        .takeIf { it.isNotEmpty() && it != "null" }
                    val name = json.optString("evicted_device_name")
                        .takeIf { it.isNotEmpty() && it != "null" }
                    // JSONObject.optString turns a JSON null into the string
                    // "null"; the API's eviction name is nullable (handoff
                    // §2), so fall back to the evicted device id.
                    val label = name ?: id?.let { "device ${it.take(12)}…" }
                    if (label != null) {
                        evictedDeviceName = label
                        onReceipt("✓ paired — dropped $label (5-device limit)")
                    }
                } catch (_: Exception) {
                    // Older API response without the additive eviction fields.
                }
            }
        }
        return out
    }

    private fun fetchChallenge(): PostOutcome =
        postJson(
            "/relay/challenge",
            JSONObject()
                .put("account_number", account)
                .put("device_id", identity.deviceId),
            notFound = PostOutcome.DeviceDropped,
        )

    private fun postJson(
        path: String,
        body: JSONObject,
        notFound: PostOutcome = PostOutcome.Retry,
    ): PostOutcome {
        val conn = try {
            (URL(API_BASE + path).openConnection() as HttpsURLConnection).apply {
                connectTimeout = HTTP_TIMEOUT_MS
                readTimeout = HTTP_TIMEOUT_MS
                requestMethod = "POST"
                setRequestProperty("Content-Type", "application/json")
                doOutput = true
            }
        } catch (e: Exception) {
            return PostOutcome.Retry
        }
        return try {
            conn.outputStream.use { it.write(body.toString().toByteArray(Charsets.UTF_8)) }
            when (val code = conn.responseCode) {
                in 200..299 -> PostOutcome.Ok(conn.inputStream.use { it.readBytes().toString(Charsets.UTF_8) })
                // Every non-2xx classifies off status + error body —
                // classifyRelayPost (fixture-tested): the permanent
                // refusals land in their own park-class outcomes and the
                // 429 wait rides along; everything else stays Retry.
                else -> classifyRelayPost(
                    code,
                    try {
                        conn.errorStream?.use { it.readBytes().toString(Charsets.UTF_8) }
                    } catch (_: Exception) {
                        null
                    },
                    notFound,
                )
            }
        } catch (e: Exception) {
            PostOutcome.Retry
        } finally {
            conn.disconnect()
        }
    }

    private fun nowMs(): Long = System.currentTimeMillis()

    companion object {
        /** Notification-receiver entry: the device holder's tap. The
         *  receiver lives in the same process as the running daemon. */
        @Volatile var activeInstance: RelayDaemon? = null

        /** rootzd approvals.rs parity — 180 s decision window. */
        const val APPROVAL_TTL_S = 180L

        /** The node's client-ceremony fail-close deadline (60 s — the
         *  relay's KEY_APPROVAL_TIMEOUT_MS; rootzd clients.rs parity). */
        const val CLIENT_TTL_S = 60L

        fun resolveFromNotification(id: String, choice: ApprovalChoice) {
            activeInstance?.resolveApproval(id, choice)
        }

        /** Secure-sync client ceremony taps resolve the same way — the
         *  active daemon owns the pending queue + the known-client store. */
        fun resolveClientFromNotification(clientId: String, approved: Boolean) {
            activeInstance?.resolveClientApproval(clientId, approved)
        }

        private const val API_BASE = "https://rootmyandroid.com/v1"
        private const val RELAY_HOST = "relay.rootmyandroid.com"
        private const val HARNESS_MODEL_PREFIX = "__harness_model__"

        /** rootzd harness.rs parity: the on-device llama-server layout. */
        const val LLAMA_BIN = "/data/local/tmp/llama/llama-server"
        const val LLAMA_MODEL = "/data/local/tmp/llama/Qwen_Qwen3-4B-Instruct-2507-Q4_K_M.gguf"
        const val LLAMA_LOG = "/data/local/tmp/llama/llama-server-rootz.log"
        private const val LLAMA_START_TIMEOUT_S = 180
        private const val DROPPED_MESSAGE =
            "relay: this device was dropped by a newer pairing (5-device limit) — tap Start relay to re-pair"

        /** relay.rs: MAX_SESSIONS. */
        private const val MAX_SESSIONS = 8

        /** session.rs: IDLE_REAP_SECS (10 min) — swept every 5 s. */
        private const val IDLE_REAP_MS = 600_000L
        private const val SWEEP_INTERVAL_MS = 5_000L

        /** relay.rs: READ_TIMEOUT-equivalent drain tick + SEND_PACE_PER_SEC
         *  (under the relay's 100 frames/s/socket cap — spec §0). */
        private const val DRAIN_INTERVAL_MS = 50L
        private const val SEND_PACE_PER_SEC = 90

        /** relay.rs: exponential backoff 1 s → 60 s + 0–250 ms jitter. */
        private const val BACKOFF_INIT_MS = 1_000L
        private const val BACKOFF_MAX_MS = 60_000L
        private const val JITTER_MAX_MS = 250L

        /** e2e-protocol.md §0 close codes: 4403 = revoked. */
        private const val CLOSE_REVOKED = 4403

        private const val HTTP_TIMEOUT_MS = 15_000

        /** Prefix marking outbound items that are already wire frames (skip
         *  sealing). A lone 0x00 byte can never begin valid JSON. */
        private val RAW_FRAME_SENTINEL = byteArrayOf(0)
    }
}

/** Outcome of a daemon POST to the API. The park-class outcomes are
 *  PERMANENT refusals — they stop the retry loop (the pair-loop incident
 *  of 2026-12-21: 402, 404 and 429 all fell into Retry, so permanent
 *  refusals looped forever on the visitor's screen —
 *  docs/HANDOFF-2026-12-21-app-relay-pairing-loop.md). */
internal sealed class PostOutcome {
    data class Ok(val body: String) : PostOutcome()
    object Retry : PostOutcome()
    object Revoked : PostOutcome()
    object FatalConfig : PostOutcome()
    object DeviceDropped : PostOutcome()
    /** 402 plan_required — the account carries no active Rootz plan (r.102:
     *  the relay is a Rootz Lite/Pro surface). Permanent until a plan is
     *  bought: park, never loop. */
    object PlanRequired : PostOutcome()
    /** 404 account_not_found on the PAIR call — a mistyped 16-digit
     *  number. Permanent until re-entered: park, never loop. (The
     *  challenge call maps its own 404 to DeviceDropped via the
     *  notFound parameter.) */
    object AccountNotFound : PostOutcome()
    /** 429 rate_limited — transient; the server's retry_after seconds
     *  ride along so the wait is both surfaced and respected. */
    data class RateLimited(val retryAfterS: Long?) : PostOutcome()
}

/** Pure classification of the API's non-2xx relay answers — every
 *  permanent cause carries its own stable status (api handleRelayPair:
 *  402 plan_required, 403 device_revoked, 404 account_not_found, 409
 *  device_already_paired; 429 rate_limited carries retry_after in the
 *  body). Fixture-tested in RelayPostTest. */
internal fun classifyRelayPost(
    code: Int,
    errorBody: String?,
    notFound: PostOutcome,
): PostOutcome = when (code) {
    402 -> PostOutcome.PlanRequired
    403 -> PostOutcome.Revoked
    404 -> notFound
    409 -> PostOutcome.FatalConfig
    429 -> PostOutcome.RateLimited(parseRetryAfterS(errorBody))
    else -> PostOutcome.Retry
}

/** retry_after (seconds) from a 429 body; null when absent or
 *  unparseable — the caller then retries on local backoff alone. */
internal fun parseRetryAfterS(errorBody: String?): Long? = try {
    val json = JSONObject(errorBody.orEmpty())
    if (json.has("retry_after")) json.getLong("retry_after") else null
} catch (_: Exception) {
    null
}
