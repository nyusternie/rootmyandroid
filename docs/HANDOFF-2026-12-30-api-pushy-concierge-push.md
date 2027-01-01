# Handoff — Pushy.me ADMIN-reply push to the Concierge mobile app (api lane → app lane)

Owner order 2026-12-30: "i want to ADD Pushy.me support, especially so
that ADMIN/SUPPORT messages get immediate notification in our mobile app,
alerting users that there is an ADMIN COMMENT/REPLY waiting in their
Concierge". API side SHIPPED (commit `aa8922a`, this repo); the client
half is YOURS (the app lives in apps/android of the rootmyandroid
monorepo).

## What the API now provides

1. **Device-token registration** (visitor bearer — the same
   `x-support-token` the Concierge already uses for messages):
   - `POST /v1/support/conversations/{id}/push-devices`
     body `{ "device_token": "<pushy token>", "platform": "android" }`
     → `200 {ok:true, registered:true}` (idempotent upsert — safe to call
     on every Concierge session start). `platform` optional
     (`'android' | 'ios'`, else 400 `invalid_platform`).
   - `DELETE /v1/support/conversations/{id}/push-devices/{token}`
     → `200 {ok:true, unregistered:true}` (idempotent).
   - Errors: 401 `invalid_token`, 400 `invalid_push_token`.
2. **The push itself**: when the team replies from the admin Email
   Center, the existing A2 `notify-visitor` hook now ALSO fans a Pushy
   push to every device registered on that conversation (independent of
   the email leg — a mobile-only visitor with no verified email still
   gets the alert). Payload:
   ```json
   {
     "to": ["<device token>", ...],
     "data": {
       "type": "support_reply",
       "conversation_id": "<32-hex id>",
       "title": "New reply in your Concierge",
       "message": "The Root My Android team replied — open Concierge to read it."
     },
     "notification": { "title": "New reply in your Concierge", "body": "The Root My Android team replied — open Concierge to read it." }
   }
   ```
   `data` is what your `Pushy.setNotificationListener` receives; the
   copy strings are the English fallback — localize from
   `data.type`/`conversation_id` as you see fit. NO thread content
   travels in the push.
3. **Auto-prune**: tokens Pushy reports as invalid/unknown
   (`info.failed`) are deleted server-side — re-register on every app
   launch (the upsert makes this free).

## What the app lane builds (Pushy React Native docs)

1. `npm install pushy-react-native` (+ `pushy-expo-plugin` if Expo) in
   apps/android — Pushy dashboard app must carry the exact Android
   package name (both flavors' ids — check the store + fdroid
   applicationIds).
2. `Pushy.listen()` at app start; after the Concierge has a session
   bearer (create or resume), call `Pushy.register()` → POST the token
   to the registration route above. Register for EVERY conversation in
   the local registry sheet as sessions open (per-conversation tokens,
   idempotent).
3. `Pushy.setNotificationListener(data => …)`: when
   `data.type === 'support_reply'`, surface the notification
   (Pushy.notify on Android) and on tap navigate to the Concierge tab +
   open/refresh `data.conversation_id` (it is in the local registry or
   resumable via the A0 save-code only if the visitor saved it — a
   push for an unknown conversation id should land on the Concierge
   greeting).
4. Android 13+: notification runtime permission (Pushy handles the
   prompt via Activity context — verify on redfin).
5. F-Droid flavor: pushy-react-native is a normal npm/maven dep — run
   the F-Droid recipe gate + scanner as usual; your call on any
   proprietary-jar findings.
6. The open-only poll law (4s while the tab is open) can stay — the
   push is the closed-app alert, the poll remains the live-tab refresh.

The live worker secret `PUSHY_API_KEY` is set (the owner's new Pushy
account); the API key never ships in the app (backend-only, Pushy's own
rule). There are no registered devices until your build ships — that is
the remaining live-proof gap.
