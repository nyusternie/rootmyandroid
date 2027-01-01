<!-- docs/HANDOFF-2027-01-01-guardian-wave.md -->
# HANDOFF — 2027-01-01 — the GUARDIAN wave + the F-Droid feature graphic (branch `discover-devices-wave`)

Owner orders (2027-01-01), implemented on branch `discover-devices-wave`
(continuing the DISCOVER + DEVICES wave):

1. **Terminal and Guardian Angel console moved from DEVICES to APPS** —
   the Devices tab's Remote panel now carries only the device-level
   secure-sync client ceremony (Sync Clients); the Terminal screen's back
   row reads APPS.
2. **New GUARDIAN section on the APPS tab** — the Guardian Angel console
   plus its own screens under it:
   - **Guardian Angel console** (`screens/GuardianScreen.tsx`) — now only
     the Account panel (stored account, device picker, Refresh list) and
     the Device panel (name / paired / device_id).
   - **App Manager** (`screens/GuardianAppsScreen.tsx`) — the Guardian
     Angel "Installed Apps" panel migrated to its own screen named App
     Manager (the shared app inventory: audit_type guardian-apps, filter,
     show-all, pager, curated Details › links), with its own device picker.
   - **Monitoring Consent** (`screens/GuardianConsentScreen.tsx`) — the
     four scopes + Grant/Revoke rail + device picker.
   - **Media & Camera Roll** (`screens/GuardianMediaScreen.tsx`) — the
     PRO-gated server-authoritative media list + viewer + device picker.
   - **Set Up A Device** (`screens/GuardianSetupScreen.tsx`) — the three
     setup steps + plan note.
   Shared pieces: `screens/guardianShared.tsx` — `useGuardianDevices`
   (POST /v1/guardian/devices/list + the `rma.guardian.device` pref),
   `GuardianDevicePicker` (the radio-row device list + Refresh + status)
   and the status helpers.
3. **No section called "APPS" on the APPS tab — reclassified:**
   - **AI & Automation** (top) — AI & Automation (harness)
   - **PACKAGES** — App Manager (local), Components
   - **NETWORK** — Firewall & Package Control
   - **PRIVACY** — Privacy Lockdown, Tracker Scan
   - **STORAGE** — Disk Cleanup, CorpseFinder
   - **FILES** — File Manager
   - **GUARDIAN** — Guardian Angel console, App Manager, Monitoring
     Consent, Media & Camera Roll, Set Up A Device
   - **REMOTE** — Terminal
   i18n (×7): `hub_panel_packages` "Packages", `hub_panel_network`
   "Network", `hub_panel_guardian` "Guardian", `hub_guardian_apps_desc`,
   `hub_consent_desc`, `hub_media_desc`, `hub_setup_desc`, updated
   `hub_guardian_desc`.
4. **F-Droid store listing feature graphic** (owner order 2027-01-01:
   "why don't we have a BANNER/POSTER FOR OUR F-DROID STORE LISTING — we
   have plenty of MEDIA ASSETS, we should customize one for the store in
   the next cut"):
   - `fastlane/metadata/android/en-US/images/featureGraphic.png` —
     1024×500 PNG RGB, no EXIF/ICC, 402,041 B, md5
     `30583f4a5f040bb986ac5cbe312cea5c` (the F-Droid `featureGraphic`
     slot — fdroidserver's `insert_localized_app_metadata` scans
     `fastlane/metadata/android/<locale>/images/featureGraphic.png`;
     en-US is the fallback for the other locales).
   - The generator + source live in the media repo (`tools/assets/
     gen-fdroid-feature-graphic.py` → `tools/assets/
     fdroid-feature-graphic-v1.png`, media commit `4aeb921`): the same
     Modern-Robot scene pipeline as the X banner (`gen-x-banner.py`,
     `contextual-x-banner-v1.png`), title "Unlock the FULL Power / of
     Your Android Phone", the lede, and `rootmyandroid.com`; OCR-verified
     text; the copy rules carried (no periods, TITLE CASE, no pricing,
     no third-party brand lead).

## Gates / receipts

- Android (apecsdev-namecheap, /tmp/gate-harness @ 8935ffd5): jest 21
  suites / 382 tests green; gate-10 222 controls / 0 dead; tsc only the
  pre-existing `usb-host.ts(264,47)` TS2345; eslint 0 errors.
- Android build_only `53152371453` green (branch `discover-devices-wave`
  @ `8c2788fa`); APK 16,397,443 B sha256
  `35cb8f16bdeec92d3f0ba62edd12bb58de220d77a61bd63c3ace88cd36fb9fce`
  (sha256 verified both hops; installed on the Pixel 5). Earlier runs:
  `53149812476` (the first GUARDIAN wave build — the console still
  carried Installed Apps), `53151162743` / `53151834657` cancelled by the
  icon-change dispatches.
- The two nav-icon changes in the same wave (owner orders 2027-01-01):
  (a) the Concierge tab glyph is now a **chat bubble with three dots**
  (`icons.tsx` `concierge`; the 'bell' name retired; owner: "change the
  'notification bell' icon into something MORE APPROPRIATE for our
  Concierge"); (b) the SCAN tab glyph is now a **device panel with a
  pulse line** (owner: "replace the magnifying glass for the SCAN tab
  into some other alternative"); the magnifying glass retired.
- Pixel 5 verified (uiautomator dumps): APPS tab = AI & Automation,
  PACKAGES (App Manager, Components), NETWORK (Firewall & Package
  Control), PRIVACY (Privacy Lockdown, Tracker Scan), STORAGE (Disk
  Cleanup, CorpseFinder), FILES (File Manager), GUARDIAN (Guardian Angel
  console, App Manager, Monitoring consent, Media & camera roll, Set up
  a device), REMOTE (Terminal); Monitoring consent, Media & camera roll
  and Set up a device each open their own screen with the APPS back row;
  the Guardian Angel console opens with Account + Device panels only.

## Open

- The Android branch `discover-devices-wave` still awaits review/merge +
  the next release cut (it carries the DISCOVER + DEVICES wave and this
  GUARDIAN wave + the F-Droid feature graphic).
- The F-Droid bot append for v27.1.2 (watch).
