# HANDOFF — SESSION END, 2026-12-21 (the coverage campaign complete)

The record for the next session. The earlier same-session work (the relay
pair-loop fix shipped as rootz 26.12.21, F-Droid issue #19 closed three
ways on hardware, the PayPal redirect fix owner-verified, the web-runner
setup-node wedge permanently fixed, the M3 migration, the consent-first
updater v26.12.22, the account redesign) is recorded in
`AGENTS.md`'s "SESSION STATE 2026-12-20 (LATE)" section and in
`docs/HANDOFF-2026-12-20-ACCOUNT-REDESIGN-SESSION.md` — this document
covers the second half of the session: the all-lanes rulings, the GURU
open top-up, the payment-rail closures, and THE COVERAGE CAMPAIGN.

## 1. THE COVERAGE CAMPAIGN — COMPLETE (the owner's order, answered)

Owner order, verbatim: 18% coverage is *"ENTIRELY UNACCEPTABLE — WE
NEED AN IMMEDIATE PLAN TO GET IT ABOVE 80% AND PRERABLY [sic] ABOVE
90%."*

**Delivered the same day: 91.87% lines at the final push (91.96% on the
post-deploy verification run — v8 provider run-to-run jitter), 28 test
files, 319/319 tests, floor ratcheted to 91, zero script files left at
0%.** Both targets beaten: >80% and >90%.

### The plan (admin-lane handoff, their repo)

`docs/HANDOFF-2026-12-21-web-coverage-plan.md` (admin repo — read-only
channel) diagnosed the root cause: a 7,613-line denominator with
`src/scripts/` (5,419 lines, 19 files) at 0% — the framework-free page
scripts had never had a single test. Phases: 0 = honest floor + the
ratchet gate; 1 = lib stragglers; 2 = the DOM wave (the six biggest
scripts, then the rest); 3 = the 90% grind.

### The wave log (every wave pushed through green CI, one per window)

| Wave | Commit | Content | Delivered | Floor |
| ---- | ------ | ------- | --------- | ----- |
| 0+1 | `1ea8ef4` (run 50832792695) | honest floor + ratchet gate in `vitest.config.js`; harness-relay.ts 0→100% (15 tests, REAL protocol crypto: FakeWebSocket stub + the exported daemon role answering the client hello, every error path) | 23.13% | 23 |
| 2.1 | `1475b05` | support.ts 0→83% (13 tests) — the widget: anonymous create + save-code card, resume probe-then-store, neutral 401/404, `?supportid=` exchange + URL spend, Guru tab quote→consent→pending→receipt, AUTOMATED Sage-only, email nudge + 32-hex verify | 41.36% | 23 (held) |
| 2.2 | `662e1ef` | harness.ts 0→98.6% (20 tests) — r.102 402 as its own state, 404-vs-fallback distinction, `__harness_model__` command wire, relay probe | 50.29% | 50 |
| 2.3 | `7131800` (run 50837942697) | scan.ts 0→92.5% (14 tests) — yume-chan WebUSB mocked at the module boundary, the ANALYSIS core real (redfin-shaped fixtures), every failure path, the r.46 free save | 57.12% | 57 |
| 2.4 | `e68f734` | guardian.ts 0→95.8% (12 tests) — the two DISTINCT 404s, 20-row paging, manifest-gated /app linking | 62.85% | 62 |
| 2.5 | `0506063` + fix `59eb804` | terminal.ts 0→93.4% (16 tests) — REAL ChaCha20Poly1305 AEAD round-trips, welcome-bound-to-identity (pubkey-hash = device id), approval_required hand-sealed, tamper-inside-base64 | 68.51% | 68 |
| 2.6 | `2236f69` (run 50842182352) | account.ts 0→96% (17 tests) — create/lookup, r.67 restore, the crypto rail wire + clearing rules, the PayPal return capture | 72.87% | 72 |
| 2.7 | `c722ae2` (run 50843651531) | audit.ts 94% + deposit.ts 99.4% (the REAL panel: BIP-21 URI + real QR, the poller STOPS on finished) + analytics.ts 82.5% (the beacon wire contract) | **82.33% — past 80%** | 82 |
| 3 | `4c6fc9c` (run 50845485269 GREEN + deployed) | checkout.ts 95.9% (clientId kebab-form death pinned; the REDIRECT flow — no popup), guru.ts 91.5% (integer µGURU wire strings), payment.ts 100%, app-detail.ts ~96%, downloads.ts ~98%, referral.ts ~97%, telemetry.ts ~92% (the REAL beforeSend scrubber) | **91.87%** | **91** |

### The standing rules that rode the plan (bind every future session)

1. **Never delete a test to go green.** No exceptions.
2. **No denominator games** — no widening coverage globs with data
   files, no `exclude` additions.
3. **Behavior over lines** — every test pins a wire contract, a copy
   string, or a UI state, not line count.
4. **The ratchet raises, never lowers** — every phase raises the floor in
   `apps/web/vitest.config.js` to its delivered level; the gate was
   verified live (fires at 30 when set, passes at the real floor).
5. **One wave per CI window** — `web.yml` has `cancel-in-progress: true`
   on its concurrency group; a same-lane push KILLS the in-flight deploy
   (incident + gate in `docs/VIOLATIONS.md`, commit `5f3af6a`).
6. **The Phase-2/3 DOM test architecture is LAW** (see §2 below).

### Incidents (all in docs/VIOLATIONS.md)

- The wave-3 self-cancel (`5f3af6a`): pushed wave 3 while wave 2's run
  was mid-DEPLOY — `cancel-in-progress` killed it. Gate: the hold rule
  applies to the SAME lane; one wave per window.
- The wave-5 astro-check tail miss (`59eb804`/`2236f69`): the local gate
  output was read with `tail`, the errors line scrolled off, a type error
  shipped, run 50841102321 went red. Gate: astro check's "- 0 errors"
  line is read EXPLICITLY (`grep -E "^- |error ts"`), never with tail.

## 2. The DOM test architecture (load-bearing, reuse exactly)

- **A fresh happy-dom `Window` per test** (`vi.stubGlobal` for
  document/window/localStorage/location) + `win.happyDOM.close()` in
  `freshStart` AND `afterEach` — stale windows leave armed 450 ms debounc
  timers that phantom-double a later test's call counts (measured in the
  guardian suite).
- **Per-file pragma** `// @vitest-environment happy-dom`; happy-dom
  **21.0.4 exact-pinned** (rule 8) in apps/web/package.json.
- `vi.resetModules()` + a dynamic `import()` of the module under test
  per test — the support widget builds its DOM AT IMPORT TIME; modules
  that register DOMContentLoaded on import get it dispatched manually
  after the import.
- **Fetch stubs are routed `vi.fn`s** and the /v1 legs run through the
  REAL `src/lib/api.js` client — the tests assert the WIRE
  (`{account_number, amount, pay_currency}`, the `x-support-token`
  bearer, the µGURU integer strings), never a re-implementation.
- **Drive the UI with real DOM events** (`click()`, `input` dispatch,
  form `submit`).
- **Hidden note states are asserted via `.hidden === false` on the
  specific element** — NEVER via body.textContent (it matches hidden
  elements; the "coverage lie" caught in review).
- **Polls are deterministic**: deliver pending+completed states in ONE
  poll payload — the 4 s scheduled poll exceeds `vi.waitFor`'s window;
  never depend on timers (use one real 550 ms sleep only where the
  450 ms debounce itself is the behavior under test).
- **Read the real module sources for wire formats BEFORE writing
  tests**: resume code = 96-hex (32-hex id ++ 64-hex token) vs resume
  token = 64-hex; verify code = 32-HEX (not 6 chars); copy uses U+2019
  typographic apostrophes ("couldn't find that chat" breaks the match).
- **The terminal/E2E domain facts**: e2e frames are JSON + base64
  (tamper tests flip INSIDE the base64 `d`, not the envelope); the
  welcome must answer the hello the session is bound to (latest retry
  hello); `approval_required` is daemon→client-only and is hand-sealed
  as raw JSON; device id = pubkey hash — `processWelcome` aborts on
  mismatch. Real-crypto deps: `@stablelib/*` (NOT `@noble/*`).

## 3. The all-lanes rulings 2026-12-21 — EXECUTED

Commit `2759817`, run 50830717592 green + live-deployed:

1. **Rootz LITE $2.00/30d** (amends r.41's $2.50). Sequencing rule
   honored: the live api catalog served `price_amount: 2` (their
   `aaf2705`) BEFORE the $2.00 display flip shipped. The stale "Rootz
   Lite is not sold on the web" line is dead — /pricing shows the LITE
   card, /account sells every catalog plan.
2. **Money-decimal law**: explicit decimals everywhere ($2.00, never
   $2). **LITE/PRO all-caps law**: the tier label is caps wherever
   user-facing. Swept: i18n ×4 locales, Pricing.astro, llms-txt, the
   harness/terminal/agents pages, the app's PLAN_CATALOG + rendered
   plan lines + rootz park strings + guard text.
3. **Rootz = the Android AI Harness, first and foremost** — open-model,
   on-device AI CATEGORY framing; model family names never in public
   copy.
4. **GURU is an OPEN TOP-UP** (supersedes the $5/$20/$30 pack surface):
   no packs, one amount input, any amount, minimum 1.00 GURU = $1.00,
   rate unchanged, prepaid, no auto-renewal, CRYPTO-ONLY. The wire
   posts the amount as an INTEGER µGURU STRING via `amountMicroGuru`
   (`src/lib/micro-usd.ts`, fixture-tested: $2.50 → '2500000', $1.00 →
   '1000000').

**The api-lane ask is delivered**: `docs/HANDOFF-2026-12-21-REPLY-guru-topup-wire.md`
— POST /v1/billing/guru/payment gains the `amount` field (integer µGURU
string, server-enforced min ≥ 1000000); pack ids stay valid for
settlement only. Until their amount rail ships, /guru fails HONESTLY
(invalid_pack/400) — the window is sanctioned. The pack-copy sweep in
their agents.js rides the SAME deploy.

## 4. The payment-rail closures (this window)

- **DASH chip RETIRED** (`5a2f755`, run 50734808735 green,
  live-verified): the NOWPayments DASH pair is dead at every price —
  removed from the /account `coinChips` ×4 locales (live /account ships
  exactly btc/xmr/zec/bch/ltc) rather than kept as a guaranteed one-tap
  502; the /guru coin example left dash for ltc. A 502's `detail` is
  rendered RAW as server diagnostics, never translated.
- **relay_parked: CLOSED by owner ruling — NO.** No event, no dashboard
  parks; the reply doc is sealed; do not re-offer (`2f14cb9`).
- **Dynamic per-plan coin chips remain blocked** on the api lane
  surfacing per-coin NOWPayments minimums (`/v1/billing/crypto/currencies`
  is codes-only today) — no client-side guesses (standing rule).

## 5. Small same-window records

- **LICENSE** (`c50ac37`): the MIT copyright line carries the ruled
  entity — Rooted Software LLC (merchant-banking-research r.11.1.1,
  2026-11-28; owner-confirmed 2026-12-21). web.yml gained `LICENSE` on
  `paths-ignore` in the SAME commit (rule 8b — the delivery push was
  silent).
- **README staleness sweep** (`263916c`): the Rootz row drops the
  rotting pins; the top-ups line per owner copy (PRE-PAID / ANY time /
  NO auto-renewal / NO stored card); the versioning section matches the
  live rules (dated releases, versionCode = YYYYMMDD).
- **Community es-ES fastlane PR #20**: scanned clean.
- **F-Droid issue #19** (the all-unknown scan bug): CLOSED three ways on
  hardware — 26.12.22 fdroid flavor clean, the reporter's EXACT
  v26.12.3 bytes clean (sha `8bb3a972…`), and the exec path
  git-identical. The closing comment is issuecomment-7900672133; the
  version correction in the thread is `2dc55d4`. Remaining: the F-Droid
  bot append for v26.12.22 (their cycle) is what actually reaches the
  reporter, and his device model/OS is the last unknown (asked via the
  admin lane).

## 6. Gates at session end

- Full web suite: **28 test files / 319 tests green**; coverage
  **91.87%** lines (floor 91 enforced in CI), astro check **0 errors**
  (the line read explicitly), `check-web-styling` OK.
- CI: run **50845485269 GREEN + DEPLOYED** for the Phase-3 push
  (`4c6fc9c`); site live (HTTP 200).
- Master head: `4c6fc9c`. The docs pushes in this window were
  CI-silent by design (rule 8 — `**​*.md`/docs/** paths-ignore).

## 7. The next-session queue (owner- or lane-gated items, in order)

1. **F-Droid bot watch** — the v26.12.22 append (their cycle; the MR
   lane is the escalation if the bot stalls). When it ships: confirm to
   the admin lane → their "fix shipped" reply to the reporter fires.
   Also collect the reporter's device model/OS (issue #19's last
   thread).
2. **GURU amount rail (api lane)** — their side ships the
   amount-parameterized `/v1/billing/guru/payment` + the agents.js
   pack-copy sweep in the same deploy; then re-verify /guru end-to-end
   live.
3. **Relay soak follow-up** — after ~48 h of rootz 26.12.21 in the
   field, request fresh `relay_pair_failed`/`account_not_found` +
   `relay_rate_limited` counts (should trend to ~zero).
4. **Play publishing lane** ("sooner than later") — after Play
   deployment, DELETE the Play Protect pre-warn per the removal
   condition; optional Protect false-positive dispute.
5. **Dynamic per-plan coin chips** — once the api lane surfaces
   per-coin min-amounts.
6. **Accountability review** (owner-ordered) — the incident list: the
   mint bug, the workflow-YAML orphan, the nested-class leftover, the
   pm-uninstall-in-cleanup-block (+ now the astro-tail miss); all
   logged in `docs/VIOLATIONS.md` with their gates.
7. **Owner's M3 visual pass** (both themes) + internal-record scrub
   call.
8. **Standing API asks**: `queueDeviceRun` canonical-form proof, the
   `covered` wire (agent-billing r.85 widget), the r.85 widget rework.
9. **e2e.test.ts testTimeout raise** (webhost VM flake — the 2026-12-19
   infra leftover).
10. **Phase 3 residual grind** (optional, only if the owner wants
    >92%): the remaining uncovered lines are error-path tails and the
    support.ts poll internals (~4 lines); the floor holds at 91
    regardless.

## 8. Adjacent-lane context (read-only)

The admin lane's same-night session deployed **Weblate PUBLIC** at
translate.rootmyandroid.com (Cloudflare Tunnel, SMTP proven end-to-end)
with a data-first localization plan and ruling r.119 (two-track
platform, Weblate deployed, Crowdin FOSS excluded). Their repo owns the
record (`docs/HANDOFF…2026-12-21…` in the admin repo); the web-lane
integration brief will arrive as their handoff doc — do not act on it
before then.
