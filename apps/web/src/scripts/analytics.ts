// src/scripts/analytics.ts — first-party analytics beacon (framework-free).
// Reports pageviews, time-on-page, and click events to our OWN API
// (POST /v1/analytics/event on the same origin). No cookies, no
// fingerprinting, no third parties: the server derives a daily-rotating
// salted hash from IP+UA so "visitors" can't be tracked across days, and
// pageview rows never store an IP address. See /privacy for the policy.
//
// Three ways to record click events (all land as source='client' rows in
// the events table; funnel steps are server-side only, so nothing here can
// forge a purchase):
//   1. window.rmaEvent('name', { optional: 'detail' })  — imperative
//   2. <button data-rma-event="name">                    — declarative
//   3. automatic: download links (.zip/.pdf/.apk/…) and outbound links
//      are detected from the click target's href.

const ENDPOINT = '/v1/analytics/event'

// ---------------------------------------------------------------------------
// OWNER TEST MODE (owner orders 2026-12-24: "I NEED AN ADMIN (TEST) MODE,
// THAT FLAGS THE ANALYTICS ENGINE" + "I NEED A WAY TO TURN IT ON/OFF") —
// the client half, admin handoff docs/HANDOFF-2026-12-24-api-web-owner-
// test-mode.md. Incognito cannot work: the visitor identity is
// server-derived from IP+UA, not storage. ?rma_test=1 arms the mode for
// the TAB; ?rma_test=0 disarms it (the toggle the owner asked for); the
// armed state renders a fixed badge with an off switch — the mode is
// OBSERVABLE, never a silent exclusion. While armed, every beacon
// (pv/dur/ev) is DROPPED here and every api.js request carries
// X-RMA-Test: 1 (the api lane's server half TAGS those funnel events
// source='owner_test' — tagged, not dropped — when it ships).
// Arming must happen BEFORE the first send(): the pv fires at module
// load, so the URL param is consumed first thing. The UNIVERSAL consumer
// is the Base.astro head inline (owner order 2026-12-25: every page arms
// + badges, incl. zero-JS content pages) — it runs before this module;
// this block is the idempotent backstop on beacon pages (same storage
// key, same semantics) and is what the tests pin.
// ---------------------------------------------------------------------------
import { armRmaTest, rmaTestArmed, rmaTestParam } from '../lib/api.js'

if (typeof window !== 'undefined') {
  const armed = rmaTestParam(location.search)
  if (armed === true) armRmaTest(true)
  else if (armed === false) armRmaTest(false)
}

/** The armed-state badge: fixed bottom-LEFT (the support pill owns the
 *  right), one line of truth + the off switch. Injected once per page
 *  load when the mode is armed; the × disarms the TAB and removes the
 *  badge. No beacon fires for the click itself (while armed everything
 *  drops; after disarm the badge is gone, so no row exists either way).
 *  Class lives in global.css @layer components (rule 7). MIRRORED BUILDER:
 *  the Base.astro head inline renders the same badge on zero-JS pages —
 *  keep the text, the id, and the × behavior identical in both (the id
 *  guard here dedupes when both run). */
function renderTestBadge(): void {
  if (document.getElementById('rma-test-badge')) return
  const badge = document.createElement('div')
  badge.id = 'rma-test-badge'
  badge.className = 'rma-test-badge'
  badge.setAttribute('role', 'status')
  const label = document.createElement('span')
  label.textContent = 'TEST MODE — your visits are excluded from analytics'
  const off = document.createElement('button')
  off.type = 'button'
  off.setAttribute('aria-label', 'Turn off test mode')
  off.textContent = '×'
  off.addEventListener('click', () => {
    armRmaTest(false)
    badge.remove()
  })
  badge.append(label, off)
  document.body.appendChild(badge)
}

if (typeof document !== 'undefined' && rmaTestArmed()) {
  renderTestBadge()
}

// Download-file extensions we auto-track (MOD zips, PDF guides, images).
const DOWNLOAD_EXT =
  /\.(zip|pdf|apk|img|tar|gz|tgz|xz|7z|rar|exe|dmg|iso|bin|json|csv)$/i

// Wire contract (rootmyandroid-api src/lib/analytics.js — SHORT field names):
//   {type:'pv',  id, p, r, t, w, h, lang, us, um, uc, uct, ut}
//   {type:'dur', id, d, sd}     — d = VISIBLE seconds, sd = max scroll %
//   {type:'ev',  name, detail, p}
interface UtmParams {
  us?: string
  um?: string
  uc?: string
  uct?: string
  ut?: string
}

// Stable id for this pageview; the 'dur' follow-up references it.
const pageviewId = crypto.randomUUID()

// ---------------------------------------------------------------------------
// Transport: sendBeacon with a JSON Blob (content-type application/json),
// falling back to keepalive fetch. Never throws, never breaks the page.
// ---------------------------------------------------------------------------

function send(payload: Record<string, unknown>): void {
  // OWNER TEST MODE: an armed tab drops every beacon — no pv/dur/ev row
  // from the owner's test drives ever reaches the collector.
  if (rmaTestArmed()) return
  try {
    const body = JSON.stringify(payload)
    if (navigator.sendBeacon) {
      const blob = new Blob([body], { type: 'application/json' })
      if (navigator.sendBeacon(ENDPOINT, blob)) return
    }
    void fetch(ENDPOINT, {
      method: 'POST',
      body,
      headers: { 'content-type': 'application/json' },
      keepalive: true,
      credentials: 'omit',
    }).catch(() => {})
  } catch {
    // Analytics must never break the page.
  }
}

// ---------------------------------------------------------------------------
// Pageview: path/title/referrer/UTMs/screen/lang, once per page load.
// ---------------------------------------------------------------------------

function utmParams(): UtmParams {
  const q = new URLSearchParams(location.search)
  const utm: UtmParams = {}
  const keys = [
    ['utm_source', 'us'],
    ['utm_medium', 'um'],
    ['utm_campaign', 'uc'],
    ['utm_content', 'uct'],
    ['utm_term', 'ut'],
  ] as const
  for (const [param, field] of keys) {
    const value = q.get(param)
    if (value) utm[field] = value
  }
  return utm
}

function sendPageview(): void {
  send({
    type: 'pv',
    id: pageviewId,
    p: location.pathname,
    t: document.title,
    r: document.referrer || undefined,
    ...utmParams(),
    w: screen.width,
    h: screen.height,
    lang: navigator.language,
  })
}

// ---------------------------------------------------------------------------
// Time-on-page: accumulate VISIBLE time only (tab switches pause the clock).
// Sent on pagehide (final) and on visibilitychange→hidden (earlier flush —
// pagehide is not guaranteed to fire/flush on mobile). The server treats
// 'dur' as last-write-wins on the pageview id, so duplicates are harmless.
// ---------------------------------------------------------------------------

let visibleStart =
  document.visibilityState === 'visible' ? Date.now() : 0
let visibleTotal = 0

// Max scroll depth (% of the document reached). Tracked via a passive,
// rAF-throttled scroll listener; sent with every duration flush (the
// server keeps the max via last-write-wins on monotonically grown values).
let maxScrollPct = 0
let scrollTicking = false

function updateScrollPct(): void {
  const total = document.documentElement.scrollHeight - window.innerHeight
  // A page that fits the viewport counts as fully seen.
  const pct =
    total <= 0 ? 100 : Math.min(100, Math.round((window.scrollY / total) * 100))
  if (pct > maxScrollPct) maxScrollPct = pct
}

window.addEventListener(
  'scroll',
  () => {
    if (scrollTicking) return
    scrollTicking = true
    requestAnimationFrame(() => {
      updateScrollPct()
      scrollTicking = false
    })
  },
  { passive: true },
)

function visibleSeconds(): number {
  const total =
    visibleTotal +
    (document.visibilityState === 'visible' && visibleStart
      ? Date.now() - visibleStart
      : 0)
  return Math.round(total / 1000)
}

function sendDuration(): void {
  const duration = visibleSeconds()
  if (duration <= 0) return
  send({ type: 'dur', id: pageviewId, d: duration, sd: maxScrollPct })
}

document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'hidden') {
    visibleTotal += visibleStart ? Date.now() - visibleStart : 0
    visibleStart = 0
    sendDuration()
  } else if (document.visibilityState === 'visible' && !visibleStart) {
    visibleStart = Date.now()
  }
})

window.addEventListener('pagehide', () => {
  if (visibleStart) {
    visibleTotal += Date.now() - visibleStart
    visibleStart = 0
  }
  sendDuration()
})

// ---------------------------------------------------------------------------
// Click events.
// ---------------------------------------------------------------------------

declare global {
  interface Window {
    rmaEvent?: (name: string, detail?: Record<string, unknown> | string) => void
  }
}

function recordEvent(
  name: string,
  detail?: Record<string, unknown> | string,
): void {
  let detailStr: string | undefined
  if (typeof detail === 'string') detailStr = detail
  else if (detail) {
    try {
      detailStr = JSON.stringify(detail)
    } catch {
      detailStr = undefined
    }
  }
  if (detailStr && detailStr.length > 500) detailStr = detailStr.slice(0, 500)
  send({ type: 'ev', name, detail: detailStr, p: location.pathname })
}

window.rmaEvent = recordEvent

// Declarative: any element with data-rma-event (optional
// data-rma-event-detail) reports a click under that event name.
document.querySelectorAll<HTMLElement>('[data-rma-event]').forEach((el) => {
  el.addEventListener('click', () => {
    const name = el.dataset.rmaEvent
    if (!name) return
    recordEvent(name, el.dataset.rmaEventDetail)
  })
})

// Automatic: download links and outbound links, via one delegated listener
// (also catches links rendered later, unlike per-element binding).
document.addEventListener('click', (event) => {
  const anchor = (event.target as Element | null)?.closest?.('a[href]')
  if (!(anchor instanceof HTMLAnchorElement)) return
  // data-rma-event wins; don't double-report as download/outbound.
  if (anchor.dataset.rmaEvent) return

  const url = new URL(anchor.href, location.href)
  // Download classification BEFORE the origin guard: our APKs live on
  // the GitHub release host (cross-origin) — before this order swap an
  // APK tap fell into the outbound branch and fired `outbound
  // github.com`, never `download` (caught while building the src tags,
  // admin handoff HANDOFF-2026-12-25-hazel-install-tracking). The
  // data-rma-src tag rides the detail as `?src=<lane>` so the admin
  // fire-watch can split downloads by surface; /downloads page anchors
  // are NOT tagged here — they carry data-rma-event
  // (apk_download_click_*) and that chain stays untouched per the
  // same-source law (those events ARE the downloads_page baseline).
  if (anchor.hasAttribute('download') || DOWNLOAD_EXT.test(url.pathname)) {
    const src =
      anchor.dataset.rmaSrc ??
      anchor.closest('[data-rma-src]')?.getAttribute('data-rma-src') ??
      undefined
    recordEvent('download', { href: src ? `${url.pathname}?src=${src}` : url.pathname })
    return
  }
  if (url.origin !== location.origin) {
    recordEvent('outbound', { href: url.hostname })
    return
  }
})

// ---------------------------------------------------------------------------
// Go. Skip automation (webdriver) clients; the server also filters bot UAs.
// ---------------------------------------------------------------------------

// MOBILE HERO (owner ruling 2026-12-26 — the biggest-win item): phone
// visitors get the app + Rootz pitch on the homepage; the scan CTA never
// leads for a device that cannot run it. Same 'ev' shape as
// scan_unsupported (mobile_notice_view) — the fire-watch reads the
// before/after of this event at the 2027-01-07 analytics re-read.
function isHomepage(pathname: string): boolean {
  // Keep the locale alternates in sync with LOCALES (src/i18n/i18n.ts).
  return pathname === '/' || /^\/(zh|ru|ko|es|ar|de)\/?$/.test(pathname)
}

if (!navigator.webdriver) {
  sendPageview()
  if (
    isHomepage(location.pathname) &&
    window.matchMedia('(hover: none) and (pointer: coarse)').matches
  ) {
    recordEvent('mobile_hero_view')
  }
}

// This file has no imports/exports of its own; force module scope so the
// `declare global` augmentation above is legal.
export {}
