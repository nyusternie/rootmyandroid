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
   - **UPDATED 2027-01-01 — the wire layer was fixed (F1–F6) in BOTH twins
     after a protocol review** (the original clean-room contract was wrong:
     ODIN/LOKE handshake, Session Begin proto 5, PacketSize subcmd 5,
     Session TotalBytes subcmd 2, PIT Dump/Slice/End + the true PIT layout,
     Transmit Flash/Slice/End + SliceCommit Unified/LegacyModem,
     Close+RebootDevice, the PIT size check). BETA stays until a real
     Samsung device in download mode verifies it. Record:
     docs/HANDOFF-2027-01-01-master-key-wire-fix.md.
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

## Wave 5b — the follow-up owner orders (same branch, same day)

12. **Keyboard no longer covers the inputs** (owner: "WHEN THE KEYBOARD
    OPENS, IT COVERS ALL THE TEXT INPUTS, ESPECIALLY: CONCIERGE
    CONVERSATIONS / TERMINAL CLI") — the root SafeAreaView takes the IME
    height as bottom padding (`Keyboard.addListener('keyboardDidShow' /
    'keyboardDidHide')` in App.tsx; edge-to-edge ignores adjustResize) and
    the shared ScrollView gains `keyboardShouldPersistTaps="handled"`.
    Verified on the Pixel 5: the Concierge composer moved from y 1856–2020
    to y 946–1110 with the keyboard open.
13. **The Terminal's account field is gone** (owner: "WHY DOES THE TERMINAL
    PAGE HAVE 'ENTER YOUR 16-DIGIT ACCOUNT NUMBER'?? THAT IS ONLY ON THE
    ACCOUNT PAGE (OR MAYBE AUTO-GENERATED BY THE SCAN PROCESS)") — the
    read-only TextInput + placeholder became a display `Row` (Account →
    the stored number) or the honest `term_no_account_note` when there is
    no account; `term_connect_desc` + `term_setup_4` ×7 no longer ask for
    the number (the account is the stored one — the Account page / the
    free scan own it).
14. **The crypto rail is live** — the API team's NOWPayments bridge landed
    (`np-bridge.rootmyandroid.com`); the live deposit sheet verified on
    the Pixel 5: address + `Amount: 0.12306656 LTC (5 USD)` + expiry +
    **OPEN WALLET** + CLOSE. `paymentUri` in funnel.ts builds the BIP-21
    `bitcoin:<addr>?amount=<btc>` URI (plus litecoin: / bitcoincash: /
    zcash: / monero: schemes); OPEN WALLET fires `Linking.openURL(uri)`
    and shows the honest no-wallet note when nothing answers (the Pixel 5
    has no wallet app). Jest-pinned (4 tests). The deposit sheet shows
    both the crypto amount and the fiat price.
15. **Concierge persona tags** (owner: "free => FREE SUPPORT, on-device =>
    ON-DEVICE, standard => GURU-BILLED (reduce the font-size and
    capitalize the letters)") — `concierge_guru_free` / `_standard` /
    `_local` ×7 rewritten, the PersonaPicker tag Text is
    `text-[10px] uppercase leading-[13px]`.
16. Builds: `53167643362` (keyboard + Terminal) → `53168973486` (BIP-21
    Open Wallet) → `53170165441` (persona tags) — all green; the last APK
    16,501,203 B sha256
    `7b99449fe49ced2d3d27ca227fd2e17693b15f65665b98910598f6dcbd289883`
    installed on the Pixel 5 (persona tags FREE SUPPORT / ON-DEVICE /
    GURU-BILLED verified; the live LTC deposit sheet + OPEN WALLET
    verified).
