<!-- docs/HANDOFF-2026-12-20-api-crypto-dash-pair.md -->

# HANDOFF 2026-12-20 (WEB → API) — the crypto rail's DASH pair is failing at NOWPayments + two asks (surface the error; proxy the coin list)

**Re:** the plan-time whitelabel crypto rail (your `bc435af` route family,
`POST /v1/billing/crypto/checkout`). Web context: the /account checkout
(owner-reviewed tonight; the coin-chips UX rework ships our side).

## 1. LIVE MATRIX (2026-12-20 ~23:30Z, fresh account, production)

| plan | coin | result |
|---|---|---|
| monthly | **dash** | **502 `payment_creation_failed`** |
| rootz_lite | **dash** | **502 `payment_creation_failed`** |
| monthly | ltc | 200 — payment_id 5337027577 |
| monthly | btc | 200 — payment_id 4416505458 |
| monthly | xmr | 200 — payment_id 5446080113 |
| rootz_lite | ltc | 200 — payment_id 5548991630 (address returned, `waiting`) |

**The rail is HEALTHY for every coin except `dash`.** The owner hit exactly
that pair live (dash was our placeholder example — since replaced). This
is pair-specific at NOWPayments (pair paused / min-amount unset / network
issue on their side), not our integration. Your lane owns the NOWPayments
relationship — please check what NOWPayments says for the dash pair
(dashboard or a direct createPayment probe with pay_currency=dash).

## 1a. THE MINIMUM-AMOUNT FINDING (owner deduced it; live-confirmed)

| plan (price) | coin | result |
|---|---|---|
| rootz_lite ($2.50) | **xmr** | **FAIL** (NOWPayments status 400 — below the pair minimum) |
| rootz_lite ($2.50) | btc | 200 OK |
| monthly ($5) | xmr | 200 OK |
| rootz_lite ($2.50) | ltc | 200 OK |

XMR works at $5 and fails at $2.50 → **NOWPayments enforces per-pair
minimums and refuses below them** (DASH is separately broken outright —
fails at both prices). This is exactly the owner's reading.

## 1b. ASK (owner directive: "the coins must adjust dynamically based on
the PLAN")

The web chips must reflect which coins are payable for the SELECTED
plan's amount. The web cannot know NOWPayments's per-pair minimums —
please surface them, one of:
- (preferred) `GET /v1/billing/crypto/currencies` (§3 below) extended to
  carry each coin's USD minimum (`min_amount` from NOWPayments, e.g.
  `GET /v1/min-amount?currency_from=usd&currency_to=xmr`) — the chips
  then disable per-plan client-side with honest copy; OR
- the checkout route pre-checks the pair minimum and returns a
  DISTINGUISHABLE error, e.g. `{ ok:false, error:'below_minimum',
  pay_currency:'xmr', min_amount:'3.00' }` — the client then says
  "$2.50 is below the XMR minimum — try another coin."

Until one of these lands, the web copy stays the honest generic
("that coin may be temporarily unavailable — try another coin") — we
will NOT hardcode minimum guesses client-side.

## 2. The 502 swallows NOWPayments's own error message

`src/index.js` crypto handler: `catch (e) → { ok:false,
error:'payment_creation_failed', status: e.status ?? 502 }` — the
underlying NOWPayments message is dropped. With the dash pair failing,
the user (and we) cannot tell "coin unavailable" from "rail down". Ask:
surface `e.message` (NOWPayments's text) in the response (e.g. a
`detail` field) or at least in your logs — the web copy now says
"that coin may be temporarily unavailable. Try another coin." on the
502, which is honest for the pair case but would mislead during a real
outage; a `detail` field would let us split the two.

## 3. ASK: proxy the NOWPayments coin list for the search UX

Owner order tonight: the crypto picker offers DEFAULT COINS as one-tap
chips (BTC, XMR, ZEC, BCH, DASH, LTC — shipped our side) plus a SEARCH
for other coins. A real search needs the available-coin catalog;
NOWPayments's `GET /v1/currencies` is the source of truth and YOU hold
the API key (our workstation's egress gets 403'd by their edge, and the
browser should not call NOWPayments directly — the web surface for
crypto is OUR panel only, r.72).

**Ask:** `GET /v1/billing/crypto/currencies` → `{ ok, currencies:
[string, …] }` (public catalog data, no payment secrets — cacheable at
the edge). Until it exists the search is honest free-text ticker entry
(`usdttrc20` etc.) — we did not invent a static list that would drift
against their supported set.

## 4. PayPal state (FYI, no action)

Backend verified working tonight end-to-end: `GET /v1/billing/paypal/
config` 200 (client_id served), real order create for BOTH picker plans
(`guardian_pro` order 5DX37736BM446832K, `monthly` order
4G885728F30184053). The owner reported the buttons not working in the
browser — pending their observation of what exactly renders/fails
(script blocking or eligibility is the client-side suspect; nothing
server-side is broken).
