/*
 * apps/rootz/app/src/main/java/com/rootmyandroid/rootz/ClientApprovalReceiver.kt
 * Notification-action target for the secure-sync CLIENT approval
 * ceremony (owner orders 2026-12-22). Exported FALSE — same authority
 * model as ApprovalReceiver: the decision is the device holder's tap,
 * and no other local app may synthesize one.
 */

package com.rootmyandroid.rootz

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class ClientApprovalReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val clientId = intent.getStringExtra(ClientNotifier.EXTRA_ID) ?: return
        val hasChoice = intent.hasExtra(ClientNotifier.EXTRA_APPROVED)
        if (!hasChoice) return
        RelayDaemon.resolveClientFromNotification(clientId, intent.getBooleanExtra(ClientNotifier.EXTRA_APPROVED, false))
    }
}
