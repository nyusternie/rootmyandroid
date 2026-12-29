# HANDOFF 2026-12-21 — SESSION END (the localization-to-release session)

The session in one line: **the app went multi-language (es + ar, the
first RTL locale), the F-Droid publish question got a measured-fact
answer, and the v26.12.23 release was cut and submitted to F-Droid
through an APPROVED-PATH merge request (!63475) that won the bot
race.** The session ends in the WAIT state the owner ruled.

## 1. The commit chain (all Web CI green or docs-silent)

| commit | what |
|---|---|
| `f70b645` / `b978c75` | app i18n scaffold waves 1+2 (585-key en dictionary) |
| `9018bba` | the verbiage rulings + GURU 2-decimal rate line |
| `0c22ed8` | PR #20 merged (es-ES store listing; authorship preserved) |
| `d084b46` | en-US listing rebalance + es-ES fix |
| `b44d8fe` | r.120 NOWPayments minimums (record lives in the ADMIN repo) |
| `5f2c79c` | **es.ts landed** — live-verified on redfin, owner-blessed |
| `30db693` | `allowRTL(true)` — mirroring proven by coordinates |
| `16e37dc` | **ar.ts landed** — the first RTL locale, real Arabic |
| `15769eb` | the F-Droid answer REWRITTEN from measured facts + VIOLATIONS |
| `f40941b` | **the RTL glyph audit fixes** (direction-aware glyphs) |
| `2f4f946` | **version 26.12.23** + the en-US + first es-ES changelogs |
| `f7fa258` | the release-task execution record |

Tag: `v26.12.23` at `2f4f94632933d20212129028a7ce1a1b001be11d`.
Release assets: `app-fdroid-release.apk` 14,441,670 B sha256
`0dbe8f6eecb440acef7cadacc48afc31bb0bc3a03d1e9052356ff685a371b089` ·
`app-appstore-release.apk` 14,441,722 B (sha256 via the release digest).

## 2. The F-Droid state — measured facts, no guessing

- The publish gate for Binaries apps (their code, publish.py:367-386):
  **source-build-then-compare** — every version needs their buildserver
  to build from source and verify against our binary before the index
  carries it. Deploy cadence: 12-13 → 12-16 → 12-20 (2.5d, 4.1d).
- 26.12.3's completed circuit: append 12-10 06:56Z → index 12-13
  17:10Z → deploy 18:38Z ≈ 3.4 days. 26.12.17 was removed by the maintainer's
  "keep latest" (never publishes). 26.12.19 + 26.12.22 sit in the
  recipe awaiting their buildserver runs; our app is absent from all
  monitor build-stage pages (not failed — not yet run).
- **MR !63475 "Update Root My Android to 26.12.23" is OPEN + FULLY
  GREEN**:
  https://gitlab.com/fdroid/fdroiddata/-/merge_requests/63475
  (branch `com.rootmyandroid-26.12.23` @ `c4104927f5`; description
  carries the owner-approved factual line asking about the pending
  19/22 buildserver runs). **The bot race was WON** — upstream master
  had no 26.12.23 when the MR opened. Round 1 failed ONLY fdroid
  rewritemeta (a compose-script whitespace bug; fdroid build + byte-
  compare were GREEN even then); the one-line fix `c4104927f5` was
  proven locally first and pipeline 3230329674 is **all 9 jobs GREEN**.
- 13a preflight (sharpened same session): lint + scanner ERROR 0 +
  REWRITEMETA content-stable — final recipe sha256 `cdcaac46…`.
  The missing-rewritemeta incident: docs/VIOLATIONS.md 2026-12-21 (b).

## 3. THE STANDING STATE — what the next session watches, in order

1. **MR !63475**: pipeline (fdroid build byte-compare + check apk) →
   maintainer review → approval. NEVER merge, NEVER edit the
   description, NEVER touch labels (owner ruling).
2. **The bot residual race**: the checkupdates bot (~daily, last seen
   12-21 09:13Z) may still append 26.12.3 *23* to master while the MR
   is under review — the !62803 precedent (closed as redundant when
   the bot appended first). If that happens the version enters via
   the bot: record it honestly and continue watching the pipeline.
   After the MR merges, CurrentVersion 26.12.23 makes the bot idle.
3. **The deploy tripwire** (next index deploy expected ~12-23/24): run
   the entry.json diff probe — our package appears ⇒ published (the
   Pixel 7, the owner's F-Droid phone on v26.12.3, gets the
   notification); absent again ⇒ escalate with the measured timeline
   via the MR lane, then their forum.
4. DiSoRcc's four hooks in GitHub issue #21 (es-ES paragraph review,
   the Device-control translation, the app es.ts review, joining
   translate.rootmyandroid.com).
5. DE + ES web dictionaries (complete-or-nothing per
   LOCALIZED_ROUTES); the M3 visual pass on the Pixel 5 (owner
   window); the `◂` dir-marker on-device exercise needs the SAF grant
   (the holder's finger) — jest-pinned meanwhile.

## 4. Devices + standing facts

- **redfin (Pixel 5, dev, `0C151FDD400648`)**: English, runs the
  26.12.23 verification build (sha `91919269…`); account + plans
  intact. The rootzd root lane is DOWN on it (12-20 handoff).
- **Pixel 7 (owner's F-Droid phone)**: v26.12.3 — first notification
  when the index carries anything newer.
- Local gates: tsc 0 · jest 140/140 · eslint 0 errors · gate-10 91/0.
- fdroiddata checkout `/Workspace/fdroiddata` sits on branch
  `com.rootmyandroid-26.12.23` (post-push); the skill owns its traps.
- CI at session end: Web 50887974979 green · android release
  50890103079 green · recipe gate 50890103107 green.

## 5. The session's incidents (all recorded in docs/VIOLATIONS.md)

- The two F-Droid analysis errors (the partial-read "smoking gun" +
  the snapshot-timing guess) — measured out, gates sharpened.
- The bash `-m` quoting incident (the `$1` loss) — single-quote rule.
- All earlier incidents per the localization session doc §4.
