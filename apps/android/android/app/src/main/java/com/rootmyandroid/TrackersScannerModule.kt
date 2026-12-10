// apps/android/android/app/src/main/java/com/rootmyandroid/TrackersScannerModule.kt
// Tracker scanner (owner order 2026-12-10). Scans the DEFINED classes of
// every installed USER app against the Exodus Privacy tracker DB served
// by our mirror (GET /v1/trackers — docs/HANDOFF-2026-12-10-trackers-api-
// reply.md). The match rule is 1:1 with exodus-core's static analyzer
// (docs/HANDOFF-2026-12-10-tracker-scanner-design.md §1, verified against
// Exodus-Privacy/exodus-core exodus_core/analysis/static_analysis.py):
// code_signature is a REGEX searched unanchored over each class name in
// SLASH form; signatures of length <= 3 are skipped by their own guard;
// the dot-form DB signatures match slash-form class names because the
// regex dot eats the separator. The TS twin of the matcher
// (apps.ts matchTrackers) is the jest-pinned executable spec.
//
// THE DEX READER: the dex header layout and the class_def -> type_id ->
// string_id walk were verified BYTE-EXACT on a real classes.dex (redfin,
// app.evonext.debug, dex version 037, 2026-12-10): all uint32 fields are
// little-endian; string_ids_off @60, type_ids_size @64, type_ids_off
// @68, class_defs_size @96, class_defs_off @100; the regions chain
// contiguously (string_ids 112..329792 -> type_ids -> proto_ids ->
// field_ids -> method_ids -> class_defs 1283708 -> data 1552924) and the
// three-hop read resolved class_defs[0] to "L_COROUTINE/ArtificialStack-
// Frames;" with a uleb128 length prefix — exactly what this reader
// implements. We read the DEFINED classes only (cleaner than exodus's
// dexdump-text regex, which also captures referenced classes — recorded
// divergence in the design doc: a tracker SDK must define classes in
// the app's dex to be present, so defined-only cannot miss a real SDK).
//
// PERFORMANCE: 428 signatures x ~20k classes x 23 apps would be ~200M
// regex invocations. Sound pre-filter: every regex branch must contain
// its longest LITERAL run verbatim (the DB contains only '.' and '|'
// metachars — measured 2026-12-10 — so branches are dot-split segments;
// any future exotic metachar disables the filter for that signature and
// falls back to the full regex scan, which keeps semantics 1:1). Class
// names are joined into one corpus; indexOf (intrinsics) finds candidate
// lines; only those run the real regex. A matching line still MUST pass
// the regex — the filter only ever removes non-matches.

package com.rootmyandroid

import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import org.json.JSONArray
import org.json.JSONObject
import java.io.ByteArrayOutputStream
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.util.regex.Pattern
import java.util.regex.PatternSyntaxException
import java.util.zip.ZipFile

/** One compiled signature: the tracker identity + its regex + the
 * longest literal run every match must contain ("" = no filter). */
private class Sig(val id: Int, val name: String, val pattern: Pattern, val literal: String)

class TrackersScannerModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "TrackersScannerModule"

  /**
   * Scan every installed USER app's defined dex classes against the
   * tracker signatures.
   *
   * @param trackersJson the slim array from the parsed mirror payload —
   *   [{"id":1,"name":"Teemo","code_signature":"com.databerries.|..."},...]
   *   (RN validates the envelope via apps.ts parseTrackersJson first).
   * @return a JSON string: {"ok":true,"scanned":N,"results":[
   *   {"package","label","hits":[{"id","name"}]} ]} — one entry per
   *   scanned app (empty hits = clean), plus "errors":[package,...]
   *   for apps whose APK could not be read. Never throws to the caller.
   */
  @ReactMethod
  fun scanTrackers(trackersJson: String, promise: Promise) {
    Thread {
      try {
        val sigs = parseSigs(trackersJson)
        if (sigs.isEmpty()) {
          promise.reject("trackers_empty", "no valid tracker signatures")
          return@Thread
        }
        val pm = reactApplicationContext.packageManager
        val own = reactApplicationContext.packageName
        val infos = pm.getInstalledApplications(0)
        val results = JSONArray()
        val errors = JSONArray()
        var scanned = 0
        for (info in infos) {
          if ((info.flags and android.content.pm.ApplicationInfo.FLAG_SYSTEM) != 0) continue
          scanned++
          val label = try {
            pm.getApplicationLabel(info).toString()
          } catch (e: Exception) {
            info.packageName
          }
          val entry = JSONObject()
          entry.put("package", info.packageName)
          entry.put("label", label)
          val hits = JSONArray()
          try {
            val classes = HashSet<String>()
            val paths = ArrayList<String>()
            if (info.sourceDir != null) paths.add(info.sourceDir)
            info.splitSourceDirs?.let { paths.addAll(it) }
            for (apk in paths) {
              readApkClassNames(apk, classes)
            }
            matchSigs(classes, sigs, hits)
          } catch (e: Exception) {
            // One unreadable app never kills the scan — recorded, skipped.
            entry.put("error", true)
            errors.put(info.packageName)
          }
          entry.put("hits", hits)
          entry.put("own_app", info.packageName == own)
          results.put(entry)
        }
        val out = JSONObject()
        out.put("ok", true)
        out.put("scanned", scanned)
        out.put("results", results)
        out.put("errors", errors)
        promise.resolve(out.toString())
      } catch (e: Exception) {
        promise.reject("trackers_scan_failed", e)
      }
    }.start()
  }

  /** Compile the signatures. The len<=3 skip is Exodus's own guard;
   * invalid regexes are skipped (counted by the empty result), never
   * fatal — 1:1 with detect_trackers_in_list. */
  private fun parseSigs(trackersJson: String): List<Sig> {
    val arr = JSONArray(trackersJson)
    val sigs = ArrayList<Sig>()
    for (i in 0 until arr.length()) {
      val o = arr.optJSONObject(i) ?: continue
      val id = o.optInt("id", -1)
      val name = o.optString("name", "")
      val sig = o.optString("code_signature", "")
      if (id <= 0 || name.isEmpty()) continue
      if (sig.length <= 3) continue // their guard, verbatim
      val pattern = try {
        Pattern.compile(sig)
      } catch (e: PatternSyntaxException) {
        continue
      }
      sigs.add(Sig(id, name, pattern, longestLiteralRun(sig)))
    }
    return sigs
  }

  /** The corpus filter: a string matching this signature must contain
   * its longest literal run verbatim. Branches split on '|' (the DB
   * has no groups — measured), each branch's dot-split segments are
   * its literal runs ('.' is the only wildcard in the DB; a '.' in a
   * DB signature is a wildcard, so segments BETWEEN dots are the
   * literals). Any OTHER regex metacharacter anywhere -> return "" (no
   * filter; the full scan stays correct). "" is also returned for the
   * empty-run case (a filter of "" matches everything and saves
   * nothing). */
  private fun longestLiteralRun(sig: String): String {
    val metachars = "()[]{}*+?^$\\"
    for (ch in sig) {
      if (ch in metachars) return ""
    }
    var longest = ""
    for (branch in sig.split('|')) {
      for (run in branch.split('.')) {
        if (run.length > longest.length) longest = run
      }
    }
    return longest
  }

  /** The match loop, 1:1 with exodus-core (per signature, first match
   * wins) — with the sound literal-run pre-filter: the class corpus is
   * one joined string; indexOf finds candidate positions; only the
   * class line at a candidate position runs the real regex. Signatures
   * without a usable literal run scan every class directly. */
  private fun matchSigs(classes: Set<String>, sigs: List<Sig>, hits: JSONArray) {
    if (classes.isEmpty()) return
    val lines = classes.toTypedArray()
    val sb = StringBuilder()
    val lineStarts = IntArray(lines.size)
    for (i in lines.indices) {
      lineStarts[i] = sb.length
      sb.append(lines[i])
      sb.append('\n')
    }
    val corpus = sb.toString()
    for (sig in sigs) {
      var hit = false
      if (sig.literal.length >= 3) {
        var from = 0
        while (!hit) {
          val at = corpus.indexOf(sig.literal, from)
          if (at < 0) break
          // The line containing this position (the filter is necessary,
          // not sufficient — the regex decides).
          val lineIdx = java.util.Arrays.binarySearch(lineStarts, at)
          val idx = if (lineIdx >= 0) lineIdx else -lineIdx - 2
          val m = sig.pattern.matcher(lines[idx])
          if (m.find()) {
            val h = JSONObject()
            h.put("id", sig.id)
            h.put("name", sig.name)
            hits.put(h)
            hit = true
            break
          }
          from = at + 1
        }
      } else {
        for (line in lines) {
          val m = sig.pattern.matcher(line)
          if (m.find()) {
            val h = JSONObject()
            h.put("id", sig.id)
            h.put("name", sig.name)
            hits.put(h)
            hit = true
            break
          }
        }
      }
      if (hit) continue
    }
  }

  /** Read every classes*.dex entry of one APK zip into [classes] as
   * slash-form names (the dexdump output form). One dex at a time —
   * the entry streams only (a 334 MB APK is never loaded whole). */
  private fun readApkClassNames(apkPath: String, classes: HashSet<String>) {
    ZipFile(apkPath).use { zip ->
      val entries = zip.entries()
      while (entries.hasMoreElements()) {
        val e = entries.nextElement()
        if (!Regex("classes\\d*\\.dex").matches(e.name)) continue
        val bytes = readAll(zip, e)
        readDexClassNames(bytes, classes)
      }
    }
  }

  private fun readAll(zip: ZipFile, entry: java.util.zip.ZipEntry): ByteArray {
    val out = ByteArrayOutputStream()
    zip.getInputStream(entry).use { input ->
      val buf = ByteArray(1 shl 16)
      while (true) {
        val n = input.read(buf)
        if (n < 0) break
        out.write(buf, 0, n)
      }
    }
    return out.toByteArray()
  }

  /**
   * The verified dex walk: header -> class_defs[i].class_idx ->
   * type_ids[class_idx] -> string_ids[descriptor_idx] -> MUTF-8 bytes
   * (uleb128 length prefix, NUL-terminated). Descriptors are 'L...;'
   * form; the name is the inside, slash form kept verbatim. Non-ASCII
   * bytes (real MUTF-8 class names cannot contain them — the dex
   * descriptor charset is ASCII) drop the entry rather than decode it
   * into something a regex could misjudge.
   */
  private fun readDexClassNames(dex: ByteArray, out: HashSet<String>) {
    if (dex.size < 112) return
    if (dex[0] != 'd'.code.toByte() || dex[1] != 'e'.code.toByte() ||
      dex[2] != 'x'.code.toByte() || dex[3] != '\n'.code.toByte()
    ) return
    val buf = ByteBuffer.wrap(dex).order(ByteOrder.LITTLE_ENDIAN)
    val stringIdsSize = buf.getInt(56)
    val stringIdsOff = buf.getInt(60)
    val typeIdsSize = buf.getInt(64)
    val typeIdsOff = buf.getInt(68)
    val classDefsSize = buf.getInt(96)
    val classDefsOff = buf.getInt(100)
    if (stringIdsSize <= 0 || typeIdsSize <= 0 || classDefsSize <= 0) return
    // Region sanity: every table must sit inside the file.
    if (stringIdsOff < 0 || typeIdsOff < 0 || classDefsOff < 0) return
    if (stringIdsOff + 4L * stringIdsSize > dex.size) return
    if (typeIdsOff + 4L * typeIdsSize > dex.size) return
    if (classDefsOff + 32L * classDefsSize > dex.size) return

    for (i in 0 until classDefsSize) {
      val classIdx = buf.getInt(classDefsOff + 32 * i)
      if (classIdx < 0 || classIdx >= typeIdsSize) continue
      val descriptorIdx = buf.getInt(typeIdsOff + 4 * classIdx)
      if (descriptorIdx < 0 || descriptorIdx >= stringIdsSize) continue
      val dataOff = buf.getInt(stringIdsOff + 4 * descriptorIdx)
      if (dataOff < 0 || dataOff >= dex.size) continue
      // uleb128 length prefix (the DECODED utf16 size — skipped; the
      // bytes are NUL-terminated, so we read to the terminator).
      var p = dataOff
      while (true) {
        val b = dex[p].toInt() and 0xff
        p++
        if (b and 0x80 == 0) break
      }
      val start = p
      while (p < dex.size && dex[p].toInt() != 0) p++
      if (p >= dex.size) continue
      val name = decodeDescriptor(dex, start, p)
      if (name != null) out.add(name)
    }
  }

  /** 'Lcom/databerries/Foo;' -> "com/databerries/Foo"; any high byte
   * (non-ASCII) -> null (dropped, never mis-decoded). */
  private fun decodeDescriptor(dex: ByteArray, from: Int, to: Int): String? {
    if (to - from < 3) return null
    if (dex[from] != 'L'.code.toByte() || dex[to - 1] != ';'.code.toByte()) return null
    for (i in from until to) {
      if (dex[i].toInt() and 0x80 != 0) return null
    }
    return String(dex, from + 1, to - from - 2, Charsets.US_ASCII)
  }
}
