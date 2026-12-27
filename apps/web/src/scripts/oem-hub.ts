// src/scripts/oem-hub.ts — the manufacturer-hub view beacon (the SEO
// wave, 2026-12-27, admin handoff §"The SEO plumbing":
// manufacturer_hub_view, detail = the oem slug). The pageviews are
// already countable from the automatic pv beacon (the URL path IS the
// hub); this named event is the funnel signal the admin dashboard
// reads by name. The load-fired pattern class: scan.ts's
// scan_unsupported/mobile_notice_view precedent. Fires ONCE per page
// load, on every /manufacturers/<slug>/ path; silent everywhere else
// (the module only ships on the hub pages).
//
// Wire contract (analytics.ts — change only together with the API
// collector): window.rmaEvent(name, detail?).

const path = typeof window !== 'undefined' ? window.location.pathname : ''

// /manufacturers/<slug>/ → the slug (the trailing slash is optional —
// canonical URLs carry it, direct hits may not).
const match = /^\/manufacturers\/([a-z0-9-]+)\/?$/.exec(path)
if (match && typeof window.rmaEvent === 'function') {
  window.rmaEvent('manufacturer_hub_view', { detail: match[1] })
}

// Side-effect-only module: the empty export marks it as an ES module
// (the TS "not a module" rule) while keeping the import-time beacon.
export {}
