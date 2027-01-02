/*
 * apps/rootz/app/src/main/java/com/rootmyandroid/rootz/StartLlamaReceiver.kt
 * Cross-app on-demand llama-server start for non-rooted phones: the
 * Root My Android app's AI Harness screen asks the Rootz app (explicit
 * broadcast, setPackage) to spawn the on-device model server over the
 * app's wireless-ADB lane when `su` is unavailable (the same command
 * RelayDaemon.ensureLlamaRunning runs for the relay chat). Exported so
 * the sibling app can reach it — the action only starts the local
 * llama-server (no data access, no command execution).
 */
package com.rootmyandroid.rootz

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent

class StartLlamaReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val pendingResult = goAsync()
        Thread {
            try {
                val discovery = AdbWifi.get(context)
                var endpoint = discovery.connectEndpoint
                var waited = 0
                while (endpoint == null && waited < 8000) {
                    Thread.sleep(500)
                    waited += 500
                    endpoint = discovery.connectEndpoint
                }
                if (endpoint != null) {
                    // The in-app setup (LlamaSetup) puts the model in the
                    // app's external files dir (shell-readable); the
                    // /data/local/tmp path stays as the fallback.
                    val model = LlamaSetup.modelFile(context).let {
                        if (it.exists()) it.absolutePath else RelayDaemon.LLAMA_MODEL
                    }
                    AdbConnection(endpoint.first, endpoint.second, AdbKeyStore.get(context)).runShell(
                        "LD_LIBRARY_PATH=/data/local/tmp/llama setsid nohup taskset ff ${RelayDaemon.LLAMA_BIN} -m $model -t 8 -c 4096 --host 127.0.0.1 --port 8399 >${RelayDaemon.LLAMA_LOG} 2>&1 </dev/null &",
                    )
                }
            } catch (_: Exception) {
                // fail-silent: the caller polls /health and reports honestly
            } finally {
                pendingResult.finish()
            }
        }.start()
    }

    companion object {
        const val ACTION_START_LLAMA = "com.rootmyandroid.rootz.START_LLAMA"
    }
}
