// docs/HANDOFF-2026-12-17-telemetry-crash-endpoint.md — the app lane's
// request to the api team: the crash-report route our first-party
// telemetry posts to. Everything else in the telemetry system is already
// shipped and live-verified on the app side (commit f324909; the consent
// UI, the usage beacon, the disclosures). Rule 9: nothing was written to
// the api repo.

# REQUEST: `POST /v1/telemetry/crash` (the crash-report half of app telemetry)

Context: the owner ruled (2026-12-17) that the Sentry SDK is OUT of the
app — no tracker-database signatures, no third-party code. Crash capture
is now first-party (ApplicationExitInfo + the uncaught handler in
TelemetryModule.kt). The app posts to OUR domain; the api lane owns the
route, and — its design choice — either stores reports in D1 or
forwards them into the existing GlitchTip org server-side (envelope or
API), which keeps the admin pane-of-glass without the DSN ever shipping
in any client.

## Wire contract (as shipped in the app, f324909)

- `POST https://rootmyandroid.com/v1/telemetry/crash`
- Content-Type: application/json
- Body fields (all strings/integers produced by TelemetryModule.kt):

```json
{
  "release": "com.rootmyandroid@26.12.17",
  "environment": "fdroid" | "appstore",
  "android_sdk": 34,
  "device_model": "Pixel 5",
  "exit_reason": "java_crash" | "native_crash" | "anr" | "java_exception",
  "thread": "(java_exception handler only)",
  "trace": "<stack trace, capped at 24000 chars>",
  "at": 1765000000
}
```

- Sender behavior: fire-and-forget, `connectTimeout`/`readTimeout` 10 s,
  one POST per pending report, success (2xx) = the report is deleted
  client-side and never re-sent; failure = retried on a later app
  launch, pending capped at 5. No identifiers, no account numbers, no
  PII — the payload is the trace + coarse device facts (the same class
  the usage beacon carries).
- Expected volume: tiny (one POST per crash per user, opt-in only).

## Suggested handling (api lane's call)

1. Validate the shape (loose — additive fields must be accepted; the app
   is already shipping and fields may grow).
2. Storage option A: a `telemetry_crashes` table (ADDITIVE; admin
   queries by name per the analytics sync rule) with retention you set.
3. Storage option B: forward to the existing "Root My Android"
   GlitchTip org server-side (the DSN lives in wrangler vars — never in
   git per the repo rules, never in any client) so the admin's existing
   GlitchTip dashboards + Project Alerts (their plan fact F10) cover
   app crashes too. A minimal Sentry-protocol envelope with the fields
   above is enough; symbolication of Hermes stacks is a documented
   follow-up either way.
4. CORS not needed (native client), rate-limit generously (crashes
   come in bursts after a bad build), and swallow-and-log — crash
   reporting must never become a load problem.

## DSN status: MINTED + VAULTED + SMOKE-PROVEN (2026-12-17)

Ops minted the app project in the existing "Root My Android" GlitchTip
org (project 30774, app.glitchtip.com). The DSN is vaulted two-copy per
repo rule 11 — `blackhost:/root/.pi/agent/secrets/rootmyandroid-
glitchtip.env` + `apecsdev:~/.config/rootmyandroid/glitchtip.env`,
byte-identical (sha256 cbd21503…), mode 600, dirs 700 — and is NOT
committed anywhere (it is a secret now that it is server-side-only; the
value stays out of this public repo per rule 3a). One smoke event was
sent from blackhost to the store endpoint: **HTTP 200**, event
accepted — the project ingests. The api lane reads the DSN from either
vault path and sets it as a wrangler secret; nothing else is needed
from ops.

## Companion lane already queued

The usage beacon posts `POST /v1/analytics/app` (per the analytics
handoff §5 — `{ events: [{ name, detail, ts }] }`, batch ≤ 10). The
app ships both senders now, inert until consent; the api routes can
land in either order.

## What the app lane still holds open

- The on-device re-probe of the slim build (launch, zero-outbound
  consent-OFF, first-crash sheet, toggles, beacon) — running next.
- The v26.12.17 release tag ships AFTER that probe (the v26.12.9 tag
  with the firewall+scanner is already pushed and building — it is
  unaffected by the telemetry pivot; no Sentry ever touches it).
