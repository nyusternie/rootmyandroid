# Pitfalls — every mistake this suite exists to prevent

Read this immediately before posting. A new pitfall is appended in the same
commit as the round that produced it.

## P1 — Wrong pool (2026-11-21)

**Symptom:** reviewed MRs carrying `New App` with zero notes; the pool is
`review-requested` + **fewest notes**.
**Gate:** `tools/pool.sh` + `tools/vet.sh` (phase 1).

## P2 — No network capture (2026-11-21)

**Symptom:** `INTERNET` apps reviewed without PCAPdroid; `ss` samples and
`strings` were offered as a substitute. They miss short-lived connections.
**Gate:** phase 5 — capture started before the first launch; the report states
the capture was running.

## P3 — Freeform prose instead of the template (2026-11-21)

**Symptom:** three reviews posted as prose, later rewritten in place.
**Gate:** `report-template.md` (verbatim wiki HTML), every row answered.

## P4 — Policy verdict on a self-hosted service (2026-11-22)

**Symptom:** "`TetheredNet` missing (client for a self-hosted server)" on
!56044. linsui, note 4294629299: *"TetheredNet doesn't apply to self-host
servers."*
**Gate:** `policy.md` rule zero. Evidence only, no anti-feature verdicts.

## P5 — The codequality filter that hides the warning (2026-11-23)

**Symptom:** entries were filtered with `grep -v 'R8 Marker'`, which also
removes `APK has no R8 Marker, R8 is not used` — the exact warning class our
own MR carried. The check reported "no warnings" while being structurally
unable to see one.
**Gate:** `tools/codequality.sh` classifies by **category**, never by
description substring.

## P6 — Severity is not a discriminator (2026-11-23)

**Symptom:** assuming `minor` means "informational". Permissions are `minor`
too; the warning and the permission rows share the severity. Only the category
(`r8_marker` vs `permission`) separates them.
**Gate:** `tools/codequality.sh` prints `CATEGORY :: description` and flags
unknown categories as `CHECK`.

## P7 — Installing the unsigned build artifact (2026-11-23)

**Symptom:** `tmp/<pkg>_<code>.apk` from the `fdroid build` artifact fails
`apksigner verify` (`Missing META-INF/MANIFEST.MF`); `fdroid publish` implants
the signature afterwards. Installing the upstream release instead tests the
wrong bytes.
**Gate:** `tools/mr-apk.sh` installs `tmp/binaries/*.binary.apk` and asserts
its certificate SHA-256 equals the recipe's `AllowedAPKSigningKeys`.

## P8 — Absolute claims from a single grep (2026-11-23)

**Symptom:** "`INTERNET` is used **only** by sync/pairing", "**nothing else**
opens a socket", "the **only** HTTP client" — each from one grep for a handful
of client libraries.
**Gate:** scope every claim to what was searched ("no other HTTP client is
referenced in `android/app/src/main`"), or cite each call site.

## P9 — Counts and line numbers by eyeball (2026-11-23)

**Symptom:** "14 entries" for a 13-entry report, "15" for 14; a manifest
comment cited as 20-23 when it spans 21-24.
**Gate:** counts come from `wc -l` / `jq length`; line numbers from
`sed -n 'A,Bp'` printed in the same command block that writes them.

## P10 — Policy row written without reading the policy (2026-11-23)

**Symptom:** "Features don't violate the Inclusion Policy" ticked before the
Inclusion Policy had been opened.
**Gate:** `policy.md` checklist; the row cites the licence file, the tracker
scan and the reproducible-build line.

## P11 — The wiki's removal question skipped (2026-11-23)

**Symptom:** no connection observed for Spunto, but the required question
("can `INTERNET` be removed?") was replaced by a weaker remark.
**Gate:** `policy.md` §Network — the question is part of the report when the
capture is empty.

## P12 — Expired artifacts (2026-11-23)

**Symptom:** the artifacts endpoint returned a 27-byte `404` for a two-day-old
pipeline.
**Gate:** phase 2 falls back to the job traces: `codequality` data lives in the
`check apk` trace as `generate_report` lines, and the byte-compare line lives
in the `fdroid build` trace.

## P13 — "clean" when the engines said nothing (2026-11-23)

**Symptom:** VirusTotal returns `malicious=0 harmless=0 undetected=66`; the
tempting sentence is "66 engines say it is clean". `undetected` means the
engine returned no verdict at all.
**Gate:** `policy.md` §Security scan — quote the four counters, never a
summary word. "0 malicious, 66 undetected" is the honest line.

## P14 — Uploading a large APK through the slow leg (2026-11-27)

**Symptom:** `virustotal.sh <apk>` stages the sample on the store host with
`ssh "cat > /tmp/vt-upload-<sha>.apk"`. For a 17 MB APK that copy ran at
~60 KB/s and the 55 s window killed it mid-transfer; the upload never
reached VirusTotal.
**Gate:** for anything over a few MB, fetch the artifact **on the store
host** instead of copying the workstation file: the CI artifact URL
(`/api/v4/projects/<fork>/jobs/<jid>/artifacts`) downloads there at full
speed, then `sha256sum` must equal the locally tested APK before uploading.
Measured 2026-11-27: 31 MB artifact in seconds on blackhost, 3.2 MB of 18 MB
in 53 s from this workstation.

## P15 — "reference: none" for an F-Droid-signed build (2026-12-03)

**Symptom:** `mr-apk.sh` printed `reference (install this): none` although
the artifact contained `tmp/signed/<pkg>_<vc>.signed.apk`. The script only
looked under `tmp/binaries/`, which exists for apps with upstream signatures
(reproducible builds). When the recipe has no `AllowedAPKSigningKeys`,
F-Droid signs the build and the artifact is `tmp/signed/*.signed.apk`.
**Gate:** the fallback is now in the script; the verdict line says "no
AllowedAPKSigningKeys — F-Droid signs this build" instead of a false
MISMATCH. Check `unzip -l` when the reference looks missing.

## P16 — uiautomator cannot dump an animating Flutter screen (2026-12-03)

**Symptom:** `uiautomator dump` returns `ERROR: could not get idle state`
for a Flutter game whose tiles animate every frame; the first dump after
launch worked, every in-game dump failed.
**Gate:** switch to screenshot evidence — hash the frames, measure region
brightness / colour centroids — and ask the owner to play the win path,
which a blind swiper cannot reach. Static overlays (the fail screen) dump
fine.

## P17 — several signed APKs in one artifact (2026-12-03)

**Symptom:** an ABI-split recipe (three `Builds` entries, `VercodeOperation`)
produces `tmp/signed/<pkg>_11`, `_12`, `_13` — different ABIs, different
versionCodes. `mr-apk.sh` picks one by sort order, which is not the device's
ABI.
**Gate:** `aapt2 dump badging <apk> | grep native-code` and install the APK
whose ABI matches `adb shell getprop ro.product.cpu.abilist`. Measured
2026-12-03: 11 = armeabi-v7a, 12 = arm64-v8a, 13 = x86_64.

## P18 — "offline" app that demands a server on first launch (2026-12-03)

**Symptom:** 24seven describes itself as offline-first, but the welcome
screen offers only "24seven server" and "CalDAV server", both leading to a
sign-in form; there is no local-only path, so the offline behaviour cannot
be exercised without a server.
**Gate:** before committing to a review, walk the first-launch path (or read
its source) and confirm every advertised feature is reachable without an
external account. This is the same filter that skipped Ephyra and Orbiter.

## P19 — core output not capturable on the test device (2026-12-03)

**Symptom:** AODLed draws a light on the always-on display; on redfin
`adb exec-out screencap` while the screen is asleep returns a 1080x2340
image with max pixel 0 — the AOD is not in the framebuffer capture. The
feature can be installed and configured but never observed.
**Gate:** probe the output medium first (`screencap` asleep, a test
notification, a widget) before writing a report; if it is invisible,
pick another MR rather than shipping a review that cannot say whether the
core works.

## P20 — canvas/WebView app: uiautomator bounds are not hit areas (2026-12-09)

**Symptom:** Naqbu's accessibility tree lists the title items and their
bounds, but the reported bounds collapse to `[136,77][136,77]` for most
nodes, and taps at the listed coordinates do nothing. The game is a
Capacitor WebView drawing to a canvas; the semantics layer does not match
the rendered hit areas.
**Gate:** when taps do nothing but the app is alive, switch to keyboard
input (DPAD/ENTER, TAB) and read the app's own key bindings from the
upstream source at the recipe's commit. For Naqbu: `Ctrl+S` save,
`Ctrl+X` save-and-title, `?` help, `M` messages, `i` pack, `c`
incantations; the title binds `S`/`G`/`V`/`A`. Verify each screen by
dumping the text, not by trusting coordinates.

## P21 — no negative claim without 100% certainty; ask the owner (2026-12-10)

**Symptom:** ImgEdt's Draw tool showed a stroke while drawing, but the canvas
returned to the unmarked image after `Done` and three `Save a copy` files were
byte-identical (`47c07ecf…`). The agent called it a possible "bug in this
build" instead of asking the owner to run the same flow by hand.
**Resolution:** the owner drew the same stroke by hand — it survived `Done`,
and `Save a copy` wrote `ad59cc59…`, 14,973 of 76,800 sampled pixels
different from the pre-draw file. The app was fine; the injected swipe was
the problem.
**Gate:** (1) when a flow cannot be driven or explained from the device, ask
the owner to perform that exact step and record their answer; (2) a negative
word ("bug", "broken", "defect") is allowed only when the evidence is
conclusive; (3) until then the note states only the action and the
observation, with hashes.

## P22 — system document pickers: hand the save to the owner (2026-12-10)

**Symptom:** Countersink's "Export as a spreadsheet" / "Back up to a file"
open `com.google.android.documentsui` in create mode, but the picker's
accessibility tree shows no file-name field and no Save button (only roots,
"More options → Sort by… / Show hidden files"). Two attempts ended in the
picker with no file written.
**Gate:** do not conclude the app's export is missing. Ask the owner to
complete the save (rule 9), then verify the produced file by pulling it and
reading its bytes — that is the evidence the report needs. The owner's save
produced `countersink-entries-2026-12-18.csv` and
`countersink-backup-2026-12-18.json` in one minute.
