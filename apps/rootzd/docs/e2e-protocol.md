<!-- apps/rootzd/docs/e2e-protocol.md -->

# Rootz E2E session protocol — v1 (canonical)

End-to-end encrypted shell sessions between a **client** (the `/terminal`
page on rootmyandroid.com, `apps/web`) and the **daemon** (`rootzd`,
this crate), bridged opaquely by the relay (`relay.rootmyandroid.com`).
The relay never sees plaintext (relay-handoff threat model).

Status: IMPLEMENTED — daemon v26.11.9 (`src/e2e.rs`, `src/relay.rs`,
`src/session.rs`) and web client (`apps/web/src/lib/e2e.ts`). Cross-
implementation test vector: `apps/web/src/lib/fixtures/e2e-vector.json`
MIRRORED at `apps/rootzd/tests/fixtures/e2e-vector.json` — regenerate both
together with `apps/web/tools/gen-e2e-vector.mjs`; never edit one copy.

## 0. Verified relay semantics this protocol is built on

From `rootmyandroid-relay/src/tunnel.js` (DeviceTunnel Durable Object):

- **client → daemon: 1:1 passthrough, never transformed** — no client
  identity is attached to frames.
- **daemon → clients: broadcast** — every daemon frame goes to EVERY
  attached client (up to 4 clients/device).
- The relay itself emits exactly ONE control frame on the daemon socket:
  `{"type":"authed","device_id":...}` after tunnel auth succeeds.
- Caps: 64 KiB/frame, 100 frames/second/socket. Close codes: 4401/4403/
  4404/4409/4429/4000/1012.

Consequences: every frame below carries a client-chosen **`sid`** so the
daemon can demultiplex inbound sessions and clients can discard broadcast
frames that are not theirs. Any frame without `"v":1` is treated as
relay-control and ignored (except the daemon's `authed` handling).

## 1. Cryptographic suite

| Primitive | Use |
| --- | --- |
| Ed25519 | daemon long-term identity. `device_id` = lowercase hex of SHA-256(raw 32-byte pubkey) — the same derivation the API uses at pairing (handoff §1). |
| X25519 | ephemeral key exchange, one per session. Neither side rejects the all-zero shared secret (dalek default; `@stablelib/x25519` `rejectZero=false`) — all-zero arises only from a malicious peer key. |
| HKDF-SHA256 (RFC 5869) | session key derivation |
| ChaCha20-Poly1305 (RFC 8439) | frame cipher |
| SHA-256 | device_id derivation |

## 2. Frames

All frames are JSON text WebSocket messages. All base64 is the STANDARD
alphabet, padded. One exception is OUTSIDE this protocol: the tunnel-auth
challenge issued by the API is base64URL — the daemon decodes it
(accepting both alphabets) to the raw 32 bytes it signs.

### 2.1 `hello` (client → daemon, plaintext)

```json
{"v":1,"type":"hello","sid":"<b64 16 random bytes>","eph":"<b64 32-byte X25519 pubkey>"}
```

### 2.2 `welcome` (daemon → client, plaintext)

```json
{"v":1,"type":"welcome","sid":"<b64 echo>","id":"<b64 32-byte Ed25519 pubkey>","eph":"<b64 32-byte daemon X25519 pubkey>","sig":"<b64 64-byte signature>"}
```

- `sig` = Ed25519 signature over the concatenation
  `"rootz-e2e-v1" || sid_bytes || client_eph_bytes || daemon_eph_bytes`
  (12 + 16 + 32 + 32 = 92 bytes).
- Client verification, BOTH required, either failure aborts the session:
  1. SHA-256(`id` bytes) == the `device_id` the client dialed (binds the
     E2E session to the relay-addressed device);
  2. `sig` verifies under `id` over the transcript above.
- The client is anonymous at this layer: account-number auth already
  happened at relay `/connect` (owner ruling 2026-11-04).

### 2.3 `error` (daemon → client, plaintext)

```json
{"v":1,"type":"error","sid":"<b64 echo>","error":"<code>"}
```

Codes: `session_limit` (daemon session cap 8 reached), `session_exists`
(duplicate `hello` for a live sid). Sent instead of a `welcome`; the
client aborts.

### 2.4 `enc` (both directions, after handshake)

```json
{"v":1,"type":"enc","sid":"<b64>","n":"<b64 12-byte nonce>","d":"<b64 ciphertext+tag>"}
```

- Session key = `HKDF-SHA256(ikm = X25519 shared secret (32 bytes),
  salt = client_eph_bytes || daemon_eph_bytes (64 bytes),
  info = "rootz-e2e-v1", L = 32)`.
- Cipher = ChaCha20-Poly1305, empty AAD, nonce = 12 fresh random bytes
  per message.
- `d` decrypts to exactly ONE inner frame (§3), itself JSON.
- An authentication failure on `enc` aborts the session (close the
  socket / reap the session).
- Implementations MUST chunk inner `d` payloads to ≤ 32 KiB raw, so the
  wrapped `enc` frame stays under the relay's 64 KiB cap.

## 3. Inner frames (encrypted)

Client → daemon:

```json
{"type":"stdin","d":"<b64 shell stdin bytes>"}
{"type":"close"}
```

Daemon → client:

```json
{"type":"session_info","name":"<device model or null>","tier":"root|shell|app","version":"<daemon CalVer, e.g. 26.11.9>"}
{"type":"stdout","d":"<b64 shell stdout bytes>"}
{"type":"stderr","d":"<b64 shell stderr bytes>"}
{"type":"exit","code":<shell exit code, integer or null>}
```

- `session_info` is the FIRST inner frame the daemon sends per session —
  it is how clients learn device identity details; it travels INSIDE the
  E2E channel (unlike plaintext welcome metadata, which a relay could
  rewrite). `name` is read once at daemon startup from
  `getprop ro.product.model` (read-only; null when unavailable).
- `close` is authenticated (it rides the E2E channel): the daemon reaps
  the session — drops the shell's stdin (the piped `/system/bin/sh`
  EOF-exits, the same semantics the v26.11.8 TCP terminal relies on) and
  wipes session key material.
- `exit` ends the session daemon-side; the client re-handshakes (fresh
  `hello`, fresh sid) before the next command.

### 3.1 Model chat extension (both daemons; rootzd since v26.11.28)

Both daemons handle a stdin line beginning `__harness_model__` before any
guard or shell. In the Rootz app daemon it runs before CommandGuard; in
rootzd it is intercepted in the session's stdin pump and never reaches the
shell. The remainder is one JSON object:

```json
{
  "messages": [
    { "role": "user", "content": "What model are you?" },
    { "role": "assistant", "content": "I am the Rootz Agent…" }
  ],
  "temperature": 0.6,
  "n_predict": 256
}
```

The daemon builds a ChatML prompt, calls the on-device llama-server
(`http://127.0.0.1:8399/completion`), streams the assistant content as
`stdout`, then `exit{0}`. Errors are `stderr` + `exit{1|2}`. This is a
protocol command, not a shell command: no shell is executed, and the model
cannot run commands from this chat.

Both daemons cap `messages` at 20 and the prompt at 12,000 characters;
the line is newline-terminated like any stdin line.

rootzd-specific behavior (v26.11.28, owner rulings 2026-11-27/28):

- **On-demand llama-server.** The model is NOT loaded at boot. On the first
  model request rootzd (root tier, uid 0) starts llama-server itself — the
  same verified bench command (`taskset ff`, 8 threads, ctx 4096, loopback
  8399) — and polls `/health` up to 180 s (a cold load is announced to the
  client as stderr progress lines). It stays resident afterwards; no
  auto-stop in v1. The app daemon cannot do this (it is unprivileged) and
  only reports the llama-server state it finds.
- **Blocking completion call.** rootzd issues one non-streaming
  `POST /completion` with a 300 s ceiling (the app's `readTimeout`
  parity) and streams the whole assistant content as `stdout` frames,
  then `exit{0}`. Request problems (bad JSON, message count, prompt
  cap) are `stderr` + `exit{2}`; model-server problems are `stderr` +
  `exit{1}` — identical texts and codes in both daemons.
- **Line cap divergence.** rootzd refuses a model line longer than
  256 KiB before its newline (`stderr` + `exit{2}`); the app has no line
  cap. A line can span relay frames, so the cap is line-level, not
  frame-level.
- **The chat ends the session** in both daemons (the app marks it
  `closing`; rootzd EOFs the shell and marks the session done) — the
  client re-handshakes for the next turn, per §4.

### 3.2 rootzd stdin guard + audit (v26.11.29, owner order 2026-11-28; interactive approval v26.12.1)

- Every COMPLETE stdin line is classified through `guard.rs` — the 1:1
  port of the app's CommandGuard.kt (splitSegments, env-assignment
  stripping, the gated-verb table, decide) — BEFORE it reaches the shell.
  The `__harness_model__` line (§3.1) is intercepted first and never
  reaches the guard or the shell (protocol command; same ordering as the
  app's execLine).
- **Interactive device-holder approval (v26.12.1, owner order
  2026-11-28):** SAFE executes; DESTRUCTIVE is refused outright
  (never approvable — app parity: decide() ignores both stores for that
  class); an uncovered CAUTION/DANGEROUS line is held PENDING and both
  principals are told — the remote client receives an
  `approval_required` inner frame (`{type:"approval_required", id, risk,
  command, ttl_secs}` — daemon→client only; the client can never decide)
  plus a stderr note, and the device holder decides on the phone:
  `rootzd pending | approve <id> [always] | deny <id>` over an
  abstract-domain unix socket guarded by SO_PEERCRED (uid 0 only), with
  a system notification announcing the pending id. An approval re-feeds
  the held line through the session's stdin channel so the guard stays
  the single choke point; a denial or an expired 180 s TTL answers with
  the refusal on stderr. `once` covers CAUTION only (session store,
  process-lifetime); `always` persists to `$STATE_DIR/approvals` (0600).
  DANGEROUS has NO once-path (app parity — recordRunOnce records CAUTION
  keys only). Public docs: https://rootmyandroid.com/command-guard.
- **Raw mode:** the first control byte (anything below 0x20 except `\n`/
  `\r`, plus 0x7f) — Ctrl+C, escape sequences, tabs — or a forming line
  over 1 MiB flushes the buffer and switches the session to raw
  pass-through for its remainder: interactive input cannot be
  line-guarded without breaking the terminal. The transition is
  audit-logged.
- **Audit log:** `$STATE_DIR/audit.log` (mode 0600), one line per
  session open, every guard decision (allow and refused, with risk +
  pattern key), and every raw-mode transition. Rollover at 5 MiB to
  `audit.log.1`. Local to the device; it never leaves it.

## 4. Session lifecycle

- One piped `/system/bin/sh` per session (same bridge as the v26.11.8
  TCP terminal).
- **Tunnel keepalive (v26.11.30):** the daemon sends a protocol Ping
  every 25 s and treats 70 s of inbound silence as a dead tunnel
  (re-dial with backoff) — a half-open tunnel after a network flap
  otherwise looks "up" locally while the relay reports the device
  offline. Cloudflare's runtime answers protocol pings with Pongs
  (verified live, 740 ms RTT, 2026-11-28).
- Daemon caps: 8 concurrent sessions; sessions idle for 600 s (no
  inbound `enc`) are reaped (same mechanics as `close`).
- Daemon outbound pacing: ≤ 90 frames/s aggregate (under the relay's
  100 f/s cap); pump threads block on a bounded queue (backpressure
  reaches the shell's pipe buffers — never buffered unboundedly).
- The tunnel socket is shared by all sessions; all crypto happens on the
  daemon's single WS pump thread (no shared cipher state across threads).

## 5. Daemon startup identity

- Ed25519 keypair generated on first run, persisted to
  `$ROOTZD_STATE_DIR/device.key` (default `/data/local/tmp/rootzd`,
  file mode 0600); the raw 32-byte seed is the whole file. The derived
  `device_id` is also written to `device_id` (text) for `cat`-able
  display, and logged at startup.
- Pairing (`POST /v1/relay/devices`) happens once per account and is
  remembered in `$ROOTZD_STATE_DIR/paired` (contains the account number,
  mode 0600 — it is a credential); re-presenting the same key is
  idempotent server-side (handoff §1).
- **Account at boot (owner ruling 2026-11-27):** `ROOTZD_ACCOUNT` is the
  bootstrap/dev override; when it is unset, rootzd reads the account from
  the `paired` marker, so a paired device boots straight onto the relay
  with no environment and no manual steps.
- **Harness heartbeat (owner order 2026-11-28):** a daemon thread posts
  the registry snapshot to `POST /v1/harness/heartbeat` every 60 s (free
  route; field parity with the app's HarnessHeartbeat.kt) whenever an
  account is resolved. Divergence: the app reads the framework's
  PowerManager thermal status; rootzd maps the hottest
  `/sys/class/thermal` zone (m°C) conservatively (>70 severe, >60
  moderate, >45 light, else nominal; unreadable → unknown) — documented,
  not framework parity.
- **Switching accounts = a fresh identity.** Server-side, a pubkey binds to
  exactly one account, and revoke is PERMANENT by design (owner ruling
  2026-11-09 — a revoked key can never re-pair). So to move rootzd to a
  different account: archive/clear the state dir (a new keypair = a new
  device_id), then start once with `ROOTZD_ACCOUNT` set to pair + write
  the new marker. Revocation (`DELETE /v1/relay/devices/<id>`) is for
  lost/compromised keys, not for switching.
- A 409 (`device_already_paired` — key bound to a DIFFERENT account)
  disables the relay lane until the state dir is cleared or the key is
  revoked and re-paired. A 403 (revoked kill switch) or a 4403 tunnel
  close disables the relay lane until daemon restart.
