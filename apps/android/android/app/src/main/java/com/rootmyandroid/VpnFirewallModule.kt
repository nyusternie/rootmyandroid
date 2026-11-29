package com.rootmyandroid

import android.content.Context
import android.content.Intent
import android.os.Build
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.ReadableArray
import org.json.JSONArray
import org.json.JSONObject

/**
 * src/.../VpnFirewallModule.kt — RN bridge for the NON-ROOT firewall tier
 * (BlockedTrafficVpnService). Four calls, all string/boolean contracts
 * parsed by the fixture-tested pure functions in apps.ts:
 *
 *   setBlocked(["pkg", …]) → persist (app-private SharedPreferences, same
 *     store as AuditModule — no new dependency, F-Droid purity) + start
 *     the VPN foreground service when the list is non-empty / stop it
 *     when empty. The family (FAMILY_PACKAGES mirror) is filtered out
 *     HERE as well as in the service — defense in depth.
 *   getBlocked() → '{"blocked": ["pkg", …]}' JSON string.
 *   isRunning() → boolean (the drain loop is live).
 *   stats() → '{"running": b, "blocked_count": n, "dropped_packets": n,
 *              "dropped_bytes": n, "error": s|null}'.
 *
 * The first establish pops the system VPN consent dialog — the HOLDER's
 * tap is this tier's consent (owner order 2026-11-28: non-root tier =
 * VpnService, owner-ruled).
 */
class VpnFirewallModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "VpnFirewallModule"

  private val prefs by lazy {
    reactApplicationContext.getSharedPreferences(
      BlockedTrafficVpnService.PREFS_NAME, Context.MODE_PRIVATE,
    )
  }

  @ReactMethod
  fun setBlocked(packages: ReadableArray, promise: Promise) {
    try {
      val kept = ArrayList<String>()
      for (i in 0 until packages.size()) {
        val p = packages.getString(i) ?: continue
        // Package-name gate before persistence; family never blockable.
        if (p.matches(Regex("^[A-Za-z0-9_]+(\\.[A-Za-z0-9_]+)*$")) &&
          p !in FAMILY_SET
        ) {
          if (!kept.contains(p)) kept.add(p)
        }
      }
      val arr = JSONArray()
      kept.forEach { arr.put(it) }
      prefs.edit()
        .putString(BlockedTrafficVpnService.KEY_BLOCKED, arr.toString())
        .apply()
      if (kept.isEmpty()) {
        reactApplicationContext.stopService(
          Intent(reactApplicationContext, BlockedTrafficVpnService::class.java),
        )
        promise.resolve("stopped")
      } else {
        // Android 10+ NEVER auto-shows the VPN consent dialog from
        // establish() — the app MUST run VpnService.prepare() first and
        // launch the returned intent (the holder's tap). Until that grant
        // exists, establish() returns null and the service stops itself.
        // "consent" tells the UI to wait for the grant and re-invoke.
        val prep = android.net.VpnService.prepare(reactApplicationContext)
        if (prep != null) {
          prep.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
          reactApplicationContext.startActivity(prep)
          promise.resolve("consent")
        } else {
          val intent = Intent(reactApplicationContext, BlockedTrafficVpnService::class.java)
          if (Build.VERSION.SDK_INT >= 26) {
            reactApplicationContext.startForegroundService(intent)
          } else {
            reactApplicationContext.startService(intent)
          }
          promise.resolve("started")
        }
      }
    } catch (e: Exception) {
      promise.reject("VPN_FW_ERROR", e.message, e)
    }
  }

  @ReactMethod
  fun getBlocked(promise: Promise) {
    try {
      val list = BlockedTrafficVpnService.blockedPackages(reactApplicationContext)
      val arr = JSONArray()
      list.forEach { arr.put(it) }
      promise.resolve("{\"blocked\":$arr}")
    } catch (e: Exception) {
      promise.reject("VPN_FW_ERROR", e.message, e)
    }
  }

  @ReactMethod
  fun isRunning(promise: Promise) {
    promise.resolve(BlockedTrafficVpnService.running)
  }

  /**
   * Consent status WITHOUT launching anything: prepare() alone has no
   * side effects — the dialog only comes from startActivity(prep).
   * "granted" | "needed" (owner bug report 2026-11-29: the old retry
   * loop re-invoked setBlocked every 2 s, which RE-LAUNCHED the system
   * dialog every 2 s — the stacked dialogs overwrote the holder's OK
   * with a fresh rejection. The UI now launches the dialog exactly
   * once and POLLS this method quietly until the grant lands).
   */
  @ReactMethod
  fun vpnConsentStatus(promise: Promise) {
    val prep = android.net.VpnService.prepare(reactApplicationContext)
    promise.resolve(if (prep == null) "granted" else "needed")
  }

  @ReactMethod
  fun stats(promise: Promise) {
    val svc = BlockedTrafficVpnService
    val error = if (svc.lastError == null) JSONObject.NULL else svc.lastError
    promise.resolve(
      "{\"running\":${svc.running},\"blocked_count\":${svc.blockedCount}," +
        "\"dropped_packets\":${svc.droppedPackets},\"dropped_bytes\":${svc.droppedBytes}," +
        "\"error\":$error}",
    )
  }

  companion object {
    // Mirrors FAMILY_PACKAGES (apps.ts) / NEVER_BLOCK_PKGS (rootzd) — 1:1.
    private val FAMILY_SET = setOf(
      "com.rootmyandroid",
      "com.rootmyandroid.preview",
      "com.rootmyandroid.guardian_angel",
      "com.rootmyandroid.rootz",
    )
  }
}
