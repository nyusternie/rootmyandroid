package com.rootmyandroid

import org.junit.Assert.assertEquals
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test

// apps/android/android/app/src/test/java/com/rootmyandroid/ProcessRunnerTest.kt
// THE PIPE-DEADLOCK REGRESSION PIN (owner order 2026-12-25 —
// docs/HANDOFF-2026-12-25-app-scan-pipe-deadlock.md): a child emitting
// MORE than the OS pipe buffer (~64 KB) used to deadlock runCommand —
// the read happened AFTER waitFor, a blocked write could never finish,
// the process could never exit, and the scan burned the whole timeout
// (`timeout after 5000ms` — the exact signature of every verified
// victim: Vito's 12T Pro HyperOS, the Android 16/17 telemetry rows).
// No Xiaomi needed: the MECHANISM is provable right here — a synthetic
// 200 KB emitter through the REAL runCommand deadlocked pre-fix and
// must finish clean post-fix. Runs on the host JVM (unit-test source
// set); `sh -c` is POSIX-portable across CI + dev hosts.
class ProcessRunnerTest {

  /** THE regression: >64 KB output must NOT hang the wait. */
  @Test
  fun bigOutputDoesNotDeadlock() {
    val start = System.currentTimeMillis()
    val outcome = ProcessRunner.runCommand(5000L, "sh", "-c", "yes | head -c 200000")
    val took = System.currentTimeMillis() - start
    assertNull(outcome.failure)
    // `yes` emits "y\n" pairs; head cuts at 200000 bytes — the drained
    // text is ~100 000 lines, ~200 KB (allowing the reader's trailing
    // line handling), FAR past the 64 KB pipe buffer.
    assertTrue("drained length ${outcome.text?.length}", (outcome.text?.length ?: 0) > 100_000)
    assertTrue("run took ${took}ms", took < 5000L)
  }

  /** The three classified failure reasons keep their exact wire text. */
  @Test
  fun timeoutClassifies() {
    val outcome = ProcessRunner.runCommand(300L, "sh", "-c", "sleep 8")
    assertNull(outcome.text)
    assertEquals("timeout after 300ms", outcome.failure)
  }

  @Test
  fun emptyOutputClassifies() {
    val outcome = ProcessRunner.runCommand(5000L, "sh", "-c", "true")
    assertNull(outcome.text)
    assertEquals("empty output", outcome.failure)
  }

  @Test
  fun execFailureClassifies() {
    val outcome = ProcessRunner.runCommand(5000L, "/no/such/binary/anywhere")
    assertNull(outcome.text)
    assertEquals("exec failed: IOException", outcome.failure)
  }
}
