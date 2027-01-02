// apps/android/android/app/src/main/java/com/rootmyandroid/LlamaSetupModule.kt
package com.rootmyandroid

import android.util.Log
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule
import java.io.BufferedInputStream
import java.io.File
import java.io.FileInputStream
import java.io.FileOutputStream
import java.io.InputStream
import java.net.HttpURLConnection
import java.net.URL
import java.util.zip.GZIPInputStream

/**
 * In-app llama-server setup (owner order 2027-01-01: "the in-app
 * llama-server + model download — YES! THIS MUST BE IN-APP").
 *
 * Non-root path (no su): downloads the llama.cpp android-arm64 release
 * tarball + the Qwen3-4B Q4_K_M GGUF into the app's external files dir
 * (the phone's own HTTPS — fast), extracts llama-server + the shared
 * libs, then pushes them (and the model) to /data/local/tmp/llama over
 * the wireless-ADB sync connection (shell user, uid 2000 — that dir is
 * shell-writable and executable). Emits `llamaSetupProgress` events
 * ({phase, pct, detail}) for the UI.
 */
class LlamaSetupModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "LlamaSetupModule"

  private val dir: File
    get() = File(reactApplicationContext.getExternalFilesDir(null), "llama").apply { mkdirs() }

  private fun emit(phase: String, pct: Int, detail: String = "") {
    try {
      val map = Arguments.createMap().apply {
        putString("phase", phase)
        putInt("pct", pct)
        putString("detail", detail)
      }
      reactApplicationContext
        .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
        .emit("llamaSetupProgress", map)
    } catch (_: Exception) {
    }
  }

  /** Where the pieces live on the device (the shell-visible path). */
  private fun targetDir(): String = "/data/local/tmp/llama"

  /** Does /data/local/tmp/llama/llama-server already exist? (checked
   *  over wireless ADB — the app cannot stat that dir itself). */
  @ReactMethod
  fun getInstallStatus(promise: Promise) {
    Thread {
      try {
        val ep = AdbWifi.get(reactApplicationContext).connectEndpoint
        if (ep == null) {
          promise.resolve(
            Arguments.createMap().apply {
              putBoolean("connected", false)
              putBoolean("installed", false)
            },
          )
          return@Thread
        }
        val key = AdbKeyStore.get(reactApplicationContext)
        val out = AdbConnection(ep.first, ep.second, key)
          .runShell("test -x ${targetDir()}/llama-server && echo YES || echo NO")
          .output
        val installed = out.contains("YES")
        promise.resolve(
          Arguments.createMap().apply {
            putBoolean("connected", true)
            putBoolean("installed", installed)
          },
        )
      } catch (e: Exception) {
        promise.reject("LLAMA_STATUS", e.message, e)
      }
    }.start()
  }

  /** The absolute path of the downloaded model file (external files
   *  dir — readable by the shell-run llama-server). */
  @ReactMethod
  fun getModelPath(promise: Promise) {
    try {
      promise.resolve(File(dir, MODEL_NAME).absolutePath)
    } catch (e: Exception) {
      promise.reject("LLAMA_MODEL_PATH", e.message, e)
    }
  }

  /** Download (if missing) + extract + push everything, then resolve
   *  { ok: true }. Emits progress events throughout. */
  @ReactMethod
  fun install(promise: Promise) {
    Thread {
      try {
        val root = dir
        val tar = File(root, "llama-bin.tar.gz")
        val binDir = File(root, "bin").apply { mkdirs() }
        val model = File(root, MODEL_NAME)

        // 1. binary tarball
        if (!tar.exists() || tar.length() < TAR_MIN_BYTES) {
          emit("download-binary", 0, "")
          download(TAR_URL, tar, "download-binary")
        }
        emit("download-binary", 100, "ready")

        // 2. extract llama-server + *.so
        emit("extract", 0, "")
        val files = extractNeeded(tar, binDir)
        if (files.isEmpty()) throw RuntimeException("extract produced no files")
        emit("extract", 100, "${files.size} files")

        // 3. model
        if (!model.exists() || model.length() < MODEL_MIN_BYTES) {
          emit("download-model", 0, "")
          download(MODEL_URL, model, "download-model")
        }
        emit("download-model", 100, "ready")

        // 4. push the binary + libs over wireless ADB (sync protocol,
        //    shell user — /data/local/tmp is shell-writable + executable).
        //    The MODEL stays in the app's external files dir (the shell
        //    reads it from there) — pushing 2.5 GB through the 4 KB ADB
        //    transport would take minutes; the app's own HTTPS download
        //    already put it here.
        val ep = AdbWifi.get(reactApplicationContext).connectEndpoint
          ?: throw RuntimeException("no wireless-ADB connect endpoint — pair Wireless debugging first")
        val key = AdbKeyStore.get(reactApplicationContext)
        val conn = AdbConnection(ep.first, ep.second, key)
        conn.runShell("mkdir -p ${targetDir()}")
        var done = 0
        for (f in files) {
          val remote = "${targetDir()}/${f.name}"
          val mode = if (f.name.endsWith(".so") || f.name == "llama-server") 493 else 420
          AdbConnection(ep.first, ep.second, key).pushFile(remote, f, mode)
          done += 1
          val pct = (done * 100) / files.size
          emit("push", pct, f.name)
        }
        emit("done", 100, "installed")
        promise.resolve(
          Arguments.createMap().apply {
            putBoolean("ok", true)
            putInt("files", files.size)
            putString("modelPath", model.absolutePath)
          },
        )
      } catch (e: Exception) {
        emit("error", 0, e.message ?: "failed")
        promise.reject("LLAMA_INSTALL", e.message, e)
      }
    }.start()
  }

  /** Stream-download a URL to a file with progress events. */
  private fun download(url: String, dest: File, phase: String) {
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
                emit(phase, pct, "${read / (1024 * 1024)}MB / ${total / (1024 * 1024)}MB")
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

  /** Minimal tar.gz reader: extract llama-server + every *.so from the
   *  llama.cpp android-arm64 tarball (flat names — the archive stores
   *  them under a single directory). */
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
        // skip padding to 512-byte boundary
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

  companion object {
    private const val TAG = "LlamaSetup"
    // llama.cpp b13895 android-arm64 release (the build verified on the
    // Pixel 3 2027-01-01) + the Qwen3-4B-Instruct-2507 Q4_K_M GGUF.
    private const val TAR_URL =
      "https://github.com/ggml-org/llama.cpp/releases/download/b13895/llama-b13895-bin-android-arm64.tar.gz"
    private const val MODEL_URL =
      "https://huggingface.co/unsloth/Qwen3-4B-Instruct-2507-GGUF/resolve/main/Qwen3-4B-Instruct-2507-Q4_K_M.gguf"
    private const val MODEL_NAME = "Qwen_Qwen3-4B-Instruct-2507-Q4_K_M.gguf"
    private const val TAR_MIN_BYTES = 50_000_000L
    private const val MODEL_MIN_BYTES = 2_000_000_000L
  }
}
