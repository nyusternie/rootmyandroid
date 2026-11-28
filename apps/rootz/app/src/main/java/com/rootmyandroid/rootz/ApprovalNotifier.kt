/*
 * apps/rootz/app/src/main/java/com/rootmyandroid/rootz/ApprovalNotifier.kt
 * Interactive device-holder approval for gated relay-lane commands
 * (owner order 2026-11-28). The remote operator's gated line is held
 * PENDING; the DEVICE HOLDER decides by tapping notification actions —
 * the tap is the interactive approval (same authority model as rootzd's
 * root-shell CLI, mirrored for a phone UI).
 *
 * Offered choices are Kotlin-parity with CommandGuard's stores:
 *   CAUTION   → Allow once (session store) | Always allow | Deny
 *   DANGEROUS → Always allow | Deny   (recordRunOnce never covers
 *               DANGEROUS — the app asks again every time)
 * DESTRUCTIVE never reaches here (never approvable — decide() ignores
 * the stores for that class).
 */

package com.rootmyandroid.rootz

import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import androidx.core.app.NotificationCompat

object ApprovalNotifier {
    const val CHANNEL_ID = "guard_approvals"
    const val EXTRA_ID = "approval_id"
    const val EXTRA_CHOICE = "approval_choice"

    private fun manager(context: Context): NotificationManager {
        val nm = context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        nm.createNotificationChannel(
            NotificationChannel(CHANNEL_ID, "Command approvals", NotificationManager.IMPORTANCE_HIGH)
        )
        return nm
    }

    /** Stable per-pending id so re-posts replace and cancel removes. */
    private fun notifId(id: String): Int = id.hashCode()

    fun post(context: Context, id: String, command: String, risk: CommandGuard.Risk) {
        val builder = NotificationCompat.Builder(context, CHANNEL_ID)
            .setSmallIcon(R.drawable.rootz_notif)
            .setContentTitle("Rootz: gated command needs your approval")
            .setContentText("[$risk] $command")
            .setStyle(NotificationCompat.BigTextStyle().bigText("[$risk] $command"))
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setCategory(NotificationCompat.CATEGORY_CONFIRM)
        for (choice in offeredApprovalChoices(risk)) {
            val intent = Intent(context, ApprovalReceiver::class.java)
                .putExtra(EXTRA_ID, id)
                .putExtra(EXTRA_CHOICE, choice.name)
            val pi = PendingIntent.getBroadcast(
                context,
                (id + choice.name).hashCode(),
                intent,
                PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT,
            )
            val label = when (choice) {
                ApprovalChoice.ONCE -> "Allow once"
                ApprovalChoice.ALWAYS -> "Always allow"
                ApprovalChoice.DENY -> "Deny"
            }
            builder.addAction(NotificationCompat.Action.Builder(0, label, pi).build())
        }
        manager(context).notify(notifId(id), builder.build())
    }

    fun cancel(context: Context, id: String) {
        manager(context).cancel(notifId(id))
    }
}
