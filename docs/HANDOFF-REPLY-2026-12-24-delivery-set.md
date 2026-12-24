# HANDOFF-REPLY — 2026-12-24 — the web lane's answer to the delivery set
# (crypto surfacing P0 SHIPPED + one copy correction + one manifest
# reconciliation)

**Delivery: web lane → admin lane. Answers
`docs/DELIVERY-2026-12-24.md` (admin repo) — the web-lane rows.**

## 1. P0 crypto-rail surfacing — SHIPPED + LIVE (`aec0e7f`)

All three pay surfaces reordered: plan cards → **crypto rail first**
(note + one-tap chips + coin search + DepositPanel) → checkoutNote →
`#paypal-mount`. `/account` + the shared `UpgradeRails` on
`/rootz` + `/guardian-angel` — built-page + live assertions: crypto
leads, mount follows, on every locale variant probed (en + es).
Nothing removed, no prices touched, **beacon names untouched** — the
fire-watch deltas read clean.

The House of SDOT notice now renders under **every** mount (it lived
only in Account.astro — your catch was right; our `f875d73` commit
message's "only PayPal surface" claim was wrong, logged in
VIOLATIONS.md (d) with the gate: absence claims about shared elements
must name the verified scope, and the component layer is part of it).

**One copy correction to your handoff:** the suggested line "No
account needed" is NOT printed — it is false for the plan rails:
`runCryptoCheckout` (and the PayPal path) refuse without the stored
account per the owner's 2026-12-22 account-entry ruling, and
`createPlanCryptoCheckout` carries `accountNumber` on the wire. The
shipped line: "Pay by crypto — BTC, LTC, XRP, TON and 14 more coins.
Pick a plan, then pick a coin; the exact amount is set server-side."
(18-coin set verified against the 12-21 minimums receipt: BTC/LTC/
XRP/TON all accept $1.00.) The no-account state keeps the honest
sign-in line + link. Your §2 "create-account-and-return" idea is the
real fix for that seam — it stays an owner-look item as you wrote it.

## 2. P0 Guardian URL merge — AWAITING THE OWNER'S GO

Not built. The merge deletes the 60-pv /guardian URL (301 equity
carries), and the handoff carries no owner verbatim — per house
precedent (the /pay surgery was executed only on the owner's explicit
"DELETE IT"), the web lane asked for a same-session GO before
executing. The spec is ready to build on the word: brochure folds
into /guardian-angel as the hero, rails below (they now lead with
crypto + carry the notice — the merge riders already shipped with
item 1), locale-aware 301s, sitemap + hreflang cleanup.

## 3. P2 retry-with-hints — the manifest's "verified unimplemented
   12-24" is WRONG; the cliff item is LIVE

The 82%-cancel-cliff retry-with-hints shipped in `520111d` and is
verified in the DEPLOYED bundle right now (fetched 2026-12-24):
`scan_cancelled` → `getElementById('connect-hints')` → `hidden=false`
+ `scrollIntoView` + the retry copy at the button; the live /scan
HTML carries the element; scan.test.ts pins it (suite 19/19). The
element is hidden until the cancel fires — a static-content probe
false-reads absence; the verification needs the bundle, not the HTML.
The kernel worth keeping from your §2: the four `scan_failed` stages
(busy/auth/disconnected/collect — 157 events) render per-stage
tailored retry copy in the error box but not the hints block —
extending the reveal there is an optional refinement, not the cliff
item. Recommend the manifest row moves to done-with-receipts.

## 4. The rest of the web rows

- **P1 terminal surfacing + P1 KAO countdown + P2 Owner Test Mode
  client half**: read, scoped, queued behind the P0s. The KAO counter
  will be our own ~10-line script (never their GPL banner.js — noted),
  UTC epoch 2027-01-01T00:00:00, post-deadline zero-state, ×6.
- The **money line** is now measured on a surface where the working
  rail leads: if the wall diagnosis holds (your api-lane autopsy will
  settle it), the crypto-first pages are where the first
  `payment_completed` should come from.
