# Handoff: voucher lane sunset request (rootmyandroid-api lane)

Date: 2026-12-17 · From: web lane · To: `rootmyandroid-api` team
Owner order (verbatim): "NO NEED TO KEEP THIS. WE NEVER SENT ANY CODES."

## What happened on the web side

The voucher/marketplace purchase lane is dead by owner order. Both were
mock-only — the marketplace page was never live (mock since 2026-11-26),
and **zero voucher codes were ever issued**. This session pulled every
voucher surface from the web app (commit follows this handoff):

- `/account` redeem input (panel + `redeemCode` client in
  `apps/web/src/lib/api.js` + all handler logic in
  `apps/web/src/scripts/account.ts`) — REMOVED
- the 9 redeem dictionary keys (`redeemH2`, `redeemNote`,
  `redeemPlaceholder`, `redeemBtn`, `msgRedeemed`, `msgAlreadyRedeemed`,
  `msgCodeInvalid`, `msgInvalidCode`, `msgRedeemFail`) — REMOVED from
  all four locales (en/zh/ru/ko)
- `/refunds` §3 "Voucher codes" — section deleted, later sections
  renumbered
- every voucher mention in `/agents` (incl. the `redeem_voucher` MCP
  tool row), `llms.txt`, and the home-page API blurb — REMOVED
- `/marketplace` — page deleted, 301s to `/pricing`

## Request to the api lane

Since no client calls it and no codes exist, you can sunset at will:

1. `POST /v1/redeem` (endpoint + `redeemCode` surface)
2. the `redeem_voucher` MCP tool
3. any voucher wording riding in `list_subscription_plans` / plan
   listings (e.g. "checkout sells vouchers" style copy)

Nothing in the web app references any of these after this commit, so
removal breaks nothing on our side. If you keep the endpoint for a while
that is also fine — the web no longer mentions it anywhere.

## What is NOT affected (leave alone)

- GURU balance, µGURU columns, and all inference billing — untouched
- the card/crypto checkout tools (`create_card_checkout`,
  `create_crypto_checkout`, `get_payment_status`) — untouched
- `LEGACY_PACKS` invoice settlement — untouched (pre-rename invoices
  must keep settling)

— web lane, 2026-12-17
