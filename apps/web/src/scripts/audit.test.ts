// @vitest-environment happy-dom
// src/scripts/audit.test.ts — boundary tests for the /audit live-scan page:
// browser-signal collection, the whoami edge echo through the real api.js
// client, the rendered rows, and the save-to-account flow (audit_type
// 'device' + the sticky device id). Coverage plan Phase 2 (admin handoff
// 2026-12-21).
import { describe, expect, it, vi, afterEach } from 'vitest'
import { Window } from 'happy-dom'

const BASE = 'https://rootmyandroid.com/v1'
const ACCOUNT = '1234567890123456'

type FetchMock = ReturnType<typeof vi.fn>
type FetchCall = [input: RequestInfo | URL, init?: RequestInit]
const callsOf = (m: FetchMock): FetchCall[] => m.mock.calls as unknown as FetchCall[]

function bodyOf(init?: RequestInit): Record<string, unknown> {
  return init?.body ? JSON.parse(String(init.body)) : {}
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

const EDGE = {
  ip: '203.0.113.7',
  geo: { city: 'Ashburn', region: 'Virginia', country: 'US' },
  network: {
    asn: 13335,
    as_organization: 'Cloudflare, Inc.',
    colo: 'IAD',
    tls_version: 'TLSv1.3',
    http_protocol: 'HTTP/2',
  },
}

const PAGE = `
<button id="scan-btn">Scan</button>
<div id="scan-results" hidden>
  <div id="scan-device"></div><div id="scan-hardware"></div>
  <div id="scan-connection"></div><div id="scan-edge"></div>
</div>
<p id="notice" hidden></p><p id="error" hidden></p>
<form id="save-form">
  <input id="save-account-number" readonly disabled><input id="save-device-name">
  <button id="save-btn" type="submit">Save</button>
</form>
`

let win: Window = new Window()

async function freshStart(
  fetchMock: FetchMock,
  seedNavigator?: () => void,
): Promise<void> {
  win.happyDOM.close()
  vi.resetModules()
  win = new Window()
  vi.stubGlobal('document', win.document)
  vi.stubGlobal('window', win)
  vi.stubGlobal('localStorage', win.localStorage)
  win.document.body.innerHTML = PAGE
  seedNavigator?.()
  vi.stubGlobal('fetch', fetchMock)
  await import('./audit')
}

afterEach(() => {
  win.happyDOM.close()
  vi.unstubAllGlobals()
})

function node(id: string): HTMLElement {
  const el = win.document.getElementById(id)
  if (!el) throw new Error(`missing ${id}`)
  return el as unknown as HTMLElement
}

const notice = (): string => node('notice').textContent ?? ''
const err = (): string => node('error').textContent ?? ''

function happyFetch(whoami: () => Response = () => jsonResponse(200, EDGE)): FetchMock {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input)
    if (url === `${BASE}/device/whoami`) return whoami()
    if (url === `${BASE}/device/audit`) {
      return jsonResponse(201, { ok: true, account_number: ACCOUNT, device_id: 'audit-dev-1' })
    }
    return jsonResponse(404, { ok: false, error: 'not_found' })
  })
}

async function runScan(): Promise<void> {
  ;(node('scan-btn') as HTMLButtonElement).click()
  await vi.waitFor(() => {
    expect((node('scan-results') as HTMLElement).hidden).toBe(false)
  })
}

describe('audit page — the live scan', () => {
  it('renders browser + hardware + connection rows and the whoami edge echo', async () => {
    const fetchMock = happyFetch()
    await freshStart(fetchMock, () => {
      vi.stubGlobal('navigator', {
        userAgent:
          'Mozilla/5.0 (Linux; Android 14; Pixel 5) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36',
        language: 'en-US',
        languages: ['en-US', 'zh'],
        cookieEnabled: true,
        hardwareConcurrency: 8,
        deviceMemory: 8,
        maxTouchPoints: 5,
        doNotTrack: '1',
        connection: { effectiveType: '4g', downlink: 10, rtt: 50, saveData: false },
        getBattery: async () => ({ level: 0.55, charging: true }),
        storage: { estimate: async () => ({ usage: 2e7, quota: 2e9 }) },
      })
    })
    await runScan()

    expect(node('scan-device').textContent).toContain('Chrome 120.0.0.0')
    expect(node('scan-device').textContent).toContain('Android 14')
    expect(node('scan-device').textContent).toContain('Phone')
    expect(node('scan-device').textContent).toContain('en-US, zh')
    expect(node('scan-hardware').textContent).toContain('8')
    expect(node('scan-hardware').textContent).toContain('~8 GB')
    expect(node('scan-hardware').textContent).toContain('55% (charging)')
    expect(node('scan-connection').textContent).toContain('4g')
    expect(node('scan-connection').textContent).toContain('~10 Mbps')
    expect(node('scan-connection').textContent).toContain('~50 ms')
    expect(node('scan-connection').textContent).toContain('Data-saver mode')
    expect(node('scan-connection').textContent).toContain('20 MB used of ~2000 MB')
    expect(node('scan-edge').textContent).toContain('203.0.113.7')
    expect(node('scan-edge').textContent).toContain('AS13335')
    expect(node('scan-edge').textContent).toContain('Cloudflare, Inc.')
    expect(node('scan-edge').textContent).toContain('Ashburn, Virginia, US')
    expect(node('scan-edge').textContent).toContain('IAD')
    // The whoami wire call fired once.
    expect(callsOf(fetchMock).some(([u]) => String(u) === `${BASE}/device/whoami`)).toBe(true)
    // The button re-armed.
    expect((node('scan-btn') as HTMLButtonElement).disabled).toBe(false)
  })

  it('whoami unreachable → the edge panel says so; the rest still renders', async () => {
    await freshStart(happyFetch(() => jsonResponse(503, { ok: false })))
    await runScan()
    expect(node('scan-edge').textContent).toContain('API unreachable — skipped')
    expect(node('scan-device').textContent).toContain('Browser')
  })

  it('a thrown scan shows the honest failure and re-arms', async () => {
    await freshStart(
      vi.fn(async () => {
        throw new TypeError('fetch failed')
      }),
    )
    ;(node('scan-btn') as HTMLButtonElement).click()
    await vi.waitFor(() => {
      expect(err()).toBe('Scan failed in this browser. Try again.')
    })
    expect((node('scan-btn') as HTMLButtonElement).disabled).toBe(false)
    expect((node('scan-results') as HTMLElement).hidden).toBe(true)
  })

  it('unknown UA labels honestly: Unknown browser, Not reported pieces', async () => {
    await freshStart(happyFetch(), () => {
      vi.stubGlobal('navigator', {
        userAgent: 'weird-agent/1',
        language: 'en',
        languages: ['en'],
        cookieEnabled: false,
        maxTouchPoints: 0,
      })
    })
    await runScan()
    expect(node('scan-device').textContent).toContain('Unknown')
    expect(node('scan-hardware').textContent).toContain('Not reported')
    expect(node('scan-connection').textContent).toContain('Cookies')
    expect(node('scan-connection').textContent).toContain('Disabled')
  })
})

describe('audit page — the save flow', () => {
  async function scannedTree(fetchMock: FetchMock): Promise<void> {
    await freshStart(fetchMock)
    await runScan()
  }

  it('save without a scan or without a number never calls the API', async () => {
    const fetchMock = happyFetch()
    await freshStart(fetchMock)
    // No scan yet: submit does nothing.
    ;(node('save-form') as unknown as HTMLFormElement).dispatchEvent(
      new win.Event('submit', { cancelable: true }) as unknown as Event,
    )
    expect(callsOf(fetchMock).filter(([u]) => String(u).endsWith('/device/audit'))).toEqual([])

    await runScan()
    // No stored account → the honest account-page prompt; ZERO fetch
    // (account entry is /account-only — the field is display-only).
    ;(node('save-form') as unknown as HTMLFormElement).dispatchEvent(
      new win.Event('submit', { cancelable: true }) as unknown as Event,
    )
    expect(err()).toContain('account page')
    expect(callsOf(fetchMock).filter(([u]) => String(u).endsWith('/device/audit'))).toEqual([])
  })

  it('saves the snapshot with audit_type device, stores the returned device id, reuses it', async () => {
    const fetchMock = happyFetch()
    await scannedTree(fetchMock)
    localStorage.setItem('rma.guardian.account', ACCOUNT)
    ;(node('save-device-name') as HTMLInputElement).value = 'My laptop'
    ;(node('save-form') as unknown as HTMLFormElement).dispatchEvent(
      new win.Event('submit', { cancelable: true }) as unknown as Event,
    )
    await vi.waitFor(() => {
      expect(notice()).toContain(`Scan saved to account ${ACCOUNT} as a "device" audit.`)
    })
    const saveCall = callsOf(fetchMock).find(([u]) => String(u) === `${BASE}/device/audit`)
    const body = bodyOf(saveCall?.[1])
    expect(body.account_number).toBe(ACCOUNT)
    expect(body.audit_type).toBe('device')
    expect(body.device_name).toBe('My laptop')
    expect((body.snapshot as Record<string, unknown>).user_agent).toBeTruthy()
    // The server-assigned device id persisted and rides the NEXT save.
    expect(localStorage.getItem('rma_audit_device_id')).toBe('audit-dev-1')
    ;(node('save-form') as unknown as HTMLFormElement).dispatchEvent(
      new win.Event('submit', { cancelable: true }) as unknown as Event,
    )
    await vi.waitFor(() => {
      const calls = callsOf(fetchMock).filter(([u]) => String(u) === `${BASE}/device/audit`)
      expect(bodyOf(calls.at(-1)?.[1]).device_id).toBe('audit-dev-1')
    })
  })

  it('save failures: 404 / 400 / other / network, each with its own copy', async () => {
    const cases: Array<[number, RegExp]> = [
      [404, /Account not found/],
      [400, /does not look like a valid 16-digit/],
      [500, /Could not save the scan/],
    ]
    for (const [status, text] of cases) {
      const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
        const url = String(input)
        if (url === `${BASE}/device/whoami`) return jsonResponse(200, EDGE)
        // no `error` field — the 500 case must fall back to the local copy
        if (url === `${BASE}/device/audit`) return jsonResponse(status, { ok: false })
        return jsonResponse(404, { ok: false })
      })
      await scannedTree(fetchMock)
      localStorage.setItem('rma.guardian.account', ACCOUNT)
      ;(node('save-form') as unknown as HTMLFormElement).dispatchEvent(
        new win.Event('submit', { cancelable: true }) as unknown as Event,
      )
      await vi.waitFor(() => {
        expect(err()).toMatch(text)
      })
    }
    // Network throw.
    const throwFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url === `${BASE}/device/whoami`) return jsonResponse(200, EDGE)
      throw new TypeError('fetch failed')
    })
    await scannedTree(throwFetch)
    localStorage.setItem('rma.guardian.account', ACCOUNT)
    ;(node('save-form') as unknown as HTMLFormElement).dispatchEvent(
      new win.Event('submit', { cancelable: true }) as unknown as Event,
    )
    await vi.waitFor(() => {
      expect(err()).toBe('Network error. Is the API reachable?')
    })
  })
})
