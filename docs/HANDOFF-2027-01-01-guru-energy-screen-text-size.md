<!-- docs/HANDOFF-2027-01-01-guru-energy-screen-text-size.md -->
# HANDOFF — 2027-01-01 — the in-app GURU Energy top-up screen (crypto only) + the Concierge conversation text size (Account settings) + Hazel's GUEST SERVICES label

**Branch:** `concierge-guru-lock` (off master; commits `32cc2d58` + `e613fc84`; NOT merged — review pending)
**Device verified:** Pixel 3 (`8CHX1PEQ1`) — build_only `53194041717` green, APK sha256 `0f9ebcfc…`

## 1. Owner orders executed this wave

1. **Hazel's label → GUEST SERVICES** (`32cc2d58`): `concierge_guru_free` value ×7
   (en `Guest Services`, es `Servicios para invitados`, de `Gästeservice`,
   ar `خدمات الضيوف`, ko `게스트 서비스`, ru `Гостевые услуги`, zh `访客服务`).
   Both readers follow: the persona card and the message-header badge.
2. **Concierge conversation text a little larger + adjustable from Account
   settings** (`e613fc84`):
   - `concierge.ts`: `ConciergeTextSize` (`small` | `medium` | `large`),
     `CONCIERGE_TEXT_SIZE_PREF = 'concierge_text_size'`,
     `CONCIERGE_TEXT_METRICS` (small 14/20, **medium 16/24 — the new
     default**, large 18/26), `parseConciergeTextSize` (unknown → medium),
     `conciergeTextMetrics`. Jest-pinned.
   - `App.tsx`: pref load at mount, `changeConciergeTextSize` writes the
     pref; `textSize` passed to ConciergeScreen; `textSize` +
     `onTextSizeChange` passed to AccountPanels.
   - `ConciergeScreen`: applies `bodyTextStyle` to the visitor/team bubble
     and the persona reply text; passes `textStyle` to `LocalHarnessChat`
     (MarkdownReply + user bubble).
   - `AccountScreens` AccountPanels: new **SETTINGS** panel with
     **Concierge text size** — SMALL / MEDIUM / LARGE buttons (active =
     yellow), i18n ×7.
3. **The in-app GURU Energy top-up screen — crypto only, title "GURU
   Energy"** (`e613fc84`):
   - `screens/GuruTopUpScreen.tsx`: CURRENT BALANCE panel (My GURU row),
     the intro ("Top up GURU Energy — crypto only. Any amount from $1.00.
     1.00 GURU = $1.00 USD."), AMOUNT (USD) input, CHOOSE A COIN (BTC,
     XMR, ZEC, BCH, LTC + ticker input), CREATE PAYMENT → the deposit
     sheet (address, `Amount: <crypto> (<fiat>)`, expires, "Your GURU
     balance is credited automatically after the network confirms.",
     **OPEN WALLET** via `paymentUri` (BIP-21), the honest no-wallet note).
   - `funnel.ts`: `amountMicroGuru(raw)` (the web micro-usd.ts port:
     USD decimal → integer µGURU string, min $1.00 = 1000000),
     `startGuruTopUp(accountNumber, amountMicro, payCurrency)` → POST
     `/v1/billing/guru/payment` (api handleGuruPayment, index.js:1927-1985);
     the response parses through `parseCryptoCheckout`. Jest-pinned.
   - Entry points: Account modal → GURU ENERGY panel → **TOP UP GURU
     ENERGY**; Concierge OPTIONS sheet → **TOP UP GURU ENERGY**; the
     Concierge nav choice `/guru` ("Top up with crypto") → `navTargetOf`
     returns `{ kind: 'guru' }` when `allowPricing` (non-Play gate) →
     `onOpenGuruTopUp()` (was the website guidance sheet).
   - Website redirects removed for GURU: `acc_guru_note`,
     `concierge_guru_locked_msg`, `concierge_zero_note` reworded in-app;
     `concierge_topup_line` replaced by `concierge_topup_btn`
     ('Top Up GURU Energy') ×7.
   - App.tsx renders the screen as a full-screen Modal (the Account /
     Pricing pattern).

## 2. Gates + device receipts

- namecheap gates on `e613fc84`: tsc only the pre-existing
  `usb-host.ts(264,47)`; jest **23 suites / 417 tests** (was 413; +4 new:
  parseConciergeTextSize/conciergeTextMetrics, amountMicroGuru +
  startGuruTopUp fail-closed, navTargetOf /guru); eslint **0 errors**;
  gate-10 **252 controls / 0 dead**.
- build_only `53194041717` green → APK sha256
  `0f9ebcfcfcbe16f9432f85d9acdaf1275d41403b4375f025857c6b1ac0f01b9e`
  (16,519,387 B) installed on the Pixel 3 (sha256 both hops).
- Pixel 3 verified:
  - Account modal → GURU ENERGY panel → **TOP UP GURU ENERGY** button →
    the **GURU ENERGY** screen (title, balance `0.000000 GURU`, intro,
    amount, coins, CREATE PAYMENT).
  - Amount `2.50` → LTC → deposit sheet: address
    `MMsMwX9ss6HdEoQNaxUSGrfMBDZk9U94kA`, `Amount: 0.06156604 LTC (2.5
    USD)`, `Expires: 2027-01-01T20:54:04.081Z`, the credit note,
    OPEN WALLET → "No wallet app answered — copy the address and send
    manually." (no wallet app on the Pixel 3).
  - Concierge OPTIONS sheet → **TOP UP GURU ENERGY** button ✓; the thread
    choice **TOP UP WITH CRYPTO** → the in-app GURU ENERGY screen ✓
    (no website sheet).
  - Account modal → **SETTINGS** panel → **Concierge text size** SMALL /
    MEDIUM / LARGE; default MEDIUM selected (yellow sampled
    `(252,238,10)` at the Medium button); switching updates the pref and
    the Concierge text: the "hi" visitor bubble text node height 55px at
    Small vs 72px at Large (bounds [958,903][1020,958] vs
    [958,908][1020,980]).
  - Persona picker: Hazel **GUEST SERVICES** ✓ · Qwen ON-DEVICE · Sage
    GURU-BILLED · The Elder **PREMIUM** (the owner ruling: keep).

## 3. Open / next

- The Master Key wire fixes (F1–F6 from the samloader-rs review) are the
  next priority per the owner (chose: finish GURU Energy + text size
  first, then Master Key).
- The web twin (`apps/web/src/lib/master-key.ts` +
  `apps/web/src/scripts/master-key.ts`) carries the same six wire bugs.
