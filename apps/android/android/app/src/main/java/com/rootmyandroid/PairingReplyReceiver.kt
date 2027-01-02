// apps/android/android/app/src/main/java/com/rootmyandroid/PairingReplyReceiver.kt
package com.rootmyandroid

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Log
import androidx.core.app.RemoteInput
import kotlin.concurrent.thread

/**
 * Receives the 6-digit code typed into the pairing notification's inline
 * reply (or a "pair_code" string extra — the host-script hook) and runs
 * the pairing flow headless: no activity is launched, so the Settings
 * pairing server keeps running in the foreground.
 */
class PairingReplyReceiver : BroadcastReceiver() {

    override fun onReceive(context: Context, intent: Intent) {
        val code = intent.getStringExtra("pair_code")?.trim()
            ?: RemoteInput.getResultsFromIntent(intent)
                ?.getCharSequence(PairingNotifier.KEY_PAIR_CODE)
                ?.toString()
                ?.trim()
            ?: return
        if (!Regex("\\d{6}").matches(code)) {
            PairingNotifier.postResult(context, false, "The code is exactly 6 digits — try again.")
            PairingNotifier.postPairingPrompt(context)
            return
        }
        val pending = goAsync()
        val appContext = context.applicationContext
        thread {
            try {
                pair(appContext, code)
            } finally {
                pending.finish()
            }
        }
    }

    private fun pair(context: Context, code: String) {
        // Fresh discovery instance => fresh NSD session (long-running
        // sessions silently stop delivering callbacks — observed on
        // blueline).
        val discovery = AdbWifiDiscovery(context)
        discovery.start()
        var ep: Pair<String, Int>? = null
        var tries = 0
        while (ep == null && tries < 40) {
            Thread.sleep(100)
            ep = discovery.pairingEndpoint
            tries += 1
        }
        discovery.stop()
        if (ep == null) {
            PairingNotifier.postResult(context, false, "No pairing service found — open the pairing dialog first.")
            PairingNotifier.postPairingPrompt(context)
            return
        }
        var result: PairingSession.Result? = null
        repeat(3) { i ->
            if (result != null) return@repeat
            if (i > 0) Thread.sleep(400)
            try {
                result = PairingSession(ep.first, ep.second, code, AdbKeyStore.get(context)).run()
            } catch (e: Exception) {
                Log.e("RmaPair", "notification pairing attempt ${i + 1} failed", e)
            }
        }
        val prefs = context.getSharedPreferences("rma_adb", Context.MODE_PRIVATE)
        if (result != null) {
            prefs.edit()
                .putBoolean("adb_paired", true)
                .putString("pair_guid", result!!.deviceGuid)
                .apply()
            PairingNotifier.postResult(context, true, "device guid: ${result!!.deviceGuid}")
        } else {
            prefs.edit().putString("pair_error", "Wrong code or the server expired").apply()
            PairingNotifier.postResult(context, false, "Wrong code or the server expired (~10 s window) — re-open the dialog and retry.")
            PairingNotifier.postPairingPrompt(context)
        }
    }
}
