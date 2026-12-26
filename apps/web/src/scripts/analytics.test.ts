// @vitest-environment happy-dom
// src/scripts/analytics.test.ts — boundary tests for the first-party
// analytics beacon: the wire contract (short field names) against a
// sendBeacon/fetch stub, visible-time accounting, scroll depth, and the
// three click-event paths (imperative rmaEvent, declarative
// data-rma-event, automatic download/outbound detection). The beacon is
// load-bearing for every app page — its contract is documented at the top
// of analytics.ts and mirrored in the API collector. Coverage plan Phase 2
// (admin handoff 2026-12-21).
import { describe, expect, it, vi, afterEach } from 'vitest'
import { Window } from 'happy-dom'

const ENDPOINT = '/v1/analytics/event'

interface Sent {
  type: string
  [k: string]: unknown
}

let sent: Sent[] = []
let sendBeaconOk = true

function freshStart(seed?: {
  url?: string
  webdriver?: boolean
  visibility?: string
  coarse?: boolean
}): void {
  vi.resetModules()
  sent = []
  sendBeaconOk = true
  const win = new Window()
  vi.stubGlobal('document', win.document)
  vi.stubGlobal('window', win)
  vi.stubGlobal('location', win.location)
  win.location.href = `https://rootmyandroid.com${seed?.url ?? '/'}`
  if (seed?.visibility) {
    vi.stubGlobal('document', {
      ...Object.create(win.document),
      visibilityState: seed.visibility,
      addEventListener: win.document.addEventListener.bind(win.document),
      querySelectorAll: win.document.querySelectorAll.bind(win.document),
    })
  }
  vi.stubGlobal('navigator', {
    language: 'en-US',
    webdriver: seed?.webdriver ?? false,
    sendBeacon: (url: string, blob: Blob) => {
      if (!sendBeaconOk) return false
      blob.text().then((t) => sent.push(JSON.parse(t) as Sent))
      void url
      return true
    },
  })
  // Deterministic matchMedia for the mobile-hero beacon (owner ruling
  // 2026-12-26): honors the seed's coarse-pointer flag; every existing
  // test path keeps matches=false (nothing else in analytics.ts queries
  // matchMedia).
  const coarse = seed?.coarse ?? false
  win.matchMedia = ((query: string) => ({
    matches: coarse && query.includes('pointer: coarse'),
    media: query,
    onchange: null,
    addEventListener: () => {},
    removeEventListener: () => {},
    addListener: () => {},
    removeListener: () => {},
    dispatchEvent: () => false,
  })) as unknown as typeof win.matchMedia
  vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    sent.push(JSON.parse(String(init?.body)) as Sent)
    return new Response('ok')
  }))
}

async function boot(): Promise<void> {
  await import('./analytics')
}

afterEach(() => {
  vi.unstubAllGlobals()
})

async function flushBeacons(): Promise<void> {
  // sendBeacon's blob.text() resolves async — let the microtasks settle.
  await new Promise((r) => setTimeout(r, 20))
}

describe('analytics beacon', () => {
  it('sends one pageview on load with the exact short-field wire contract', async () => {
    freshStart({ url: '/pricing?utm_source=fdroid&utm_campaign=release' })
    ;(document as unknown as { title: string }).title = 'Pricing — Root My Android'
    await boot()
    await flushBeacons()
    const pv = sent.find((s) => s.type === 'pv')
    expect(pv).toBeDefined()
    expect(pv?.p).toBe('/pricing')
    expect(pv?.t).toBe('Pricing — Root My Android')
    expect(pv?.lang).toBe('en-US')
    expect(typeof pv?.id).toBe('string')
    expect(pv?.us).toBe('fdroid')
    expect(pv?.uc).toBe('release')
    expect(pv?.um).toBeUndefined()
    // No referrer in this window → field absent, not empty.
    expect(pv?.r).toBeUndefined()
  })

  it('skips the pageview for webdriver clients', async () => {
    freshStart({ webdriver: true })
    await boot()
    await flushBeacons()
    expect(sent.filter((s) => s.type === 'pv')).toEqual([])
  })

  it('rmaEvent: string detail rides as-is; object detail stringifies; >500 chars truncated', async () => {
    freshStart()
    await boot()
    window.rmaEvent!('scan_failed', 'auth')
    window.rmaEvent!('terminal_connect', { rail: 'relay' })
    window.rmaEvent!('big', { blob: 'x'.repeat(600) })
    await flushBeacons()
    const evs = sent.filter((s) => s.type === 'ev')
    expect(evs.map((e) => e.name)).toEqual(['scan_failed', 'terminal_connect', 'big'])
    expect(evs[0].detail).toBe('auth')
    expect(evs[1].detail).toBe('{"rail":"relay"}')
    expect(String(evs[2].detail).length).toBe(500)
    expect(evs[0].p).toBe('/')
  })

  it('declarative data-rma-event elements report on click (detail optional)', async () => {
    freshStart()
    const el = document.createElement('button')
    el.dataset.rmaEvent = 'pricing_cta'
    el.dataset.rmaEventDetail = 'guardian_pro'
    document.body.appendChild(el)
    const bare = document.createElement('button')
    bare.dataset.rmaEvent = 'plain_click'
    document.body.appendChild(bare)
    await boot()
    el.click()
    bare.click()
    await flushBeacons()
    const evs = sent.filter((s) => s.type === 'ev')
    expect(evs.map((e) => e.name)).toEqual(['pricing_cta', 'plain_click'])
    expect(evs[0].detail).toBe('guardian_pro')
    expect(evs[1].detail).toBeUndefined()
  })

  it('automatic: downloads and outbound links report; internal plain links do not', async () => {
    freshStart()
    document.body.innerHTML = `
      <a href="/files/rootzd.zip">module</a>
      <a href="https://gitlab.com/fdroid/fdroiddata">upstream</a>
      <a href="/guide/unlock">internal</a>
      <a href="/data/report.json" download>json</a>
    `
    await boot()
    const links = [...document.querySelectorAll('a')] as HTMLAnchorElement[]
    links[0].click()
    links[1].click()
    links[2].click()
    links[3].click()
    await flushBeacons()
    const evs = sent.filter((s) => s.type === 'ev')
    expect(evs.map((e) => e.name)).toEqual(['download', 'outbound', 'download'])
    expect(evs[0].detail).toBe('{"href":"/files/rootzd.zip"}')
    expect(evs[1].detail).toBe('{"href":"gitlab.com"}')
    expect(evs[2].detail).toBe('{"href":"/data/report.json"}')
  })

  it('cross-origin .apk clicks are DOWNLOADS, not outbound — the GitHub release host (the classification fix + the src tag)', async () => {
    freshStart()
    document.body.innerHTML = `
      <a href="https://github.com/nyusternie/rootmyandroid/releases/download/android-apk/rootmyandroid.apk" data-rma-src="hazel_chat">chip</a>
      <a href="https://github.com/nyusternie/rootmyandroid/releases/download/android-apk/rootmyandroid.apk">untagged</a>
      <div data-rma-src="deadend_panel"><a href="https://example.com/guardian.apk">wrapped</a></div>
    `
    await boot()
    const links = [...document.querySelectorAll('a')] as HTMLAnchorElement[]
    links[0].click()
    links[1].click()
    links[2].click()
    await flushBeacons()
    const evs = sent.filter((s) => s.type === 'ev')
    // Before the fix these fired `outbound github.com` — the APK never
    // counted as a download at all (admin handoff
    // HANDOFF-2026-12-25-hazel-install-tracking).
    expect(evs.every((e) => e.name === 'download')).toBe(true)
    const APK = '/nyusternie/rootmyandroid/releases/download/android-apk/rootmyandroid.apk'
    expect(JSON.parse(String(evs[0].detail))).toEqual({ href: `${APK}?src=hazel_chat` })
    expect(JSON.parse(String(evs[1].detail))).toEqual({ href: APK })
    expect(JSON.parse(String(evs[2].detail))).toEqual({ href: '/guardian.apk?src=deadend_panel' })
  })

  it('data-rma-event on an anchor wins over the automatic download/outbound classes', async () => {
    freshStart()
    document.body.innerHTML = `<a href="https://example.com/tool.apk" data-rma-event="manual_track">get it</a>`
    await boot()
    ;(document.querySelector('a') as HTMLAnchorElement).click()
    await flushBeacons()
    const evs = sent.filter((s) => s.type === 'ev')
    expect(evs.length).toBe(1)
    expect(evs[0].name).toBe('manual_track')
  })

  it('duration: the hidden transition flushes a dur row with scroll depth', async () => {
    freshStart()
    await boot()
    // The pageview clock started at import; advance the clock 2.5 s of
    // visible time (sub-second spans round to 0 and are skipped by design).
    const start = Date.now()
    vi.spyOn(Date, 'now').mockReturnValue(start + 2500)
    // Hide the tab: the module's visibilitychange listener accumulates the
    // visible span and flushes the duration row.
    vi.spyOn(document, 'visibilityState', 'get').mockReturnValue('hidden')
    document.dispatchEvent(new Event('visibilitychange'))
    await flushBeacons()
    const dur = sent.find((s) => s.type === 'dur')
    expect(dur).toBeDefined()
    expect(typeof dur?.d).toBe('number')
    expect(typeof dur?.sd).toBe('number')
    // The dur row references the SAME pageview id as the pv row.
    const pv = sent.find((x) => x.type === 'pv')
    expect(dur?.id).toBe(pv?.id)
  })

  it('a dead sendBeacon falls back to keepalive fetch — the beacon never throws', async () => {
    freshStart()
    sendBeaconOk = false
    await boot()
    await flushBeacons()
    // The fetch fallback carried the pageview.
    expect(sent.some((s) => s.type === 'pv')).toBe(true)
  })
})

// ---- OWNER TEST MODE (owner orders 2026-12-24: "I NEED AN ADMIN (TEST)
// MODE, THAT FLAGS THE ANALYTICS ENGINE" + "I NEED A WAY TO TURN IT
// ON/OFF"; admin handoff docs/HANDOFF-2026-12-24-api-web-owner-test-mode.md).
// ?rma_test=1 arms the tab (sessionStorage): every beacon (pv/dur/ev)
// DROPS at the send sink and a fixed badge with an off switch renders.
// ?rma_test=0 disarms. The armed state must be OBSERVABLE — never a
// silent exclusion.
describe('owner test mode (owner order 2026-12-24)', () => {
  it('?rma_test=1 arms: zero beacons reach the wire, the badge renders with the off switch', async () => {
    freshStart({ url: '/scan?rma_test=1' })
    await boot()
    // Nothing was sent — not the pv, not a dur, nothing.
    expect(sent).toEqual([])
    window.rmaEvent?.('scan_cancelled', 'no device')
    expect(sent).toEqual([])
    const badge = document.getElementById('rma-test-badge')
    expect(badge).not.toBeNull()
    expect(badge!.textContent).toContain('TEST MODE')
    expect(badge!.querySelector('button[aria-label="Turn off test mode"]')).not.toBeNull()
  })

  it('the badge × disarms the tab and removes the badge — the next event flows again', async () => {
    freshStart({ url: '/?rma_test=1' })
    await boot()
    expect(document.getElementById('rma-test-badge')).not.toBeNull()
    ;(
      document.querySelector('#rma-test-badge button[aria-label="Turn off test mode"]') as HTMLElement
    ).click()
    expect(document.getElementById('rma-test-badge')).toBeNull()
    // The flag left the tab storage — the collector resumes immediately.
    expect(sessionStorage.getItem('rma.test')).toBeNull()
    window.rmaEvent?.('post_toggle_probe')
    await vi.waitFor(() => {
      expect(sent.some((s) => s.type === 'ev' && s.name === 'post_toggle_probe')).toBe(true)
    })
  })

  it('?rma_test=0 disarms an armed tab; a plain load never touches the state', async () => {
    // Arm first, then land with the off param.
    freshStart({ url: '/?rma_test=1' })
    await boot()
    expect(sessionStorage.getItem('rma.test')).toBe('1')
    freshStart({ url: '/account?rma_test=0' })
    sessionStorage.setItem('rma.test', '1') // simulate the carried-over armed tab
    await boot()
    expect(sessionStorage.getItem('rma.test')).toBeNull()
    expect(document.getElementById('rma-test-badge')).toBeNull()
    await vi.waitFor(() => {
      expect(sent.some((s) => s.type === 'pv')).toBe(true)
    })
  })
})

describe('mobile hero beacon (owner ruling 2026-12-26 — the biggest-win item)', () => {
  it('fires mobile_hero_view on the homepage for coarse-pointer visitors', async () => {
    freshStart({ url: '/', coarse: true })
    await boot()
    await flushBeacons()
    const ev = sent.find((s) => s.type === 'ev' && s.name === 'mobile_hero_view')
    expect(ev).toBeDefined()
  })

  it('fires on localized homepage variants too', async () => {
    freshStart({ url: '/de/', coarse: true })
    await boot()
    await flushBeacons()
    expect(sent.some((s) => s.type === 'ev' && s.name === 'mobile_hero_view')).toBe(true)
  })

  it('never fires for desktop-pointer visitors', async () => {
    freshStart({ url: '/', coarse: false })
    await boot()
    await flushBeacons()
    expect(sent.some((s) => s.type === 'ev' && s.name === 'mobile_hero_view')).toBe(false)
  })

  it('never fires on non-homepage pages for coarse-pointer visitors', async () => {
    freshStart({ url: '/pricing', coarse: true })
    await boot()
    await flushBeacons()
    expect(sent.some((s) => s.type === 'ev' && s.name === 'mobile_hero_view')).toBe(false)
  })
})
