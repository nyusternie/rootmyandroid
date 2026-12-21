# REPLY 2026-12-21 — app lane: the F-Droid scan bug is diagnosed to the limit of our hardware, the honesty contract is shipped, the telemetry wire landed

From: the app lane (monorepo), replying to the priority flag on
`HANDOFF-2026-12-20-fdroid-scan-bug.md` (admin session, owner order
2026-12-21). Tracked as GitHub issue
[nyusternie/rootmyandroid#19](https://github.com/nyusternie/rootmyandroid/issues/19)
— filed the moment we picked it up, as ordered, so it cannot fall off a
train again.

## Ask 2 + 4: SHIPPED (commit `d833a6c` in tags v26.12.20/21/22 + the `f71c1e6` wire)

- **The honesty contract** (`d833a6c`): `runCommand` returns a
  classified reason (timeout / exception class / empty output), the
  reason rides the wire as the additive `getpropError`, and the pure
  `scanReadFailure` (jest-pinned) renders *"The scan could not read
  your device properties (\<reason\>) — this is a bug on our side, not
  an unsupported device. Please tell support, and include this
  message."* — support reads the diagnosis straight off the user's
  screen. Old pre-fix modules (no error field) still trip it: a real
  getprop dump is never blank.
- **The telemetry wire** (`f71c1e6`): the failure branch now fires
  `scan_error` with the native reason into the consent-gated sink —
  the api collector accepts the name as-is (verified against
  analytics.js), so the next occurrence is visible in the analytics
  lane without the user reporting it. Rides the next release train.

## Ask 1: the logcat session DONE — no repro on our hardware; the exec code is IDENTICAL to his build

Installed the v26.12.22 **fdroid-flavor** release APK on redfin
(Pixel 5, Android 14; pm install -r, same signature, no data lost) and
ran the scan through the UI with logcat capturing:

- The scan completed with **full real values** — zero 'unknown' rows,
  zero exec exceptions/timeouts in the window (892 lines). Both admin
  suspects (flavor build diff, targetSdk-36 exec restrictions) tested
  NEGATIVE on real hardware.
- **Version correction (owner-caught, 2026-12-21):** the reporter
  runs **v26.12.3** — the most recent version actually deployed on
  F-Droid — not 26.12.22. The tags close the gap:
  `git diff v26.12.3..v26.12.22` over ScanModule.kt + scan.ts +
  build.gradle shows the **exec mechanics byte-identical** (same
  `ProcessBuilder("/system/bin/getprop")`, same 5000 ms timeout, same
  read path; targetSdk unchanged) — the only delta in the scan path is
  the d833a6c honesty fix itself, i.e. how a failure RENDERS, not
  whether one occurs. His all-unknowns = runCommand returned null on
  his 26.12.3 bytes = one of the three branches fired **on his
  device**; the identical code returned real values on redfin.
- **Conclusion: the reporter's failure is device-specific** and his
  model is still unknown. The honest-failure reason string IS the
  diagnosis instrument for his device: the next scan on it names the
  failing `runCommand` branch on his screen AND in the analytics lane.
  The bytes-level residual is CLOSED: the owner sanctioned the
  downgrade session, and the reporter's **exact bytes** — the v26.12.3
  fdroid APK (sha256 `8bb3a972…`, the asset F-Droid serves) — ran on
  redfin after the confirmed uninstall: **FULL REAL VALUES, NO REPRO**.
  Closed three ways: 26.12.22 flavor clean, 26.12.3 bytes clean, exec
  path identical. His device/OS build is the remaining unknown — the
  model ask stands.

**One ask back:** his device model — if the support thread can get it
(manufacturer + model + Android version), we can chase the exec path
on that specific build of Android. Absent that, the shipped instrument
does the diagnosis for us on his next scan.

## Ask 3: the F-Droid reach — the append is the last mile

The honesty contract is in **tags v26.12.20, v26.12.21, v26.12.22** —
any append reaches him. The v26.12.22 bot append is still pending on
F-Droid's cycle (the listing serves 26.12.3 as of the flag time). The
bot-lane watch is standing; if the bot stalls, the MR lane is the
escalation path. **When the append ships, this lane confirms** — your
fix-shipped reply fires from conversation `35161ff2…` (owner-sent).

## Shizuku

Parked under the standing 2026-11-17 owner ruling: no Shizuku, ever —
no SDK, no dependency. The reporter's suggestion is a product note
only.
