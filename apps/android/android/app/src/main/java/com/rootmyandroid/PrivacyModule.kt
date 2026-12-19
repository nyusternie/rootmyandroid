package com.rootmyandroid

/**
 * Privacy Lockdown — the app-side native module (owner rulings
 * 2026-12-18; design brief
 * docs/HANDOFF-2026-12-18-lock-state-privacy-toggles.md). The lock/
 * unlock automation and the manual toggles both drive rootzd's
 * dedicated privacy ops over `su -c` — the holder's tap (or the
 * receiver's automation) IS the confirmation, comp.rs posture 1:1;
 * the raw svc/cmd/settings verbs stay CAUTION-gated on the relay
 * lane, and so does the `rootzd privacy set` wrapper itself
 * (CommandGuard.kt / guard.rs / agent-demo.mjs).
 *
 * Tier reality, measured on redfin (Pixel 5, Android 14) 2026-12-18:
 * the app uid cannot toggle radios; the ROOT tier (this module, via
 * rootzd) is the local writer. On non-rooted phones the same toggles
 * ride the relay lane at the SHELL tier through the Rootz daemon's
 * wireless-ADB loopback — remote-operated, CAUTION-approved by the
 * device holder; the UI states this honestly.
 *
 * The profile (which toggles participate in lock/unlock automation)
 * and the last-run log live in SharedPreferences ("privacy_lockdown")
 * — the JS side owns the JSON shape via the pure-logic module
 * (apps/android/privacy.ts, fixture-tested); Kotlin treats the
 * profile as opaque EXCEPT for the receiver's id whitelist + the
 * camera/mic boundary below.
 *
 * BOUNDARY (owner ruling 2026-12-18): camera/mic privacy is a MANUAL
 * STANDING toggle — a SILENT NO-OP while the keyguard is up (measured
 * at OFF_LOCKED and ON_LOCKED, rc=0, nothing written) — so the
 * receiver NEVER writes camera/mic; enforced here in idsForMode as
 * defense in depth, not just in the JS profile editor.
 */
import android.content.Context
import android.content.SharedPreferences
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.module.annotations.ReactModule

/** Toggle ids — mirrors rootzd privacy.rs TOGGLES and privacy.ts PRIVACY_TOGGLES. */
private val TOGGLE_IDS = arrayOf(
  "wifi", "bluetooth", "nfc", "data", "location", "airplane", "saver", "camera", "mic"
)

/** The automation set: camera/mic excluded (manual standing toggles only). */
private val AUTOMATION_IDS = TOGGLE_IDS.filter { it != "camera" && it != "mic" }

@ReactModule(name = PrivacyModule.NAME)
class PrivacyModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = NAME

  companion object {
    const val NAME = "PrivacyModule"
    private const val PREFS = "privacy_lockdown"
    private const val KEY_PROFILE = "profile"
    private const val KEY_LAST_RUN = "last_run"

    /** The module path comment + transport are AppsModule.suRootzd's,
     * 1:1 (the bare name fails through su — measured on redfin
     * 2026-11-28). Shared with the receiver. Returns (ok, output). */
    fun suRootzdStatic(args: String, timeoutMs: Long = 10_000): Pair<Boolean, String> {
      return try {
        val process =
          Runtime.getRuntime()
            .exec(arrayOf("su", "-c", "/data/adb/modules/rootzd/rootzd $args"))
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
        Pair(!timedOut[0] && process.exitValue() == 0, stdout.trim())
      } catch (e: Exception) {
        Pair(false, e.message ?: "su exec failed")
      }
    }

    fun prefs(context: Context): SharedPreferences =
      context.getSharedPreferences(PREFS, Context.MODE_PRIVATE)

    /** The automation ids for one mode out of the stored profile JSON —
     * whitelist-validated, camera/mic always dropped (the ruling),
     * order-stable. Lock mode runs `set <id> off` (saver on); unlock
     * the inverse. Returns (ids, overrideRelayCut). */
    fun idsForMode(context: Context): Pair<List<String>, Boolean> {
      val raw = prefs(context).getString(KEY_PROFILE, null) ?: return Pair(emptyList(), false)
      return try {
        val obj = org.json.JSONObject(raw)
        val arr = obj.optJSONArray("ids") ?: return Pair(emptyList(), false)
        val ids = ArrayList<String>()
        for (i in 0 until arr.length()) {
          val id = arr.optString(i, "")
          if (AUTOMATION_IDS.contains(id) && !ids.contains(id)) ids.add(id)
        }
        Pair(ids, obj.optBoolean("override", false))
      } catch (_: Exception) {
        Pair(emptyList(), false)
      }
    }

    fun recordRun(context: Context, mode: String, applied: List<String>, failed: List<String>) {
      val obj = org.json.JSONObject()
      obj.put("time", System.currentTimeMillis())
      obj.put("mode", mode)
      obj.put("applied", org.json.JSONArray(applied))
      obj.put("failed", org.json.JSONArray(failed))
      prefs(context).edit().putString(KEY_LAST_RUN, obj.toString()).apply()
    }
  }

  /** All toggle states as rootzd's one-line JSON (missing reads are
   * null in the payload — never guessed). */
  @ReactMethod
  fun status(promise: Promise) {
    Thread {
      val (ok, out) = suRootzdStatic("privacy status")
      if (ok) promise.resolve(out) else promise.reject("privacy_status", out)
    }.start()
  }

  /** Manual toggle write. The id is whitelisted here as well — the
   * su-injection defense (no caller string ever reaches the shell
   * unvalidated). */
  @ReactMethod
  fun set(toggle: String, on: Boolean, promise: Promise) {
    if (!TOGGLE_IDS.contains(toggle)) {
      promise.reject("privacy_set", "unknown toggle")
      return
    }
    Thread {
      val target = if (on) "on" else "off"
      val (ok, out) = suRootzdStatic("privacy set $toggle $target")
      if (ok) promise.resolve(out) else promise.reject("privacy_set", out)
    }.start()
  }

  @ReactMethod
  fun getProfile(promise: Promise) {
    promise.resolve(prefs(reactApplicationContext).getString(KEY_PROFILE, null))
  }

  /** The profile is validated by the JS pure logic before it ever gets
   * here; Kotlin only guards size + shape (opaque passthrough). */
  @ReactMethod
  fun setProfile(json: String, promise: Promise) {
    if (json.length > 4096 || !json.trimStart().startsWith("{")) {
      promise.reject("privacy_profile", "invalid profile shape")
      return
    }
    prefs(reactApplicationContext).edit().putString(KEY_PROFILE, json).apply()
    promise.resolve(true)
  }

  @ReactMethod
  fun getLastRun(promise: Promise) {
    promise.resolve(prefs(reactApplicationContext).getString(KEY_LAST_RUN, null))
  }
}
