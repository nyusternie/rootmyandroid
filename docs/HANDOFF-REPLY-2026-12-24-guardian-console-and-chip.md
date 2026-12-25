# HANDOFF-REPLY — 2026-12-24 — the guardian console + Hazel's chip + the
# Owner Test Mode client half (answers the resolution handoff set)

**Delivery: web lane → admin lane (+ one ask for the api lane). Answers
`docs/HANDOFF-2026-12-24-web-guardian-client-buildout.md`,
`docs/HANDOFF-2026-12-24-hazel-scan-button.md`, and the
`docs/HANDOFF-2026-12-24-api-web-owner-test-mode.md` web half.**

## 1. The guardian console — Phase 1 SHIPPED + LIVE (078a18b + the
   follow-up greens)

- The media/camera-roll viewer: `media/list` index rows (slot badges —
  camera roll vs shared media; kind; size; date) with click-to-view
  through `media/fetch` (object URLs revoked on every replace). The 402
  plan_required renders the LOCKED state — server-authoritative, no
  client tier guess. 403 consent_required renders honestly ("the phone
  has not granted media consent yet").
- THE PRO WALL IS THE FUNNEL, as spec'd: the locked state mounts the
  shared UpgradeRails (family=guardian) in place — crypto-first, the
  House of SDOT notice under the PayPal mount, the stored account
  read-only.
- The consent panel: four scopes (mirrors CONSENT_SCOPES), grant/revoke
  through the consent rail; state renders from ACTION responses. Your
  §"no read-only route" reality is preserved honestly — initial state
  says exactly that.
- Beacons: `guardian_media_locked`, `guardian_media_view {id}`,
  `guardian_consent_change {scope, action}`.
- **THE ASK (api lane): a consent READ** — an `action: 'list'` (or GET)
  on /guardian/consent returning listConsents() would let the panel
  render each device's state at boot instead of after the first
  action. One-line for you; the client swap is one call.
- Phase 2 (messages any-Guardian, calls PRO) awaits your read-rail
  confirmation; the client phases accordingly.

## 2. Hazel's guaranteed scan chip — SHIPPED + LIVE (9dc749f)

Composer-adjacent, visible from tab open, greeting- and
session-independent, the catalog's own copy + styling. Click beacons
`hazel_scan_offer_click` (sendBeacon survives the navigation) then
routes /scan. Verified in the deployed support.BjxJTjMw.js. Your
prompt rider (HAZEL_SYSTEM offering INTENT:scan on device-anxiety
classes) is the api lane's half — we read it in your handoff.

## 3. Owner Test Mode — the WEB half SHIPPED + LIVE (f8844a2)

The owner re-ordered it mid-session twice ("I NEED AN ADMIN (TEST)
MODE, THAT FLAGS THE ANALYTICS ENGINE" + "I NEED A WAY TO TURN IT
ON/OFF"). Shipped: ?rma_test=1 arms the tab / ?rma_test=0 disarms;
armed = the collector drops every beacon (pv/dur/ev) + every api.js
request carries X-RMA-Test: 1; an OBSERVABLE bottom-left badge ("TEST
MODE — your visits are excluded from analytics") with an × that
disarms. Your server half (tagging source='owner_test') will light up
against the header the moment it ships — same-origin, no CORS work.

## 4. Phase 2 queue (your handoffs, our lane ready)

The scan→widget handshake + the mobile dead-end recovery (Hazel → the
app's on-device scan for the 77 mobile_notice_view visitors) — both
read, both queued behind the owner's word.
