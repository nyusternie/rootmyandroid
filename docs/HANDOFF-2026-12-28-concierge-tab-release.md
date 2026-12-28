# HANDOFF 2026-12-28 — the Concierge tab + GURU History release (v26.12.28)

The full session record: the 4th dock tab (the web chat client ported into
the app), the GURU usage/billing screen, the peg-form law, and the
v26.12.28 release cut. Everything below shipped in the release unless
marked otherwise.

## 1. What shipped — the Concierge tab (owner order: "a NEW tab called Concierge, in it will be our chat client, same as we built into the right-side panel on Web")

Branch `concierge-tab`, merged to master at `4ff73cb`, tag `v26.12.28`.

- **apps/android/concierge.ts** — the pure core (jest-pinned): the
  support/guru wire client (the `{ok,status,data}` envelope + unwrap,
  identical bodies/headers to apps/web/src/lib/api.js), the
  resume/verify-code parsers (ported verbatim from support-code.ts +
  support-verify.ts), the thread registry (support-threads.ts semantics),
  the author mapping (§4.1-F1), the nudge predicate (2026-12-22
  amendment), the send/guru error classes, the nav-choice table, the
  quote-wire parser (r.85 mode + balance + the zero flag), `buildRows`.
- **apps/android/screens/ConciergeScreen.tsx** — the UI port. Anonymous
  64-hex bearers in `concierge_session`/`concierge_threads` app-private
  prefs (NEVER the account credential); ONE composer, three lanes:
  unsigned → the free Hazel lane (agentLane undefined), signed unpicked →
  `agent_lane: true` + the picker guard (the 2026-12-26 dead-air fix),
  signed picked → post + turn. Sage/The Elder/Hazel cards (sticky pick,
  AUTOMATED collapse, zero-balance CTA), pending_guru thinking row + 90s
  slow hint, receipts, failed-turn retry, server-owned choice buttons,
  email nudge + A1 verify, A0 save-code/resume (Share-as-copy — no new
  deps), multi-conversation registry sheet, long-payload consent sheet.
- **Owner rulings that shaped it (all 2026-12-28 chat)**:
  - Identity: anonymous bearer ≠ account; `account_number` auto-attached
    to quote/turn (API hard-requires it); threads separate from web; the
    A0 resume code is the only cross-surface bridge.
  - Scope v1: multi-conversation + A0 + email nudge + Hazel's chips — all
    in.
  - **Nav choices**: `/scan` → the app's own Scan tab; EVERY other route →
    the website guidance sheet — rich guidance, the URL as selectable
    text, **NO direct links** (the v1 web-only payments law; the owner's
    exact words on /pay: "RICH-MEDIA with clear guidance to visit the
    website BUT NO DIRECT LINKS").
  - **Poll ONLY while open** (4s chain, mounted + foregrounded; no
    heartbeat, no unread badge) — "we will probably extend your usage of
    Pushy, in the future".
  - Tab icon: the BELL (hotel service desk / help & support).
  - 402/top-up copy: plain text to the website.
  - "Concierge" is TRANSLATED per locale (hotel service desk concept).
- **The chips row** (review round 2): THREE quick actions on a horizontal
  scroller — 'Run the free scan' (→ the Scan tab), 'Help me root' (seeds
  "I want to root my phone — where do I start?"), 'Setup my AI harness'
  (seeds the Rootz harness question; "AI Harness" untranslated per the
  platform convention). Beacons: `concierge_root_guide`,
  `concierge_harness_guide`; the scan chip keeps web-parity
  `hazel_scan_offer_click` (detail `app_scan`). New beacons flow with NO
  api-lane coordination — the app collector accepts any name matching
  `/^[a-z0-9_.-]{1,60}$/` (verified in rootmyandroid-api
  src/lib/analytics.js `handleAnalyticsAppEvent`).
- **The pill balloon** (review round 3, owner report: "the buttons/pills
  now take up 1/3 of the screen"): MEASURED with uiautomator BEFORE
  theorizing — the HorizontalScrollView box spanned y1272–1899 = 627px
  (27% of the screen) for 72px of chips. Root cause: RN ScrollView's base
  style carries `flexGrow: 1` in BOTH orientations; fix = `style={{flexGrow:
  0, flexShrink: 0}}` (user style overrides the base array). Post-fix
  measured: 90px box. Lesson instance #2 of the measure-the-pixels law.
- **12dp padding** between the composer stack and the floating dock
  (root `pb-3`).

## 2. What shipped — the GURU History screen

Owner order: "a detailed usage/billing statement for the users, targeted
when they click on GURU balance in the HEADER" + retitle order: "change
'GURU Statement' to 'GURU History'".

- **Trigger wiring**: the header GURU chip opens the History modal when
  an account is signed in; the chip's 'Set up' state (no account) keeps
  the Account modal (creation lives there); the profile icon keeps the
  Account modal in every state.
- **Data**: `POST /v1/guru {account_number}` → balance + the 20 most
  recent `guru_ledger` rows (rootmyandroid-api src/lib/guru.js
  `getGuruBalance`; the api caps at 20 — stated honestly on screen). Zero
  API work; the endpoint was already live + public.
- **Pure core in apps.ts** (jest ×5): `parseGuruStatement` (µGURU strings
  verbatim, malformed rows skipped individually), `ledgerClassOf` (kind +
  the turn's agent slug → topup / Sage turn / The Elder turn / referral /
  voucher / the honest generic), `formatGuruDelta` (signed 6-decimal, point
  inserted, never Number()), `statementWhen` (locale-neutral local stamp).
- **Privacy law applied**: the ledger's `reference` column is NEVER
  rendered (payment ids + other accounts' numbers — the account number IS
  the credential, the /rewards masked-row law).
- Verified on-device against the owner's REAL ledger (view dump: balance
  1.334391, three Sage-turn rows with deltas + balance-afters, one old
  row rendering under the honest generic class).

## 3. The peg-form law (owner order 2026-12-28, FINAL after two same-hour amendments)

> `1.00 GURU = $1.00 USD` — NEVER parenthesized, ALWAYS explicit USD.

- Rationale (owner's words): the **`USD Value` display is the UNLOCKED
  side** (local-currency equivalents float later); **`USD` is LOCKED IN
  for `1.00 GURU`** — naming the currency in the peg line separates the
  locked rate from the floatable display. "We need to be specific about
  which currency currently."
- **Swept site-wide**: apps/android `acc_guru_spent` ×7 + the i18n.test
  pins ×7; apps/web the 7 `guru.ts` rate lines, the 7 `pricing.ts` pairs,
  `resident-gurus.astro`'s strong-wrapped peg, `llms-txt.ts` (the
  parenthesized aside → em-dash asides), the pricing-faq test pin.
- **The api lane still carries the OLD form** (grep-verified:
  `GURU_TAB_NUDGE` in src/lib/support.js:692 + the Sage/Elder/Hazel
  prompts in src/lib/agents.js:693/711): read-only repo → handoff filed
  **docs/HANDOFF-2026-12-28-api-guru-peg-copy.md** (every site with
  paths+lines; `support.test.ts`'s nudge fixture intentionally still
  byte-matches the LIVE api row and flips in the same window the api lane
  ships).
- Recorded in AGENTS.md (payments section + plans/economy section).

## 4. The v26.12.28 cut (owner GO + changelog sign-off, same session)

- **The sign-off package format was RE-RULED at this cut** (owner order
  2026-12-28): show ONLY the English changelog IN FULL; the other locales
  are LISTED (locale + max-line + file measurements), never re-rendered.
  The owner reads one text; the parity gates carry the translations.
  Skill §5 updated + committed.
- **The changelog** (owner edit at the cut moment: Added-only, the
  Improved peg bullet removed): 3 bullets ×7 locales (fastlane/metadata/
  android/<locale>/changelogs/20261228.txt), max lines 57/55/56/40/52/38/58,
  files 101–174 chars.
- **Version**: versionCode `20261228`, versionName `26.12.28`.
- **Gates**: Web CI green + deployed to Cloudflare Pages (13m45s — first
  pass RED on the KNOWN support.test.ts dead-air flake, `support.test.ts:
  1289` create-never-observed, 3 fails = one test's retry cycle + its
  guided-install sibling; diagnosed from the log, recovered with the
  documented rerun-failed-job; the ONE-CI-at-cut point resolved it exactly
  as the queue predicted). Android full CI green 6m26s (full workspace
  suite + testFdroidDebugUnitTest + both APKs). Cert gate GREEN (pinned
  upload key 1c59c433…). F-Droid recipe gate GREEN (30s).
- **Release**: v26.12.28 — `app-fdroid-release.apk` (14,631,538 B, the
  byte-reproducible reference, exact recipe name) + `app-appstore-release.apk`
  (14,631,526 B). Release APK installed on the Pixel 5 (versionName
  verified 26.12.28).
- **The load-storm wait**: the master push was GATED on the webhost
  calming (the api lane's vitest drove a 12-15 load storm; polled uptime
  until the 15-min avg hit 1.97, 1-min 0.00). VIOLATIONS (v) records the
  one branch push that went out during the elevated window.

## 5. The F-Droid watch (standing)

- The bot appends every tag on its own cycle — NEVER an MR from us.
- Baseline at session end (check-fdroid-public.mjs): the index last
  deployed 2026-12-26T17:10Z (33.6h before the cut). The appends for
  26.12.25/26/27/28 ride future index deploys (cadence 43–95h, median
  ~57h per append).
- Tripwire: `node apps/android/tools/check-fdroid-public.mjs` — probe the
  repo-APK 404→200 tripwire + the deploy timestamp on every session touch.

## 6. Open items / next-session queue

1. **The api-lane peg handoff** — await their `GURU_TAB_NUDGE` + prompts
   change; flip `apps/web/src/scripts/support.test.ts`'s fixture in the
   same window (docs/HANDOFF-2026-12-28-api-guru-peg-copy.md).
2. **F-Droid index watch** (above) — the 26.12.25/26/27/28 appends.
3. **The support.test.ts dead-air flake** — the real fix (fresh-Window
   refactor) stays queued; rerun-failed-job remains the interim.
4. **Concierge Pushy extension** (owner note: "we will probably extend
   your usage of Pushy") — a push lane to replace/extend the open-only
   poll; no design ruled yet.
5. **2027-01-07 analytics re-read** (pre-existing queue item).
6. The web beacons the app now emits (`concierge_root_guide`,
   `concierge_harness_guide`, the Concierge `screen_view`) will show in
   the admin dashboards — worth a glance at the next analytics read.

## 7. Device state at session end

Pixel 5 (redfin, `0C151FDD400648`): the v26.12.28 release build
installed (`versionName=26.12.28`, appstore flavor, upload-key signed).
The app sits signed-out of a support thread (the Concierge greeting
state) with the real GURU account present. No other device state was
touched.
