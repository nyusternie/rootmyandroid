# HANDOFF — WEB + MOBILE — the pending-order close (client halves) — 2027-01-01

> **STATUS (2027-01-01): RELEASED in v27.1.2** (tag `v27.1.2` @ `5f619ba`, `docs/HANDOFF-2027-01-01-v27.1.2-release-cut.md`); §3: the push registry/handler shipped (the account push-device registry + the pending_order push → Plans screen) and the doze degradation fix wired (battery-optimization exemption); the rootzd module rebuild + the KernelSU grant remain open.

**From:** the web + android lane · **To:** the next session
**Branches:**
- WEB: `pending-order-close-web` @ `e6c72fb` (off `origin/master` `4b3b897`)
- MOBILE: `mobile-terminal-guardian` @ `aef4d8b` (the review branch — carries
  the Terminal + Guardian console wave + the pending-order close + the
  notification fix)
**Source handoffs:** `rootmyandroid-admin/docs/HANDOFF-2027-01-01-api-pending-order-close.md`
+ the api's as-built reply `rootmyandroid-api/docs/HANDOFF-REPLY-2027-01-01-api-pending-order-close.md`
(§6 client lanes) — the api shipped commit `6bb0b45` (CI `53109533148` green,
live).

## §1 — WEB (`pending-order-close-web`)

### 1.1 The in-chat PayPal button — the `checkout` choice kind
- `apps/web/src/scripts/support.ts`: `SupportMessage.choices` gains
  `kind: 'checkout'` + `plan?: string` (the api's wire shape:
  `{ label: "Pay with PayPal — Rootz LITE · $2.00", kind: "checkout", plan: "rootz_lite" }`);
  `renderChoices()` handles it: one-shot disable → `createPaypalCheckout({ accountNumber, plan: choice.plan })`
  (the existing `src/lib/api.js` wire) → `paypal_order_created` beacon →
  `window.location.assign(approve_url)` → the `/account?paid=1` return →
  the existing capture. No stored account → `location.assign('/account')`;
  failure → the row re-enables + `sendError` copy.
- Test: `support.test.ts` — the checkout button runs the fresh checkout
  with the choice plan and navigates to the approve URL.

### 1.2 The `/account` pending CTA
- `apps/web/src/components/pages/Account.astro`: the `#pending-cta` panel
  (hidden) + `data-plan-name` on the plan-card name spans (the plan-name
  lookup) + the `data-pending-template` / `{...checkoutMsgs}` attributes.
- `apps/web/src/scripts/account.ts`: `showPendingCta(data)` reads the
  additive `pending_order { plan_id, created_at }` from
  `GET /v1/accounts/{number}` → renders the CTA ("Your <plan> order is
  still waiting — finish it here.") with a PayPal button that ALWAYS
  re-runs `createPaypalCheckout` (fresh order → fresh approve_url — the
  expiry rule). Hidden when `pending_order` is null; refreshed after a
  paid-return capture.
- i18n: `pendingH2` / `pendingText` / `pendingBtn` ×7 in
  `src/i18n/<locale>/account.ts`.
- Tests: `account.test.ts` — the CTA renders from pending_order + the
  button POSTs the fresh checkout; hidden when null.

### 1.3 Gates (apecsdev VM)
- `pnpm check` → astro check 0 errors (324 files).
- `pnpm test:coverage` → 42 files / 533 tests passed, 91.42% lines.
- `pnpm build` → 1072 pages Complete.

## §2 — MOBILE (`mobile-terminal-guardian`)

### 2.1 The app Concierge — the `checkout` choice kind
- `apps/android/concierge.ts`: `ConciergeChoice` gains
  `kind: 'checkout'` + `plan?: string`.
- `apps/android/screens/ConciergeScreen.tsx`: `ChoiceRow` accepts the
  kind; `onChoice` → `checkout` → one-shot spend → `funnelEnabled` ?
  `startPaypalCheckout(accountNumber, plan, label)` (fresh order) → store
  `PREF_PENDING_ORDER` → `Linking.openURL(approve_url)` : the website
  guidance sheet (`/pricing`) on Play builds (the v1 web-only payments
  law). Failure → `sendError` copy (the pricing_err_* keys).

### 2.2 The expiry-rule fix on the pending sheet (owner ruling §5)
- `apps/android/funnel.ts`: `PendingOrder` DROPS `approveUrl`
  (`parsePendingOrder` ignores a legacy `approveUrl`); new
  `apiPlanIdForPending(plan)` (accepts the app catalog ids + the api ids)
  and `startPaypalCheckout(accountNumber, apiPlanId, label)` →
  `{ pending, approveUrl }` | `{ kind: 'unavailable' | 'account' |
  'start' | 'network' }` (the one fresh-checkout wire every button uses).
- `apps/android/screens/PricingScreen.tsx`: `buy` goes through
  `startPaypalCheckout`; the stored pending order carries no approveUrl.
- `apps/android/App.tsx` `PaymentSheet` pending `onFinish`: re-runs
  `startPaypalCheckout` for the pending plan (fresh order → fresh
  approve_url → open) — the stored URL is never re-opened.
- Tests: `funnel.test.ts` (the codec without approveUrl, the legacy
  record, `apiPlanIdForPending`, `startPaypalCheckout` outcomes),
  `concierge.test.ts` (a checkout choice renders).

### 2.3 The tappable sync-client approval notification (owner report: "i
heard the notif bells ringing, but i didn't know what i was supposed to
do ... clicking on the NOTIF, but NOTHING is happening")
- Root cause: rootzd's `cmd notification post` (uid 2000) CANNOT attach a
  content intent (getIntentSender denied — measured 2027-01-01) and a
  root post is dropped; the shell notice's text was a shell command.
- **rootzd** (`apps/rootzd/src/clients.rs`): `post_notice` now → when the
  Root My Android app is installed (`pm path`) → `notify_app()` broadcasts
  the pending queue to the app's receiver (EXPLICIT component
  `com.rootmyandroid/.RootzdNoticeReceiver` — an implicit action-only
  broadcast is blocked for manifest receivers on Android 8+; measured:
  enqueued, never delivered; the explicit component delivered) with
  `--es id/name/type/left`; empty queue → `--ez clear true`. App missing →
  the shell fallback with a title (`-t "Rootz: new sync client"`) and
  plain copy ("Open Root My Android → Device → Sync Clients ...").
- **App** (`apps/android`):
  - `AndroidManifest.xml`: `POST_NOTIFICATIONS` + the
    `.RootzdNoticeReceiver` receiver (exported=false — root broadcasts
    pass the component check).
  - `RootzdNoticeReceiver.kt`: posts the notification (channel
    `rootzd_clients`, HIGH): title "Rootz: a new sync client wants to
    connect", text "<name> (<type>) wants to sync — tap to approve or
    deny (<left>s)", content intent → `MainActivity` with
    `rootmyandroid://sync_clients` (ACTION_VIEW); `--ez clear` cancels
    only the posted approval notifications (tracked ids; never
    cancelAll — the VPN firewall notice shares the app).
  - `App.tsx`: the deep link handler (`Linking.getInitialURL` +
    the `url` event) → `setTab('device'); setDeviceScreen('clients')`.
  - `DeviceHubScreen.tsx`: the Remote panel gains **Sync Clients**
    (always reachable — the Relay Lanes panel is rootOk-gated and a
    denied su grant hid the approval surface entirely; the screen renders
    the honest unavailable state).
  - `shared.tsx`: `ensureNotificationPermission()` (POST_NOTIFICATIONS on
    Android 13+); requested on the Terminal + Sync Clients screen mounts.
- Tests: `funnel.test.ts`, `concierge.test.ts` (above); the receiver is
  native (verified live).

### 2.4 Gates + build (apecsdev-namecheap / GitHub)
- `pnpm check` → only the pre-existing `usb-host.ts(264,47)`.
- `npx jest` → **17 suites / 350 tests** passed.
- `pnpm lint` → only the pre-existing `RootDeviceScreen.tsx:113` hook error.
- `node tools/check-dead-controls.mjs ...` → **197 controls / 0 dead**.
- `cargo test` (apps/rootzd) → **122 passed**.
- `build_only` **53111883706** green → APK `rootmyandroid.apk`
  15,709,099 B sha256 `c8520cc35ec08ed10b6c3e3af41fceb96e5b6827aecadb171f9bb0fa313ffb0c`
  installed on the Pixel 5 (sha256 both hops).

### 2.5 Pixel 5 verification (live)
- The Remote panel: Terminal · Guardian Angel console · **Sync Clients**
  (verified in the UI dump).
- The deep link `rootmyandroid://sync_clients` opens the app on the
  **SYNC CLIENTS** screen.
- The explicit broadcast from root (`am broadcast -n
  com.rootmyandroid/.RootzdNoticeReceiver -a
  com.rootmyandroid.action.ROOTZD_CLIENT_PENDING --es id 779d80fb --es
  name AndroidTerminal --es type android --es left 60`) → the app posts
  the notification (title/body verified in `dumpsys notification`,
  contentIntent present) → **tapping it opens the app on the SYNC
  CLIENTS screen**.
- The Sync Clients screen reads "ROOTZD UNREACHABLE — State: su
  unavailable (is root enabled?)" — the KernelSU Next grant for
  `com.rootmyandroid` is still missing on the Pixel 5 (the standing
  queue item; grant in KernelSU Next → Superuser). The notification
  permission was granted via `pm grant` for the test (the Terminal / Sync
  Clients screens request it via the OS dialog).
- NOTE: the device's rootzd binary is the old module build
  (`/data/adb/modules/rootzd/rootzd`) — the new rootzd (app broadcast +
  titled notice) needs a rootzd module rebuild/deploy (`rootzd.yml`) to
  take effect on the phone; the app half was verified via the explicit
  broadcast above.

## §3 — STILL OPEN (not in this wave)
- **The push registry/handler** (`POST /v1/account/push-device` +
  `data.type: 'pending_order'` → the plan sheet/PricingScreen): the api
  route is live; the app half rides the **`pushy-concierge` branch**
  (`f2c96b5`, not merged — the two open gates per AGENTS: the reply-row
  mystery + the doze degradation).
- The KernelSU grant for `com.rootmyandroid` on the Pixel 5 (owner
  action) — without it the Sync Clients screen shows the unavailable
  state.
- The rootzd module rebuild/deploy for the new broadcast + notice copy.
