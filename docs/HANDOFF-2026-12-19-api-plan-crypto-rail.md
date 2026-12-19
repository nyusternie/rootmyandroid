# HANDOFF 2026-12-19 — API LANE: the plan-time whitelabel crypto route

To: `rootmyandroid-api`. From: the web lane (owner-ruled 2026-12-19).
Companion to the shipped PayPal rails (`HANDOFF-2026-12-15-paypal-api.md`
§4.2 — checkout/capture/status/config all live and web-wired).

## The ask

`POST /v1/billing/crypto/checkout` — the plan-time whitelabel payment
route, so /account can offer BOTH rails (PayPal + crypto) for PLANS.
Owner ruling 2026-12-19: "YES! we can offer BOTH PayPal AND Crypto for
our Account Plans".

**Live state (probed 2026-12-19):** the route answers
`{"ok":false,"error":"not_found","path":"/v1/billing/crypto/checkout"}`
— it does not exist yet. The web client's `createCryptoCheckout`
(`apps/web/src/lib/api.js`, tested but intentionally unwired) posts
`{ account_number, plan }` against it.

## Shape (mirror the live GURU rail)

The GURU whitelabel route `/v1/billing/guru/payment` is the exact
pattern: validate `{account_number, plan, pay_currency}` against the
PLANS catalog (r.41 prices), call NOWPayments `/v1/payment`, return the
`DepositData` shape the shared web panel already renders
(`payment_id, pay_address, pay_amount, pay_currency, price_amount,
price_currency, expires_at` + the pack/plan echo fields) — see
`rootmyandroid-api/src/index.js handleGuruPayment` and the web's
`src/scripts/deposit.ts` `DepositData`. Credit plan days through the
same per-pool path (`PLAN_POOL`, r.33) on the settled IPN, idempotent on
`payment_id` — the hosted plan rail's `order_id` suffix scheme applies
unchanged.

## Not blocking

The PayPal rail is live and wired on /account (web commit of
2026-12-19); the crypto entry on /account ships as a small follow-up
the moment this route exists. The GURU crypto rail on /guru is
untouched by this ask.
