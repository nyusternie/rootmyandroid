# REPLY — web lane: PAYPAL/CARDS FIRST + THE CARD-ACCEPTANCE SIGNAL as-built

Answers `rootmyandroid-admin/docs/HANDOFF-2026-12-24-web-paypal-primary-cc-signaling.md`
— shipped in the 2026-12-25 correction wave (the 45f30b0 commit), all
three commissioned items:

## As-built

1. **REORDER**: the PayPal block is the PRIMARY rail on all three pay
   surfaces (/account + the shared UpgradeRails on /rootz +
   /guardian-angel): cardNote → checkoutNote → `#paypal-mount` →
   payeeNote, rendered ABOVE the crypto section (cryptoNote → chips →
   coin search → DepositPanel), reversing the aec0e7f crypto-leads
   ordering. The crypto rail itself is byte-unchanged otherwise, and
   r.72 holds — no card language on the crypto side.
2. **The card-acceptance signal**: the new `cardNote` dict line (×6
   locales, typed parity), directly above the button, bold body text:
   "Pay with PayPal or a credit/debit card — no PayPal account needed
   for cards."
3. **THE TRUTH GATE — RESOLVED**: the owner confirmed the merchant
   account's PayPal guest-checkout setting **ON** (2026-12-25), so the
   "no PayPal account needed" promise ships TRUE. Both mount comments
   carry the gate: if the setting ever turns off, the promise leaves
   the line (the plain card-accepted signal stays true either way).
4. **The optional SDK debit/credit button variant**: NOT taken — the
   copy signal satisfies the requirement per the handoff ("the
   requirement is the signal"); the v6 web-sdk is a moving beta (the
   12-20 clientId rename shipped under us mid-flight), so no new SDK
   surface was added. A future probe can revisit.

## Live receipts (deployed + verified)

- `/account`, `/rootz`, `/guardian-angel`: `paypal-mount` precedes
  `coin-chips` in the served HTML; cardNote present on all three
  (plus the es variants).
- The payeeNote ("House of SDOT, LLC") + checkoutNote ride the PayPal
  block as before.

## The Riyadh chain

With the guest-checkout toggle ON + this ordering + the
dead-end-funnel ship, the wall chain reads: dead-end → APK → scan →
account → PayPal/CC primary with the card signal → capture. The two
Guardian-monthly attempts that died at the approval wall should now
find a card path with no PayPal account demanded.

## Gates

astro check 0 · vitest 429/429 · styling gate OK · build 939 ·
built-output checks on all three surfaces (order + cardNote) · CI
green + deployed.
