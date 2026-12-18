# Review procedure — phases with exact commands

Every phase is read-only against fdroiddata. The only write is the single
report comment at the end. Timeouts stay ≤ 60 s; poll in tight bursts.

## Phase 0 — refresh the rules

```bash
glab api "projects/fdroid%2Fwiki/wikis/Tips-for-fdroiddata-contributors%2FReviewing-new-apps" \
  | jq -r .content > /tmp/wiki-review.md
```

Read it. If it disagrees with this suite, the wiki wins and `pitfalls.md` gets
an entry.

## Phase 1 — pick candidates

```bash
.agents/skills/fdroid-review/tools/pool.sh 25        # ranked by note count
.agents/skills/fdroid-review/tools/vet.sh 58329      # one candidate, full vetting
```

`vet.sh` prints: MR state, head pipeline, non-system note authors each marked
`MAINTAINER` or `OUTSIDER`, and a verdict line. Candidates with an `OUTSIDER`
comment have already been reviewed by a community tester — skip them.

Also skip when a maintainer's note is an open request to the author ("use the
full commit hash", "setup abi split", "choose a better category"): the MR is
not ready for a device. Pipeline must be green.

## Phase 2 — the APK

```bash
.agents/skills/fdroid-review/tools/mr-apk.sh 58329
```

What it does and why it matters:

- The `fdroid build` artifact contains `tmp/<pkg>_<code>.apk` (**unsigned** —
  `fdroid publish` implants the signature later) and
  `tmp/binaries/<pkg>_<code>.binary.apk` (**the developer reference binary**,
  which is byte-identical to what publish ships).
- Install the reference binary and verify its certificate SHA-256 against the
  recipe's `AllowedAPKSigningKeys`. The tool prints the comparison.
- Never install the upstream release APK: it is not what this MR ships.

If the artifact has expired (404), the job trace still carries the report and
the `fdroid build` trace still carries the byte-compare line.

## Phase 3 — static pass on that APK

```bash
AAPT=$(ls -d /Workspace/Android/Sdk/build-tools/*/ | sort -V | tail -1)aapt2
"$AAPT" dump badging <apk> | head -6              # package, version, minSdk
unzip -l <apk> | grep -oE 'lib/[^/]+/' | sort -u   # per-ABI inventory
unzip -qo <apk> 'classes*.dex' -d /tmp/x
cat /tmp/x/classes*.dex | strings | grep -oE 'https?://[a-zA-Z0-9._-]+' | sort -u
cat /tmp/x/classes*.dex | strings \
  | grep -ioE '[a-z0-9._/]{0,30}(firebase|appsflyer|adjust|amplitude|mixpanel|onesignal|sentry|bugsnag|crashlytics)[a-z0-9._/]{0,30}' \
  | sort -u
```

Tracker hits are usually false positives (`fontWeightAdjustment`,
`SelectionBoundsAdjuster`, `adjustMetaAfterKeypress`): quote the matched symbol
in the report, never just the count. Flutter keeps URLs in `libapp.so`
(Dart AOT), not in the dex.

## Phase 4 — Code Quality

```bash
.agents/skills/fdroid-review/tools/codequality.sh 36528 <pipeline_id>
```

Prints every `generate_report` entry as `CATEGORY :: description`, then a
verdict. Read it before the device: it is where the permissions list and the
APK URL come from. Known-informational categories: `abi_size`,
`application_attribution`, `permission`, `signing_key`, and `r8_marker` when
the marker is present. Anything else is printed as `CHECK` and must be
explained in the report.

## Phase 5 — device

```bash
adb devices -l                                   # note model + Android version
adb install -r <reference-binary.apk>
```

Start PCAPdroid **before** the first launch, for `INTERNET` apps:

```bash
adb shell monkey -p com.emanuelef.remote_capture -c android.intent.category.LAUNCHER 1
# tap Start (VPN consent once), confirm the button now reads Stop
```

Then launch the app under test, exercise the described functions, and read the
capture filtered by the app's label (toolbar → Search → app name). `No matches`
is a finding, not a failure: it means zero connections.

UI driving is `uiautomator dump` + `input tap`; never screenshot into context.
Compose text fields may have no `EditText` until focused; `content-desc` is
often the only label. Long presses need `input motionevent DOWN/UP`, not
`input swipe` with identical coordinates.

## Phase 5.5 — ask the owner for help (rule 9)

Some steps cannot be driven by the agent: a system document picker with no
save control, an OS consent dialog, a canvas gesture that ignores injected
touches, hardware (camera, BLE, NFC), a screen that needs a finger.

**Ask. Do not work around it and do not write a hedged sentence.**

How to ask:

- one message, numbered steps, each step a single action;
- say exactly what to report back (a file name, "is the stroke still
  there?", "leave that screen open");
- name the feature it verifies and why it matters;
- put the highest-value step first — an export that writes a file beats a
  cosmetic toggle.

After the owner acts:

- verify the result yourself where possible: pull the file and read it,
  decode the QR, hash the image, dump the screen. The owner's word plus
  your bytes is the evidence;
- if the result contradicts what you observed, record both and the
  resolution (P21 is the model: injected swipe vs hand-drawn stroke).

Never ask the owner to run something you can run yourself; never split
into several rounds of questions what one numbered list can carry; never
treat the owner's answer as a substitute for evidence you can collect.

## Phase 6 — permissions on use

Refuse every optional runtime permission and check the app still works:

```bash
adb shell dumpsys package <pkg> | grep -E "(CAMERA|RECORD_AUDIO): granted"
```

The permission must be requested only when its feature is used, and a refusal
must degrade gracefully. Record both the dialog text and the fallback text.

## Phase 7 — crash sweep and cleanup

```bash
adb logcat -d | grep -c 'FATAL EXCEPTION'
adb logcat -d | grep -ci 'ANR in'
# stop PCAPdroid (tap Stop), verify the VPN is gone
adb shell dumpsys connectivity | grep -ic 'VPN CONNECTED'
```

## Phase 7.5 — security scan (VirusTotal)

```bash
.agents/skills/fdroid-review/tools/virustotal.sh <apk>
```

The tool runs the API calls **on** blackhost (fallback apecsdev), so the
key never leaves the credential stores. With an APK argument it looks the
hash up, and on `404` it **uploads the sample** and polls the analysis
until the counters are available (owner ruling 2026-11-24: always obtain a
real scan; "unknown to VirusTotal" is not an acceptable final row when a
sample exists). If the analysis is still running after the poll window,
re-run with `--analysis <id>`. A hash-only argument cannot be uploaded and
reports `404` as such.

Phrase the row from the stats, exactly: `0 malicious` and `N undetected`
are different facts. `undetected` means the engine returned no verdict;
writing "N engines say clean" for an `undetected` result is a false claim.

## Phase 8 — report

Compose from `report-template.md`. Before posting, run the `pitfalls.md`
checklist. Post ONE comment per MR; if you must correct your own comment,
update it in place (`PUT .../notes/<id>`) instead of adding a second.

Then append `rounds/YYYY-MM-DD.md`.
