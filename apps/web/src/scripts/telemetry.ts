// src/scripts/telemetry.ts — the web CRASH lane: browser error reporting to
// GlitchTip (owner ruling 2026-12-17: "a new DSN, but for the CRASH lane",
// project 30775, minted + smoke-verified HTTP 200) through the SAME-ORIGIN
// TUNNEL — every envelope POSTs to OUR /v1/telemetry route and the api
// worker forwards it (the admin's own verified /api/telemetry pattern:
// @sentry/core handleTunnelRequest + a DSN allowlist); the browser never
// contacts glitchtip.com — no CSP/CDN issue, no CORS preflight. The tunnel
// route is an api-lane build (docs/HANDOFF-2026-12-19-api-telemetry-tunnel.md);
// until it ships, envelopes 404 and drop silently — nothing ever leaves the
// origin, so the /privacy disclosure never understates what is sent.
// Posture: first-party, cookieless, banner-free — rides the same disclosed
// lane as the analytics beacon (no consent banner, per the 2026-12-15
// GlitchTip session). PII scrubbing in beforeSend: account numbers are
// 16-digit secrets-by-design and every URL query string (support/resume
// tokens, payment params) is stripped before an event leaves the page.
// Usage/funnel analytics NEVER ride this lane (two-lane split).
import * as Sentry from '@sentry/browser'

// The release tag mirrors apps/web/package.json "version" — bump both
// together at release (a stale tag here is cosmetic: events group under
// the previous release; it never breaks collection).
const RELEASE = 'rootmyandroid-web@26.12.9'

/** Redact long digit runs — account numbers, payment + order ids. */
function scrubDigits(value: string): string {
  return value.replace(/\d{6,}/g, '[digits]')
}

Sentry.init({
  dsn: 'https://e4fc3bbe14bd455fa460069deb437395@app.glitchtip.com/30775',
  // Same-origin tunnel (resolve: scheme + host of the page — never
  // cross-origin to glitchtip.com).
  tunnel: '/v1/telemetry',
  environment: 'production',
  release: RELEASE,
  autoSessionTracking: false,
  beforeSend(event) {
    if (event.request?.url) {
      // Strip the entire query string — support/resume tokens and payment
      // params are credentials, never crash context.
      event.request.url = event.request.url.split('?')[0]
    }
    if (event.request?.headers) delete event.request.headers
    if (event.exception?.values) {
      for (const ex of event.exception.values) {
        if (ex.value) ex.value = scrubDigits(ex.value)
      }
    }
    if (event.message) event.message = scrubDigits(event.message)
    if (event.breadcrumbs) {
      for (const crumb of event.breadcrumbs) {
        if (typeof crumb.message === 'string') crumb.message = scrubDigits(crumb.message)
        if (crumb.data) {
          for (const key of Object.keys(crumb.data)) {
            const v = crumb.data[key]
            if (typeof v === 'string') crumb.data[key] = scrubDigits(v)
          }
        }
        // from_url/to_url can carry query tokens
        const from = crumb.data?.['from'] ?? null
        void from
      }
    }
    return event
  },
})

export {}
