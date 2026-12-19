package com.rootmyandroid

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter

/**
 * Privacy Lockdown — the lock/unlock automation trigger (owner
 * rulings 2026-12-18; design brief
 * docs/HANDOFF-2026-12-18-lock-state-privacy-toggles.md §3). Registered
 * at MainApplication.onCreate for ACTION_SCREEN_OFF (apply the lock
 * profile) and ACTION_USER_PRESENT (apply the unlock profile).
 * Runtime registration is REQUIRED for these protected system
 * broadcasts (no manifest form exists) — and it rides the app process,
 * which the manifest-registered BootCompletedReceiver (the VPN boot
 * lane) already starts at boot, so the automation survives reboots
 * without any new manifest entry.
 *
 * Every toggle it writes goes through rootzd's dedicated privacy op
 * over su (PrivacyModule.suRootzdStatic) — measured on redfin
 * (Android 14) 2026-12-18: all AUTOMATION ids work while LOCKED
 * (wifi/bt/nfc/data/location/airplane + the saver settings write).
 * camera/mic are NEVER written here (ruling: MANUAL STANDING
 * toggles — a silent no-op while the keyguard is up anyway) and the
 * whitelist in PrivacyModule.idsForMode enforces that in depth.
 *
 * v1 semantics (stated in the UI copy): lock turns each selected
 * toggle OFF (saver ON); unlock turns them back ON (saver OFF). The
 * receiver NEVER crashes the process: every path is guarded and the
 * outcome is recorded in the last_run prefs row the screen renders.
 */
class PrivacyLockdownReceiver : BroadcastReceiver() {

  override fun onReceive(context: Context, intent: Intent) {
    val action = intent.action ?: return
    val mode = when (action) {
      Intent.ACTION_SCREEN_OFF -> "lock"
      Intent.ACTION_USER_PRESENT -> "unlock"
      else -> return
    }
    // Hand to a worker thread — receivers must not block, and the su
    // execs each carry a watchdog anyway.
    Thread {
      try {
        val (ids, _) = PrivacyModule.idsForMode(context)
        if (ids.isEmpty()) return@Thread
        val applied = ArrayList<String>()
        val failed = ArrayList<String>()
        for (id in ids) {
          // lock: radios off, saver on; unlock: radios on, saver off.
          val on = if (mode == "unlock") id != "saver" else id == "saver"
          val target = if (on) "on" else "off"
          val (ok, out) = PrivacyModule.suRootzdStatic("privacy set $id $target")
          if (ok) applied.add("$id $target") else failed.add("$id ($out)")
        }
        PrivacyModule.recordRun(context, mode, applied, failed)
      } catch (_: Exception) {
        // Never crash the app from the automation path.
      }
    }.start()
  }

  companion object {
    /** Register at app start (MainApplication.onCreate). */
    fun register(context: Context) {
      val filter = IntentFilter().apply {
        addAction(Intent.ACTION_SCREEN_OFF)
        addAction(Intent.ACTION_USER_PRESENT)
      }
      try {
        context.registerReceiver(PrivacyLockdownReceiver(), filter)
      } catch (_: Exception) {
        // Registration must never take the process down.
      }
    }
  }
}
