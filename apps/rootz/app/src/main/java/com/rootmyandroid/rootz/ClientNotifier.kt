/*
 * apps/rootz/app/src/main/java/com/rootmyandroid/rootz/ClientNotifier.kt
 * Secure-sync CLIENT approval ceremony (owner orders 2026-12-22: "most
 * important to me is that BOTH Rootz AND Guardian Angel PROMPT the user
 * ON-DEVICE to APPROVE A NEW client/sync — this will GUARANTEE USER
 * TRUST").
 *
 * The relay node verified the client's Ed25519 key handshake and is now
 * holding the bridge PENDING; the DEVICE HOLDER decides by tapping the
 * notification actions. Approvals live ON THE DEVICE (the daemon-local
 * known-clients store) — never server state; the node records nothing.
 *
 * Mirrors ApprovalNotifier (the gated-command card, owner order
 * 2026-11-28): one channel, stable per-client notification id (re-posts
 * replace, cancel removes), no "always/once" distinction — approving a
 * client IS the standing grant; "Forget sync clients" revokes all.
 */

package com.rootmyandroid.rootz

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import androidx.core.app.NotificationCompat

object ClientNotifier {
    const val CHANNEL_ID = "client_approvals"
    const val EXTRA_ID = "client_approval_id"
    const val EXTRA_APPROVED = "client_approval_approved"

    private fun manager(context: Context): NotificationManager {
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        nm.createNotificationChannel(
            NotificationChannel(CHANNEL_ID, "Sync client approvals", NotificationManager.IMPORTANCE_HIGH)
        )
        return nm
    }

    /** Stable per-client id so re-posts replace and cancel removes. */
    private fun notifId(clientId: String): Int = clientId.hashCode()

    fun post(context: Context, clientId: String, name: String, type: String, fingerprint: String) {
        val builder = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.drawable.rootz_notif)
            .setContentTitle("Rootz: a new client wants to sync")
            .setContentText("$name ($type) — key $fingerprint…")
            .setStyle(
                NotificationCompat.BigTextStyle().bigText(
                    "$name ($type) — key $fingerprint…\nApprove to let it connect; Deny keeps it out " +
                        "(60 s to decide, or it fails closed)."
                )
            )
            .setOngoing(true)
            .setOnlyAlertOnce(true)
        for (approved in listOf(true, false)) {
            val intent = Intent(context, ClientApprovalReceiver::class.java)
                .putExtra(EXTRA_ID, clientId)
                .putExtra(EXTRA_APPROVED, approved)
            val pi = PendingIntent.getBroadcast(
                context,
                (clientId + approved).hashCode(),
                intent,
                PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
            )
            val label = if (approved) "Approve" else "Deny"
            builder.addAction(NotificationCompat.Action.Builder(0, label, pi).build())
        }
        manager(context).notify(notifId(clientId), builder.build())
    }

    fun cancel(context: Context, clientId: String) {
        manager(context).cancel(notifId(clientId))
    }
}
