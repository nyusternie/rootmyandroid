
> **STATUS (2027-01-01): RELEASED in v27.1.2** (tag `v27.1.2` @ `5f619ba`, `docs/HANDOFF-2027-01-01-v27.1.2-release-cut.md`); the doze degradation fix wired; the reply-row mystery remains open.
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
CI DISCIPLINE law: master at the owner's word, riding a release cut).
**The 2026-12-30 device review on redfin verified the push E2E LIVE (§6)**
— two open items gate the merge: §4.1 (the reply-row mystery) + §4.2 (the
Doze exemption). The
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

## 4. What remains (the owner's acts + the next session — updated after
the 2026-12-30 device review, §6)

1. **THE REPLY-ROW MYSTERY (open, awaiting the owner's answer):** the
   device-review test push DELIVERED, but the admin test reply's MESSAGE
   ROW never reached production's conversation — the thread (production
   messages GET, the same bearer the app uses) still ends at Hazel's
   id 295 (~3 days old). The push firing PROVES production registration
   works + the hook targeted THIS conversation — and the admin lane fires
   the hook only AFTER `postAdminReply` commits its row (201). So the row
   was committed somewhere that is NOT production's support DB. Both
   checked-in configs bind the SAME D1 id (`28417660-70e4-4ea0-a752-…`);
   the likeliest split = the reply went through a NON-production admin
   deployment (a preview URL with its own D1) whose notify hook is
   hard-coded to production `rootmyandroid.com` → push to the
   production-registered device, row into the other DB. NEED FROM THE
   OWNER: which URL the test reply was sent from
   (`admin.rootmyandroid.com` vs a preview/workers.dev URL) + whether
   that dashboard's thread view still shows the reply row. If it WAS
   production → the deployed admin worker's SUPPORT_DB binding has
   drifted from the checked-in wrangler.jsonc — an admin-lane handoff.
2. **THE DOZE DEGRADATION (measured, fix offered, awaiting the word):**
   NO foreground service — zero services run for the package (verified
   via dumpsys); the Pushy MQTT socket = plain app-process threads.
   App backgrounded + screen off → the socket DIES every ~28 s and
   reconnects via the SDK's JobService (logcat 17:16–17:19+ cycles,
   Paho `Connect exception (32000)` between windows). A push sent during
   a dead window queues at Pushy's broker + lands on the next reconnect
   — minutes late in light Doze, far longer in deep Doze. The test push
   delivered cleanly because the socket was still alive minutes after
   backgrounding. Pushy's documented mitigation = the
   battery-optimization exemption flow
   (`REQUEST_IGNORE_BATTERY_OPTIMIZATIONS`, a one-tap system dialog at
   Concierge setup, the same pattern as the notification permission) —
   OFFERED, not wired; the heavier foreground-service option = a
   persistent notification (the rootzd app-process-bound precedent).
3. **The master merge = the owner's word** (android master pushes are
   release events; it rides a release cut with the CHANGELOG sign-off).
   First REBASE onto current master — the branch forked at `d752af5` and
   master moved 5+ commits since (the why-gallery waves + the streaming
   ship `bb46ab5` + docs); zero file overlap expected (their commits
   touch why-icons.ts + web + docs; ours touch apps/android).
4. **F-Droid**: the dependency rides the NEXT release tag — the fdroiddata
   recipe needs NO change (me.pushy:sdk is a normal Maven dep like every
   RN dep; no scanignore entries expected — pushy-react-native ships source
   only). The release lane's byte-compare + the recipe gate verify at the
   cut.
5. **The streaming ANDROID half** (the sibling lane,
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

## 6. THE DEVICE REVIEW RECORD (2026-12-30, redfin 0C151FDD400648,
Android 14 — every line measured, zero inference)

**The E2E push: VERIFIED LIVE.** The chain, in order:

- **Install** (the transfer law): the staged prerelease fetched from the
  `android-apk` rolling release → sha256 `f0cfaa87…` IDENTICAL at both
  hops (host + /data/local/tmp) → `pm install -r` Success (versionCode
  20261229 — no bump on the review branch, correct). The installed JS
  bundle carries all 3 Pushy markers (PushyPushReceiver,
  support_push_open, concierge_push_title).
- **The permission dialog**: POST_NOTIFICATIONS appeared exactly as
  designed on the first Concierge open (my `ensurePushyToken` requests
  it before the SDK register) — granted.
- **Pushy device registration**: `Pushy registration success:` token
  `333daebc97a8f2862aa4ab` + the MQTT broker connected
  (`ssl://mqtt-1798667365.pushy.io:443`, keepalive 300 s) — logcat
  16:49:25.
- **The registration sweep**: fired on mount — the registry conversation
  ("Conversations (1)") registered server-side; the arriving push is the
  production-side proof (the api's push query found the token row in the
  PRODUCTION support DB).
- **THE PUSH** (the owner's admin test reply): delivered as a
  notification — `channel=pushy`, importance 4 (HIGH), vibrate
  [0,400,250,400] + system sound, the EXACT designed en copy
  ("New reply in your Concierge" / "The Root My Android team replied —
  open Concierge to read it."), the app-resource icon, contentIntent →
  the activity.
- **Tap routing**: tapping the shade notification foregrounded the app
  (mCurrentFocus = MainActivity) **directly onto the Concierge tab** with
  the pushed thread — uiautomator-verified (the sanctioned text-only
  inspection; no screenshots into context).
- **The reply row**: NOT in the conversation — production's messages GET
  returns 5 messages ending at Hazel's id 295 (~3 days old). The
  verification path: the on-screen resume code (Copy code → id
  `6e90d321…` + the 64-hex bearer) → the production messages GET with
  that bearer — fresh pulls twice, ~15 min apart, identical. See §4.1.
- **The Doze measurement**: see §4.2.

**Verdict**: the PUSH LANE works end-to-end (delivery, copy, channel,
icon, tap routing, production registration). The two open items —
§4.1 (the reply-row mystery) and §4.2 (the Doze exemption) — gate the
master merge word.
