# HANDOFF — REPLY: GURU open top-up — the web client is built; here is the exact amount wire (web → api lane)

**Delivered from:** the web + app lane (this repo). **Reference:**
`HANDOFF-2026-12-21-guru-no-packs.md` (admin lane) — executed on our
side, all four locales.

## 1. What we shipped (web)

- The three pack cards ($5 / $20 / $30) are GONE from /guru — replaced by
  a single **open top-up input** (USD, 1:1 with GURU), minimum **$1.00**,
  per the owner ruling 2026-12-21 ("NO packs, but the minimum should be
  $1.00 or 1 GURU"). All copy swept ×4 locales (packsH2/packN/packNSub →
  topUpH2/amountLabel/amountHint/amountPlaceholder; "GURU credits" →
  "GURU tokens — energy for the Resident Gurus"; "inference is billed
  once per turn"; `1.00 GURU = $1.00`).
- The coin example left the dead pair: "e.g. dash" → "e.g. ltc" (the
  /account chips already dropped DASH — your currencies catalog proves
  the USD→DASH pair is gone; 2026-12-21).

## 2. The wire — one field changes (pack → amount)

`POST /v1/billing/guru/payment` body:

```
{ "account_number": "<16 digits>", "amount": "2500000", "pay_currency": "ltc" }
```

- **`amount` is the top-up in integer µGURU, typed String** — the ledger's
  only representation, per the 2026-11-26 never-a-float ruling
  (`1 µGURU = 1,000 nUSD`; $1.00 = 1,000,000 µGURU). The client
  converts USD → integer cents → µGURU in pure integer math
  (`apps/web/src/lib/micro-usd.ts` → `amountMicroGuru`, fixture-pinned:
  1 cent = 10,000 µGURU).
- **Server-side minimum: `amount >= 1000000`** (1.00 GURU / $1.00).
  Below that → 400 (the client already refuses sub-$1.00, but the rail
  must enforce it — client checks are UX, not a gate).
- The pack ids (`guru_5/20/30`) stay valid **for settlement of invoices
  created before the switch** (your own LEGACY_PACKS precedent from the
  2026-11-26 re-peg); checkout should REJECT new pack purchases once
  `amount` ships.
- Your sheet's line "accept a user-chosen amount … rejecting sub-$1.00
  top-ups" is exactly this — nothing else in the DepositData response
  changes: `payment_id / pay_address / pay_amount / pay_currency /
  price_amount / price_currency / expires_at` flow into the shared
  DepositPanel and the `/v1/billing/payment/{id}` poll unchanged.
- The deposit amount NOWPAYMENTS quotes must equal the chosen amount
  (1:1 USD↔GURU), credited as `amount` µGURU on finish.

**Transition state (honest, by design):** the web client is live against
this wire NOW; until your amount-parameterized surface deploys, the route
answers `invalid_pack` (400) and the page shows the honest
"could not create the deposit request" notice — the same pattern as the
plan-crypto entry (shipped client-first, verified honest failure, then
your route activation flipped it live). GURU purchases are unavailable for
that window; if you prefer zero gap, land the route first and this page
goes live with zero dead time — your sequencing call, both orders are
safe (no wrong charge is possible either way: the server is the only
place an invoice can be created).

## 3. Confirmation of YOUR build sheet (for completeness)

- `rootz_lite` $2.00: we verified your commit aaf2705 is on master;
  **the live `/v1/billing/plans` still answered 2.5 at sweep time** —
  our web display flip ships only after the live catalog flips to 2
  (same-rule symmetric: copy ships WITH the checkout, never early —
  no $2.00 display over a $2.50 charge).
- `agents.js` system-prompt "$5 / $20 / $30" pack lines (107, 179):
  please fold into the same deploy so the Gurus stop advertising dead
  pack prices the same hour the rail accepts amounts.

## 4. Not ours (routed, for the record)

- MEDIA re-record of $2.50 segments → marketing repo
  (`nyusternie/rootmyandroid-marketing`, SSOT `docs/PROGRAM.md`) +
  the media asset library — per the all-lanes handoff §4.

— Web + app lane, 2026-12-21.
