<!-- rootmyandroid (app) — Concierge Pushy push lane, mobile half handoff (2026-12-30) -->

# HANDOFF — Pushy.me Concierge push notifications, the MOBILE half (session-end state)

**Mission** (owner order 2026-12-30, verbatim from the api lane's source
header): "ADD Pushy.me support … so that ADMIN/SUPPORT messages get
immediate notification in our mobile app, alerting users that there is an
ADMIN COMMENT/REPLY waiting in their Concierge". The api's server half is
SHIPPED + LIVE (their source verified 2026-12-30: `rootmyandroid-api
src/lib/support-push.js` + `support.js` — the per-conversation push-device
registration + the A2 admin-reply fan-out; `PUSHY_API_KEY` probed live with
a bogus token → HTTP 400 NO_RECIPIENTS, auth accepted). The MOBILE client
half is **CODE-COMPLETE on branch `pushy-concierge` @ `f2c96b5`** (worktree
`/tmp/rma-mobile`, node_modules installed) — **NOT on master** (the android
CI DISCIPLINE law: master at the owner's word, riding a release cut). The
WEB half is N/A by the api's own contract — the registration platform enum
is `android | ios` only.

## 1. The wire (verified against the SHIPPED api source, not docs)

- `POST /v1/support/conversations/{id}/push-devices` — header
  `x-support-token` (the visitor bearer, the same gate as messages); body
  `{ device_token, platform: 'android' }` → `{ ok: true, registered: true }`.
  Idempotent upsert (composite PK); 400 `invalid_push_token` /
  `invalid_platform`; 401 without the bearer.
- `DELETE /v1/support/conversations/{id}/push-devices/{token}` — unregister
  (idempotent). NOT wired client-side: the app has no thread-deletion flow;
  dead threads never fan out (the api checks conversation exists + open).
- The push payload (the A2 admin-reply hook fires it): `data:
  { type: 'support_reply', conversation_id, title, message }` — the api's
  strings are the GENERIC fallback copy ("New reply in your Concierge" /
  "The Root My Android team replied — open Concierge to read it."), NO
  thread content on the lock screen; the api's own comment licenses client
  localization from `data.type`. GURU turns NEVER push — only human team
  replies (the A2 hook); the open-only 4s poll stays the in-app surface.

## 2. What the branch carries (all gates green locally)

- `apps/android/support-push.ts` (NEW, pure — no react-native import, the
  concierge.ts/telemetry.ts doctrine): the wire client (the non-throwing
  {ok,status,data} envelope, self-carried API_BASE), `parseSupportPush`
  (string|object → the display shape), `pushPayloadObject` (keeps the
  ORIGINAL wire keys for the notify round-trip), the regs bookkeeping
  (`parsePushRegs`/`pushRegsPending`/`pushRegsAfter` — a Pushy token change
  re-registers every conversation; a mount is O(new)).
- `apps/android/pushy.ts` (NEW — the ONLY pushy-react-native import; every
  export guarded, jest-stubbed): **THE WIRING LAWS live in its header** —
  (a) the notification listener MUST register at JS ENTRY scope
  (`setNotificationListener` wraps the handler into
  `AppRegistry.registerHeadlessTask('PushyPushReceiver')` — killed-app
  delivery via the native HeadlessJsTaskService); (b) **`Pushy.listen()`
  NEVER runs at entry** — `PushyModule.listen()` blocks up to 10s waiting
  for an Activity then NPEs on `getCurrentActivity().getIntent()` in the
  headless state; it runs ONLY from mounted-app contexts
  (`resumePushyAtLaunch` + post-register); (c) `ensurePushyToken` requests
  POST_NOTIFICATIONS first on 13+ (the SDK's register VERIFIES + throws
  otherwise), memoizes SUCCESS only; (d) the notification icon is
  configured to `'ic_launcher'` (Pushy's fallback is
  `android.R.drawable.ic_dialog_info`); (e) the foreground visibility gate
  (no drawer notification while the Concierge thread is on screen); (f) the
  tap queue (a tap that lands before the screen mounted drains once, after
  the registry loads).
- `index.js`: `wirePushy()` at entry scope (before
  `AppRegistry.registerComponent`). `App.tsx`: the tap → `setTab('concierge')`
  + the `support_push_open` beacon + `resumePushyAtLaunch()` (registered
  devices get the socket service + cold-start tap routing at launch).
- `screens/ConciergeScreen.tsx` (additive only): the visibility flag, the
  registration sweep (`[threads]` effect — registers this device's Pushy
  token on every registry conversation, idempotent, best-effort; failures
  retry next mount; `support_push_reg` beacon per new registration), the
  tap → `switchThread` drain. **The lazy privacy posture: users who never
  open the Concierge never touch Pushy** (no device account, no socket
  service until the first Concierge conversation).
- i18n ×7: `concierge_push_title`/`concierge_push_body` (the api fallback
  copy localized; "Concierge" TRANSLATED per the 2026-12-28 ruling —
  es Conserjería · ar الكونسيرج · ru Консьерж · zh 礼宾部 · ko 컨시어지).
- `jest-pushy-stub.js` + the jest.config mapper (the lottie stub pattern —
  default `undefined`, so every bridge export no-ops under test).
- `package.json`: `pushy-react-native 1.0.63` EXACT (Apache-2.0; pulls
  `me.pushy:sdk:1.0.126` from Maven Central — Apache-2.0 per the POM,
  source-available — F-Droid-safe; NOT in the Exodus tracker database, the
  own-scanner consequence does NOT apply, unlike Sentry).

**Gates measured**: full apps/android suite **248/248** green (incl. the
new `__tests__/support-push.test.ts` — wire shape, payload parsing, regs
bookkeeping); gate-10 **142 controls, 0 dead**; tsc clean on every touched
file; eslint **0 new warnings** (all 53 in ConciergeScreen are the file's
pre-existing no-void/inline-style patterns — zero ride the new hunks).

## 3. The build (CI DISCIPLINE lane — done)

- Dispatch run `52815079469` (`gh workflow run android.yml --ref
  pushy-concierge -f build_only=true`) — **GREEN**: both APKs assembled,
  BUILD SUCCESSFUL 4m51s, **the apksigner cert gate green** (the pinned
  upload key).
- The APK is staged as the rolling prerelease (tag `android-apk`):
  `rootmyandroid.apk` 15,794,866 B + `rootmyandroid-fdroid-release.apk`
  15,794,842 B, both @ 2026-12-30 18:44-18:45Z — linked from /downloads.
- Branch pushes trigger NOTHING (android.yml fires on dispatch + v-tags
  only — verified live).

## 4. What remains (the owner's acts + the next session)

1. **The device review** (the owner's — redfin was NOT USB-attached at
   session end): attach → the transfer law `adb push <apk>
   /data/local/tmp/` then `pm install -r /data/local/tmp/<apk>` → open the
   Concierge with an existing thread → the app registers its Pushy token
   server-side (watch the POST push-devices in the api tail) → a team reply
   from the admin dashboard must push within seconds (the A2 hook). The
   notification copy is localized; tapping must land on the Concierge tab
   + switch to the pushed thread.
2. **The master merge = the owner's word** (android master pushes are
   release events; it rides a release cut with the CHANGELOG sign-off).
   First REBASE onto current master — the branch forked at `d752af5` and
   the why-gallery team pushed master 4× since (`44c3238` → `b0b5371` →
   `0ba8637` → `3e1dce7` + docs); zero file overlap expected (their
   commits touch why-icons.ts + docs; ours touch apps/android).
3. **F-Droid**: the dependency rides the NEXT release tag — the fdroiddata
   recipe needs NO change (me.pushy:sdk is a normal Maven dep like every
   RN dep; no scanignore entries expected — pushy-react-native ships source
   only). The release lane's byte-compare + the recipe gate verify at the
   cut.
4. **The streaming ANDROID half** (the sibling lane,
   docs/HANDOFF-2026-12-30-streaming-replies-client.md §3) merges with /
   after this branch — §3's touchpoints (concierge.ts:130/154,
   ConciergeScreen.tsx:314-327/671) do not overlap the Pushy files, but
   BOTH touch ConciergeScreen.tsx — rebase whichever lands second.

## 5. Known flags (NOT this lane's)

- `apps/android/usb-host.ts:264` carries a PRE-EXISTING tsc error on
  master (byte-identical to `d752af5`/`3e1dce7` — verified untouched by
  this lane). Android CI never runs tsc (jest + assemble only), so nothing
  gates on it. It belongs to the usb-host lane's owner.
- The jest "worker failed to exit gracefully" note after the full-suite
  run (App.test renders the whole tree) — suites all green; likely
  pre-existing teardown noise, unverified against a pristine-master run.
