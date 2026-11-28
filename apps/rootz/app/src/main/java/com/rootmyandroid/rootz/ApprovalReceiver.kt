/*
 * apps/rootz/app/src/main/java/com/rootmyandroid/rootz/ApprovalReceiver.kt
 * Notification-action target for relay-lane CommandGuard approvals.
 * Exported FALSE: the decision is the device holder's tap, and no other
 * app may synthesize one (unlike the pairing dev hook, an exported
 * approval receiver would let any local app approve gated commands).
 */

package com.rootmyandroid.rootz

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class ApprovalReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val id = intent.getStringExtra(ApprovalNotifier.EXTRA_ID) ?: return
        val choice = intent.getStringExtra(ApprovalNotifier.EXTRA_CHOICE)?.let { runCatching { ApprovalChoice.valueOf(it) }.getOrNull() } ?: return
        RelayDaemon.resolveFromNotification(id, choice)
    }
}
