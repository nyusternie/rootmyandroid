# Session end 2026-12-20 — the v26.12.20 RELEASE CUT + the F-Droid bot lane (owner-ruled)

The release-train session that closed the post-launch E2E gaps. Read together
with `HANDOFF-2026-12-20-E2E-TESTING.md` and the CO-SIGN doc; this file is
the record of what SHIPPED and what the next session owes.

## 1. The v26.12.20 release — CUT, LIVE, VERIFIED

- Tag `v26.12.20` at `5d4fca8` (version bump: versionCode 20261220 /
  versionName 26.12.20 + changelog `20261220.txt`). android.yml run
  `50586291059` GREEN (5m24s). GitHub release `v26.12.20` carries BOTH APKs:
  - `app-fdroid-release.apk` — 14,313,762 B, sha256
    `b3c23b3db9529bdfe427db77d472e0f4ffef65e2b710a4750aa237f42524bb7b`
    (THE Binaries asset the fdroiddata recipe rebuilds)
  - `app-appstore-release.apk` — 14,313,806 B, sha256
    `1b23d1e0554205128ff0e7aebc0d44abbe49eba6bc70cc59a6b14d8fdc15ba4d`
  - Hashes via the GitHub digests API (the blackhost curl leg is dead —
    the known sustained-transfer trap; do not retry it).
- 26.12.20 ships: the scan honesty fix (the 10-day-old F-Droid all-"unknown"
  report — a failed getprop now renders an explicit failed-read state with a
  reason wire field; conversation `35161ff2…` gets the "fix shipped" reply
  from the ADMIN lane once the listing updates), the Device-hub Relay lanes
  panel + one-tap Switch Account (pair-first), and the referral-wired share
  sheet.

## 2. F-Droid: the BOT lane (owner ruling, verbatim: "IF THE BOT QUALIFIES,
THEN USE THE BOT")

- **No update MR.** The bot qualifies: it appended 26.12.3 (`22fb7ea977`)
  and 26.12.17 (`74d637b057`) on its ~daily cycle, and it BEAT our own
  26.12.17 update MR (ours `62803` was closed superseded). The MR lane is
  owner-ordered escalation ONLY (the skill's own rule).
- The recipe in fdroiddata master is current at 26.12.17;
  `CurrentVersion: 26.12.17`. The bot will append the 26.12.20 entry
  (tag-point sha `5d4fca8…`, Binaries → our release asset) on its next pass.
- Then the F-Droid index deploy publishes (measured 43–95 h cadence; last
  deploy 2026-12-16 — the next window is due). NOTHING on our side gates it.
- Watch: `node apps/android/tools/check-fdroid-public.mjs` (prints PUBLIC +
  version state); MR lane is the escalation path ONLY if the bot stalls.

## 3. rootzd module v26.12.20 — BUILT, PUBLISHED, NOT YET ROLLED to redfin

- rootzd.yml dispatch run `50577769073` GREEN (1m1s). Prerelease
  `rootzd-preview` carries `rootzd-magisk-module-v26.12.20.zip`
  (1,158,166 B, sha256 `9ebef8f0b980364c4eeb17a989aa938dbd56eee5dd3bd3b598e1f28fda5b40ca`,
  matches SHA256SUMS) — binary sha256 `7e11f92670e6adb3975fdf2dd3130aa8c13f18d30921f368664900b889d4ec04`.
- Carries: the `account <16 digits>` op (fresh-identity switch, pair-first,
  DESTRUCTIVE-class, never relay-approvable) + the command-rail
  canonical-form gate (backslash/control-byte lines refused on FORM before
  the guard — the CO-SIGN finding fix).
- **ROLLED TO REDFIN + VERIFIED LIVE 2026-12-20 (the owner's device window,
after the release cut):** staged zip sha256 on-device = published
`9ebef8f0…` byte-exact; `magisk --install-module` + reboot; module.prop
  v26.12.20/11; binary sha256 `7e11f926…` matches SHA256SUMS; daemon up
  post-boot (paired marker = the current account). E2E probe through the
  PRODUCTION relay: session_info `name=Pixel 5 tier=root version=v26.12.20`,
  `id` → `uid=0(root) context=u:r:magisk:s0`, exit 0. The account op
  verified BOTH ways: local CLI + in-app (Device-hub Relay lanes panel →
  Switch with the pre-filled same account) → the honest no-op `ERR already
  paired to this account — nothing to switch` rendered in the app; marriage
  untouched. Interactive-lane parity preserved by design (the rail-only FORM
  gate leaves the interactive fall-through alone — verified: the attempt-1
  mangled line still executes interactively, `npm` → 127). NOTE (by
  construction, not a bug): no-op account attempts return before the audit
  write (account.rs:101 vs :103) — real switch attempts log ATTEMPT/ABORTED.

## 4. Landed this session (all CI green unless noted)

- `e75f0b3` — rootz preflight fixes (duplicate `relaySwitch` declaration;
  RelayIdentityTest archive-stamp expectations — 'T' IS alphanumeric, the
  daemons are byte-compatible with rootzd's `is_ascii_alphanumeric`).
- `0641360` — rootzd rail canonical-form gate (`line_is_canonical()` in
  commands.rs, FORM refusals audit-logged, truth-table tests; NOT the
  allowlist-only flip — that stays the owner's call).
- `5d4fca8` — the 26.12.20 version bump + changelog (tag cut here).
- Earlier same-session commits (already recorded in the E2E docs): the
  relay re-pair (new device `aa95e62b…`, E2E probe uid=0 verified), the
  rootzd account op (`40c2c8c`), the Rootz Switch Account flow (`f9710ae`),
  the main-app Relay lanes panel (`8d3dbfc`), the ShareSheet referral
  (`dd73c0e`), the queued-command CO-SIGN (`4c488cf`), the widget
  "Resident Gurus" rename + 24-hour human-reply note + the scan honesty
  fix (deployed LIVE via run `50577477191` green).

## 4-bis. The v26.12.20 APP on-device smoke — ALL PASS (same window)

- Install: appstore APK via host curl (the leg worked this time) → adb
  push → on-device sha256 `1b23d1e0…` = GitHub digest at every hop →
  `pm install -r` Success.
- Real GURU chip renders 100.00 (appstore real-state flavor).
- SCAN regression PASS: all rows filled (Pixel 5 (redfin) / Android 14 /
  UP1A.231105.001.B2 / Unlocked + verified-boot detail / Rooted + Magisk
  heuristic / Integrity Failing).
- SHARE chain LIVE: the once-ever gate had already been consumed on the
  26.12.19 install (`share_prompt_state=asked` — correct no-prompt);
  re-armed via root pref clear + fresh session → the sheet fired post-scan
  → system chooser carries the REAL message: "…free, right in the browser,
  no root needed. https://rootmyandroid.com/r/MMJKE7 @RootMyAndroid_"
  (the live referral code, /r/ link live in EXTRA_TEXT).
- RELAY LANES PANEL LIVE: "Your app account •••• •••• •••• 0159",
  "rootzd identity married to •••• •••• •••• 0159", "rootzd device
  aa95e62b5fcf…" — NO mismatch warning (app account == daemon marriage).
  The Switch ConfirmSheet renders the pair-first + archive + audit-logged
  disclosures; executing with the pre-filled same account completed the
  full-path no-op (above).
- Post-smoke daemon health: 5 procs, audit tail clean.

## 5. fdroid-gate on the tag: red → FIXED (runner box, not the recipe)

The `F-Droid recipe gate` (fdroid-gate.yml) fired on the v26.12.20 tag and
failed at venv creation — `ensurepip is not available`: the **namecheap
runner box never had `python3-venv`** (the workflow was verified on the OLD
blackhost 2026-11-16; the [self-hosted, blackhost] label moved 2026-12-18).
Same class as the 12-18 AVX + cargo-PATH discoveries. Fixed:
`apt-get install -y python3-venv` on the box, job rerun → **GREEN (50s)**,
`rewritemeta` says the recipe is canonical and stable. The gate red never
touched the bot lane (the bot reads fdroiddata, not our gate), but the tag's
run record is now green. NOTE: our committed recipe copy still ends at
26.11.30 — pre-existing drift since the bot's own 26.12.3 append (the bot
owns the appends in THEIR repo; our copy is only the gate's format subject).

## 6. Open items for the next session

1. **webhost runner is DEAD** — the Web CI for `5d4fca8` (run `50578226784`)
   failed with "runner lost communication" AFTER type-check + tests passed
   (infra, not code). On the VM: the systemd --user units claim active but
   `pgrep` finds NO runner process (the old nohup fragility pattern; VM load
   spike visible in the 15-min avg). Fix + rerun the job when the owner
   re-opens web work. NOT touched this session — owner order: F-Droid first.
2. ~~redfin window~~ **DONE this session** (module roll + APK smoke —
   §3/§4-bis above).
3. **Bot watch** — the 26.12.20 append + index deploy; then the admin lane's
   support reply (`35161ff2…`).
4. **Rail FORM-gate live proof — api-lane ask**: queue ONE mangled line
   (e.g. `\necho form-probe\n`) via `queueDeviceRun`; the v26.12.20 consumer
   must complete it `refused-form`. Fixture-proven + binary-string-proven;
   the live rail round needs their tool.
5. Accountability review ordered by the owner after the release cut —
   priority-drift (web forensics during an F-Droid-first order) and the
   unprompted MR prep are the two on record this session.

## 6. Post-cut updates (same night)

- **Discipline block LANDED**: the owner approved five hard blocks and they
  now live in the GLOBAL Pi-harness AGENTS.md as §9 (9.1 PRIORITY LOCK,
  9.2 HOLDS ARE TOTAL, 9.3 PREPARATION IS ACTION, 9.4 ANSWER FIRST, 9.5 NO
  INVENTED ESTIMATES — owner order 2026-12-20). They bind every lane,
  every session, every project.
- **AI-turns phase**: the test account's GURU balance was adjusted to
  **1.337 GURU** (owner, 2026-12-20 — down from 100, "too much for
  testing"). Account carries Rootz PRO ×365d; relay lane up on
  `aa95e62b…` + heartbeat live — the phase is ready when ordered.
- **Admin-reply trap (explicit)**: the next F-Droid index deploy may serve
  **26.12.17 first** (it lacks the scan fix — the fix rides 26.12.20). The
  reporter's "fix shipped" reply in `35161ff2…` MUST wait until the STORE
  (not GitHub) serves 26.12.20 — verify with
  `node apps/android/tools/check-fdroid-public.mjs` before the admin lane
  fires it.
- **fdroid-flavor smoke**: the appstore flavor was smoked on redfin (scan,
  share `/r/` chooser, Relay lanes panel, Switch no-op). The fdroid flavor
  (everything-free copy, same surfaces) is an OPTIONAL swap-install —
  ~10 min, same signature, phone window permitting.
- **The bot-lane economics (owner Q&A, same night)**: an MR would only
  accelerate the metadata append — the store arrival gates on F-Droid's
  own build + deploy cycles, untouched by either lane. The bot qualified
  (proven appends 26.12.3/26.12.17; it beat our 62803). Bot appends
  newest-only at pass time: 26.12.9 and 26.12.19 are skipped forever —
  acceptable (cumulative supersets); the MR lane stays reserved for
  catch-this-deploy emergencies.
