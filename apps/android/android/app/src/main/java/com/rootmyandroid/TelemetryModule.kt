// apps/android/android/app/src/main/java/com/rootmyandroid/TelemetryModule.kt
// GlitchTip crash reporting — posture A (owner rulings 2026-12-15,
// HANDOFF-2026-12-15-glitchtip-tracking.md): consent-first, at the
// time of 1st crash, on EVERY flavor and store. The Sentry SDK is NOT
// initialized before consent — nothing can leak what never inits (the
// stronger guarantee; beforeSend scrubbing rides on top). The consent
// flag lives in the same SharedPreferences store as the account number
// (rooted_audit) so the startup auto-init below survives restarts.
package com.rootmyandroid

import android.content.Context
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import io.sentry.SentryOptions
import io.sentry.android.core.SentryAndroid

class TelemetryModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName() = "TelemetryModule"

  companion object {
    private const val PREFS_NAME = "rooted_audit"

    // The consent key in the rooted_audit store. '1' = the user ticked
    // "Send anonymous crash reports" (consent sheet or Settings toggle);
    // '0'/absent = OFF (the default on every flavor).
    const val PREF_CRASH_CONSENT = "telemetry_crash"

    // GlitchTip project DSN — PUBLIC-BY-DESIGN, submit-only (GlitchTip
    // integration plan fact F4; the admin center ships its DSN the same
    // way): an identifier receivers accept events from, never a
    // credential. It MUST be a source constant: F-Droid's buildserver
    // builds the fdroid flavor from public source with no access to our
    // CI secrets, so a CI-only value would break the byte-compare
    // (monorepo review 2026-12-15). EMPTY until ops mints the app
    // project in the existing "Root My Android" GlitchTip org — with
    // an empty DSN every init below is a NO-OP: nothing initializes,
    // nothing ever leaves the device, consent or not.
    const val GLITCHTIP_DSN = ""

    /** Startup auto-init: MainApplication.onCreate calls this so crash
     * capture is armed as early as possible — but ONLY when the user
     * already consented (previous session). */
    fun initIfConsented(context: Context) {
      val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      if (prefs.getString(PREF_CRASH_CONSENT, "0") != "1") return
      initCrashReporting(context)
    }

    /** The single init path: consent sheet grant, Settings toggle, and
     * the startup auto-init all land here. Inert while the DSN is
     * empty (see above). */
    fun initCrashReporting(context: Context) {
      if (GLITCHTIP_DSN.isEmpty()) return
      SentryAndroid.init(context) { options: SentryOptions ->
        options.dsn = GLITCHTIP_DSN
        // Release/environment tags ride the APK's own version + flavor
        // (fdroid|appstore) — no per-user anything.
        options.release = "com.rootmyandroid@" + BuildConfig.VERSION_NAME
        options.environment = BuildConfig.FLAVOR
        // PII floor (posture A): crash-debugging context only, never
        // user identity. sendDefaultPii keeps IPs/user data out of the
        // envelope; beforeSend drops any user record as belt-and-braces.
        options.isSendDefaultPii = false
        options.beforeSend =
          SentryOptions.BeforeSendCallback { event, _ ->
            event.user = null
            event
          }
      }
    }
  }

  /** JS calls this when the user ticks crash reports ON (consent sheet
   * "Enable" or the Settings toggle): persist the consent, then arm
   * the SDK immediately — later hard crashes are captured, and the
   * startup auto-init covers every session after this one. */
  @ReactMethod
  fun enableCrashReporting(promise: Promise) {
    try {
      val prefs = reactApplicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      prefs.edit().putString(PREF_CRASH_CONSENT, "1").apply()
      initCrashReporting(reactApplicationContext)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("TELEMETRY_ERROR", e.message, e)
    }
  }

  /** OFF (Settings toggle): persist the revocation and shut the SDK
   * down for this process; from the next startup the auto-init stays
   * off. A revocation is honored immediately — no further events. */
  @ReactMethod
  fun disableCrashReporting(promise: Promise) {
    try {
      val prefs = reactApplicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      prefs.edit().putString(PREF_CRASH_CONSENT, "0").apply()
      if (GLITCHTIP_DSN.isNotEmpty()) {
        io.sentry.Sentry.close()
      }
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("TELEMETRY_ERROR", e.message, e)
    }
  }
}
