// apps/android/android/app/src/main/java/com/rootmyandroid/TelemetryModule.kt
// FIRST-PARTY crash reporting — owner ruling 2026-12-17: NO Sentry SDK
// ("build this without detection from their scanners"). The Sentry client
// is GONE; what ships instead is ~this file: our own reporter built on
// Android's own APIs, with no tracker-database signature anywhere (tracker
// DBs match KNOWN SDK code; first-party classes have none — and there is
// genuinely nothing to detect: no identifiers, no profiling, no tracking
// APIs, consent-gated crash stacks only).
//
// Capture (no dependencies, all platform APIs):
//   - ApplicationExitInfo (API 30+): the SYSTEM itself records every app
//     death — crash, ANR, native signal — with the stack trace, readable
//     by the app about itself. Pre-consent crashes are never touched by
//     us (the record is the system's own); once the user consents, the
//     sweep reads it — so the very crash that prompted the consent sheet
//     is the first report sent, exactly what the user asked for.
//   - DefaultUncaughtExceptionHandler (all APIs): when ARMED (consent ON),
//     catches a dying thread's stack and stores it for the next launch;
//     always delegates to the prior handler so the normal crash dialog and
//     process death are unchanged.
//
// Transport: our own API worker (rootmyandroid.com/v1/telemetry/crash —
// the api lane's route; the GlitchTip DSN lives SERVER-side there, never
// in the app). HttpURLConnection, fire-and-forget on a background thread,
// failures drop silently (the sweep retries next launch), pending files
// capped. Nothing is recorded or sent before consent; the send-time gate
// re-reads the pref so a revoked consent stops traffic instantly.
package com.rootmyandroid

import android.app.ActivityManager
import android.app.Application
import android.app.ApplicationExitInfo
import android.content.Context
import android.os.Build
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.File
import java.net.HttpURLConnection
import java.net.URL
import java.nio.charset.StandardCharsets
import org.json.JSONObject

class TelemetryModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName() = "TelemetryModule"

  companion object {
    private const val PREFS_NAME = "rooted_audit"

    // The consent key in the rooted_audit store. '1' = the user ticked
    // "Send anonymous crash reports" (consent sheet or Settings toggle);
    // '0'/absent = OFF (the default on every flavor). Same key the JS
    // side reads (telemetry.ts PREF_TELEMETRY_CRASH).
    const val PREF_CRASH_CONSENT = "telemetry_crash"

    // Where the app's crash reports go. Same domain as every other
    // first-party call; the api worker forwards to our error tracker
    // server-side, so no tracker endpoint or DSN ever ships in the app.
    private const val CRASH_ENDPOINT = "https://rootmyandroid.com/v1/telemetry/crash"

    // Local pending-report dir (app-private). Only ever written while
    // consent is ON; capped so a flaky network cannot grow it.
    private const val PENDING_DIR = "crash-pending"
    private const val PENDING_CAP = 5
    private const val LAST_SWEEP = "telemetry_crash_sweep_at"

    /** Startup arm: MainApplication.onCreate calls this. Arms ONLY when
     * the user already consented (previous session) — and even then the
     * uncaught handler is passive capture into the app-private dir. */
    fun initIfConsented(context: Context) {
      val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      if (prefs.getString(PREF_CRASH_CONSENT, "0") == "1") {
        arm(context)
      }
    }

    private var armed = false
    private var priorHandler: Thread.UncaughtExceptionHandler? = null

    private fun arm(context: Context) {
      if (armed) return
      armed = true
      // Belt-and-braces immediate capture for consented sessions: store
      // the dying thread's stack locally, then let the crash proceed
      // normally (delegate — the system dialog and process death are
      // untouched).
      priorHandler = Thread.getDefaultUncaughtExceptionHandler()
      Thread.setDefaultUncaughtExceptionHandler { thread, throwable ->
        try {
          val f = File(context.filesDir, PENDING_DIR)
          f.mkdirs()
          val report = JSONObject()
            .put("release", "com.rootmyandroid@" + BuildConfig.VERSION_NAME)
            .put("environment", BuildConfig.FLAVOR)
            .put("android_sdk", Build.VERSION.SDK_INT)
            .put("device_model", Build.MODEL)
            .put("exit_reason", "java_exception")
            .put("thread", thread.name)
            .put("trace", throwable.stackTraceToString().take(24000))
            .put("at", System.currentTimeMillis() / 1000)
          File(f, "crash-" + System.currentTimeMillis() + ".json")
            .writeText(report.toString(), StandardCharsets.UTF_8)
          prunePending(context)
        } catch (_: Exception) {
        }
        priorHandler?.uncaughtException(thread, throwable)
      }
      // Retroactive sweep + pending flush on a background thread (never
      // block startup): reads the SYSTEM's own exit records (API 30+) —
      // this is what reports the first, consent-prompting crash.
      Thread({ sweepAndSend(context) }, "rma-crash-sweep").start()
    }

    private fun disarm(context: Context) {
      if (!armed) return
      Thread.setDefaultUncaughtExceptionHandler(priorHandler)
      priorHandler = null
      armed = false
      // A revoked consent also drops anything pending — "not collect and
      // hold": nothing of ours survives the revocation.
      pendingDir(context).deleteRecursively()
    }

    private fun pendingDir(context: Context): File = File(context.filesDir, PENDING_DIR)

    private fun prunePending(context: Context) {
      val files = pendingDir(context).listFiles()?.sortedBy { it.name } ?: return
      if (files.size > PENDING_CAP) {
        files.take(files.size - PENDING_CAP).forEach { it.delete() }
      }
    }

    private fun sweepAndSend(context: Context) {
      try {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        if (prefs.getString(PREF_CRASH_CONSENT, "0") != "1") return
        // ApplicationExitInfo (API 30+): the system's own record of every
        // exit reason with traces. We read only what is newer than the
        // last sweep, only when consented.
        if (Build.VERSION.SDK_INT >= 30) {
          val am = context.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
          val lastSweep = prefs.getLong(LAST_SWEEP, 0L)
          val interesting =
            arrayOf(
              ApplicationExitInfo.REASON_CRASH,
              ApplicationExitInfo.REASON_CRASH_NATIVE,
              ApplicationExitInfo.REASON_ANR,
            )
          val f = pendingDir(context)
          f.mkdirs()
          for (info in am.getHistoricalProcessExitReasons(context.packageName, 0, 20)) {
            if (info.timestamp <= lastSweep) continue
            if (info.reason !in interesting) continue
            try {
              val trace =
                info.traceInputStream?.bufferedReader(StandardCharsets.UTF_8)?.use { it.readText() }
                  ?: ""
              val report = JSONObject()
                .put("release", "com.rootmyandroid@" + BuildConfig.VERSION_NAME)
                .put("environment", BuildConfig.FLAVOR)
                .put("android_sdk", Build.VERSION.SDK_INT)
                .put("device_model", Build.MODEL)
                .put("exit_reason", reasonName(info.reason))
                .put("trace", trace.take(24000))
                .put("at", info.timestamp / 1000)
              File(f, "exit-" + info.timestamp + ".json")
                .writeText(report.toString(), StandardCharsets.UTF_8)
            } catch (_: Exception) {
            }
          }
          prefs.edit().putLong(LAST_SWEEP, System.currentTimeMillis()).apply()
        }
        prunePending(context)
        flushPending(context)
      } catch (_: Exception) {
      }
    }

    private fun reasonName(reason: Int): String =
      when (reason) {
        ApplicationExitInfo.REASON_CRASH -> "java_crash"
        ApplicationExitInfo.REASON_CRASH_NATIVE -> "native_crash"
        ApplicationExitInfo.REASON_ANR -> "anr"
        else -> "exit_" + reason
      }

    /** Fire-and-forget POST of every pending report. Failures keep the
     * file for the next sweep; success deletes it. Never blocks callers
     * (invoked on the sweep thread / after writes). */
    private fun flushPending(context: Context) {
      val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      val files = pendingDir(context).listFiles() ?: return
      for (file in files) {
        try {
          if (prefs.getString(PREF_CRASH_CONSENT, "0") != "1") return
          val conn = URL(CRASH_ENDPOINT).openConnection() as HttpURLConnection
          conn.requestMethod = "POST"
          conn.connectTimeout = 10000
          conn.readTimeout = 10000
          conn.doOutput = true
          conn.setRequestProperty("content-type", "application/json")
          conn.outputStream.use { it.write(file.readText(StandardCharsets.UTF_8).toByteArray()) }
          val code = conn.responseCode
          conn.disconnect()
          if (code in 200..299) file.delete() // sent; never send twice
        } catch (_: Exception) {
        }
      }
    }
  }

  /** JS calls this when the user ticks crash reports ON (consent sheet
   * "Enable" or the Settings toggle): persist the consent, then arm —
   * the startup path covers every session after this one. */
  @ReactMethod
  fun enableCrashReporting(promise: Promise) {
    try {
      val prefs =
        reactApplicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      prefs.edit().putString(PREF_CRASH_CONSENT, "1").apply()
      arm(reactApplicationContext)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("TELEMETRY_ERROR", e.message, e)
    }
  }

  /** OFF (Settings toggle): persist the revocation, disarm, and drop
  * everything pending — honored immediately, nothing survives. */
  @ReactMethod
  fun disableCrashReporting(promise: Promise) {
    try {
      val prefs =
        reactApplicationContext.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
      prefs.edit().putString(PREF_CRASH_CONSENT, "0").apply()
      disarm(reactApplicationContext)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("TELEMETRY_ERROR", e.message, e)
    }
  }
}
