// apps/android/android/app/src/main/java/com/rootmyandroid/MasterKeyModule.kt
package com.rootmyandroid

// Master Key (the Universal Device Unlocker) — the native half of the
// on-phone boot-partition flasher (owner order 2027-01-01: "I DO NOT WANT
// A LINK TO MASTER KEY / I WANT YOU TO BUILD THE NATIVE MOBILE VERSION OF
// WHAT WE DEPLOYED ON THE WEB"). The web tool (apps/web/src/scripts/
// master-key.ts) talks to a Samsung download-mode phone over WebUSB; a
// phone cannot do WebUSB, so this module supplies the ONE piece the
// existing UsbHostModule cannot: the boot-image FILE (the system document
// picker + chunked reads). The USB bulk transfers + the protocol live in
// UsbHostModule + the JS layer (apps/android/master-key.ts) — this module
// decides nothing.
//
// Picker facts: ACTION_OPEN_DOCUMENT + CATEGORY_OPENABLE is the system
// document picker (no storage permission needed — the user's pick IS the
// grant); the result lands in MainActivity.onActivityResult →
// MasterKeyModule.instance?.onImageResult. The chosen URI's bytes are read
// in caller-sized chunks (the flash stream asks for one protocol chunk at
// a time); the stream is kept open and sequential so a large image is
// read once (a backward seek reopens the stream).

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.provider.OpenableColumns
import android.util.Base64
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.InputStream
import java.util.concurrent.Executors

class MasterKeyModule(private val ctx: ReactApplicationContext) :
  ReactContextBaseJavaModule(ctx) {

  companion object {
    const val NAME = "MasterKeyModule"
    const val REQUEST_IMAGE = 47201
    // A boot image is a few tens of MiB at most — refuse anything absurd
    // (the web page's own 128 MiB guard).
    private const val MAX_IMAGE_BYTES = 128L * 1024L * 1024L
    @Volatile
    var instance: MasterKeyModule? = null
  }

  init {
    instance = this
  }

  override fun getName(): String = NAME

  private var imageUri: Uri? = null
  private var imageName: String = ""
  private var imageSize: Long = 0L
  private var pendingPick: Promise? = null

  // One serial reader for the picked image: the flash loop reads chunks
  // in order, so the stream stays open at its last position (a backward
  // offset reopens + skips from the start).
  private val io = Executors.newSingleThreadExecutor()
  private var stream: InputStream? = null
  private var streamPos: Long = 0L

  /** Open the system document picker for a boot image. Resolves the
   *  picked file's { name, size } or null when cancelled. */
  @ReactMethod
  fun pickImage(promise: Promise) {
    val activity = ctx.currentActivity
    if (activity == null) {
      promise.reject("NO_ACTIVITY", "no activity")
      return
    }
    if (pendingPick != null) {
      promise.reject("PICK_BUSY", "a picker is already open")
      return
    }
    pendingPick = promise
    val intent = Intent(Intent.ACTION_OPEN_DOCUMENT)
    intent.addCategory(Intent.CATEGORY_OPENABLE)
    intent.type = "*/*"
    intent.addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
    try {
      activity.startActivityForResult(intent, REQUEST_IMAGE)
    } catch (e: Exception) {
      pendingPick = null
      promise.reject("PICK_FAILED", e.message ?: "picker unavailable")
    }
  }

  /** Called by MainActivity.onActivityResult with the picker result. */
  fun onImageResult(resultCode: Int, data: Intent?) {
    val promise = pendingPick
    pendingPick = null
    if (promise == null) return
    if (resultCode != Activity.RESULT_OK || data == null || data.data == null) {
      promise.resolve(null)
      return
    }
    val uri = data.data!!
    try {
      val resolver = ctx.contentResolver
      var name = ""
      var size = 0L
      resolver.query(uri, null, null, null, null)?.use { c ->
        if (c.moveToFirst()) {
          val ni = c.getColumnIndex(OpenableColumns.DISPLAY_NAME)
          if (ni >= 0 && !c.isNull(ni)) name = c.getString(ni) ?: ""
          val si = c.getColumnIndex(OpenableColumns.SIZE)
          if (si >= 0 && !c.isNull(si)) size = c.getLong(si)
        }
      }
      if (size > MAX_IMAGE_BYTES) {
        promise.reject("TOO_BIG", "the file is larger than 128 MiB — is that a boot image?")
        return
      }
      closeStream()
      imageUri = uri
      imageName = name
      imageSize = size
      val out = Arguments.createMap()
      out.putString("name", name)
      out.putDouble("size", size.toDouble())
      promise.resolve(out)
    } catch (e: Exception) {
      promise.reject("PICK_FAILED", e.message ?: e.javaClass.simpleName)
    }
  }

  /** Read one chunk of the picked image at [offset] (bytes [offset,
   *  offset+length)), returned as base64. A short read returns fewer
   *  bytes (the caller pads the protocol frame). */
  @ReactMethod
  fun readImageChunk(offset: Double, length: Int, promise: Promise) {
    val uri = imageUri
    if (uri == null) {
      promise.reject("NO_IMAGE", "no image picked")
      return
    }
    if (length <= 0 || length > 8 * 1024 * 1024) {
      promise.reject("BAD_LENGTH", "chunk length out of range")
      return
    }
    io.execute {
      try {
        var s = stream
        if (s == null || offset < streamPos) {
          closeStream()
          s = ctx.contentResolver.openInputStream(uri)
          if (s == null) {
            promise.reject("NO_IMAGE", "cannot open the image")
            return@execute
          }
          stream = s
          streamPos = 0L
        }
        val want = offset.toLong()
        if (want > streamPos) {
          val skipBuf = ByteArray(64 * 1024)
          while (streamPos < want) {
            val n = s.read(skipBuf, 0, minOf(skipBuf.size.toLong(), want - streamPos).toInt())
            if (n < 0) break
            streamPos += n
          }
        }
        val buf = ByteArray(length)
        var got = 0
        while (got < length) {
          val n = s.read(buf, got, length - got)
          if (n < 0) break
          got += n
        }
        streamPos += got
        val out = if (got == length) buf else buf.copyOf(got)
        promise.resolve(Base64.encodeToString(out, Base64.NO_WRAP))
      } catch (e: Exception) {
        closeStream()
        promise.reject("READ_FAILED", e.message ?: e.javaClass.simpleName)
      }
    }
  }

  /** Forget the picked image (the screen clears it on exit / reboot). */
  @ReactMethod
  fun clearImage(promise: Promise) {
    closeStream()
    imageUri = null
    imageName = ""
    imageSize = 0L
    promise.resolve(true)
  }

  private fun closeStream() {
    try {
      stream?.close()
    } catch (_: Exception) {
    }
    stream = null
    streamPos = 0L
  }

  override fun invalidate() {
    closeStream()
    super.invalidate()
  }
}
