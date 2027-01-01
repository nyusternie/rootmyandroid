# HANDOFF — MOBILE — the in-app Terminal + Guardian Angel console — 2027-01-01

> **STATUS (2027-01-01): RELEASED in v27.1.2** (tag `v27.1.2` @ `5f619ba`, `docs/HANDOFF-2027-01-01-v27.1.2-release-cut.md`).

> **FOLLOW-UP (same branch, same day):** the branch also carries the
> pending-order close (the Concierge checkout kind + the expiry-rule fix)
> and the tappable sync-client approval notification (rootzd broadcast →
> RootzdNoticeReceiver → `rootmyandroid://sync_clients` → the Sync Clients
> screen; the Remote panel gains **Sync Clients** always reachable;
> POST_NOTIFICATIONS) — see `docs/HANDOFF-2027-01-01-pending-order-close-web-mobile.md`.
> The branch head is `eb0aa65`; the Pixel 5 APK is `c8520cc3…` (build_only
> 53111883706).

**From:** the web + android lane · **To:** the next session
**Branch:** `mobile-terminal-guardian` (off `origin/master` `cf343ed`; review
branch — master pushes are release events only).
**Owner order:** "add our MOBILE integrations for `/terminal` and `/guardian`
… users have already asked about this, and we DO NOT appear to have any
support in the mobile app … let me know your thoughts on this" — then the
rulings: **placement = the DEVICE tab hub gains a "Remote" panel**; **scope =
FULL PARITY with the web pages**; **one branch for both**; **push to Pixel 5
when ready for the owner's review**.

## §1 — WHAT SHIPPED

### The Device hub's Remote panel (owner-ruled placement)
- `apps/android/screens/DeviceHubScreen.tsx` gains the **Remote** panel
  (`hub_panel_remote`) with two `ToolRow`s:
  - **Terminal** (`hub_terminal_name` / `hub_terminal_desc`) → `onOpen('terminal')`
  - **Guardian Angel console** (`hub_guardian_name` / `hub_guardian_desc`) → `onOpen('guardian')`
- `apps/android/shared.tsx` `DeviceScreen` gains `'terminal' | 'guardian'`.
- `apps/android/App.tsx` wires both screens under `tab === 'device'`
  (`accountNumber`, `onBack`, `onOpenPricing` → the existing PricingScreen
  modal, `onBeacon` → `recordBeacon`).

### The Terminal screen — the web `/terminal` twin
- `apps/android/screens/TerminalScreen.tsx` — full parity with
  `apps/web/src/pages/terminal.astro` + `apps/web/src/scripts/terminal.ts`:
  - **Connect panel**: the stored account (readonly, formatted 4-4-4-4), the
    paired-device picker (`POST /v1/relay/devices/list`, radio rows, the
    last-used device preferred via the `rma.terminal.device` pref),
    Refresh list, Connect / Disconnect, the live status line.
  - **Key-mode connect** (`apps/android/relay-client.ts`): enroll/reuse the
    app's Ed25519 key (`POST /v1/relay/clients`, client_name
    **Android terminal**, client_type `android`), single-use challenge
    (`POST /v1/relay/client-challenge`), `wss://relay.rootmyandroid.com/connect?device=<id>`
    + `client_auth` first message → the ON-DEVICE APPROVAL CEREMONY →
    `client_authed` → the E2E session (`apps/android/e2e.ts`).
  - **First time? Set up the phone (once)** — the 4 steps + the reboot note.
  - **Device panel**: device_id (verified), model, tier, daemon version.
  - **Shell panel**: live log (stdout/stderr streaming with the UTF-8
    decoder), Clear, command input + Send, the note.
  - Approval-required markers, exit markers, the relay close-code table, the
    honest dial-error copy (all 13 typed outcomes), 402 `plan_required` →
    the in-app Plans screen CTA.
  - Beacons: `terminal_connect`, `terminal_ceremony` (detail `approved`),
    `terminal_e2e`, `terminal_command`, `terminal_error`
    (`handshake`/`decrypt`) — via the consent-gated `onBeacon` sink.

### The Guardian Angel console screen — the web `/guardian` twin
- `apps/android/screens/GuardianScreen.tsx` — full parity with
  `apps/web/src/pages/guardian.astro` + `apps/web/src/scripts/guardian.ts`:
  - **Account panel**: the stored account (readonly), the device picker
    (`POST /v1/guardian/devices/list`, the `rma.guardian.device` pref
    preferred), Refresh list, the status line (all the web's outcomes incl.
    the 404-without-account_not_found route-missing copy).
  - **Device panel**: name, paired date, device_id, the note.
  - **Installed apps**: the shared inventory (`POST /v1/device/audit/list`
    audit_type `guardian-apps`), filter, Show-all toggle (persisted
    `rma.guardian.showall`), Refresh, pager (20/page), curated `Details ›`
    links (`https://rootmyandroid.com/apps.json` → `/app/<pkg>`), the exact
    status-line composition.
  - **Monitoring consent**: the four r.26 scopes (`messages`, `calls`,
    `media`, `camera`), Grant/Revoke (`POST /v1/guardian/consent`), state
    rendered from the action response's `consents` list (the rail has no
    read-only route), per-device reset on device switch.
  - **Media & camera roll**: `POST /v1/guardian/media/list`; the PRO gate is
    SERVER-AUTHORITATIVE — a 402 `plan_required` renders the locked state +
    the in-app Plans screen CTA (`onOpenPricing`); 403 `consent_required`
    rendered honestly; the viewer fetches `POST /v1/guardian/media/fetch`
    → blob → data-URI `Image` for photos; **videos render an honest
    no-preview line** (RN has no built-in video player — the web's
    `<video controls>` would need a native dependency; noted as a known
    divergence below); other types → the web's no-preview line.
  - **Set up a device** — the 3 steps + the note.
  - Beacons: `guardian_media_view` (id), `guardian_media_locked`,
    `guardian_consent_change` (`scope:action`).

### The crypto / wire ports (pure modules, jest-pinned)
- `apps/android/e2e.ts` — 1:1 port of `apps/web/src/lib/e2e.ts` with
  **self-contained base64** (`b64e`/`b64d`, unpadded base64url accepted) and
  **UTF-8 codecs** (`utf8Encode`, `utf8Decode`, streaming `Utf8Decoder`) —
  RN ships no TextEncoder/TextDecoder/btoa globals (the `usb-host.ts`
  precedent). Same frame/inner types, same crypto core, same daemon role
  for tests.
- `apps/android/relay-client.ts` — 1:1 port of the web relay-client with an
  **async `RelayStorage`** (the AuditModule prefs are promise-based) and the
  app's `ApiResult` envelope (the concierge.ts request port):
  `enrollRelayClient`, `requestClientChallenge`, `listRelayDevices`,
  `ensureClient` (the same decision table), `buildClientAuth`,
  `isClientAuthed`, `dialKeyMode` (the same stage/error table, the 70 s
  safety net).
- `apps/android/terminal.ts` — the pure helpers: `parseRelayDevices`
  (64-hex lowercase, deduped, 'Rootz device' fallback), `buildDeviceOptions`,
  `dialErrorKey`/`closeCodeKey` (typed `I18nKey`), `formatAccountNumber`,
  `shortId`.
- `apps/android/guardian.ts` — the pure helpers + the `/v1/guardian/*` wire
  calls: `parseGuardianDevices`, `parseGuardianApps`, `visibleApps`,
  `pageCount`, `parseMediaRows`, `parseConsents`, `consentStateKey`,
  `formatBytes`, `mediaKind`, `formatDate`, `shortId`, `listGuardianDevices`,
  `guardianConsent`, `listGuardianMedia`, `fetchGuardianMedia`,
  `listDeviceAudits`.

### Dependencies
- `apps/android/package.json` gains the six `@stablelib/*` packages at the
  EXACT web versions (`chacha20poly1305 2.0.1`, `ed25519 2.1.0`,
  `hkdf 2.0.1`, `random 2.0.1`, `sha256 2.0.1`, `x25519 2.0.1`); the
  `pnpm-lock.yaml` `apps/android` importer gained the same entries (the
  packages were already in the lockfile via `apps/web`). `pnpm install
  --frozen-lockfile` passes on the VM.
- `apps/android/jest.config.js` `transformIgnorePatterns` gains `@stablelib`
  (ESM — babel transforms it for jest, the `@yume-chan` precedent).

### i18n
- 185 new keys ×7 (`en/es/ar/de/ko/ru/zh`), typed `typeof en` (compiler
  parity). Machine best-effort for the 6 non-en locales (the standing
  no-native-review ruling). The `guard_media_count_one` /
  `guard_media_count_many` pair carries the web's singular/plural split.

## §2 — GATES

- **apecsdev-namecheap VM** (`/tmp/gate-harness`, `mobile-terminal-guardian`
  @ `aa218ac`): `pnpm install --frozen-lockfile` OK; `pnpm check` → only the
  pre-existing `usb-host.ts(264,47)`; `npx jest` → **17 suites / 344 tests
  passed** (was 13 / 290 — +4 suites / +54 tests: e2e, relay-client,
  terminal, guardian); `pnpm lint` → only the pre-existing
  `RootDeviceScreen.tsx:113` hook error; `node tools/check-dead-controls.mjs
  App.tsx shared.tsx screens/*.tsx` → **196 controls checked, 0 dead**.
- `build_only` dispatch: **53106859561** green (first build), then after the
  SecureRandom fix (below) **53108000507** green — the rolling prerelease
  APK **15,702,507 B, sha256 f9d9d18cbb6556346313653c67e33de2b886837f09d014464d40ffe08cdb5411**
  (installed on the Pixel 5: the same sha256 both hops; versionName 27.1.1 /
  versionCode 20270101 — the rolling build keeps the version until the
  release cut).

### The SecureRandom fix (found live on the Pixel 5)
The first build hung at "Registering this app for secure sync…" on Connect:
`@stablelib/random`'s default source needs `crypto.getRandomValues`, and RN
ships no WebCrypto — `newIdentity()` threw, the dial promise rejected with no
catch, and the stage text stayed. Fixed in `bffdb00`:
- `AuditModule.kt` gains `secureRandom(count: Double): String` —
  `@ReactMethod(isBlockingSynchronousMethod = true)`, `java.security.SecureRandom`
  → standard base64 (NO_WRAP).
- `apps/android/random.ts` — `appRandomSource` (the native SecureRandom
  first, WebCrypto fallback for jest/Node) implementing the `RandomSource`
  interface.
- `apps/android/e2e.ts` — `setRandomSource()` + an exported `randomBytes`
  wrapper (the default stays `@stablelib/random`); `relay-client.ts`'s
  `newIdentity` imports the wrapper.
- `TerminalScreen.tsx` — `setRandomSource(appRandomSource)` at module scope
  + a `.catch` on the dial chain (never a stuck stage: `term_err_unexpected`).

## §3 — KNOWN DIVERGENCE (honest)

- **Video preview**: the web `/guardian` renders a `<video controls>` for
  `video/*` media rows; the app renders an honest no-preview line
  (`guard_media_video_unavailable`: "Video preview is not available in the
  app — open rootmyandroid.com/guardian in a browser") because RN has no
  built-in video player and adding a native video dependency
  (`react-native-video`) was not part of this wave. Photos are full parity
  (data-URI `Image`). Flagged for the owner's ruling if a native video
  player is wanted.

## §4 — TEST COVERAGE (new suites)

- `__tests__/e2e.test.ts` — base64/UTF-8 codec tests (incl. the streaming
  split), the four RFC vectors, the handshake roundtrip + tamper rejections
  + broadcast-sid ignore, and the **cross-implementation fixture** read from
  the SAME `apps/web/src/lib/fixtures/e2e-vector.json` (no third copy —
  jest `require`s the web fixture through the workspace).
- `__tests__/relay-client.test.ts` — identity derivation (client_id =
  SHA-256 hex of the raw pubkey), `buildClientAuth` signature verification
  over the decoded challenge, `isClientAuthed`, record validation, the
  enroll-or-reuse decision table (fresh, reuse, account switch, revoked
  retry, plan_required, network, eviction), challenge outcomes, the
  stablelib verify round-trip.
- `__tests__/terminal.test.ts` — account formatting, `parseRelayDevices`
  normalization, `buildDeviceOptions`, the dial-error + close-code key maps.
- `__tests__/guardian.test.ts` — device parse, apps snapshot parse,
  `visibleApps` + paging, consent rows + state keys, media rows, the
  formatters.

## §5 — DEVICE VERIFICATION (Pixel 5, redfin 0C151FDD400648)

- **APK**: the rolling prerelease `rootmyandroid.apk` 15,702,507 B, sha256
  `f9d9d18cbb6556346313653c67e33de2b886837f09d014464d40ffe08cdb5411` — pushed
  to `/data/local/tmp/rootmyandroid.apk` (device sha256 identical),
  `pm install -r` Success; versionName 27.1.1 / versionCode 20270101.
- **DEVICE tab → REMOTE panel**: live on device — "REMOTE" header, the
  **Terminal** row ("A shell on your paired Rootz device — end-to-end
  encrypted through the relay (Rootz PRO).") and the **Guardian Angel
  console** row ("The managed phones on your account — installed apps,
  monitoring consent, media and camera roll.").
- **Guardian Angel console screen** (uiautomator dump): the account field
  (readonly, formatted), "No devices on this account yet" + REFRESH LIST,
  the DEVICE panel (name/paired/device_id + the note), INSTALLED APPS
  (desc, Filter apps…, REFRESH, ☐ Show all apps (incl. system), "Pick a
  device above."), MONITORING CONSENT (the 4 scopes messages/calls/media/
  camera with GRANT/REVOKE + "—" states + the reset note), MEDIA & CAMERA
  ROLL (desc, REFRESH, "Pick a device above."), SET UP A DEVICE (the 3
  steps). All panels render; the account has no guardian devices, so the
  device-scoped panels honestly say "Pick a device above."
- **Terminal screen** (uiautomator dump): the account field, the paired
  device loaded from `POST /v1/relay/devices/list` ("● Rootz device —
  aa95e62b…"), REFRESH LIST, CONNECT/DISCONNECT, "Device found — press
  Connect.", the FIRST TIME? SET UP THE PHONE steps (all 4 + the reboot
  note).
- **The Connect ceremony (live)**: CONNECT → "Registering this app for
  secure sync…" → "Waiting for approval on the device — check the phone (up
  to 60 s)…" → 60 s → "No one approved this app on the device (60 s) —
  unlock the phone and retry." — the enroll (`POST /v1/relay/clients`,
  client_name Android terminal) + challenge + key-mode WS dial + the
  awaiting-approval stage + the timeout copy all verified live. The paired
  device (aa95e62b…) was not running its relay daemon (the Device hub's
  Root row reads "no rootzd"), so no approval was possible — the ceremony
  itself is exercised end-to-end up to the device's decision.
- **App state left for review**: the app is on the Terminal screen (the
  device list loaded).
