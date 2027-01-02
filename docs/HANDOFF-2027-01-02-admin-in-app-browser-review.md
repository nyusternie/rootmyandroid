# HANDOFF — Admin wave review: in-app browser + Integrity Auditor removal (2027-01-02)

**Reviewed:** the admin team's commit `48fce7a0` on branch
`concierge-guru-lock` ("all links open in our embedded browser + the
Integrity Auditor row removed").
**Verdict:** sound — shipped with two tsc fixes (`ffa2b76d`) and a docs
bank (AGENTS master `3d5cca5d`).

## What the admin commit does (verified)

1. **Integrity Auditor removed from ROOT & ROM** (`DeviceHubScreen.tsx`):
   the row only opened the Health Scan tab — which IS the integrity
   audit (bootloader state, root presence, integrity grade) and lives in
   the primary dock tab. `rootrom_scan_name`/`rootrom_scan_desc` removed
   from all 7 locales (parity kept); the now-unused `openTab` prop
   dropped from `DeviceHubScreen` + the `App.tsx` call.
2. **All links → the embedded browser**: new `in-app-browser.ts`
   (`openInAppBrowser` / `setInAppBrowserHost`); the `WebBrowserModal`
   host mounted once at the App root (`App.tsx`); routed: `openSite`
   (the ROOT & ROM guides, ScanScreen /why + guide), the privacy links
   (`TelemetryConsentSheet`, `AccountScreens`), the About rows (GitHub,
   rootmyandroid.com, /why, Discord, X), `GuardianAppsScreen` app pages,
   the Discover feed (its local modal removed — the global host serves
   it). Payment surfaces stay on the system browser by design (the
   PayPal approve URL + the crypto wallet deep-links via
   `Linking.openURL`).
3. **Tests:** `__tests__/in-app-browser.test.ts` (3 tests — host routes,
   fallback to `Linking.openURL` with no host, clearing restores the
   fallback).

## Review findings

- **The routing is complete:** a repo grep for `Linking.openURL` leaves
  only the payment surfaces (App/Concierge/Pricing PayPal approve URL,
  GuruTopUp/Pricing crypto wallet deep-links), the `WebBrowserModal`'s
  own ↗ external button, and the `in-app-browser` fallback.
- **The WebView is unrestricted** (`WebViewManager.kt`: no host allowlist
  — any URL loads), so the external About links (Discord/X/GitHub) work
  in the embedded browser.
- **FIXED (mine, `ffa2b76d`):** two tsc errors my earlier commits had
  introduced, exposed when the admin's full `tsc --noEmit` ran:
  - `App.tsx` — the scroll ref typed `ScrollView` (RN 0.88's `ScrollView`
    is a function component; the ref object type is `ScrollViewInstance`,
    which carries `scrollTo`).
  - `__tests__/harness-client.test.ts` — `global.fetch` → `globalThis.fetch`
    (no `@types/node` global in this tsconfig).
- **The admin's claimed AGENTS commit `14b13ed` was NOT in the repo**
  (never pushed) — the wave is banked in AGENTS on master
  (`9ddf931f`, extended `3d5cca5d`).

## Gates at branch tip

- jest: 31 suites / 503 tests green (incl. the 3 new in-app-browser
  tests + the 7 agent-tools tests).
- tsc: only the pre-existing `usb-host.ts(264,47)` TS2345.
- eslint: 1 pre-existing error (`RootDeviceScreen.tsx:113` hook
  dependency) + warnings.
- gate-10: 250 controls / 0 dead (was 251 — the removed Integrity
  Auditor row).
- Android build_only `53255888091` green (cert gate passed) — rolling APK
  from `48fce7a0`.

## Left as-is (not changed)

- The Discover feed's `openInAppBrowser(item.url)` and the WebBrowser
  modal behaviour are unchanged (the global host opens the same modal).
- The payment surfaces stay on the system browser (by design — the
  PayPal approve URL must be the system browser / ACTION_VIEW).
