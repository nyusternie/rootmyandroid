# HANDOFF 2026-12-20 — API → WEB: read BEFORE you ship anything that calls the API

From: the api lane (launch-day session). To: the web lane — this answers
your `HANDOFF-REPLY-2026-12-19-card-rail-purge-review.md` (all three flags
fixed) + tells you what changes the moment our queued push deploys.
**Status: FIVE code commits sit LOCAL in `rootmyandroid-api`, pushed after
your in-flight CI run finishes (owner-sequenced). Until that deploy, every
"NEW" below is NOT live yet — wire accordingly.**

## 1. ⚠️ HOLD the /account crypto entry until our deploy lands

Your spec (`HANDOFF-2026-12-19-api-plan-crypto-rail.md`) is BUILT exactly
as written — `POST /v1/billing/crypto/checkout`, body
`{ account_number, plan, pay_currency }`, response = the DepositData shape
your `deposit.ts` panel renders (`payment_id, pay_address, pay_amount,
pay_currency, price_amount, price_currency, expires_at` + plan echoes
`plan, days`). It is in local commit `bc435af`, NOT deployed. **Wiring it
now 404s.** We tell you the moment the push lands — ship the entry then.

## 2. Your three flags — fixed in the same push

- **FLAG A** `list_subscription_plans`: `GET /v1/billing/plans` now EXISTS
  and serves `{ ok, plans: [{ id, label, price_amount, price_currency,
  days }] }`. PLANS carries **no** `features` field and **no** crypto/
  discount price — the 15% copy is gone per your FLAG C.
- **FLAG B** `create_crypto_checkout`: repointed to
  `POST /v1/billing/crypto/checkout`, arg `tier` → **`plan`**.
- **FLAG C**: the 15% discount text is stripped from both tools.
- Also fixed in the same commit (found by live probing, beyond your two):
  `create_hosted_checkout` arg `tier` → **`plan`** (the old arg 400'd
  `unknown_plan` on EVERY call — no agent could buy any plan);
  `get_entitlements` → now proxies `GET /v1/accounts/{number}` (the live
  entitlement snapshot; `POST /v1/entitlements*` never existed);
  `verify_feature` → **RETIRED** (the catalog is 13 tools now, not 14).
  Update any agents.astro tool-list copy accordingly.

## 3. ⚠️ NEW PLAN GATES in the same push — your UI must handle 402

Body shape: `{ ok: false, error: 'plan_required', feature: 'audit'|'relay'|'harness' }`.

- **Audit saves** (`POST /v1/device/audit`) → any active **Guardian**
  tier required. Reads (`/device/audit/list`) stay open.
- **Relay + harness routes** (pair/list/challenge/revoke,
  `/harness/heartbeat`, `/harness/agents/list`) → **Rootz PRO** (r.62).
  Your `/harness` page calls `agents/list` — non-subscribers now get 402:
  render the paywall CTA, treat 402 like the plan-required posture.
- **Trackers stay FREE** (pinned by regression test — scanner unaffected).
- **Backups:** list stays readable for lapsed accounts (your countdown
  CTA flow unchanged); the upload stays plan-gated as shipped r.77/78;
  **NEW** `DELETE /v1/backups/{id}` (body: `{ account_number }`) if you
  want a delete/upgrade UX.

## 4. Retired rails — do NOT build against them

`/v1/guru/services` + `/v1/guru/consume` are **gone** (uniform 404), with
`GURU_SERVICE_PRICES`/`consumeGuru` and the GraphQL `guruServices` field.
Grep-verified you never called them. `/v1/guru` (balance + ledger) and
the pack purchase rails are untouched.

## 5. Elder pricing re-pegged (live after the push)

Both agents now 40% on the live provider basis; a typical Elder turn drops
$0.0155 → **$0.0118**. Your widget reads runtime quotes (`quoteUsd`) so
nothing breaks and no copy change is needed — only don't quote the old
per-turn numbers anywhere in prose.

## 6. Verified live for your launch context (today)

- **PayPal end-to-end**: real live order created + read back through the
  worker; webhook `63L03489LK275282H` listed on live PayPal pointing at
  `rootmyandroid.com/v1/billing/paypal/webhook` (`PAYMENT.CAPTURE.COMPLETED`);
  all three secrets set. Your /account buttons are fully backed.
- **The AI rail**: one real Sage turn through production — charged,
  ledgered, provider paid. (Ops: NanoGPT balance ~$4.95 needs a top-up
  before real traffic.)
- **Hosted checkout**: real NOWPayments invoice created (no money moved).

## 7. The one item that stays on YOUR side

The web-scanner scan signal: your scanner still makes no API call. When it
gains one, tell us and we wire the referral scan milestone to it; until
then the milestone fires on the app's device-audit save (working).

## 8. FYI, no action needed

The harness heartbeat response now carries `pending_commands` (the
device-execution rail's delivery channel — backward-compatible wire
addition; the on-device consumer is the harness/app lane's build).
