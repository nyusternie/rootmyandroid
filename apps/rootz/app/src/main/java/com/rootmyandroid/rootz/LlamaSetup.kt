// apps/rootz/app/src/main/java/com/rootmyandroid/rootz/LlamaSetup.kt
package com.rootmyandroid.rootz

import android.content.Context
import android.content.Intent
import android.util.Log
import java.io.BufferedInputStream
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.io.InputStream
import java.net.HttpURLConnection
import java.net.URL
import java.util.zip.GZIPInputStream

/**
 * In-app llama-server + model setup for the non-root lane (owner order
 * 2027-01-01: "the in-app llama-server + model download — YES! THIS MUST
 * BE IN-APP" + "we should have gauges to track and show the progress of
 * all these setups").
 *
 * The Rootz app owns the wireless-ADB stack, so the setup lives here —
 * ONE implementation (the main app's Agent Harness screen is a thin
 * surface that triggers it + renders the progress broadcasts).
 *
 * Steps: download the llama.cpp b13895 android-arm64 tarball -> extract
 * llama-server + *.so -> download the Qwen3-4B-Instruct-2507 Q4_K_M
 * GGUF -> push the binary + libs to /data/local/tmp/llama over the
 * wireless-ADB sync connection (shell user — no root). The model stays
 * in the app's external files dir (shell-readable).
 *
 * Progress: persisted in the "llama_setup" prefs (phase / pct / detail)
 * + broadcast as com.rootmyandroid.rootz.SETUP_PROGRESS.
 */
object LlamaSetup {
    const val ACTION_SETUP = "com.rootmyandroid.rootz.SETUP_LLAMA"
    const val ACTION_STATUS = "com.rootmyandroid.rootz.SETUP_STATUS"
    const val ACTION_PROGRESS = "com.rootmyandroid.rootz.SETUP_PROGRESS"
    const val PREFS = "llama_setup"
    /** The progress broadcasts target the Root My Android app (the Agent
     *  Harness screen's RootzSetupModule listens there) — NOT ourselves. */
    const val MAIN_APP_PACKAGE = "com.rootmyandroid"
    const val TARGET_DIR = "/data/local/tmp/llama"
    const val MODEL_NAME = "Qwen_Qwen3-4B-Instruct-2507-Q4_K_M.gguf"
    private const val TAG = "LlamaSetup"
    private const val TAR_URL =
        "https://github.com/ggml-org/llama.cpp/releases/download/b13895/llama-b13895-bin-android-arm64.tar.gz"
    private const val MODEL_URL =
        "https://huggingface.co/unsloth/Qwen3-4B-Instruct-2507-GGUF/resolve/main/Qwen3-4B-Instruct-2507-Q4_K_M.gguf"
    private const val TAR_MIN_BYTES = 50_000_000L
    private const val MODEL_MIN_BYTES = 2_000_000_000L

    @Volatile private var running = false

    fun dir(context: Context): File =
        File(context.applicationContext.getExternalFilesDir(null), "llama").apply { mkdirs() }

    fun modelFile(context: Context): File = File(dir(context), MODEL_NAME)

    fun state(context: Context): Triple<String, Int, String> {
        val p = context.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        return Triple(
            p.getString("phase", "idle") ?: "idle",
            p.getInt("pct", 0),
            p.getString("detail", "") ?: "",
        )
    }

    /** The wireless-ADB connect endpoint ("host:port") or "" — the
     *  Agent Harness screen's Wireless ADB gauge reads it from the
     *  progress broadcast. */
    fun wirelessEndpoint(context: Context): String =
        AdbWifi.get(context).connectEndpoint?.let { "${it.first}:${it.second}" } ?: ""

    private fun emit(context: Context, phase: String, pct: Int, detail: String = "") {
        val p = context.applicationContext.getSharedPreferences(PREFS, Context.MODE_PRIVATE)
        p.edit().putString("phase", phase).putInt("pct", pct).putString("detail", detail).apply()
        val i = Intent(ACTION_PROGRESS).setPackage(MAIN_APP_PACKAGE)
            .putExtra("phase", phase).putExtra("pct", pct).putExtra("detail", detail)
            .putExtra("wireless", wirelessEndpoint(context))
        context.sendBroadcast(i)
    }

    /** Broadcast the current state (the Agent Harness screen asks on open). */
    fun broadcastStatus(context: Context) {
        val (phase, pct, detail) = state(context)
        val i = Intent(ACTION_PROGRESS).setPackage(MAIN_APP_PACKAGE)
            .putExtra("phase", phase).putExtra("pct", pct).putExtra("detail", detail)
            .putExtra("wireless", wirelessEndpoint(context))
        context.sendBroadcast(i)
    }

    fun start(context: Context) {
        if (running) return
        running = true
        val app = context.applicationContext
        Thread {
            try {
                run(app)
            } catch (e: Exception) {
                Log.e(TAG, "setup failed", e)
                emit(app, "error", 0, e.message ?: "failed")
            } finally {
                running = false
            }
        }.start()
    }

    private fun run(context: Context) {
        val root = dir(context)
        val tar = File(root, "llama-bin.tar.gz")
        val binDir = File(root, "bin").apply { mkdirs() }
        val model = File(root, MODEL_NAME)

        if (!tar.exists() || tar.length() < TAR_MIN_BYTES) {
            emit(context, "download-binary", 0, "")
            download(context, TAR_URL, tar, "download-binary")
        }
        emit(context, "download-binary", 100, "ready")

        emit(context, "extract", 0, "")
        val files = extractNeeded(tar, binDir)
        if (files.isEmpty()) throw RuntimeException("extract produced no files")
        emit(context, "extract", 100, "${files.size} files")

        if (!model.exists() || model.length() < MODEL_MIN_BYTES) {
            emit(context, "download-model", 0, "")
            download(context, MODEL_URL, model, "download-model")
        }
        emit(context, "download-model", 100, "ready")

        val ep = AdbWifi.get(context).connectEndpoint
            ?: throw RuntimeException("no wireless-ADB connect endpoint — pair Wireless debugging first")
        val key = AdbKeyStore.get(context)
        AdbConnection(ep.first, ep.second, key).runShell("mkdir -p $TARGET_DIR")
        var done = 0
        for (f in files) {
            val remote = "$TARGET_DIR/${f.name}"
            val mode = if (f.name.endsWith(".so") || f.name == "llama-server") 493 else 420
            AdbConnection(ep.first, ep.second, key).pushFile(remote, f, mode)
            done += 1
            emit(context, "push", (done * 100) / files.size, f.name)
        }
        emit(context, "done", 100, "installed")
    }

    private fun download(context: Context, url: String, dest: File, phase: String) {
        val tmp = File(dest.parentFile, dest.name + ".part")
        val conn = (URL(url).openConnection() as HttpURLConnection).apply {
            instanceFollowRedirects = true
            connectTimeout = 20_000
            readTimeout = 30_000
            setRequestProperty("User-Agent", "rootmyandroid/llama-setup")
        }
        try {
            conn.connect()
            if (conn.responseCode !in 200..299) throw RuntimeException("HTTP ${conn.responseCode}")
            val total = conn.contentLengthLong
            var read = 0L
            var lastPct = -1
            conn.inputStream.use { ins ->
                FileOutputStream(tmp).use { out ->
                    val buf = ByteArray(64 * 1024)
                    while (true) {
                        val n = ins.read(buf)
                        if (n <= 0) break
                        out.write(buf, 0, n)
                        read += n
                        if (total > 0) {
                            val pct = ((read * 100) / total).toInt()
                            if (pct != lastPct) {
                                lastPct = pct
                                emit(context, phase, pct, "${read / (1024 * 1024)}MB / ${total / (1024 * 1024)}MB")
                            }
                        }
                    }
                }
            }
            if (!tmp.renameTo(dest)) {
                tmp.copyTo(dest, overwrite = true)
                tmp.delete()
            }
        } finally {
            conn.disconnect()
        }
    }

    private fun extractNeeded(tarGz: File, outDir: File): List<File> {
        val out = mutableListOf<File>()
        GZIPInputStream(BufferedInputStream(FileInputStream(tarGz))).use { gz ->
            val header = ByteArray(512)
            while (true) {
                if (!readFully(gz, header, 512)) break
                val name = String(header, 0, 100, Charsets.US_ASCII).trimEnd('\u0000')
                if (name.isEmpty()) break
                val sizeStr = String(header, 124, 12, Charsets.US_ASCII).trimEnd('\u0000', ' ')
                val size = if (sizeStr.isEmpty()) 0L else sizeStr.trim().toLong(8)
                val type = header[156].toInt().toChar()
                val base = name.substringAfterLast('/')
                val wanted = type == '0' && (base == "llama-server" || base.endsWith(".so"))
                if (wanted) {
                    val target = File(outDir, base)
                    FileOutputStream(target).use { fos ->
                        var remaining = size
                        val buf = ByteArray(64 * 1024)
                        while (remaining > 0) {
                            val n = gz.read(buf, 0, minOf(buf.size.toLong(), remaining).toInt())
                            if (n <= 0) break
                            fos.write(buf, 0, n)
                            remaining -= n
                        }
                    }
                    out.add(target)
                } else {
                    skipFully(gz, size)
                }
                val pad = ((512 - (size % 512)) % 512).toInt()
                if (pad > 0) skipFully(gz, pad.toLong())
            }
        }
        return out
    }

    private fun readFully(ins: InputStream, buf: ByteArray, len: Int): Boolean {
        var off = 0
        while (off < len) {
            val n = ins.read(buf, off, len - off)
            if (n < 0) return off == len
            off += n
        }
        return true
    }

    private fun skipFully(ins: InputStream, count: Long) {
        var remaining = count
        val buf = ByteArray(8 * 1024)
        while (remaining > 0) {
            val n = ins.read(buf, 0, minOf(buf.size.toLong(), remaining).toInt())
            if (n < 0) break
            remaining -= n
        }
    }
}
