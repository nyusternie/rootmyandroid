# HANDOFF 2026-12-21 — THE RELEASE TASK: v26.12.23 + the F-Droid update MR

**OWNER RULING (verbatim, 2026-12-21 evening):**
> "i want us to NOT USE THE BOT ON THE NEXT RELEASE AND GO THROUGH A
> MERGE REQUEST, THAT WE WAIT TO GET APPROVED! I CAN'T AFFORD TO JUST
> KEEP DOING TRIAL AND ERROR. WHEN YOU ARE READY CUT THE NEXT RELEASE
> AND PROCEED"

The mission: cut v26.12.23, then deliver the F-Droid update through an
MR **we** prepare, and WAIT for maintainer approval. The session ENDS
in the wait state — that is the deliverable, not a merged MR.

## 0. Read before anything

1. `.agents/skills/fdroid-submission/SKILL.md` — the complete MR lane:
   fork topology, the 13a preflight, every operational trap. Written
   live on 2026-12-18 during the !62803 attempt.
2. This doc + the AGENTS.md evening blocks (the F-Droid fact chain).

## 1. Release contents (master delta since v26.12.22)

- The app i18n scaffold, waves 1+2: `apps/android/i18n/` — en.ts
  **585 keys**, pure index.ts (resolveLocale/interpolate/t).
- **es.ts + ar.ts** — the first two locales (es = first complete
  locale, live-verified on redfin + owner-blessed; ar = first RTL
  locale, live-verified in real Arabic).
- `I18nManager.allowRTL(true)` wired at App module scope (30db693).
- The GURU 2-decimal rate-line copy (9018bba).
- The truthful rebalanced store listings (en-US 3788/4000, es-ES
  3998/4000).

## 2. BEFORE the tag — the RTL glyph-audit gate (unresolved)

Standing rule (recorded with the allowRTL + ar landings): **the release
train must not ship RTL before the glyph/direction audit passes.**
Resolve BEFORE cutting, one of two ways:
- Run the audit on redfin (ar per-app locale, walk the screens,
  catalog directional glyphs: chevrons `›`, back arrows, `↑ Up`,
  progress direction; fix the trivial direction-aware ones with tests),
  OR
- Get the owner's explicit sign-off to ship as-is (mirrored layout,
  some unflipped glyphs).
Demo mechanics: `adb shell cmd locale set-app-locales
com.rootmyandroid --locales ar` → force-stop → relaunch. Revert:
`--locales ''`. Note: force-stop fires the telemetry consent sheet
(stale 'active' marker = designed first-crash detection — tap Not now).

## 3. The cut procedure (mirror commit c92c7d5)

1. **Bump**: `apps/android/android/app/build.gradle` →
   `versionCode 20261223`, `versionName "26.12.23"` — 26.12.21 and
   26.12.22 exist, so **26.12.23** is next (date rule 10).
2. **Changelogs**: `fastlane/metadata/android/en-US/changelogs/
   20261223.txt` + CREATE `fastlane/metadata/android/es-ES/changelogs/
   20261223.txt` (es-ES has title/short/full from PR #20, no changelogs
   dir yet; machine Spanish per the rulings). Content = the user-visible
   delta: the app UI now follows the system language (Spanish and
   Arabic), the GURU rate-line display.
3. **Local gates** (app pushes trigger no CI — local gates are the
   gate): tsc 0 errors · jest 136/136 · eslint 0 errors · gate-10
   91/0 (`node tools/check-dead-controls.mjs App.tsx shared.tsx
   screens/*.tsx`).
4. **Quiet window** (all three repos' run lists + namecheap load), then
   push master → Web CI green (one wave per window; a MERGE IS A PUSH).
5. **Tag `v26.12.23` + push the tag** → android.yml auto-builds the
   RELEASE on the v-tag trigger and publishes BOTH flavor assets; the
   fdroid asset MUST be named exactly `app-fdroid-release.apk` (the
   recipe's `Binaries: v%v` pattern resolves it). The recipe's commit
   for the new entry = the FULL 40-char tag-point sha.
6. Verify the release assets + record sha256s.

## 4. The fdroiddata update MR — the owner's lane (NOT the bot)

**The bot race is real**: UpdateCheckMode: Tags — the bot runs ~daily
(last seen 12-21 09:13Z) and appends new tags by itself. The prior MR
!62803 ("Update Root My Android to 26.12.17", opened 12-18) was
**CLOSED not merged** the same day the bot appended 26.12.17 itself.
So: **push the MR promptly after the tag** — before the bot's next
cycle. If the bot appended first anyway, say so in the MR (the owner's
requirement — maintainer eyes on the update — still gets served).

Flow per the skill, no step skipped:
1. `cd /Workspace/fdroiddata && git fetch origin`
2. Compose the entry: copy the bot's canonical 26.12.3 format
   (`git show 22fb7ea977 -- metadata/com.rootmyandroid.yml`), swap
   versionName/versionCode/commit (full 40-char tag sha); bump
   CurrentVersion/CurrentVersionCode. Build recipe unchanged unless a
   build fact moved.
3. **13a preflight (mandatory)**: exact file →
   `metadata/com.rootmyandroid.yml`, sha256 it, `fdroid lint
   com.rootmyandroid` (the upstream trailing-spaces warning on the
   Binaries: line is their format, not ours), `fdroid scanner
   com.rootmyandroid -e > /tmp/scan.out 2>&1; grep -c 'ERROR:'
   /tmp/scan.out` — **count MUST be 0** (exit code lies; the count is
   the gate). The tested bytes are the committed bytes.
4. Branch LOCALLY from the origin/master sha (`git checkout -b
   com.rootmyandroid-26.12.23 <sha>`), cp the preflighted file in,
   commit. Verify `git remote get-url fork` =
   `git@gitlab.com:nyusternie/fdroiddata.git` (TRAP: stale remote
   pointers from other apps' sessions). Push by SSH.
5. MR via the **FORK project API** (`projects/89251913/merge_requests`,
   `target_project_id=36528`) — the upstream endpoint 403s.
6. Description = update-MR format (NOT the new-app template): what's
   new in 26.12.23, the localization story (es + ar dictionaries, the
   app follows the system language; consent-first telemetry posture
   proactively disclosed — off by default, no identifiers), in-repo
   exhibit links (never MR attachments), the Binaries URL note,
   AllowedAPKSigningKeys unchanged (1c59c433…).
7. **WAIT FOR APPROVAL.** Never merge, never edit the description
   after posting, never touch labels. Record the MR iid + URL.

## 5. The publish reality AFTER the MR merges (measured facts only)

- fdroidserver publish.py:367-386 — Binaries apps publish only after
  the **buildserver source-build + binary comparison** passes ("we
  build from source, and verify the apk contents against a developer's
  binary, and then publish their version if everything checks out").
- Index deploy cadence (ledger): 12-13 18:38Z → 12-16 17:31Z → 12-20
  20:13Z (2.5d, then 4.1d). MR merge does NOT mean instant publish.
- The 26.12.3 precedent (the only completed circuit): appended 12-10
  06:56Z → index insert 12-13 17:10Z → deployed 18:38Z ≈ 3.4 days.
- Pending in the recipe right now: 26.12.19 + 26.12.22 (bot-appended,
  awaiting their buildserver; 26.12.17 was removed by the maintainer's
  "keep latest" and never publishes). The live index still suggests
  20261203.
- **The falsifiable probe** (run after any deploy): fetch
  f-droid.org/repo/entry.json → newest diff in `diffs` → grep for
  com.rootmyandroid → present = published (note the `added` stamp +
  sha256 vs our release asset); absent = not yet.
- **The owner's phones**: the PIXEL 7 is the F-Droid phone (runs
  v26.12.3 — gets the notification only when the index carries
  something newer). redfin (Pixel 5) is the DEV phone — currently
  English per-app locale, running the 26.12.22+i18n build (sha
  2f8d3c3c…), account + plans intact.

## 6. Standing state at handoff (2026-12-21 ~20:00 UTC)

- master `15769eb`, all CI green (Web 50878745377 · android
  50878806751; last three pushes docs-only, CI-silent).
- Local gates: tsc 0 · jest 136/136 · eslint 0 · gate-10 91/0.
- F-Droid recipe (fdroiddata master): 26.11.30 · 26.12.3 · 26.12.19 ·
  26.12.22; live index: 26.11.30 + 26.12.3 only.
- MR lane: clear (!62803 closed 12-18, bot raced it).
- PR #20 merged (es-ES listing, authorship preserved); DiSoRcc's four
  hooks open in issue #21; his es.ts review invitation stands.
- The GURU rail / api asks (release endpoint, plan-crypto, telemetry
  tunnel) remain with the api lane — not this task.

---

## EXECUTION RECORD — 2026-12-21 ~21:00 UTC (the task is DONE; the MR
## is in the WAIT-FOR-APPROVAL state the owner ruled)

1. **RTL glyph audit — PASSED, live on redfin** (before the tag, per
   the standing rule). Fixes shipped as `f40941b`: pure helpers
   chevronFor/backMarkFor/dirMarkFor in i18n/index.ts (jest-pinned;
   140/140), logical marginStart/paddingStart on the chevron rows
   (NativeWind 4.2.7 has NO ms-/ps- mapping — verified in dist; inline
   style is the app's pattern for direction-dynamic values). Verified
   under ar: hub 6×`‹` + sub-screen 8×`‹` forward chevrons, 1×`›`
   back mark at the RIGHT edge (RTL start), 0 wrong-way glyphs; under
   en: 6×`›`, 0 strays (LTR parity intact). `↑ Up` unchanged
   (vertical glyph); copy arrows follow each locale's reading order
   (en/es `→`, ar `←` — already correct). The `◂` dir marker rides the
   identical isRTL+Text path proven by the other two glyphs + the
   jest pin (the Files listing lane was unreachable in this window:
   rootzd is down on redfin per the 12-20 handoff; SAF needs the
   holder's finger on the system dialog).
2. **Release CUT**: bump `2f4f946` (20261223 / "26.12.23" + en-US and
   FIRST es-ES changelogs), Web CI green (50887974979), verification
   build green (50888049091) and installed on redfin (sha 91919269…),
   tag `v26.12.23` at 2f4f94632933d20212129028a7ce1a1b001be11d —
   android.yml release build GREEN (50890103079) + fdroid recipe gate
   GREEN (50890103107). Assets: app-fdroid-release.apk 14,441,670 B
   sha256 0dbe8f6eecb440acef7cadacc48afc31bb0bc3a03d1e9052356ff685a371b089
   · app-appstore-release.apk 14,441,722 B. Binaries URL answers 200.
   Phone returned to English after the audit.
3. **13a preflight PASSED on the exact committed bytes** (recipe
   sha256 cedb54e259570b4c1cb4657b2a6e2e6e3b40932d5d5137c98a3b699ad5306674):
   fdroid lint clean (only the documented upstream trailing-spaces
   warning); fdroid scanner -e → ERROR count 0 (544 lines, 51 standard
   notices). Entry cloned from the bot's own format; only
   versionName/versionCode/commit changed + CurrentVersion bumped.
4. **MR SUBMITTED — !63475 "Update Root My Android to 26.12.23"**:
   https://gitlab.com/fdroid/fdroiddata/-/merge_requests/63475
   branch com.rootmyandroid-26.12.23 @ 1328ba4756 (pushed to the fork
   by SSH; MR via the fork API per the skill — the upstream endpoint
   403s). Description carries: what's new, the proactive consent-
   first telemetry disclosure, recipe notes, the reference-binary
   sha256, AND the owner-approved factual line asking about the
   pending 26.12.19/26.12.22 buildserver runs. **The bot race was WON**:
   upstream master had NO 26.12.23 when the MR opened — the update
   entered via the MR, exactly as the owner ruled. Pipeline running
   (merge_request_event: fdroid build byte-compare + check apk).
5. **THE STATE NOW — WAIT. Never merge, never edit the description,
   never touch labels.** The tripwire after the next index deploy
   (expected ~12-23/24 by the measured cadence): run the entry.json
   diff probe — our package appears ⇒ published; absent again ⇒
   escalate with the measured timeline (appended 12-20 15:26Z, deploys
   12-13/16/20 carried nothing, the 26.12.3 precedent passed in 3.4
   days) via the MR lane, then their forum.

6. **PIPELINE ROUND 2 — the fix, same evening.** The first pipeline
   (3230194636) failed ONE job: fdroid rewritemeta — the composed file
   lost the blank line before AllowedAPKSigningKeys (compose-script
   rstrip; every other job GREEN incl. fdroid build, the source-build +
   byte-compare). Fix commit `c4104927f5` on the MR branch adds exactly
   that line (proven locally first: fdroid rewritemeta + lint + scanner
   all pass on sha256 cdcaac46…; the local rewrite blob hashes matched
   their CI diff's). Pipeline 3230329674: **ALL 9 JOBS GREEN**
   (fdroid build, rewritemeta, lint, check apk, checkupdates…). The MR
   is fully green and awaiting maintainer review. The incident +
   the sharpened preflight set: docs/VIOLATIONS.md 2026-12-21 (b).
