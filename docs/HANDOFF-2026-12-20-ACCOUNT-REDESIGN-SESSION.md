# HANDOFF 2026-12-20 (late night) — THE ACCOUNT REDESIGN SESSION: every ruling, in order

To: the next session (fresh context). From: the E2E-session continuation.
The AGENTS.md "SESSION STATE 2026-12-20 (LATE)" block is the summary; this
doc carries the rulings a future agent MUST honor when touching these
surfaces. Account numbers live in chat only (rule 3a).

## 1. The web fixes (all deployed, owner-verified)

- **PayPal v6 beta drift (the night's only upstream break):** PayPal's
  moving `web-sdk/v6/core` renamed `createInstance`'s key `client-id` →
  `clientId` between the 12-19 verification and 12-20. Symptom: the
  checkout banner with an EMPTY console (our catch swallowed the
  SdkInitError silently). Diagnosis: the owner's live probe —
  `SdkInitError: must provide either clientToken or clientId` — + the
  current bundle (`clientId` ×36, `client-id` ×0). Fix: the renamed key
  + the one bare await (`createPayPalOneTimePaymentSession`) gained the
  boot failure banner so a future beta move reports instead of dying
  invisibly. Owner-verified: buttons render.
- **/account remembers the number:** the page WROTE
  `rma.guardian.account` on every create/lookup but never READ it back —
  the scan page (r.67) did. Fixed: valid stored number prefills + the
  auto-lookup fires via a cancelable synthetic `submit` event
  (`requestSubmit` is absent from the pinned DOM lib types — run
  50599339146 died ts(2349); revert-first per 13e, re-landed clean).
- **GURU balance display:** `guru-balance` span on /account +
  `formatMicroUsd` wiring post-payment; the owner's balance renders
  1.337 → (post-turn) 1.336501.

## 2. The µGURU unit system — challenged, re-derived, settled

The owner challenged the unit math after a real 1000× blunder by the
assistant ("~0.81 left" — subtracted 525 µGURU as if 0.525 GURU). The
settled chain, every line now live-verified:

- 1 µGURU = 0.000001 GURU = $0.000001 = **1 micro-dollar = 1,000 nUSD**
- The model price tables are NANO (token prices are sub-micro: Sage
  210/42/700, Elder 2590/259/13300 nUSD/token — the 2026-12-20
  owner-signed re-peg); the ledger is MICRO (6-decimal display,
  Int-safe, honest `ceil(nusd/1000)` rounding).
- Why both: nano because a token costs less than a micro-dollar; micro
  because a balance should read like dollars, fit an integer, and round
  honestly. One unit for both breaks either the margin math or the
  display/Int.

The blunder itself is accountability-review material (a stated number
with no derivation — corrected in-session with receipts; the owner's
trust concern is on record).

## 3. The AI-turns E2E (the mission's last phase — COMPLETE)

Live chain (receipts also in HANDOFF-2026-12-20-E2E-TESTING.md):
conversation `13f05f21…` → Sage quote $0.000465 (assisted) → real turn
`complete` in ~4 s → receipt $0.00049868 → 499 µGURU charged → ledger
**1337000 → 1336501 byte-exact**. BE-1's NanoGPT rail is live. Finding
shipped as the quote-cap-exceed handoff; the api team resolved it by
locking **actual-cost charging + estimate language** — our web copy
swept (widget ×5 strings, /guru intro + nonRefundableNote ×4 locales,
api.js comment; zero cap-promises remain). NOTE: under estimate
language the quote may under-shoot the actual — that is the honest
consequence of their branch choice, and the copy now says so.

## 4. THE AGENT-BILLING RULING (final — re-ruled same night)

- Interim (superseded, preserved for the record): "ONLY ROOTZ LITE/PRO
  GET ZERO GURU-BILLED, ONLY WHEN ROOTING AND UN-ROOTING."
- **FINAL (owner): "I DECIDED IT MADE SENSE TO GIVE ALL PLAN USERS FREE
  ACCESS TO ROOTING/UN-ROOTING AUTOMATION WITH OUR GURUS"** — ANY
  active plan (Guardian Lite/Pro, Rootz Lite/Pro) × rooting/un-rooting
  topic = $0.00 covered on BOTH surfaces (chat + automated rail);
  everything else GURU-billed, no-plan holders included.
- Rooting/un-rooting scope (confirmed): the workflow + directly
  supporting questions (root-method selection, un-root/return-to-stock,
  Magisk/bootloader/unlock guidance). Android-adjacent help (firewall,
  backups, app management) is NOT covered.
- The api team's lock (their cb5ad1e): lexicon classifier, fail-closed →
  billed, identical evaluation at quote + run, `covered: true|false` on
  the wire. Our handoff
  (docs/HANDOFF-2026-12-20-api-agent-billing-domain.md) is amended to
  match, supersession noted inline.
- Our r.85 widget rework (per-turn coverage instead of account-level
  automated mode) waits for their wire — do not guess it.

## 5. The app Account surface — three owner-review rounds

All rulings, in force:

1. **The GURU wallet + Plan-time SPLIT** (owner: "this makes PERFECT
   sense now"): `GURU balance` panel (balance in caps; `Value` = the
   EXACT USD mirror via `formatGuruUsd` — identical digits, point
   moved; `Spent on` carries `(1 GURU = $1)` per the owner's placement
   order) + caption "No auto-renewal, no auto-charge — top up anytime
   at https://rootmyandroid.com/guru". `Plan time` panel: **individual
   labeled rows per active plan — `Current plan` / `Time remaining`**
   (the owner's explicit wording) + the prepaid caption. Ruled OUT by
   the owner: turn-by-turn spend history + turn-price previews — "WE DO
   NOT WANT THAT" — no further GURU details beyond these rows.
2. **"Device storage used" LEFT "Your account"** — it was a strict
   subset duplicate of the Backups section's full Used/Free/Total
   StatFs panel (its natural home). Deleted, not moved.
3. **Plans = compact rows, not feature-list cards** (the lists were
   "cluttering the screen"): one row per plan (name, price, term), a
   `›` chevron affordance (owner: "need some indication that they are
   clickable"), and **tap → the M3 bottom-sheet detail** (the
   ConfirmSheet scaffold; features + price/term + the honest
   no-auto-renewal line + the plain-text buy URL, r.15 — the URL is
   TEXT, never a tappable payment link). Dedicated upsell screens were
   considered and rejected: the app cannot sell (r.15) — the web
   /pricing page IS the upsell surface.
4. **THE WIPE INCIDENT + GATE:** "Create new account" fired instantly
   with NO confirmation and replaced the stored number (owner:
   "everything INSTANTLY got WIPED! THAT IS A HORRIBLE UX"). Nothing is
   destroyed server-side — the number is re-enterable — but the defect
   was real: the button now opens a **ConfirmSheet warning** naming the
   exact consequence + the masked current number, per the 2026-11-29
   every-confirmation-is-a-bottom-sheet ruling. The scan-sync number
   field (ScanScreen) can ALSO replace a stored number unguarded —
   same class, NOT yet ruled; flag to the owner before touching.
5. **Direct re-entry:** a 16-digit input + "Use this account" renders
   in the Your-account panel **only when no account is stored**
   (replacing an existing number stays behind the Create-new gate).
   Fail-closed validation, the same honest error text as scan-sync.
6. **THE ACCOUNT TAB IS REMOVED (owner-ruled).** 3-tab bar: Scan ·
   Device · Files (amends the 2026-11-29 fixed-4-tab ruling — record
   it as such). The profile modal (GURU chip + profile icon) absorbs
   Invite/Backups/Devices in tab order; `AccountTabScreen` is deleted;
   the Device-hub deep links (`openTab('account')`) open the modal
   via the App-level mapping lambda.
7. **r.16 truthful-fdroid — SUPERSEDED SAME NIGHT (owner order):**
   r.16 first un-hid the REAL balance chip + REAL GURU/plan panels on
   the fdroid flavor. The owner then ruled **FLAVOR CONVERGENCE — the
   fdroid flavor gates NOTHING**: both builds are feature-identical
   (Create-new-account, Plans catalog, PRO badges, shared subtitle;
   the "no billing UI" note deleted). Verified against F-Droid's own
   live pages before shipping: the Inclusion Policy contains ZERO
   paid/paying prohibitions; the only hard rule is proprietary
   tracking/ad SDKs — already satisfied app-wide (ML Kit is gone,
   both flavors run ZXing); NonFreeNet is declared in our recipe.
   The anti-resurface law is in AGENTS.md (payments section): **no
   feature may ever be forked by flavor** — the flavor PAIR stays
   only for F-Droid's buildserver + byte-compare. Shipped as
   v26.12.21.

## 6. Rule-15 scrub (owner order: "ZERO need to present this in the UI")

The account-model inspiration source's name removed from 14 live
surfaces: the app Account line, home + guardian FAQ answers ×4 locales,
/agents ×3, a support.ts comment, llms-txt. Fastlane store metadata was
already clean. The INTERNAL-RECORD mentions (AGENTS.md history lines,
HANDOFF docs) remain unscrubbed pending the owner's call — rule 15's
letter covers them, but they are the owner's own historical ruling
text; do not rewrite without an explicit order.

## 7. State at session end

- **v26.12.21 + v26.12.22 BOTH RELEASED same night.** 26.12.21 = the
  flavor convergence (f71972f); 26.12.22 = the updater release
  (f3a935b: the in-app update sheet + the always-visible account-switch
  field + the Plans-row fix). Both: android.yml + the F-Droid recipe
  gate GREEN, both APKs attached, user-facing notes live.
- **THE UPDATER IS PROVEN END-TO-END ON-DEVICE** (the same night, on
  redfin): sheet -> consent -> 14 MB download -> package/signer/
  versionCode verify -> the OS installer -> Play Protect "Harmful app
  blocked" (first time Protect ever saw our signature — screenshot
  /tmp/playprotect-harmful-blocked.png; the app has never shipped via
  Play) -> owner tapped "Install anyway" -> 26.12.22 running. The
  account-switch field also owner-verified ("worked PERFECTLY!!") and
  the phone now carries the owner's real account again.
- **The Play Protect pre-warn** (owner ruling: prepare the user, give
  clear "Install anyway" guidance) is committed (7e4ba58) and rides the
  NEXT train — a sheet-copy line only reaches users already running a
  build that has it, so the 26.12.22 -> next-release transition update
  still shows the un-warned sheet once. REMOVAL CONDITION (owner):
  delete the pre-warn after the Play Store deployment retires the
  Protect screen. The Play publishing lane is owner-ruled "SOONER than
  later."
- F-Droid's last index was 96.6h old at the v26.12.21 cut — their bot
  will append the NEWEST tag (26.12.22 now) on its next cycle,
  skipping 26.12.20/21. The fdroid-flavor swap-install visual smoke is
  still queued (owner window).

- Phone (redfin): NOW RUNS v26.12.22 (installed through the updater
  itself — see above) with the owner's real account; the r.16 build
  `e69293ba…` sits at /data/local/tmp but cannot be downgrade-installed.
  The fdroid-flavor SWAP-INSTALL visual smoke is still queued (owner
  window; both flavors are feature-identical since the convergence).
- The session's web-evening tail (post-release): the /harness gating
  copy + the /scan owner adjustments + the M3 migration — all shipped,
  live-verified, and recorded in
  docs/HANDOFF-2026-12-20-WEB-LANE-M3-EXECUTION.md.
- Gates (final): jest 115/115, tsc clean, eslint 0 errors, gate-10
  91/0; android.yml green at v26.12.22; web CI green on the final
  head (the estimate sweep + everything deployed).
- API-team closures acknowledged: knowledge-base injection (gated,
  inert until admin ships the table), quote + billing contracts locked,
  GlitchTip timer fix + **F12 gate cleared — the /v1/telemetry tunnel is
  LIVE; our web crash lane is active end-to-end**, runner rescued,
  queued-command co-sign delivered.
- Still open: F-Droid bot append for 26.12.20 (their cycle) → then the
  admin lane's scan-fix reply; the accountability review (now includes
  the 1000× math blunder + the skipped-local-gates CI incident);
  the fdroid swap-install smoke; the internal-record scrub call.
