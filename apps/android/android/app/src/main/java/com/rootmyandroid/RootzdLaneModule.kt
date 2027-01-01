// apps/android/android/app/src/main/java/com/rootmyandroid/RootzdLaneModule.kt
package com.rootmyandroid

/**
 * The relay-lane account panel (owner order 2026-12-20): the Device-hub
 * surface that makes the rootzd marriage VISIBLE (masked) and drivable —
 * the silent stale-account incident class (HANDOFF-2026-12-20-api-relay-
 * account-switch.md §1) dies here. Two ops, both over `su -c`
 * (AppsModule.suRootzd's transport + canonical-path lesson):
 *
 *   rootzdMarriage      `cat` the paired marker + device_id out of the
 *                       state dir (0600 + 644 — su reads both).
 *   rootzdAccountSwitch `rootzd account <16 digits>` (account.rs, ships
 *                       with module v26.12.20+): the daemon re-marries
 *                       itself — pair-first-then-commit, archived old
 *                       identity, audit-logged, self-restart.
 *
 * INJECTION BOUNDARY (AppsModule's charset-gate posture): the account
 * argument is 16 ASCII digits or the call is refused Kotlin-side — a
 * digits-only string can never escape its argument slot.
 *
 * WATCHDOG: the switch waits on the daemon's pair POST (up to 15 s) plus
 * the restart — a 10 s cap would kill it mid-flight, so this method uses
 * 45 s (suRootzd's is 10 s; do not share it blindly).
 *
 * OLD-MODULE EDGE: a binary predating `account` falls through the CLI
 * dispatch into daemon mode and hangs until the watchdog — the JS side
 * turns a timeout into the honest upgrade message.
 */
import android.content.Intent
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.module.annotations.ReactModule

@ReactModule(name = RootzdLaneModule.NAME)
class RootzdLaneModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = NAME

  companion object {
    const val NAME = "RootzdLaneModule"
    private const val STATE_DIR = "/data/local/tmp/rootzd"
    private const val SWITCH_TIMEOUT_MS = 45_000L

    /** rootzd harness.rs parity: the on-device llama-server layout. */
    private const val LLAMA_BIN = "/data/local/tmp/llama/llama-server"
    private const val LLAMA_MODEL = "/data/local/tmp/llama/Qwen_Qwen3-4B-Instruct-2507-Q4_K_M.gguf"
    private const val LLAMA_LOG = "/data/local/tmp/llama/llama-server.log"
  }

  /** digits-only gate — the injection boundary. */
  private fun validAccount(account: String): Boolean =
    account.length == 16 && account.all { it in '0'..'9' }

  /** hex-only id gate — the same injection-boundary posture: a
   * charset-validated string can never escape its argument slot in
   * the su command line. Accepts the 8-char notice prefixes up to
   * the full 64-char client id. */
  private fun validClientId(id: String): Boolean =
    id.length in 1..64 && id.all { it in '0'..'9' || it in 'a'..'f' }

  private class SuResult(val exit: Int, val stdout: String, val timedOut: Boolean)

  private fun runSu(cmd: String, timeoutMs: Long): SuResult {
    val process = Runtime.getRuntime().exec(arrayOf("su", "-c", cmd))
    val timedOut = booleanArrayOf(false)
    val watchdog = Thread {
      try {
        Thread.sleep(timeoutMs)
      } catch (_: InterruptedException) {
        return@Thread
      }
      if (process.isAlive) {
        timedOut[0] = true
        process.destroy()
      }
    }.also { it.isDaemon = true; it.start() }
    val stdout = process.inputStream.bufferedReader().readText()
    process.errorStream.bufferedReader().readText() // drain stderr
    process.waitFor()
    watchdog.interrupt()
    return SuResult(process.exitValue(), stdout, timedOut[0])
  }

  /** The marriage: paired marker (16 digits) + device_id (64 hex). */
  @ReactMethod
  fun rootzdMarriage(promise: Promise) {
    Thread {
      try {
        val out = runSu(
          "cat $STATE_DIR/paired; cat $STATE_DIR/device_id",
          10_000L,
        )
        if (out.timedOut) {
          promise.reject("ROOTZD_TIMEOUT", "root did not answer within 10 s (grant or deny the superuser prompt)")
        } else {
          promise.resolve(out.stdout)
        }
      } catch (e: Exception) {
        promise.reject("ROOTZD_UNAVAILABLE", "su unavailable (is root enabled?)", e)
      }
    }.start()
  }

  /**
   * The switch. Resolves with the CLI's own stdout (starts `OK ` or
   * `ERR ` — the JS parses; the daemon's honest reasons must reach the
   * user, so a non-zero exit with output still RESOLVES). Rejects only
   * on timeout (the old-module edge) or when su itself is unavailable.
   */
  @ReactMethod
  fun rootzdAccountSwitch(account: String, promise: Promise) {
    if (!validAccount(account)) {
      promise.reject("BAD_ACCOUNT", "the account number must be exactly 16 digits")
      return
    }
    Thread {
      try {
        val out = runSu(
          "/data/adb/modules/rootzd/rootzd account $account",
          SWITCH_TIMEOUT_MS,
        )
        if (out.timedOut) {
          promise.reject(
            "ROOTZD_TIMEOUT",
            "no answer within 45 s — the rootzd module on this phone may predate the account switch (v26.12.20+ required)",
          )
        } else if (out.stdout.isNotBlank()) {
          promise.resolve(out.stdout)
        } else {
          promise.reject("ROOTZD_UNAVAILABLE", "rootzd is not available (is root enabled and the rootzd module installed?)")
        }
      } catch (e: Exception) {
        promise.reject("ROOTZD_UNAVAILABLE", "su unavailable (is root enabled?)", e)
      }
    }.start()
  }

  // -- The secure-sync client ceremony (owner orders 2026-12-22): the
  // on-phone TAP UI for rooted devices. All four ride the same module
  // binary path + the 0600 approvals socket (the holder's authority
  // gate); stdout resolves verbatim (OK/ERR — the JS parses the honest
  // reasons), rejects only on timeout / su-unavailable (the switch's
  // contract). The 10 s cap is the fast-socket cadence — these are
  // one-line round-trips, not the 45 s pair-and-restart of the switch.

  /** `rootzd clients list` — pending asks + approved clients + the
   * prompt policy (the screen parses with parseRootzdClients). */
  @ReactMethod
  fun rootzdClientsList(promise: Promise) {
    Thread {
      try {
        val out = runSu("/data/adb/modules/rootzd/rootzd clients list", 10_000L)
        if (out.timedOut) {
          promise.reject("ROOTZD_TIMEOUT", "no answer within 10 s (is the rootzd daemon running?)")
        } else if (out.stdout.isNotBlank()) {
          promise.resolve(out.stdout)
        } else {
          promise.reject("ROOTZD_UNAVAILABLE", "rootzd is not available (is root enabled and the rootzd module installed?)")
        }
      } catch (e: Exception) {
        promise.reject("ROOTZD_UNAVAILABLE", "su unavailable (is root enabled?)", e)
      }
    }.start()
  }

  /** `rootzd clients approve|deny <id>` — the holder's decision, one tap.
   * The id is charset-gated (validClientId) — the injection boundary. */
  @ReactMethod
  fun rootzdClientsDecide(id: String, approve: Boolean, promise: Promise) {
    if (!validClientId(id)) {
      promise.reject("BAD_CLIENT_ID", "the client id must be 1-64 hex characters")
      return
    }
    Thread {
      try {
        val verb = if (approve) "approve" else "deny"
        val out = runSu("/data/adb/modules/rootzd/rootzd clients $verb $id", 10_000L)
        if (out.timedOut) {
          promise.reject("ROOTZD_TIMEOUT", "no answer within 10 s (is the rootzd daemon running?)")
        } else if (out.stdout.isNotBlank()) {
          promise.resolve(out.stdout)
        } else {
          promise.reject("ROOTZD_UNAVAILABLE", "rootzd is not available (is root enabled and the rootzd module installed?)")
        }
      } catch (e: Exception) {
        promise.reject("ROOTZD_UNAVAILABLE", "su unavailable (is root enabled?)", e)
      }
    }.start()
  }

  /** `rootzd clients forget` — the one-tap mass revoke (every known
   * client forgotten, every pending denied — all of them re-ask). */
  @ReactMethod
  fun rootzdClientsForget(promise: Promise) {
    Thread {
      try {
        val out = runSu("/data/adb/modules/rootzd/rootzd clients forget", 10_000L)
        if (out.timedOut) {
          promise.reject("ROOTZD_TIMEOUT", "no answer within 10 s (is the rootzd daemon running?)")
        } else if (out.stdout.isNotBlank()) {
          promise.resolve(out.stdout)
        } else {
          promise.reject("ROOTZD_UNAVAILABLE", "rootzd is not available (is root enabled and the rootzd module installed?)")
        }
      } catch (e: Exception) {
        promise.reject("ROOTZD_UNAVAILABLE", "su unavailable (is root enabled?)", e)
      }
    }.start()
  }

  /**
   * Start the on-device llama-server (the mobile /harness start button,
   * rooted devices; rootzd parity: harness.rs ensure_llama_running — the
   * model is NOT loaded at boot, the first model request starts it and
   * it stays resident). Spawns the same nohup taskset ff command via
   * `su -c`; the JS polls /health until the model answers. Rejects when
   * su is unavailable (non-rooted phone) — the screen then shows the
   * honest Rootz-app wireless-ADB path.
   */
  @ReactMethod
  fun startLlamaServer(promise: Promise) {
    Thread {
      try {
        val out = runSu(
          "nohup taskset ff $LLAMA_BIN -m $LLAMA_MODEL -t 8 -c 4096 --host 127.0.0.1 --port 8399 >$LLAMA_LOG 2>&1 </dev/null &",
          10_000L,
        )
        if (out.timedOut) {
          promise.reject("LLAMA_START", "su timed out")
        } else if (out.exit != 0) {
          promise.reject("LLAMA_START", "su denied (exit ${out.exit})")
        } else {
          promise.resolve("OK")
        }
      } catch (e: Exception) {
        promise.reject("LLAMA_START", "su unavailable (is root enabled?)", e)
      }
    }.start()
  }

  /**
   * Non-rooted llama-server start path: ask the Rootz app
   * (com.rootmyandroid.rootz) to spawn the on-device model server over
   * its wireless-ADB lane (StartLlamaReceiver, explicit broadcast).
   * Resolves "SENT" when the Rootz app is installed; rejects otherwise
   * so the screen shows the honest note.
   */
  @ReactMethod
  fun requestRootzStartLlama(promise: Promise) {
    try {
      val pkg = "com.rootmyandroid.rootz"
      val installed = try {
        reactApplicationContext.packageManager.getPackageInfo(pkg, 0)
        true
      } catch (_: Exception) {
        false
      }
      if (!installed) {
        promise.reject("ROOTZ_NOT_INSTALLED", "Rootz app is not installed")
        return
      }
      reactApplicationContext.sendBroadcast(Intent("com.rootmyandroid.rootz.START_LLAMA").setPackage(pkg))
      promise.resolve("SENT")
    } catch (e: Exception) {
      promise.reject("ROOTZ_START_FAILED", e.message, e)
    }
  }

  /** `rootzd clients mode new|every` — the per-device prompt policy
   * (owner ruling 2026-12-22): default = only NEW clients prompt;
   * EVERY-CONNECT = even known clients re-ask on every connect. */
  @ReactMethod
  fun rootzdClientsSetPromptMode(every: Boolean, promise: Promise) {
    Thread {
      try {
        val mode = if (every) "every" else "new"
        val out = runSu("/data/adb/modules/rootzd/rootzd clients mode $mode", 10_000L)
        if (out.timedOut) {
          promise.reject("ROOTZD_TIMEOUT", "no answer within 10 s (is the rootzd daemon running?)")
        } else if (out.stdout.isNotBlank()) {
          promise.resolve(out.stdout)
        } else {
          promise.reject("ROOTZD_UNAVAILABLE", "rootzd is not available (is root enabled and the rootzd module installed?)")
        }
      } catch (e: Exception) {
        promise.reject("ROOTZD_UNAVAILABLE", "su unavailable (is root enabled?)", e)
      }
    }.start()
  }

  /**
   * The agent's guarded shell (owner order 2027-01-01: "if you want to
   * know disk size, you can run `bash`"): runs ONE command line via
   * `su -c` with a 15 s cap and returns stdout+stderr merged. The JS
   * side classifies the line through the CommandGuard mirror
   * (command-guard.ts) BEFORE calling — only SAFE lines, or the lines
   * the holder approved in the ConfirmSheet, reach here. This method
   * itself is a dumb executor: it never parses or rewrites the line.
   */
  @ReactMethod
  fun runShell(cmd: String, promise: Promise) {
    if (cmd.isBlank() || cmd.length > 4000) {
      promise.reject("SHELL_INVALID", "command must be 1-4000 chars")
      return
    }
    Thread {
      try {
        val out = runSu("$cmd 2>&1", 15_000L)
        if (out.timedOut) {
          promise.reject("SHELL_TIMEOUT", "command timed out after 15 s")
        } else {
          promise.resolve(out.stdout)
        }
      } catch (e: Exception) {
        promise.reject("SHELL_UNAVAILABLE", "su unavailable (is root enabled?)", e)
      }
    }.start()
  }
}
