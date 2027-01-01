<!-- docs/HANDOFF-2027-01-01-api-crypto-nowpayments-404.md -->
# HANDOFF (api lane) — 2027-01-01 — the crypto rail answers 404 "Not found" from NOWPayments

The mobile crypto payment rail shipped on branch `discover-devices-wave`
(owner order 2027-01-01: the UPGRADE button opens a payment-choice bottom
sheet — Pay with PayPal / Card, or Pay with Crypto → coin sheet → deposit
sheet; `POST /v1/billing/crypto/checkout`). The UI + wire code is correct
(`funnel.ts` `parseCryptoCheckout` / `startCryptoCheckout`, jest-pinned),
but every live call fails at the api's NOWPayments step:

## Live receipts (2027-01-01, from this host + the Pixel 5)

```
POST https://api.rootmyandroid.com/v1/billing/crypto/checkout
  {"account_number":"<valid>","plan":"guardian_pro","pay_currency":"ltc"}
→ {"ok":false,"error":"payment_creation_failed","status":404,"detail":"Not found"}

  pay_currency btc        → same {"status":404,"detail":"Not found"}
  pay_currency usdttrc20  → same
  pay_currency xmr        → same

GET https://rootmyandroid.com/v1/billing/crypto/currencies
→ 502 {"ok":false,"error":"currencies_unavailable","detail":"Not found"}

GET https://api.nowpayments.io/v1/status → {"message":"OK"}
GET https://api.nowpayments.io/v1/payment (no key) → 403
```

`detail: "Not found"` is NOWPayments's own response text
(`nowpaymentsErrorDetail`). The worker has a key configured (a missing key
would answer 503 `billing_not_configured` / `nowpayments_not_configured`),
so the prod `NOWPAYMENTS_API_KEY` (or `NOWPAYMENTS_API_URL`) is being
rejected by NOWPayments on BOTH `POST /v1/payment` and the currencies
catalog proxy. The api's own `GET /v1/billing/crypto/currencies` proves
the failure is at the provider call, not the checkout validation.

## Ask

Check the prod NOWPAYMENTS_API_KEY / NOWPAYMENTS_API_URL in the worker env
(`wrangler secret list` / the credential inventory) and re-run the two
calls above. The app's crypto rail needs no change: once the api answers
`{ok:true, payment_id, pay_address, pay_amount, pay_currency, expires_at}`
the deposit sheet renders (address + exact amount + expiry).

The web `/pricing` crypto rail rides the same endpoint — it is affected by
the same provider failure.
