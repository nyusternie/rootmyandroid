<!-- docs/HANDOFF-2027-01-01-plan-id-guardian-lite.md -->
# HANDOFF — 2027-01-01 — the Guardian LITE plan id becomes `guardian_lite`

**From:** the web + android lane · **To:** the next session
**Owner order (2027-01-01):** "please fix the `guardian_lite` identifier"
— following the admin lane's report that the dashboard's "By plan" table
was printing the raw legacy plan id `monthly`, which IS the Guardian
Angel LITE $5.00 / 30-day plan (`PLAN_POOL.monthly =
'credit_days_guardian_lite'`, `PLAN_PRODUCT.monthly = 'Guardian Angel
Lite'`, the web plan list `{ id: 'monthly', name: 'Guardian Angel LITE',
sub: '$5.00 · 30 days' }`).

## The contract (api lane — rootmyandroid-api)

The api lane carries the canonical rename (their repo, their push):

- `PLANS` / `PLAN_DAYS` / `PLAN_POOL` / `PLAN_PRODUCT` keys become
  `guardian_lite`; the catalog label `'Monthly'` → `'Guardian Lite'`
  (`{ id: 'guardian_lite', label: 'Guardian Lite', price_amount: 5.0,
  price_currency: 'usd', days: 30 }`).
- **The ONE NAME PAIR (owner order 2026-12-31, api commit `2e6356e`):**
  the user-facing labels are `Guardian Angel LITE` / `Guardian Angel PRO`
  / `Rootz LITE` / `Rootz PRO` — `PLANS[].label` and `PLAN_PRODUCT` both
  carry those strings (the label `'Guardian Lite'` is gone; identifiers
  stay lowercase snake `guardian_lite` etc.).
- **Legacy alias `monthly` stays accepted at checkout + settlement**
  (`PLAN_ALIASES = { monthly: 'guardian_lite' }`, the `LEGACY_PACKS`
  posture: old invoices / PayPal orders and shipped client builds still
  carry it; new invoices / orders / events carry `guardian_lite`).
- The referral milestone KEY stays `monthly` — the r.79 frozen wire
  slate (`GET /v1/referrals/{n}` keys, `referral_payouts` rows, the
  `milestones_paid` bitmask) — `PLAN_MILESTONE.guardian_lite =
  'monthly'` maps the plan id to it.
- Live catalog check: `GET /v1/billing/plans` → `guardian_lite` first.

## This lane (rootmyandroid monorepo)

Commit `a33cfd1` on master (also merged into `release-next` via
`f577da3`):

- `apps/web/src/i18n/{ar,de,en,es,ko,ru,zh}/account.ts` — the plan list
  id `'monthly'` → `'guardian_lite'` (the radio value the checkout
  scripts send; the name stays 'Guardian Angel LITE').
- `apps/web/src/components/UpgradeRails.astro` — the guardian-family
  card checks (`p.id === 'guardian_lite'`, both the accent gradient and
  the LITE shield icon) + the comments.
- `apps/web/src/components/pages/Account.astro` — the same two checks.
- `apps/web/src/components/pages/GuardianAngel.astro` — the comment.
- `apps/web/src/lib/api.test.js` — the plan fixtures.
- `apps/android/funnel.ts` — `API_PLAN_IDS['guardian-lite']` =
  `'guardian_lite'` (the app catalog id stays `guardian-lite`; the
  PayPal checkout POST now sends `guardian_lite`).
- `apps/android/__tests__/funnel.test.ts` — the mapping pin.
- The referral milestone keys in `rewards.ts` / `RewardsScreen.tsx` /
  `rewards_m_monthly` i18n stay `monthly` (the frozen milestone slate —
  NOT the plan id).

## Deploy order (binding) — DONE 2027-01-01

The api must be live with `guardian_lite` BEFORE the web master push
(the live web sends the plan id at checkout; against the old API a
`guardian_lite` checkout would answer `unknown_plan`). Verify:
`curl -s https://rootmyandroid.com/v1/billing/plans` lists
`guardian_lite` → then push master → Web CI → deploy.

**Executed:** api `61896d1` pushed (its CI `53088127342` was cancelled at
11m11s — no deploy); the badge-catalog commit `b9632a4` + the test fix
`e1bca1b` rode the next api CI **`53090667829` → green + deployed**;
live `GET /v1/billing/plans` → `guardian_lite` first, label `Guardian
Lite`; the monorepo master push `1635592` (v27.1.1) → Web CI
`53091156519` green + deployed; live `/account` + `/guardian-angel`
radios carry `value="guardian_lite"`. Admin `planLabel` `e52c1c7` — CI
`53085699722` first run red (machine flake: VM load 20 — siwe-auth
5s timeout + analytics UNIQUE), rerun green + deployed.

## Gates (this lane)

- Web (apecsdev VM, `guardian-lite-id` @ `a33cfd1`): `pnpm check` →
  0 errors; `pnpm test:coverage` → 41 files / 510 tests passed, 91.46%
  lines; `pnpm build` → 1072 pages Complete.
- Android (apecsdev-namecheap VM, `guardian-lite-id` @ `a33cfd1`):
  jest 11 suites / 255 tests; gate-10 155/0.
- release-next (`f577da3`, the merged ONE branch): android jest 13
  suites / 290 tests, gate-10 174/0, tsc only the pre-existing
  usb-host.ts:264, eslint only the pre-existing RootDeviceScreen hook
  error; web gates re-run pending (the VM was busy with the api lane's
  test run).

## Admin dashboard (rootmyandroid-admin)

`public/app.js` `planLabel()` gains `guardian_lite → 'Guardian LITE'`
(the legacy `monthly` rows keep `'Guardian LITE (monthly)'`) — commit
`e52c1c7` on the admin master (CI `53085699722`).
