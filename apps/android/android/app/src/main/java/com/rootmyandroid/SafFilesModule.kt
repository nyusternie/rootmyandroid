package com.rootmyandroid

import android.app.Activity
import android.content.Intent
import android.net.Uri
import android.util.Base64
import org.json.JSONArray
import org.json.JSONObject
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import androidx.documentfile.provider.DocumentFile
import java.io.File

/**
 * SafFilesModule — the NON-ROOT File Explorer lane (owner order
 * 2026-11-29; preference ruling: "preferably a non-root tier as well").
 *
 * Android's sanctioned way for one app to browse storage it does not
 * own: the Storage Access Framework. The user picks the tree ONCE in the
 * system picker (ACTION_OPEN_DOCUMENT_TREE); we persist the grant
 * (takePersistableUriPermission) and browse it through DocumentsContract.
 * No MANAGE_EXTERNAL_STORAGE ("all files") permission — both flavors
 * stay free of that Play-review surface, and the app only ever sees the
 * subtree the holder explicitly granted.
 *
 * READ-ONLY: listing + capped previews. No write, no delete, no rename
 * (rule-6 discipline; a write lane is a future owner-scoped feature).
 *
 * The JSON contracts are IDENTICAL to rootzd's `fs list` / `fs read`
 * (mode/owner/group are null here — DocumentsContract does not expose
 * them, and we never invent values), so the TS parsers serve both lanes
 * with one schema. Navigation is by display-name path segments from the
 * tree root (DocumentFile has no path API — names are matched level by
 * level).
 *
 * The system picker returns through MainActivity.onActivityResult →
 * [onTreeResult]; the instance slot is set in onCreate (the module is a
 * per-context singleton).
 */
class SafFilesModule(private val ctx: ReactApplicationContext) :
    ReactContextBaseJavaModule(ctx) {

  companion object {
    const val NAME = "SafFilesModule"
    const val REQUEST_TREE = 4242
    const val PREFS = "saf_files"
    const val PREF_TREE_URI = "tree_uri"
    const val READ_CAP = 262_144 // bytes — same cap as rootzd fs read

    /** The active module instance (per-context singleton; the activity
     * forwards picker results here — MainActivity has no other way to
     * reach it). */
    @JvmStatic
    var instance: SafFilesModule? = null
  }

  init {
    instance = this
  }

  override fun getName() = NAME

  private fun prefs() = ctx.getSharedPreferences(PREFS, Activity.MODE_PRIVATE)

  private fun persistedTree(): DocumentFile? {
    val uri = prefs().getString(PREF_TREE_URI, null) ?: return null
    return try {
      val f = DocumentFile.fromTreeUri(ctx, Uri.parse(uri))
      if (f != null && f.canRead()) f else null
    } catch (_: Exception) {
      null
    }
  }

  /** Is a storage tree already granted? (Cheap probe — no picker.) */
  @ReactMethod
  fun safHasTree(promise: Promise) {
    Thread {
      try {
        promise.resolve(persistedTree() != null)
      } catch (e: Exception) {
        promise.reject("SAF_ERROR", e.message ?: "probe failed")
      }
    }.start()
  }

  /** Open the system tree picker (once per grant — the result lands in
   * [onTreeResult] and resolves the promise there). */
  @ReactMethod
  fun safPickTree(promise: Promise) {
    // RN 0.88: ReactContextBaseJavaModule.getCurrentActivity() is protected
    // and deprecated — the framework's own ReplaceWith is
    // `reactApplicationContext.currentActivity` (verified in
    // node_modules/.../ReactContextBaseJavaModule.kt:31 and
    // ReactContext.java:528). Use the context's property directly.
    val activity = ctx.currentActivity
    if (activity == null) {
      promise.reject("SAF_ERROR", "no activity")
      return
    }
    pendingTreePromise = promise
    val intent = Intent(Intent.ACTION_OPEN_DOCUMENT_TREE)
    intent.addFlags(
      Intent.FLAG_GRANT_READ_URI_PERMISSION or
        Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION or
        Intent.FLAG_GRANT_PREFIX_URI_PERMISSION
    )
    try {
      activity.startActivityForResult(intent, REQUEST_TREE)
    } catch (e: Exception) {
      pendingTreePromise = null
      promise.reject("SAF_ERROR", e.message ?: "picker unavailable")
    }
  }

  private var pendingTreePromise: Promise? = null

  /** Called by MainActivity.onActivityResult with the picker result. */
  fun onTreeResult(resultCode: Int, data: Intent?) {
    val promise = pendingTreePromise
    pendingTreePromise = null
    if (promise == null) return
    if (resultCode != Activity.RESULT_OK || data == null) {
      promise.resolve(false)
      return
    }
    val treeUri = data.data ?: run {
      promise.resolve(false)
      return
    }
    try {
      // Persist the grant across reboots (the system remembers the app).
      ctx.contentResolver.takePersistableUriPermission(
        treeUri,
        Intent.FLAG_GRANT_READ_URI_PERMISSION,
      )
      prefs().edit().putString(PREF_TREE_URI, treeUri.toString()).apply()
      promise.resolve(true)
    } catch (e: Exception) {
      promise.resolve(false)
    }
  }

  /**
   * `safList(path)` — one directory listing in the rootzd fs schema.
   * `path` is the display path built from the tree root: the root
   * itself, or "/<rootName>/<child>/<child>". Segments match display
   * names level by level from the root (DocumentFile exposes names, not
   * ids). Emits {"path": …, "entries": […]} with null mode/owner/group.
   */
  @ReactMethod
  fun safList(path: String, promise: Promise) {
    Thread {
      try {
        val root = persistedTree()
        if (root == null) {
          promise.reject("SAF_ERROR", "no storage tree — pick one first")
          return@Thread
        }
        var current: DocumentFile = root
        var currentPath = "/" + (root.name ?: "storage")
        val segments = path.trim('/').split('/').filter { it.isNotEmpty() }
        val rootName = root.name ?: ""
        // The first segment is the root's own display name (the UI paths
        // always carry it); skip it when matching children.
        val childSegments =
          if (segments.firstOrNull() == rootName && rootName.isNotEmpty()) {
            segments.drop(1)
          } else {
            segments
          }
        for (seg in childSegments) {
          val next =
            current.findFile(seg) ?: run {
              promise.reject("SAF_ERROR", "not found: $seg")
              return@Thread
            }
          if (!next.isDirectory) {
            promise.reject("SAF_ERROR", "not a directory: $seg")
            return@Thread
          }
          current = next
          currentPath = "$currentPath/$seg"
        }
        val out = JSONObject()
        out.put("path", currentPath)
        val entries = JSONArray()
        for (child in current.listFiles()) {
          val name = child.name ?: continue
          val row = JSONObject()
          row.put("name", name)
          row.put("path", "$currentPath/$name")
          row.put("dir", child.isDirectory)
          row.put("symlink", false) // SAF does not expose symlinks
          row.put("size", child.length())
          row.put("mtime_ms", if (child.lastModified() > 0) child.lastModified() else JSONObject.NULL)
          row.put("mode", JSONObject.NULL)
          row.put("owner", JSONObject.NULL)
          row.put("group", JSONObject.NULL)
          row.put("symlink_target", JSONObject.NULL)
          entries.put(row)
        }
        out.put("entries", entries)
        promise.resolve(out.toString())
      } catch (e: Exception) {
        promise.reject("SAF_ERROR", e.message ?: "listing failed")
      }
    }.start()
  }

  /**
   * `safRead(path)` — capped preview bytes of one file (base64), in the
   * rootzd fs read schema. 256 KiB cap, `truncated` set past it.
   */
  @ReactMethod
  fun safRead(path: String, promise: Promise) {
    Thread {
      try {
        val root = persistedTree()
        if (root == null) {
          promise.reject("SAF_ERROR", "no storage tree — pick one first")
          return@Thread
        }
        val segments = path.trim('/').split('/').filter { it.isNotEmpty() }
        val rootName = root.name ?: ""
        val childSegments =
          if (segments.firstOrNull() == rootName && rootName.isNotEmpty()) {
            segments.drop(1)
          } else {
            segments
          }
        val fileName = childSegments.lastOrNull() ?: run {
          promise.reject("SAF_ERROR", "no file in path")
          return@Thread
        }
        var current: DocumentFile = root
        for (seg in childSegments.dropLast(1)) {
          val next =
            current.findFile(seg) ?: run {
              promise.reject("SAF_ERROR", "not found: $seg")
              return@Thread
            }
          current = next
        }
        val file =
          current.findFile(fileName) ?: run {
            promise.reject("SAF_ERROR", "not found: $fileName")
            return@Thread
          }
        if (file.isDirectory) {
          promise.reject("SAF_ERROR", "is a directory")
          return@Thread
        }
        val size = file.length()
        ctx.contentResolver.openInputStream(file.uri).use { stream ->
          if (stream == null) {
            promise.reject("SAF_ERROR", "cannot open file")
            return@Thread
          }
          val cap = if (size > READ_CAP) READ_CAP else size.toInt()
          val buf = ByteArray(cap)
          var read = 0
          while (read < cap) {
            val n = stream.read(buf, read, cap - read)
            if (n < 0) break
            read += n
          }
          val out = JSONObject()
          out.put("path", path)
          out.put("size", size)
          out.put("truncated", size > READ_CAP)
          out.put("data_b64", Base64.encodeToString(buf.copyOf(read), Base64.NO_WRAP))
          promise.resolve(out.toString())
        }
      } catch (e: Exception) {
        promise.reject("SAF_ERROR", e.message ?: "read failed")
      }
    }.start()
  }
}
