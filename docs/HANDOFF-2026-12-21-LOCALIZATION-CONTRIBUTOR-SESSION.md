# HANDOFF 2026-12-21 (evening) — the localization + verbiage + contributor session

**Read AFTER compaction. This segment continues
`docs/HANDOFF-2026-12-21-SESSION-END.md` (the earlier close-out).**
Everything below shipped same-day, all CI-green or CI-silent as marked.

## 1. The commit chain (master, nyusternie/rootmyandroid)

| Commit | What | CI |
|---|---|---|
| `5951968` | The localization-plan REPLY doc (admin handoff read in full + verified; corrections banked) | docs-only, silent |
| `f70b645` | **App i18n WAVE 1** — `apps/android/i18n/` (en.ts 229 keys + pure index.ts: resolveLocale/interpolate/t; RN 0.88 locale read via `I18nManager.getConstants().localeIdentifier` wired once at App module scope; locales ship ONLY complete — every locale file typed `typeof en`, the same compiler law as web; ZERO new deps); PLAN_CATALOG → planCatalog() function; swept shared.tsx + App.tsx + AccountScreens + ScanScreen; parity proven mechanically (229 values byte-exact vs pre-change sources) | `50852825842` green |
| `9b39d80` | Wave-1 records (AGENTS.md + reply doc §2.6a) | docs-only, silent |
| `b978c75` | **App i18n WAVE 2** — the ten Device-hub screens swept; en.ts 229→585 keys (356 added); parity proven both ways (349 byte-exact fragments + 7 restructured interpolations proven at render level); tsc caught one duplicate-key collision (trackers_db_failed was wave-1's — screen row renamed to trackers_status_*); pure-module pinned literals stay English v1 (scan.ts tokens, privacy.ts labels/stateLabels/RELAY_CUT_WARNING, apps.ts compStateLabel/shareSheetMessage/maskAccountTail — moving them = deliberate follow-up with test updates) | `50857254943` green |
| `9018bba` | **Verbiage wave** — GURU 2-decimal law (app rate line `1.00 GURU = $1.00`, pin updated; web dicts already obeyed; the wallet BALANCE keeps its exact 6-decimal ledger display — a balance, not a price, flagged not changed); fastlane en-US corrected per rulings 6+7 (F-Droid paragraph rewritten for FLAVOR CONVERGENCE; NonFreeNet ruled wording), tightened to 3996/4000 (ruled additions alone measured 4104); **CONTRIBUTING.md created** (v1; the owner caught my CONTRIBUTOR.md miss — the standard is CONTRIBUTING.md, verified against fdroiddata + the npm ecosystem + GitHub's native behavior) | `50864753841` green |
| `0c22ed8` | **PR #20 MERGED** (squash, authorship preserved — DiSoRcc's es-ES store listing; his `action_required` CI approved via `gh api --method POST …/runs/<id>/approve` — bare `gh api` does GET and 404s) | run cancelled (see §4) |
| `d084b46` | **The same-session es-ES fix + the §G rebalanced en-US listing** — es-ES: the two stale paragraphs corrected in HIS voice (the English source changed under his translation), tightened to 3998/4000 (my machine-Spanish paragraphs were the trimmed parts); en-US: the G3-approved rebalance at 3788/4000 — NEW Device-control section (G1), approved trims (G3), the G2 api.github.com sentence REMOVED per the owner's reversal, "The only network destination is rootmyandroid.com" RESTORED; + `docs/HANDOFF-2026-12-21-api-release-endpoint.md` (the updater-correction handoff) | `50866683136` green |
| `b44d8fe` | r.120 NOWPayments minimums recorded + the VIOLATIONS entry for the merge+fix same-lane cancel | docs-only, silent |

## 2. The rulings (owner, this segment — verbatim where load-bearing)

1. **GURU amounts carry 2 decimals** — `5.00 GURU`, rate line `1.00 GURU
   = $1.00`. The wallet balance keeps its 6-decimal exact display
   (balance ≠ price; changing that is a separate explicit ruling).
2. **Cape line STAYS.** Acceptance tone: warm/direct/no emoji. es-ES =
   generic Spanish (covers es-US/es-MX).
3. **CONTRIBUTING.md** (the standard filename) — created, iterate over
   sessions.
4. **Fastlane listing corrections** (F-Droid-build paragraph false since
   flavor convergence; NonFreeNet: "optional cloud-based services:
   account sync and backup storage" / "The cloud services are NOT FREE
   software (FOSS)").
5. **§G:** G1 YES (Device-control section). **G2 REVERSED into a
   correction order** — "why is the app talking directly to
   api.github.com and NOT via our API? UNLESS THERE IS 'TECHNICAL
   BLOCKAGE' THIS MUST BE CORRECTED IMMEDIATELY" — answered honestly:
   no technical blockage (a zero-backend convenience at build time);
   handoff delivered (§1, d084b46); our swap is ONE COMMIT when the
   api lane's route ships. G3 YES as approved (minus the G2 sentence).
6. **PR #20: merge now + WE fix the two false paragraphs ourselves +
   his native review invited** (the false text was OUR stale source,
   not his error; F-Droid publishes metadata only on version-append,
   measured 43–95h — a same-session fix beats the window by days).
7. **translate.rootmyandroid.com join request** delivered to the
   contributor in the issue #21 update (owner instruction).
8. **r.120 NOWPayments minimums** (informational relay, recorded in
   AGENTS.md): $1.00 accepted on 18 coins; web binds to $1.00-only
   copy, no USDT/wallet copy, never hard-code snapshot minimums — the
   dynamic-chips queue item CLOSED as platform-owned; XMR-vs-plan-rail
   floor (> $1.00, plans start at $2.00) flagged unprobed.

## 3. The public record (posted)

- PR #20 acceptance: issuecomment-7922133583 (merged-thanks + the
  two-paragraph story + his review invited, commit link d084b46).
- Issue #21 update: issuecomment-7922136300 (structure landed — 585
  keys, `es.ts` typed `typeof en`; three invitations: the app-UI
  translation, **his first assignment** = translate the new
  Device-control section, the translate.rootmyandroid.com join).
- The verbiage draft is preserved at
  `docs/HANDOFF-2026-12-21-VERBIAGE-RULINGS.md` (the /tmp copy was the
  owner's editing surface; every ruling in it is EXECUTED).

## 4. Incidents + gates (VIOLATIONS.md updated, b44d8fe)

- **The merge+fix same-lane cancel** (repeat of the wave-3 class): my
  fix push went up 65s after the merge push — cancel-in-progress killed
  the merge's run (50866462004); my run (50866683136) carried the full
  superset tree. Gate sharpened: **A PR MERGE IS A PUSH** — after
  `gh pr merge`, wait for the merge-triggered run to reach green before
  the next same-lane push.
- Cosmetic: bash ate `$1` in the b44d8fe commit message
  (positional-parameter expansion — reads ".00 accepted on 18 coins").
  Single-quote `-m` strings carrying `$`.

## 5. The queue (next context starts here)

1. **The api lane's release endpoint** (handoff
   `docs/HANDOFF-2026-12-21-api-release-endpoint.md`): the updater
   rides OUR origin the moment their route is live — our swap = one
   commit (`LATEST_RELEASE_API` + `parseLatestRelease` fixtures if the
   native shape). The listing's "only network destination" sentence is
   truthful again once it ships.
2. **DE + ES web dictionaries** — the next big wave (9 sections × 2
   locales, must ship COMPLETE per the LOCALIZED_ROUTES lockstep);
   best-effort machine quality per the no-native-review ruling.
3. **DiSoRcc's answers** — his review of our two es-ES paragraphs, the
   Device-control section translation, the app `es.ts`, the platform
   join. All four hooks are in issuecomment-7922136300.
4. **App release train** (owner-gated version bump): i18n waves 1+2 +
   the GURU law + (later) the updater fix ride the next version; the
   phone (redfin, v26.12.22 appstore, sha e7ab90f9…) runs the pre-i18n
   build — identical English rendering, no visual delta.
5. **F-Droid bot watch**: the next version append syncs the NEW listing
   text (en + es-ES) to the store shelf.
6. **M3 visual pass** — READY on the Pixel 5 now (both themes via the
   system dark toggle); gates the RTL/AR phase.
7. Updater correction → then the Play Protect pre-warn deletion stands
   (Play publishing lane); admin's `b87ec2e` rerun still wants a quiet
   window; e2e.test.ts testTimeout raise when the web lane is next
   touched.

## 6. Critical context

- Web CI = one wave per window (cancel-in-progress; MERGES COUNT).
  Latest green: `50866683136`. Local gates before every push: `npx
  vitest run`, `npx astro check` (grep the `- 0 errors` line, never
  tail), `node tools/check-web-styling.mjs`; app lanes: tsc + jest
  (127/127) + eslint + gate-10 (`node tools/check-dead-controls.mjs
  App.tsx shared.tsx screens/*.tsx` = 91/0).
- The app has NO CI on push (dispatch-only workflows) — the local gates
  ARE the gate; the root `pnpm test` (`pnpm -r test`) runs android jest
  in web CI: web 319 + android 127 + ios 1 + GA 4.
- F-Droid full_description limit: **4000 chars** — measure with `wc -m`
  (multi-byte chars); the shipped files sit at en 3788 / es-ES 3998.
- i18n parity tooling lives at /tmp/parity-check*.mjs (recreatable:
  fragment-check every en.ts value against `git show HEAD:<file>`,
  collapse `\s+` and `{' '}` first; render-level proof for
  restructured interpolations).
- The wave-2 pure-module boundary (scan.ts/privacy.ts/apps.ts pinned
  literals stay English v1) is DELIBERATE — moving any is a follow-up
  with test updates, never a silent sweep.
