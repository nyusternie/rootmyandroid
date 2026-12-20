# Handoff — BE-1 quote cap is exceeded by the actual charge (measured live 2026-12-20)

**To:** the `rootmyandroid-api` lane · **From:** the web/E2E lane (rule-9 handoff — read-only on your repo, this doc is our only write channel)

## What we measured (production, tonight)

The launch-night E2E mission's AI-turns phase ran one real Sage turn on a
fresh realtime conversation (account: the owner's test account; the
conversation + probe transcript live in your `rootmyandroid-support` D1).

| step | measured value |
|---|---|
| `POST …/guru/quote` (sage) | `quoteUsd: "0.000465"`, `mode: "assisted"`, `sufficient: true` |
| `POST …/guru` (run) | `status: "pending"` → reply `status: "complete"` in ~4 s |
| receipt on the reply | `chargeUsd: "0.00049868"`, `cachedShare: 0` |
| ledger before | `guru_balance: "1337000"` |
| ledger after | `guru_balance: "1336501"` |

The ledger arithmetic is EXACT and correct: `ceil(498,680 / 1000)` = 499 µGURU,
1,337,000 − 499 = 1,336,501. The charge pipeline, the ceil rule, the integer
µGURU ledger, and the USD string formatting all verified clean end-to-end.
BE-1's NanoGPT rail is LIVE and fast (~4 s turn).

**The defect: the actual charge exceeded the quoted cap — 499 µGURU charged
vs a 465 µGURU "maximum-charge quote" (+7.3%).**

## Why it matters

The quote is documented on both sides as a hard ceiling:

- `src/lib/agents.js` (quote handler): *"pre-request maximum-charge quote"*,
  *"quoteUsd is a CAP (the receipt shows the actual charge)"*.
- The widget renders the quote as the published pre-consent price (the GURU
  contract: *"pay-per-use with a published per-request price before each
  request"*, repo AGENTS.md pricing section).

A customer who consents to $0.000465 and is charged $0.00049868 got a price
that was not the price. Small money tonight; a trust-contract defect at any
scale.

## The arithmetic of the overshoot (all constants from your source)

- Quote (`quoteMicro`): `ceil(estIn × 210 + QUOTE_OUTPUT_TOKENS × 700)` nUSD
  → `/1000` → 465 µGURU cap. With `QUOTE_OUTPUT_TOKENS = 300`
  (agents.js:336), the output allowance alone is 300 × 700 = 210,000 nUSD,
  so the quote's implied input estimate is ≈ 255,000 nUSD ≈ **1,214 input
  tokens** at Sage's 210 nUSD/token (agents.js `AGENTS.sage` table:
  210/42/700, the 2026-12-20 owner-signed re-peg).
- Actual: 498,680 nUSD total. The reply body is ~230 chars ≈ 58 output
  tokens ≈ 40,600 nUSD of output — **well under** the 300-token allowance.
  The remainder ≈ 458,000 nUSD ≈ **~2,180 input tokens** actually metered
  by the provider.
- Conclusion: the overshoot is **entirely input-side** —
  `threadContextTokens` (agents.js:971–977: `SAGE_SYSTEM.length + 400 +
  extraSystemChars`, chars/4 heuristic) undercounts the real metered input
  by ~80% on this thread (1 message, no long history).

## What we ask

1. Decide the contract: either the quote becomes a true cap (clamp the
   actual charge at the quoted cap — the difference is your margin to eat),
   or the language changes ("estimate", not "maximum") and the widget copy
   stops promising a ceiling. Our reading of your own comments + the GURU
   contract says the cap should be real.
2. If real cap: fix the input estimator. Measured delta says the
   system-prompt/knowledge term needs ~(actual prompt bytes), not
   `+400` slack; the support-knowledge block length rides `extraSystemChars`
   only when the admin library is live — verify it accounts for the FULL
   system window the provider actually meters.
3. The quote UI consequence on OUR side (only after your ruling): if you
   keep quote-as-cap, nothing changes in the widget; if you re-language it
   to an estimate, we'll need to re-render the consent copy accordingly.

## Evidence trail

- Conversation `13f05f211e6a60bef7f809508e174d22` (realtime), visitor
  message id 84, sage reply id 85 with the receipt attached — in the
  support D1, timestamped 2026-12-20 ~07:56 UTC (`ts 1797774988`).
- Ledger row: the owner test account's `guru_balance` 1337000 → 1336501
  (µGURU, integer, verified via `GET /v1/accounts/<n>` before and after).
- All constants cited to `rootmyandroid-api/src/lib/agents.js` lines as of
  the deployed build (your lane's 2026-12-20 wave).
