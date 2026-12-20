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
- **NOT rolled to redfin — the phone left USB** (`adb: no devices found`).
  Pending: stage + `magisk --install-module` + reboot + verify (module.prop
  v26.12.20/11, binary hash, `account` usage present, relay lane up on the
  marker-driven aa95 identity, probe `id` → uid=0).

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
2. **redfin window** — roll module v26.12.20 + the on-device APK smoke
   (Relay lanes panel, same-account switch no-op path, share sheet with the
   `/r/<code>` link, scan regression check).
3. **Bot watch** — the 26.12.20 append + index deploy; then the admin lane's
   support reply.
4. Accountability review ordered by the owner after the release cut —
   priority-drift (web forensics during an F-Droid-first order) and the
   unprompted MR prep are the two on record this session.
