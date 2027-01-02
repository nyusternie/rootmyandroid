// apps/android/android/app/src/main/java/com/rootmyandroid/AdbWifiModule.kt
package com.rootmyandroid

import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

/**
 * Wireless-ADB bridge (owner order 2027-01-01: the local agent's setup
 * must work BEFORE users root — no su). Wraps the ported Rootz-app ADB
 * stack (AdbWifiDiscovery + PairingSession + AdbConnection) so the JS
 * side can:
 *   - discover the on-device `_adb-tls-pairing._tcp` / `_adb-tls-connect._tcp`
 *     services (mDNS),
 *   - pair with the 6-digit code the user reads off Android's Wireless
 *     debugging dialog (SPAKE2 over TLS 1.3),
 *   - open an ADB shell stream as the shell user (uid 2000) and run
 *     commands / push files (sync protocol).
 *
 * The ADB identity key is the main app's own (AdbKeyStore, prefs
 * "rma_adb") — separate from the Rootz app's key, so pairing the main
 * app never invalidates the Rootz app's enrollment.
 */
class AdbWifiModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  private val discovery: AdbWifiDiscovery by lazy { AdbWifi.get(reactApplicationContext) }

  override fun getName(): String = "AdbWifiModule"

  /** Current state: whether a pairing was recorded, the discovered
   *  endpoints ("host:port" or null). */
  @ReactMethod
  fun getStatus(promise: Promise) {
    try {
      val prefs = reactApplicationContext.getSharedPreferences("rma_adb", android.content.Context.MODE_PRIVATE)
      val paired = prefs.getBoolean("adb_paired", false) &&
        prefs.getString("adb_priv", null) != null
      val pairing = discovery.pairingEndpoint?.let { "${it.first}:${it.second}" }
      val connect = discovery.connectEndpoint?.let { "${it.first}:${it.second}" }
      promise.resolve(
        com.facebook.react.bridge.Arguments.createMap().apply {
          putBoolean("paired", paired)
          putString("pairingEndpoint", pairing)
          putString("connectEndpoint", connect)
        },
      )
    } catch (e: Exception) {
      promise.reject("ADB_STATUS", e.message, e)
    }
  }

  @ReactMethod
  fun startDiscovery(promise: Promise) {
    try {
      discovery.start()
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("ADB_DISCOVERY", e.message, e)
    }
  }

  @ReactMethod
  fun refreshDiscovery(promise: Promise) {
    try {
      discovery.restartWithFreshBudget()
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("ADB_DISCOVERY", e.message, e)
    }
  }

  @ReactMethod
  fun getEndpoints(promise: Promise) {
    try {
      val pairing = discovery.pairingEndpoint?.let { "${it.first}:${it.second}" }
      val connect = discovery.connectEndpoint?.let { "${it.first}:${it.second}" }
      promise.resolve(
        com.facebook.react.bridge.Arguments.createMap().apply {
          putString("pairingEndpoint", pairing)
          putString("connectEndpoint", connect)
        },
      )
    } catch (e: Exception) {
      promise.reject("ADB_ENDPOINTS", e.message, e)
    }
  }

  /**
   * Post the pairing notification with the inline code-entry field
   * (the Shizuku pattern: the Settings pairing dialog dies the instant
   * it loses the foreground, so the user replies from the shade while
   * Settings stays in front).
   */
  @ReactMethod
  fun postPairingPrompt(promise: Promise) {
    try {
      PairingNotifier.postPairingPrompt(reactApplicationContext)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("ADB_PAIR_PROMPT", e.message, e)
    }
  }

  /**
   * Pair with the 6-digit code from Android's "Pair device with pairing
   * code" dialog. Fast path: the already-resolved pairing endpoint; a
   * dead server fails the TLS connect within ms. Fallback: refresh
   * discovery and retry once (long-running mDNS sessions silently stop
   * surfacing new services — measured on the Rootz app's pairing flow).
   */
  @ReactMethod
  fun pair(code: String, promise: Promise) {
    val clean = code.trim()
    if (clean.length != 6 || clean.any { !it.isDigit() }) {
      promise.reject("ADB_PAIR_CODE", "enter the 6-digit code shown on the device")
      return
    }
    Thread {
      try {
        val key = AdbKeyStore.get(reactApplicationContext)
        var result: PairingSession.Result? = null
        val ep0 = discovery.pairingEndpoint
        if (ep0 != null) result = attemptPair(ep0, clean, key)
        if (result == null) {
          discovery.restart()
          var ep: Pair<String, Int>? = null
          var tries = 0
          while (ep == null && tries < 50) {
            Thread.sleep(100)
            ep = discovery.pairingEndpoint
            tries += 1
          }
          if (ep != null) result = attemptPair(ep, clean, key)
        }
        if (result == null) {
          promise.reject("ADB_PAIR_FAILED", "pairing failed — check the code and retry")
        } else {
          reactApplicationContext
            .getSharedPreferences("rma_adb", android.content.Context.MODE_PRIVATE)
            .edit()
            .putBoolean("adb_paired", true)
            .apply()
          promise.resolve(
            com.facebook.react.bridge.Arguments.createMap().apply {
              putString("guid", result.deviceGuid)
            },
          )
        }
      } catch (e: Exception) {
        promise.reject("ADB_PAIR_FAILED", e.message, e)
      }
    }.start()
  }

  private fun attemptPair(ep: Pair<String, Int>, code: String, key: AdbKey): PairingSession.Result? {
    repeat(3) { i ->
      if (i > 0) Thread.sleep(400)
      try {
        return PairingSession(ep.first, ep.second, code, key).run()
      } catch (_: Exception) {
      }
    }
    return null
  }

  /** Open a fresh ADB connection to the discovered connect endpoint and
   *  return the device banner (proves the pairing is enrolled). */
  @ReactMethod
  fun connect(promise: Promise) {
    Thread {
      try {
        val ep = discovery.connectEndpoint
        if (ep == null) {
          promise.reject("ADB_NO_ENDPOINT", "no wireless-ADB connect endpoint — turn on Wireless debugging")
          return@Thread
        }
        val key = AdbKeyStore.get(reactApplicationContext)
        val conn = AdbConnection(ep.first, ep.second, key)
        val result = conn.runShell("echo connected")
        promise.resolve(result.deviceBanner)
      } catch (e: Exception) {
        promise.reject("ADB_CONNECT", e.message, e)
      }
    }.start()
  }

  /** Run one shell command over wireless ADB (shell user, uid 2000 —
   *  no root). Connects fresh per call (the ADB stream is one-shot). */
  @ReactMethod
  fun runShell(cmd: String, promise: Promise) {
    if (cmd.isBlank() || cmd.length > 4000) {
      promise.reject("ADB_SHELL_INVALID", "command must be 1-4000 chars")
      return
    }
    Thread {
      try {
        val ep = discovery.connectEndpoint
        if (ep == null) {
          promise.reject("ADB_NO_ENDPOINT", "no wireless-ADB connect endpoint — turn on Wireless debugging")
          return@Thread
        }
        val key = AdbKeyStore.get(reactApplicationContext)
        val result = AdbConnection(ep.first, ep.second, key).runShell(cmd)
        promise.resolve(result.output)
      } catch (e: Exception) {
        promise.reject("ADB_SHELL", e.message, e)
      }
    }.start()
  }

  /** Write a small text file to a device path over wireless ADB (the
   *  agent's fs_write / fs_edit lane: writes to an app-cache temp file
   *  then pushes it with the sync protocol — any size, no shell quoting). */
  @ReactMethod
  fun pushText(remotePath: String, content: String, mode: Int, promise: Promise) {
    Thread {
      try {
        val ep = discovery.connectEndpoint
        if (ep == null) {
          promise.reject("ADB_NO_ENDPOINT", "no wireless-ADB connect endpoint — turn on Wireless debugging")
          return@Thread
        }
        val tmp = java.io.File(reactApplicationContext.cacheDir, "adb-push.tmp")
        tmp.writeText(content, Charsets.UTF_8)
        val key = AdbKeyStore.get(reactApplicationContext)
        val res = AdbConnection(ep.first, ep.second, key).pushFile(remotePath, tmp, mode)
        tmp.delete()
        promise.resolve(res)
      } catch (e: Exception) {
        promise.reject("ADB_PUSH", e.message, e)
      }
    }.start()
  }

  /** Push a local file (app-accessible path) to the device via the ADB
   *  sync protocol — used to install llama-server + libs into
   *  /data/local/tmp/llama (shell-writable, executable). */
  @ReactMethod
  fun pushFile(remotePath: String, localPath: String, promise: Promise) {
    Thread {
      try {
        val ep = discovery.connectEndpoint
        if (ep == null) {
          promise.reject("ADB_NO_ENDPOINT", "no wireless-ADB connect endpoint — turn on Wireless debugging")
          return@Thread
        }
        val src = java.io.File(localPath)
        if (!src.exists()) {
          promise.reject("ADB_PUSH_MISSING", "local file not found")
          return@Thread
        }
        val key = AdbKeyStore.get(reactApplicationContext)
        val mode = if (remotePath.endsWith(".so") || remotePath.endsWith("llama-server")) 493 else 420
        val res = AdbConnection(ep.first, ep.second, key).pushFile(remotePath, src, mode)
        promise.resolve(res)
      } catch (e: Exception) {
        promise.reject("ADB_PUSH", e.message, e)
      }
    }.start()
  }
}
