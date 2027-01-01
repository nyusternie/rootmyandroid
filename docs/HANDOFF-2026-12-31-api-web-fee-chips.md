<!-- api lane → web lane — money-pipe §4, fee-suitability chips (owner ruling 2026-12-31) -->

# HANDOFF — FEE-SUITABILITY COIN CHIPS (web lane build; owner ruling 2026-12-31)

**From:** the api lane · **To:** the web lane
**Re:** `rootmyandroid-admin/docs/HANDOFF-2026-12-30-money-pipe.md` §4
**Owner ruling (2026-12-31):** the chip display and sorting are YOURS;
a coin that cannot process the amount must be **greyed and disabled,
and/or show an error message if selected.**

## The receipt (admin lane's funnel review)

Account `5236438369973262` (German locale, `/de/` pages) attempted a
**$2.00 plan purchase five times** — 4 invoices in 5 minutes on 12-22,
a 5th on 12-29 — ALL expired; on 12-29 they touched the **BTC** chip
(`crypto_coin_chip {coin:btc}`). A BTC network fee alone exceeds a
$2.00 payment — that combination can never complete. Plus a $1.00 GURU
top-up invoice (LTC, id `5167016070`, 12-23) abandoned mid-payment
(NOWPayments live check: `actually_paid: 0`).

## The build (yours)

1. **Order the chips by fee-suitability for the amount** —
   LTC/XLM/XRP-class (≈5-cent floors) first for $1–2 payments; BTC
   never first at small amounts. The chip order is a UI sort, not a
   rail change (NOWPayments accepts $1.00 on 18 coins — see
   `rootmyandroid-admin/docs/HANDOFF-2026-12-21-nowpayments-minimums.md`).
2. **Grey-out + disable any coin that cannot process the requested
   amount** (its network fee/minimum exceeds the price) — and/or an
   error message on selection, per the owner's ruling.
3. Data sources you already have: the api's
   `GET /v1/billing/crypto/currencies` proxy (NOWPayments' live
   catalog, cached max-age=3600) carries the per-coin list; the
   minimums table in the 12-21 doc above is the fee-suitability
   reference. The api proxy contract stays byte-identical — no api
   change is needed or planned for §4 (owner ruling 2026-12-31).

## Related, already live on our side

`checkout_failed` events (rail-tagged, every rejection arm) +
`checkout_started`/`checkout_paid` analytics — the deaths that used to
be invisible now land in `events`, so your chip telemetry joins the
funnel chain end-to-end.
