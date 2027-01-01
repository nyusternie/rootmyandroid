<!-- docs/HANDOFF-2027-01-01-wave5-master-key-native-payments.md -->
# HANDOFF — 2027-01-01 — wave 5 (branch `discover-devices-wave`): native Master Key, crypto rail UI, card logos, back navigation, voice input, nav glyphs, persona order

Owner orders 2027-01-01 (after the GUARDIAN wave), all on branch
`discover-devices-wave`:

1. **Agent Harness restored under AI & Automation** — `hub_harness_name` /
   `harness_title` ×7 = "Agent Harness" (the section title stays "AI &
   Automation"); the screen gains a visible one-line purpose (`harness_lede`
   ×7: "Run the on-device AI model — the engine behind the Local AI Harness
   chat in Concierge.") and the REFRESH + START LLAMA-SERVER buttons are the
   same height (min-h 44px) with px-4 padding.
2. **Master Key is now NATIVE** (owner: "NO! I DO NOT WANT A LINK TO MASTER
   KEY — I WANT YOU TO BUILD THE NATIVE MOBILE VERSION OF WHAT WE DEPLOYED
   ON THE WEB") — DEVICES → Toolkit → Master Key opens
   `screens/MasterKeyScreen.tsx`: the 4 steps, CONNECT THE PHONE, CHOOSE A
   BOOT IMAGE, FLASH TO THE BOOT PARTITION, REBOOT THE PHONE, the progress
   bar + the log, the BETA + Knox + Lost & found notes.
   - `android/app/src/main/java/com/rootmyandroid/MasterKeyModule.kt` +
     `MasterKeyPackage.kt` (registered in MainApplication, routed in
     MainActivity): the system document picker (ACTION_OPEN_DOCUMENT) +
     chunked image reads (`readImageChunk`).
   - `apps/android/master-key.ts`: the Samsung download-mode protocol ported
     1:1 from the web tool (`ctl`, `parseSessionValue`, `parsePit`,
     `openSession`, `readPit`, `flashImage`, `endSession`), the USB link over
     `UsbHostModule` (bulkIn/bulkOut/claimInterface), the Samsung device
     finder (vid 0x04e8 + bulk IN/OUT pair). Jest-pinned in
     `__tests__/master-key.test.ts` (11 tests).
3. **Crypto payment option on UPGRADE via a bottom sheet** — the plan
   UPGRADE button opens a payment-choice sheet: PAY WITH PAYPAL / CARD or
   PAY WITH CRYPTO (→ coin sheet with the 5 common coins + ticker input →
   POST /v1/billing/crypto/checkout → the deposit address/amount/expiry
   sheet). `funnel.ts` gains `parseCryptoCheckout` / `startCryptoCheckout` +
   the funnel crypto tests (the deferred 0254dff code was on ui-iteration).
   - **Blocker (api lane):** every live call answers
     `{"ok":false,"error":"payment_creation_failed","status":404,"detail":"Not found"}`
     (NOWPayments 404 on createPayment AND on the currencies proxy) —
     handoff `docs/HANDOFF-2027-01-01-api-crypto-nowpayments-404.md`; the
     owner: "we're waiting on the API team".
4. **The PayPal button shows the card-brand logos** — `card-icons.ts` (the
   web's verified six: visa, mastercard, americanexpress, discover, jcb,
   dinersclub — simple-icons paths verbatim) rendered inside the payment
   choice's PayPal button (react-native-svg, the button's dark ink).
5. **The PAY WITH CRYPTO coin buttons are uniformly sized** — an equal-width
   2-column grid (`w-[48%]`, min-h 52px).
6. **Back button / back swipe returns to the last screen** — `nav-history.ts`
   (pure helpers + `__tests__/nav-history.test.ts`) + a `hardwareBackPress`
   listener in App.tsx: pops the stack, falls back to the Scan hub, exits
   only from the root. Modals keep their own onRequestClose.
7. **Persona order** — the Concierge row is Hazel → Qwen → Sage (The Elder
   after Sage when signed-in and non-automated; unsigned = Qwen alone).
8. **Nav glyphs + pills** — icons 22→26 (featured 32→36); active pills
   64→48 wide (featured 92→84).
9. **Concierge tab light vibration** — VIBRATE permission + `Vibration.
   vibrate(10)` in the featured TabButton (owner: "the phone should give a
   light vibration when the Concierge button is pressed (we may activate the
   others later)").
10. **Long-press the Concierge tab opens the Voice Input bottom sheet** —
    `android/.../VoiceModule.kt` + `VoicePackage.kt` (the system speech
    recognizer via RecognizerIntent.ACTION_RECOGNIZE_SPEECH; no audio touches
    our code), `voice.ts`, `screens/VoiceSheet.tsx` (START LISTENING → the
    heard text → SEND TO CONCIERGE → the composer), `TabButton` `onLongPress`,
    `ConciergeScreen` `voiceDraft` prop; i18n `voice_*` ×7.
11. **The Qwen avatar cache-bust** — the media host's `qwen.webp` URL was
    first deployed as the full logo (with words) and is immutable-cached on
    devices; the icon-only tile is now at a NEW filename
    `https://media.rootmyandroid.com/img/agency/qwen-icon.webp` (10,508 B,
    md5 a11612bfab0f340a27a95899cdf6a89c; media repo 41fa5b1 + 04dc004,
    deployed 04059ebe, purged + live-verified) and PersonaPicker points at it.

## Receipts

- Gates (apecsdev-namecheap): tsc only the pre-existing
  `usb-host.ts(264,47)`; jest 23 suites / 406 tests; gate-10 242 controls /
  0 dead; eslint 0 errors.
- build_only `53161183799` green (the wave before the Qwen URL change);
  Pixel 5 installed + verified: Voice Input sheet (long-press → START
  LISTENING → the system recognizer → "how's it going" → SEND TO CONCIERGE
  → the composer), persona order Hazel · Qwen · Sage, Agent Harness lede +
  uniform buttons, Master Key native screen, card-logo row (button 118→177
  px), uniform coin grid (472 px each), back navigation.
- build_only `53163428576` green (the Qwen avatar URL change); APK
  16,497,355 B sha256
  `157dce7a98c8aba13a1b5831c0a757b8fbc7e919991183604f5a17bcf6e8e3fe`
  verified both hops + installed on the Pixel 5 (persona row Hazel · Qwen
  · Sage, the Qwen image loading — no monogram fallback).
