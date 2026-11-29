package com.rootmyandroid

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/**
 * src/.../BootCompletedReceiver.kt — VPN tier boot persistence (owner
 * approval 2026-11-29, adopted from the de1984 review): the blocklist
 * survives reboot in SharedPreferences, but Android kills the VPN
 * foreground service on reboot — without this receiver the armed list
 * silently stops enforcing until the next manual app open, which is
 * exactly the "armed but not enforcing" state the panel warns about.
 *
 * The service itself re-reads the persisted list on start (see
 * BlockedTrafficVpnService: "the service READS the list itself on every
 * start"), so the receiver only has to (re)start it when a list is armed.
 * If VPN consent was never granted, establish() fails inside the service
 * and it stops itself — nothing pretends to enforce.
 *
 * exported=false on purpose: the system delivers BOOT_COMPLETED to
 * non-exported receivers fine, and nothing else may trigger this path.
 */
class BootCompletedReceiver : BroadcastReceiver() {

  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action != Intent.ACTION_BOOT_COMPLETED) return
    val prefs = context.getSharedPreferences(
      BlockedTrafficVpnService.PREFS_NAME,
      Context.MODE_PRIVATE,
    )
    val blocked = prefs.getString(BlockedTrafficVpnService.KEY_BLOCKED, null)
    if (blocked.isNullOrEmpty() || blocked == "[]") return
    val start = Intent(context, BlockedTrafficVpnService::class.java)
    // FGS start from BOOT_COMPLETED: allowed for specialUse on Android 14
    // (measured target — verification on device 2026-11-29); the FGS
    // while-in-use restriction list does not include specialUse.
    context.startForegroundService(start)
  }
}
