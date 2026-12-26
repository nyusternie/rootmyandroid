package com.rootmyandroid

import java.util.concurrent.TimeUnit

// apps/android/android/app/src/main/java/com/rootmyandroid/ProcessRunner.kt
// THE SCAN PIPE-DEADLOCK FIX (owner order 2026-12-25, TOP PRIORITY —
// admin-lane directive + docs/HANDOFF-2026-12-25-app-scan-pipe-deadlock.md).
//
// THE BUG (one mechanism, every receipt: Vito's 12T Pro, the Android
// 16/17 telemetry rows, redfin's clean byte-identical no-repro, the
// original December F-Droid all-unknown saga): runCommand used to read
// output AFTER waitFor — a child writing MORE than the OS pipe buffer
// (~64 KB; HyperOS/OEM prop-heavy getprop dumps cross it easily)
// blocks mid-write until the pipe drains, nothing drains it, the
// process can never exit, and waitFor burns the whole timeout. The
// screen then reports `timeout after 5000ms` — the exact signature of
// all three verified victims. A Pixel's small dump fits the buffer and
// finishes in ms, which is why redfin never reproduced it.
//
// THE FIX: drain BOTH streams (stdout + stderr — same hang class) on
// daemon reader threads WHILE waitFor runs, then join briefly and build
// the text. The CmdOutcome classification contract (timeout / exception
// / empty — the reason rides the wire as getpropError so support reads
// it straight off the user's screen) is UNCHANGED.

/** One command outcome: the text on success, or the classified native
 *  failure reason (timeout / exception class / empty output) — never a
 *  bare null. The reason rides the wire (getpropError) so support can
 *  read it straight off the user's screen. */
class CmdOutcome(val text: String?, val failure: String?)

object ProcessRunner {
  fun runCommand(timeoutMs: Long, vararg cmd: String): CmdOutcome {
    return try {
      val process = ProcessBuilder(*cmd).start()

      // Drain stdout on a daemon reader thread WHILE waitFor runs — the
      // pipe can hold only ~64 KB; a bigger child write blocks until
      // something reads it, and a blocked child can never exit. Reader
      // threads (not post-wait reads) are the only shape that cannot
      // deadlock on output size.
      val out = StringBuilder()
      val reader = Thread {
        try {
          process.inputStream.bufferedReader().forEachLine { out.append(it).append('\n') }
        } catch (_: Exception) {
          // The child died mid-line or the stream closed — whatever was
          // drained is what we have; never surface reader noise.
        }
      }
      reader.isDaemon = true
      reader.start()

      // Same hang class on stderr: drain it too, discard it (getprop
      // writes diagnostics there; su's PATH lookup writes nothing).
      val errDrain = Thread {
        try {
          process.errorStream.bufferedReader().forEachLine {}
        } catch (_: Exception) {
        }
      }
      errDrain.isDaemon = true
      errDrain.start()

      val finished = process.waitFor(timeoutMs, TimeUnit.MILLISECONDS)
      if (!finished) {
        process.destroyForcibly()
        CmdOutcome(null, "timeout after ${timeoutMs}ms")
      } else {
        // Process finished — give the reader thread a brief grace to
        // collect the tail (it normally ends the moment EOF arrives).
        reader.join(500)
        val text = out.toString()
        if (text.isBlank()) {
          CmdOutcome(null, "empty output")
        } else {
          CmdOutcome(text, null)
        }
      }
    } catch (e: Exception) {
      CmdOutcome(null, "exec failed: ${e.javaClass.simpleName}")
    }
  }
}
