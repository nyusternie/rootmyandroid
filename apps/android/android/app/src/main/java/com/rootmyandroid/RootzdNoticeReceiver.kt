package com.rootmyandroid

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build

/**
 * The tappable secure-sync client approval notification (owner report
 * 2027-01-01: "i heard the notif bells ringing, but i didn't know what i
 * was supposed to do ... clicking on the NOTIF, but NOTHING is
 * happening").
 *
 * rootzd runs as root and cannot attach a content intent to its own
 * `cmd notification post` notice (getIntentSender denied for uid 2000;
 * root posts are dropped by the notification service) — so rootzd
 * broadcasts the pending-client queue to THIS receiver and the app posts
 * the notification it can own: a content intent -> MainActivity with the
 * rootmyandroid://sync_clients deep link (App.tsx opens the Sync Clients
 * screen — the on-phone Approve/Deny surface over su).
 *
 * Broadcast contract (rootzd clients.rs notify_app):
 *   am broadcast -a com.rootmyandroid.action.ROOTZD_CLIENT_PENDING \
 *     --es id <8-hex> --es name <client_name> --es type <client_type> \
 *     --es left <secs>
 *   --ez clear true  -> cancel every posted approval notification
 *                       (the pending queue drained)
 *
 * Only THIS app's approval notifications are cancelled (tracked by id in
 * prefs) — never cancelAll() (the VPN firewall's foreground notice lives
 * in the same app).
 */
class RootzdNoticeReceiver : BroadcastReceiver() {
  override fun onReceive(context: Context, intent: Intent) {
    if (intent.action != ACTION_PENDING) return
    val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
    if (intent.getBooleanExtra("clear", false)) {
      val stored = prefs.getString(KEY_IDS, "") ?: ""
      for (part in stored.split(",")) {
        val id = part.trim().toIntOrNull() ?: continue
        nm.cancel(TAG, id)
      }
      prefs.edit().putString(KEY_IDS, "").apply()
      return
    }
    val clientId = intent.getStringExtra("id")?.trim().orEmpty()
    if (clientId.isEmpty()) return
    val name = intent.getStringExtra("name")?.trim().orEmpty().ifEmpty { "A client" }
    val kind = intent.getStringExtra("type")?.trim().orEmpty().ifEmpty { "client" }
    val left = intent.getStringExtra("left")?.trim().orEmpty().ifEmpty { "60" }
    if (Build.VERSION.SDK_INT >= 26) {
      nm.createNotificationChannel(
        NotificationChannel(CHANNEL_ID, "Sync client approvals", NotificationManager.IMPORTANCE_HIGH),
      )
    }
    val id = Math.abs(clientId.hashCode())
    val open = Intent(context, MainActivity::class.java).apply {
      action = Intent.ACTION_VIEW
      data = Uri.parse("rootmyandroid://sync_clients")
      addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP or Intent.FLAG_ACTIVITY_CLEAR_TOP)
    }
    val contentIntent = PendingIntent.getActivity(
      context,
      id,
      open,
      PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
    )
    val builder =
      if (Build.VERSION.SDK_INT >= 26) {
        Notification.Builder(context, CHANNEL_ID)
      } else {
        Notification.Builder(context).setPriority(Notification.PRIORITY_HIGH)
      }
    val notification =
      builder
        .setContentTitle("Rootz: a new sync client wants to connect")
        .setContentText("$name ($kind) wants to sync — tap to approve or deny (${left}s)")
        .setStyle(
          Notification.BigTextStyle().bigText(
            "$name ($kind) wants to sync — tap to approve or deny in Root My Android " +
              "→ Device → Sync Clients (${left}s to decide).",
          ),
        )
        .setSmallIcon(android.R.drawable.stat_notify_sync)
        .setContentIntent(contentIntent)
        .setAutoCancel(true)
        .build()
    try {
      nm.notify(TAG, id, notification)
      val ids = (prefs.getString(KEY_IDS, "") ?: "").split(",").filter { it.isNotBlank() }.toMutableList()
      if (!ids.contains(id.toString())) ids.add(id.toString())
      prefs.edit().putString(KEY_IDS, ids.joinToString(",")).apply()
    } catch (_: SecurityException) {
      // POST_NOTIFICATIONS not granted (Android 13+) — the Terminal /
      // Sync Clients screens request it; nothing to post until then.
    }
  }

  companion object {
    const val ACTION_PENDING = "com.rootmyandroid.action.ROOTZD_CLIENT_PENDING"
    private const val CHANNEL_ID = "rootzd_clients"
    private const val TAG = "rootzd-client"
    private const val PREFS_NAME = "rootzd_notice"
    private const val KEY_IDS = "ids"
  }
}
