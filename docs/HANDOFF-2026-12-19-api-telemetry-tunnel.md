# HANDOFF 2026-12-19 — API LANE: the /v1/telemetry GlitchTip tunnel

To: `rootmyandroid-api`. From: the web lane (owner order 2026-12-19:
"let's get the telemetry sorted out ASAP"). Companion to
`docs/HANDOFF-2026-12-19-api-plan-crypto-rail.md` (the plan-time
whitelabel route ask) — two routes, one delivery.

## 1. The ask

`POST /v1/telemetry` — the same-origin crash-report tunnel for the public
website, forwarding browser Sentry envelopes to GlitchTip. **Live state
(probed 2026-12-19): the route answers 404 — it does not exist yet.**

## 2. The spec (the admin's own verified pattern — copy it)

The Admin Center has run this exact design since 2026-11-04
(`HANDOFF-2026-12-15-glitchtip-tracking.md`, verified state): a
same-origin tunnel using **`@sentry/core` `handleTunnelRequest`** with a
**DSN allowlist**. The web half is already built and shipped on the
payment pages (`apps/web/src/scripts/telemetry.ts`):

- **Client:** `@sentry/browser` 8.55.2 (pinned), `tunnel: '/v1/telemetry'`
  — the browser POSTs every envelope to OUR origin and never contacts
  glitchtip.com (no CSP/CDN issue, no CORS preflight).
- **The web (site) DSN** (minted + smoke-verified 2026-12-17, project
  30775): `https://e4fc3bbe14bd455fa460069deb437395@app.glitchtip.com/30775`
  — DSNs are public-by-design, submit-only (recorded as fact F4 in the
  admin plan). Put it on the route's allowlist (env var, the admin uses
  `GLITCHTIP_DSN` in wrangler vars — same convention works).
- **Behavior:** accept the SDK's envelope POSTs, forward via
  `handleTunnelRequest` to app.glitchtip.com, reject any envelope whose
  embedded DSN is not on the allowlist. Until the route ships, the
  client's envelopes 404 and drop silently — nothing user-visible.

## 3. Straightening-out on the record (owner order 2026-12-19)

The owner has ruled — verbatim: **"WE HAVE ZERO CARD RAIL ON
NOWPAYMENTS"** — NOWPayments is crypto-only; the only card rail is
PayPal (`/v1/billing/paypal/*`). The "card" labels in the api source are
fiction and should be corrected in a pass:

- `src/index.js:2527` route table: `/v1/billing/checkout (POST) — card
  rail (NOWPayments)`
- `src/index.js:2528` route table: `/v1/billing/guru/checkout (POST) —
  GURU pack, card rail (NOWPayments)`
- `src/index.js:1286-1287` handler comment: `// GURU pack checkout,
  card rail (NOWPayments)`
- `workers/rootmyandroid-mcp/src/tools.js:137-139`: the MCP tool NAMED
  `create_card_checkout` ("Start a subscription checkout on the
  card/invoice rail (NOWPayments …)")

The hosted-invoice routes themselves are real and live — only the
"card" label is wrong (the hosted NOWPayments page is a crypto page).
The web no longer surfaces the hosted GURU invoice anywhere (removed
2026-12-19; the only card surface is PayPal on /account). If the MCP
tool gets renamed, the web's public tool list on `/agents` will follow
in the same window.
