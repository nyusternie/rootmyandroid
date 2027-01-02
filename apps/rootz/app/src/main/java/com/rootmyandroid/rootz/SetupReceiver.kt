// apps/rootz/app/src/main/java/com/rootmyandroid/rootz/SetupReceiver.kt
package com.rootmyandroid.rootz

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

/**
 * Trigger + status hook for the llama-server setup (owner order
 * 2027-01-01: the Root My Android Agent Harness screen drives the setup
 * here — the Rootz app owns the wireless-ADB stack).
 *
 *   SETUP_LLAMA  -> start the download/extract/push flow
 *   SETUP_STATUS -> broadcast the current progress state
 */
class SetupReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        when (intent.action) {
            LlamaSetup.ACTION_SETUP -> LlamaSetup.start(context)
            LlamaSetup.ACTION_STATUS -> LlamaSetup.broadcastStatus(context)
        }
    }
}
