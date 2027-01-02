// apps/android/android/app/src/main/java/com/rootmyandroid/PairingNotifier.kt
package com.rootmyandroid

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import androidx.core.app.NotificationCompat
import androidx.core.app.RemoteInput

/**
 * Notification-based same-device wireless-ADB pairing (ported from the
 * Rootz app's proven pattern, owner order 2027-01-01: the local agent's
 * setup must work BEFORE users root).
 *
 * Why a notification: opening the Settings wireless-debugging pairing
 * dialog starts a server that lives ~10 seconds AND dies the instant the
 * Settings activity loses the foreground (measured on blueline
 * 2026-11-09). Launching our activity to collect the code therefore
 * always kills the very server we need. An inline-reply notification
 * lets the user type the code from the shade while Settings stays in
 * front — the pattern Shizuku uses for the same problem.
 */
internal object PairingNotifier {

    const val CHANNEL_ID = "adb_pairing"
    const val KEY_PAIR_CODE = "pair_code"
    const val REQUEST_CODE = 43
    const val PROMPT_ID = 4210
    const val RESULT_ID = 4211

    private fun manager(context: Context): NotificationManager {
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        nm.createNotificationChannel(
            NotificationChannel(CHANNEL_ID, "Wireless ADB pairing", NotificationManager.IMPORTANCE_HIGH)
        )
        return nm
    }

    /** Posts (or refreshes) the notification carrying the inline code-entry field. */
    fun postPairingPrompt(context: Context, hint: String? = null) {
        val remoteInput = RemoteInput.Builder(KEY_PAIR_CODE)
            .setLabel("6-digit pairing code")
            .build()
        val replyIntent = PendingIntent.getBroadcast(
            context,
            REQUEST_CODE,
            Intent(context, PairingReplyReceiver::class.java),
            PendingIntent.FLAG_MUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
        )
        val action = NotificationCompat.Action.Builder(0, "Pair", replyIntent)
            .addRemoteInput(remoteInput)
            .build()
        val text = hint
            ?: "Open Settings → Wireless debugging → “Pair device with pairing code”, then type the 6-digit code here — within ~10 s, without leaving Settings."
        val notification: Notification = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.stat_sys_download)
            .setContentTitle("Root My Android wireless pairing")
            .setContentText(text)
            .setStyle(NotificationCompat.BigTextStyle().bigText(text))
            .addAction(action)
            .setOngoing(true)
            .build()
        manager(context).notify(PROMPT_ID, notification)
    }

    fun postResult(context: Context, success: Boolean, message: String) {
        manager(context).cancel(PROMPT_ID)
        val notification = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(
                if (success) android.R.drawable.stat_sys_download_done
                else android.R.drawable.stat_notify_error
            )
            .setContentTitle(if (success) "Root My Android: paired" else "Root My Android: pairing failed")
            .setContentText(message)
            .setStyle(NotificationCompat.BigTextStyle().bigText(message))
            .setAutoCancel(true)
            .build()
        manager(context).notify(RESULT_ID, notification)
    }
}
