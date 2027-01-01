<!-- docs/HANDOFF-2027-01-01-discover-devices-wave.md -->
# HANDOFF — 2027-01-01 — the DISCOVER + DEVICES wave (branch `discover-devices-wave`)

Owner orders (2027-01-01), all implemented on branch `discover-devices-wave`
(off master `b66fe33`), build_only `53145955127` green, installed +
verified on the Pixel 5 (`0C151FDD400648`):

1. **DEVICE → DEVICES** — the tab now lets you select ANY device synced to
   your account.
   - `screens/DeviceHubScreen.tsx`: the new **Your Devices** panel lists this
     device (AuditModule.getDeviceId/getDeviceName) plus every device synced
     to the account — the audit-sync rows (`POST /v1/device/audit/list`), the
     Guardian-paired devices (`POST /v1/guardian/devices/list`) and the Rootz
     relay devices (`POST /v1/relay/devices/list`) — merged by device id in
     the new pure module `apps/android/devices.ts` (`parseAuditRows`,
     `parsePairedRows`, `mergeSyncedDevices`). Selecting a device swaps the
     **Device Details** hero to that device's synced facts (name, OS, last
     sync, apps, backup participation, sources); this device keeps the live
     local hero (model, Android, RAM, storage, battery, root, apps, VPN).
   - i18n: `tab_device` + `hub_title` → "Devices" (×7), new keys
     `hub_devices_panel`, `hub_device_this`, `hub_device_last_sync`,
     `hub_device_unsynced`, `hub_device_select_a11y`, `hub_device_no_account`,
     `hub_device_none`, `hub_device_loading`, `hub_device_source_*`,
     `hub_device_backup_part`, `hub_device_backup_value`,
     `hub_device_sources`.
2. **Privacy Lockdown moved to APPS** — the Devices toolkit no longer carries
   it; the APPS hub has a new PRIVACY panel (`hub_panel_privacy`) with the
   Privacy Lockdown row; `PrivacyLockdownScreen`'s back row now reads APPS.
3. **Root & ROM moved to DISCOVER** — the old Explore tab now hosts the
   Root & ROM row (opens `RootRomScreen`, back row reads DISCOVER).
   **SUPERSEDED (owner order 2027-01-01, commit `ec2e1436`, in v27.1.3):**
   Root & ROM moved BACK to the DEVICES toolkit — its own custom screen
   UI/UX lives with the device tools; the back row reads DEVICES.
4. **The old Explore (File Explorer) moved to APPS as File Manager** —
   `FilesScreen` now renders under the APPS tab (`deviceScreen === 'files'`,
   back row reads APPS); the APPS hub's FILES panel row is
   `hub_files_name`/`hub_files_desc`; `files_title` → "File Manager" (×7).
5. **EXPLORE renamed DISCOVER + new nav icon** — `tab_files` → "Discover"
   (×7); `icons.tsx` gains the `discover` compass glyph (ring + needle
   diamond); the tab renders the new `screens/DiscoverScreen.tsx`.
6. **DISCOVER = infinite scrolling social feed** — the app fetches the
   website's new `/discover.json` (built at build time by
   `apps/web/src/pages/discover.json.ts` + `apps/web/src/lib/discover-feed.ts`:
   the 4 live kernels, 5 guides, 3 promo films and 15 Why Root? solutions =
   27 items; dated newest first, undated Why solutions after in gallery
   order). `apps/android/discover.ts` (`parseDiscoverFeed`, `nextFeedPage`,
   `normalizeBrowserUrl`, `hostOf`) pages through it 5 at a time via the
   FlatList `onEndReached`, looping back to the start at the end — the
   scroll never runs out. Each card: 16:9 art, kind chip, date, title,
   text, OPEN + SHARE buttons.
7. **DISCOVER has a web browser (modal) to view external links** —
   `screens/WebBrowser.tsx` (full-screen `<Modal>` with CLOSE / host /
   RELOAD / ↗ open-in-system-browser header) hosting the new native
   `RMAWebView` (`android/.../WebViewManager.kt` + `WebViewPackage.kt`,
   registered in MainApplication; JS bridge `webview.tsx`). The Discover
   screen also has a **Web Browser** panel with a URL bar (normalizeBrowserUrl
   adds https://, http(s) only) and every card's OPEN opens the modal.
8. **AI Harness → AI & Automation at the TOP of APPS** — `hub_harness_name`,
   `hub_panel_harness` and `harness_title` → "AI & Automation" (×7); the
   panel is the first thing on the APPS hub (`AppsHubScreen.tsx`).

## Gates / receipts

- Android (apecsdev-namecheap, /tmp/gate-harness @ 6b5892e): jest 21 suites /
  382 tests green (new `__tests__/devices.test.ts` + `__tests__/discover.test.ts`);
  gate-10 216 controls / 0 dead; tsc clean except the pre-existing
  `usb-host.ts(264,47)` TS2345; eslint 0 errors.
- Web (apecsdev VM): astro check 0 errors (327 files), vitest 43 files /
  537 tests, build 1072 pages. Deployed to master (`d6f4b72`) — Web CI
  `53145949835` green + deployed; live `https://rootmyandroid.com/discover.json`
  returns 200 (10,517 B, 27 items).
- Android build_only `53145955127` green (branch `discover-devices-wave`);
  APK 16,386,875 B sha256 `83fb017ea0b4e13896375cb68ea999f59645bd9dfb6e896d27da7237f615c93d`
  (sha256 verified on the device).
- Pixel 5 verified (uiautomator dumps + OCR): the nav shows Scan · Devices ·
  Concierge · Discover · Apps; DISCOVER renders the Root & ROM row, the Web
  Browser URL bar, the FEED; OPEN on a card opens the browser modal (the
  Pixel 7 kernel page loaded); the feed scrolls through kernels → guides →
  Why Root? cards and loops back to the kernels; DEVICES shows Your Devices
  (Google Pixel 5 · THIS DEVICE, RMA api-lane live-gate probe · Audit sync,
  aa95e62b · Rootz relay) and selecting a synced device swaps the hero;
  APPS shows AI & Automation at the top, Privacy Lockdown under PRIVACY,
  File Manager under FILES (opens with the APPS back row); Root & ROM opens
  from Discover with the DISCOVER back row.
- App left on the DISCOVER tab.

## Notes

- A `am force-stop` followed by a launch makes the app's first-crash
  detector show the telemetry consent sheet ("THE APP CLOSED UNEXPECTEDLY")
  — not a crash (no FATAL in logcat for com.rootmyandroid); NOT NOW
  dismisses it.
- The web `/discover.json` is live on master; the Android side stays on
  branch `discover-devices-wave` until the next release cut.
