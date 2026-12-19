# HANDOFF 2026-12-19 — THE LAUNCH MAP: every pending item, its unblock, with verified contracts

To: the owner (relay), the api lane, the harness/app lane. From: the
web/monorepo lane. Written launch-day, after the admin wave shipped
(`7c297bd`, live-verified) and the web build `ecdf007` entered CI.

**The one-infra fact that shapes everything:** the api lane's CI
(`rootmyandroid-api/.github/workflows/ci.yml`) runs on the SAME single
webhost-labeled runner as the web lane's CI. Jobs SERIALIZE on it — a push
made while another run is in flight does not stack load; it QUEUES. The
freeze discipline ("one cycle, or EVERYONE SUFFERS") is about concurrent
load, not about queueing. So: **the api lane may push NOW** — its run
queues behind the web run in flight and starts the moment it frees.

## Step 1 — IN FLIGHT (web lane, no action)

Web CI on `ecdf007`: the mode-aware widget (r.85), the `/r/{code}`
referral deep-link + Invite cards (web + app), the r.78 backup countdown +
FOSS copy, the app's r.41 price fix + the r.15 plain-text top-up. Green ⇒
Cloudflare Pages deploy. Every local gate passed before push (web check 0
errors + vitest 142/142; app jest 101/101, tsc clean, eslint 0 errors,
gate-10 82/0).

## Step 2 — THE API PUSH (owner: relay "the window is open"; api lane: push)

Five code commits + two docs, locally verified by their own session
(406-test gate):

- `bc435af` — **the five-tool launch blockers + the plan-time whitelabel
  crypto rail.** Fixes the MCP catalog: NEW `GET /v1/billing/plans`
  (list_subscription_plans was a live 404 — web-lane probe flagged 2,
  their live probes found 5 of 14 dead, incl. create_hosted_checkout
  400ing every call on `tier` vs `plan`, and get_entitlements proxying a
  dead route); NEW `POST /v1/billing/crypto/checkout` — **this unblocks
  the /account crypto entry** (a web-lane launch deliverable).
- `3cb11be` — the device-execution rail, server half (queue → heartbeat
  delivery → results → verify/advance).
- `13cd07f` — the gates addendum: every surface tiered, DELETE
  `/v1/backups/{id}`, à-la-carte retired, trackers FREE.
- `4e71445` — The Elder re-peg (40% margin as DATA — `AGENT_MARGIN_BPS`).
- `425c6d5` — the price-oracle drift check (04:17 cron).

## Step 3 — WEB-LANE BUILDS (start the moment the api deploy lands)

Contracts verified at source in their working tree — both are same-day
builds against routes that do not exist until Step 2 deploys:

**3a. The /account crypto entry.** `POST /v1/billing/crypto/checkout`
`{account_number, plan, pay_currency}` → the DepositData shape
(`payment_id`, `pay_address`, `pay_amount`, `pay_currency`, `expires_at`)
— it MIRRORS `handleGuruPayment`, so the shipped `DepositPanel` +
deposit poll (`src/scripts/deposit.ts`) consume it unchanged. Errors
handled honestly: 503 `billing_not_configured`, 400
`invalid_pay_currency` / `unknown_plan`. Cards are PayPal on /account;
the crypto option carries NO card language ever (r.72).

**3b. The web-scanner scan signal** (their truth-table row 1 — "wire it
when the web scanner gains an api call"). The /scan page gains an
explicit, opt-in "save this report to your account" flow (privacy rule:
nothing leaves the browser before the user enters an account number) via
the EXISTING `saveAudit` client (`src/lib/api.js`) with `audit_type
'device'` — the referral scan-milestone class. Verified gate semantics
(their unpushed `src/index.js` audit route): any-Guardian required (402
`plan_required` feature `audit`), the FIRST save into a
(device, audit_type) slot charges GURU at the dynamic service price
(`GET /v1/guru/services`), refreshes are free; `device` is not a
monitoring type — no consent ack needed. The 402 + charge UX must be
surfaced honestly before the save fires.

## Step 4 — OWNER-ONLY ACTIONS (nobody else can)

1. **`NANOGPT_API_KEY`** — `wrangler secret put NANOGPT_API_KEY --name
   rootmyandroid-api`. Until it is set, EVERY agent turn answers 503
   `provider_unavailable` (fail-closed; the human chat is unaffected).
   This is the only remaining blocker on the live widget rail.
2. **The r.74 buy-path verification** — the two real purchases (cheapest
   full-validation pair: Rootz Lite $2.50 + Guardian Monthly $5), after
   Steps 1–3 are deployed. Completing it unblocks the referral ANNOUNCE
   and the triage launch (their sequencing rule, r.74/r.88).
3. **The analytics-monitor CI secret** (D1-capable) — the monitor has
   been red on the missing secret since 2026-12-08; your decision.

## Step 5 — POST-DEPLOY RE-VERIFICATION (web lane, quick)

- Re-run live `tools/list` after their deploy: the 14-tool count and
  names may have changed (the /agents page hedges "at the time of
  writing"); update the page if the count moved.
- Tell every lane: **live grep recipes need `curl -L`** — the site 308s
  to the trailing-slash canonical, so without `-L` every check
  false-passes at 0 (the admin handoff's own greps have this flaw; the
  web lane caught it during §1 verification).

## THE COMMAND-CONSUMER HANDOFF — harness/app lane (rootzd + Rootz app)

The device rail's PHONE half. Not a today-launch blocker — the site
labels all device-driving PLANNED; today's live surface is the agent
chat (Sage/Elder, once the key lands). Contract verified at source:

- **Delivery:** the heartbeat response (the endpoint the daemons already
  poll) now carries `pending_commands: [{id, kind, payload, expires_ts}]`
  — a backward-compatible wire addition; expired rows are reaped
  server-side on the same pass, so the device needs no new polling loop.
- **Results:** `POST /v1/relay/commands/complete` — the device posts
  `{account_number, command_id, ok (false = failed run), …result}`;
  response `{ok, command_id, status}`. Same IP-budget idiom (the 16-digit
  account number is the only secret; the budget burns before any
  existence signal).
- **Device-side rules (our standing rulings):** every claimed line passes
  `CommandGuard.decisionFor` FIRST (fail-closed); gated verbs ride the
  interactive-approval system (the holder decides on the phone);
  DESTRUCTIVE is never approvable; every decision + result audit-logged.
  The rail is Rootz-PRO-gated server-side (r.62 — Guardian-only accounts
  get the AUTOMATED chat, not device control).

## NOT launch-blocking, honestly pending

- **The app release train:** the app fixes (PLAN_CATALOG r.41 prices, the
  r.15 plain-text top-up, InvitePanel, the r.78 backup countdown) are
  COMMITTED on master but reach phones only via an `android.yml`
  dispatch + on-device smoke + release. The website launches without it;
  the next APK needs it.
- **The phone command consumer** (handoff above) — the next harness-lane
  release.
