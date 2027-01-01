<!-- docs/HANDOFF-2026-12-31-mobile-uiux-wave.md -->

# HANDOFF — the mobile UI/UX wave (5 tabs, Device hero, Local AI Harness in Concierge, Scan Another Device, SCAN glyph, Root HQ) — 2026-12-31

**From:** web/mobile lane · **To:** next session
**Branch:** `harness-mobile` @ `3ebe70d` — RELEASED in v27.1.1 (tag `v27.1.1` @ `1635592`, 2027-01-01; merged via `release-next`). The web commits `8b58777` (SCAN glyph) and `f2a9389` (Master Key nav/footer link) are ON MASTER (live).
**Status:** the latest APK (sha256 `96facea8…`, build `53077407112`) is installed on the Pixel 5 (`0C151FDD400648`), app left on the Concierge tab for review; the web SCAN glyph + Master Key link are live.

---

## 1. The owner orders this carries

1. "give APPS, it own navbar tab — move everything that is NOT DEVICE, over to this tab"
2. "DEVICE should report on the DEVICE DETAILS at the top/HERO then list the various 'TOOLKIT' items"
3. "please rename 'FILES' to 'EXPLORE' — we will work on the FULL REBRAND IN A FUTURE SESSION"
4. "i want CONCIERGE TO SUPPORT 'LOCAL AI HARNESS', WE CAN CALL THE DEFAULT MODEL 'Qwen' and the user should be able to interact FULLY from the Concierge interface"
5. "the AI Harness APP should remove the 'Chat with the Rootz Agent' section"
6. "please add 'Scan Another Device' to the SCAN screen (similar to 'Root Another Device' on the DEVICE SCREEN)"
7. "please swap the position of APPS and CONCIERGE on the navbar" + "can you make CONCIERGE LARGER, SO IT BECOMES THE FEATURED BUTTON OF THE NAV UI"
8. "please change the SCAN navbar icon to a magnifying glass, it is currently too close to the QR code scanner icon" + "make sure that change is ACROSS ALL OF OUR PLATFORMS"
9. "the letters 'CONCIERGE' DO NOT fit — either make them smaller OR REMOVE THE TEXT" → "please remove all text from the NAVBAR, it look TERRIBLE NOW"
10. "it should ALSO BE VERTICAL HIGHER UP THAN THE OTHER BUTTONS"
11. "ADD MORE HORIZONTAL PADDING AROUND CONCIERGE SO THAT THE HIGHLIGHTS DONT OVERLAP FROM THE OTHER BUTTONS"
12. "i'd like to OFFICIALLY CHANGE THE DISPLAY NAME FROM 'Root MyA' to 'Root HQ' — SHOULD ONLY APPLY TO OUR MOBILE APP"
13. "push/launch on the Pixel 5 when completed"

## 2. What shipped (harness-mobile)

### 2.1 The 5-tab shell (`App.tsx`, `shared.tsx`)

- `Tab` = `'scan' | 'device' | 'apps' | 'explore' | 'concierge'`; dock order
  **SCAN · DEVICE · CONCIERGE · EXPLORE · APPS** (APPS and CONCIERGE swapped).
- **Icon-only dock** (owner order: "remove all text from the NAVBAR") — the
  `<Text>` label is gone; each Pressable carries `accessibilityLabel={label}`
  (measured in uiautomator: content-desc Scan/Device/Concierge/Explore/Apps).
- **Featured CONCIERGE button:** `TabButton` gains `featured?: boolean` —
  pill 92×44 (vs 64×32), icon 32 (vs 22), a permanent cyan ring
  (`featuredRing`, 3dp bleed), `featuredCell: { flex: 1.8, marginBottom: 8 }`,
  and the dock row is `items-end` (bottom-aligned) so the taller featured cell
  sits ~23dp higher (measured on the Pixel 5: ring top 2072 vs active pill
  2135; ring x 405–674 vs neighbour cell edges 386/694 → ~7dp clear each
  side). The featured icon is cyan when inactive, dark when active; the pill
  still toggles opacity only (the mount-frozen pill law).
- `DeviceScreen` sub-screens re-routed: device tab → hub / privacy / clients /
  rootdevice / rootrom; apps tab → hub / apps / components / firewall /
  trackers / harness / cleanup / corpses; explore → `FilesScreen`.
  `screen_view` / `tool_launch` telemetry updated (`tool_launch` now covers
  the apps tab too).
- `icons.tsx`: the `scan` NavIcon is a **magnifying glass** (circle cx 10.5
  cy 10.5 r 6.5 + handle M15.4 15.4 L21 21) — the bracket-corner glyph read
  like the QR scanner icon.

### 2.2 The APPS tab (`screens/AppsHubScreen.tsx`, new)

App Manager (live app count), Components, Firewall & Package Control, Tracker
Scan (panel APPS); Disk Cleanup, CorpseFinder (panel STORAGE); AI Harness
(panel AI HARNESS — the on-device model status/start; the chat lives in
Concierge now).

### 2.3 The DEVICE tab (`screens/DeviceHubScreen.tsx`, reworked)

- **Device Details hero** (`hub_hero_*` keys): Device (model), Android, RAM
  (free / total), Storage (free), Battery (+thermal), Root (rootzd / no
  rootzd), Apps (count), VPN Firewall (on/off) — reads
  `AuditModule.getHarnessDevice()` + `useHealth()` + `useStorage()` +
  the rootzd / VPN probes.
- **Toolkit panel** (`hub_panel_toolkit`): Privacy Lockdown, Root & ROM,
  Integrity Auditor (→ Scan tab), Root Another Device.
- The Relay Lanes panel (root only) stays: marriage + account switch +
  Sync Clients.

### 2.4 FILES → EXPLORE

`tab_files` and `files_title` values → Explore (localized ×7: Explorar /
استكشاف / Entdecken / 탐색 / Обзор / 探索). Key names unchanged (the full
rebrand comes later).

### 2.5 Concierge — Local AI Harness (`screens/LocalHarnessChat.tsx`, new)

- A card in the Concierge composer stack ("LOCAL AI HARNESS — On-device model
  · free · nothing leaves the phone ›") opens the local lane (visible to
  signed-in and anonymous users).
- Full local chat: header "LOCAL AI HARNESS" + "Qwen · RUNNING/STOPPED" +
  "‹ Concierge"; the message list (user bubbles right; assistant bubbles
  left with the "Qwen" name + light markdown via `markdownLines`); the
  per-second thinking ticker (`concierge_local_thinking` "Qwen is thinking…
  {s}s"); the composer (POST `127.0.0.1:8399/completion` with the evidence
  block + ChatML prompt, `promptWithinCap`); Start llama-server when stopped
  (su → Rootz wireless-ADB broadcast → honest error); Clear Chat; the thread
  persists in prefs `concierge_local_chat` (cap 40, `parseLocalChat` /
  `serializeLocalChat` in `harness.ts` + tests).
- The default model display name is **Qwen** (`concierge_local_model`).
- Beacon: `concierge_local_harness` (open / reply).

### 2.6 AI Harness screen — chat removed (`screens/HarnessScreen.tsx`)

The "Chat With the Rootz Agent" panel is gone (owner order). The screen is
the ON-DEVICE MODEL status panel + REFRESH + START LLAMA-SERVER; it shares
`harness-client.ts` (probeLlama / requestStartLlama / waitForLlamaHealthy /
requestCompletion) with LocalHarnessChat. Back row reads "‹ Apps".

### 2.7 Scan Another Device (`screens/ScanDeviceScreen.tsx`, new)

A new panel "ANOTHER DEVICE" with a "Scan Another Device" row on the Scan
screen opens the USB-host scan of a second phone: the same connect/role flow
as RootDeviceScreen (`findUsbTarget` → `ensurePermission` → `connectAdb`),
then `adbShellText` getprop + `command -v su` + `pm list packages
com.topjohnwu.magisk` → `analyzeScan` → the device/root/details panels + the
Device Readiness Certificate. Read-only; nothing is changed on either phone.

### 2.8 Root HQ (Android launcher label)

`apps/android/android/app/src/main/res/values/strings.xml`:
`app_name_short` = **Root HQ** (was "Root MyA"); `app_name` stays
"Root My Android" (Settings → Apps / listing); the web brand unchanged
(owner: mobile app only). Verified in the Pixel 5 app drawer ("Root HQ").

## 3. The web side — SCAN glyph across platforms (commit `8b58777`, live)

`apps/web/src/layouts/Base.astro` `footerIcons.scan` →
`'<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.4 15.4L21 21"/>'` — all
four usages inherit it (header CTA, megamenu row, footer CTA band, footer
link). Web CI `53060058010` green + deployed; live-verified: 4× the
magnifying glass on `/` and `/de/`, 0× the old bracket glyph.
The iOS / Guardian Angel / Rootz apps carry no scan icon (grepped: none).

## 4. Master Key handoff (admin lane, reviewed)

The admin lane's handoff (`40e4ead`, Web CI `53056551144`) was reviewed
against the live site: `https://rootmyandroid.com/master-key/` → 200, title
"Master Key — the Universal Device Unlocker — Root My Android". The open
web-lane item is a nav/footer link (i18n keys ×7) — awaiting the owner's
word.

## 5. Gates + builds + device receipts

- Gates (blackhost worktree): tsc only the pre-existing `usb-host.ts(264,47)`
  error; jest 12 suites / **273 tests**; eslint only the pre-existing
  `RootDeviceScreen.tsx:113` hook error; gate-10 166 controls / 0 dead.
- Builds (android.yml build_only on harness-mobile): 53057645888 (be7f095),
  53058875831 (cfb37a6), 53061757853 (48c563e), 53062862208 (45397bf).
- Pixel 5 APK sha256 `69bf4f3539f997f647c80ca611cbe5eff2bdaff124b99c7bfcc71300519be828`
  (both hops verified), `pm install -r` Success; then the follow-up build
  `53077407112` → APK sha256
  `96facea81aa54e30a6181b24b1a0efa054a3b86ad1c83d62a7f97137eac222c7`.
- On-device verification (uiautomator + OCR): 5-tab dock in the new order;
  icon-only dock (OCR finds no dock text); CONCIERGE content-desc bounds
  385–695 / 2066–2216 vs 172-wide / 2121-top neighbours (wider + raised);
  cyan ring 405–674 / 2072–2208 (no neighbour overlap); the launcher label
  "Root HQ" in the app drawer; Device hero rows live (Pixel 5 (redfin) ·
  Android 14 · RAM 3.57/7.29 GiB · Storage 85.8 GB free · Battery 100% ·
  nominal · Root no rootzd · Apps 321 · VPN Firewall off).

## 5.5 Follow-ups shipped after the first review round (2026-12-31 late)

- **"Device Scan" → "Scan"** (owner order): `scan_title` ×7 (en Scan / es
  Escaneo / ar فحص / de Scan / ko 스캔 / ru Скан / zh 扫描) — commit `6317691`.
- **Qwen is a PERSONA** (owner order: "under Concierge, 'Local AI Harness'
  should be a Persona like the others — in our case, we are using 'Qwen' —
  and it should be easy to switch between Personas"):
  `screens/PersonaPicker.tsx` (new) — the persona row Sage / The Elder /
  Hazel (signed-in cloud lane, AUTOMATED collapses The Elder) + Qwen
  (everyone — on-device, free, no account; monogram Q avatar;
  `concierge_guru_local` ×7 'on-device' + `concierge_pick_qwen_a11y` ×7)
  rendered in BOTH lanes — tapping Qwen opens the local lane; tapping a
  Guru in the local lane returns to the cloud lane with that pick
  (commit `3ebe70d`). The separate Local AI Harness card is gone.
  Verified on the Pixel 5: persona row "Sage standard | Hazel free | Q
  Qwen on-device" (The Elder collapsed in automated mode), the Qwen tap
  opens "LOCAL AI HARNESS · Qwen · STOPPED" with the same row, the Sage
  tap returns to the cloud lane.
- **Master Key nav/footer link** (owner GO "YES!"): web commit `f2a9389`
  (Web CI `53077091967` green + deployed) — `footerIcons.masterKey` key
  glyph, the footer Resources row + the megamenu Resources row at
  `lp(locale, '/master-key')` (English-only page — lp falls back to the
  bare route), `footerMasterKey` ×7 ('Master Key', untranslated). Live:
  2× `href="/master-key"` per page on `/`, `/de/`, `/ar/`.
- Receipts: harness-mobile `6317691` → `3ebe70d`; android build_only
  `53077407112`; Pixel 5 APK sha256
  `96facea81aa54e30a6181b24b1a0efa054a3b86ad1c83d62a7f97137eac222c7`.

## 6. Open items

1. **harness-mobile review** — owner verdict on the new UI/UX; then the
   release-gated merge + next cut.
2. **Pixel 5 KernelSU grant** — com.rootmyandroid is not in the KernelSU Next
   allowlist (rooted START via su shows the no-root line).
3. **Pixel 3 (unrooted) test** — the Rootz app wireless-ADB on-demand start
   (save for last per the owner).
4. **Master Key nav/footer link** — owner's word (i18n keys ×7).
5. **Relay DO keyClients fix** — relay team handoff
   `docs/HANDOFF-2026-12-31-relay-keyclients-hibernation.md`.
