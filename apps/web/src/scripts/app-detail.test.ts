// @vitest-environment happy-dom
// src/scripts/app-detail.test.ts — boundary tests for the /app/<package>
// "is it on your device?" block: an indexed page never reveals who has
// what installed — the answer loads ONLY after the visitor supplies an
// account (POST /v1/guardian/apps/get). Same per-test Window pattern as
// the guardian suite. Coverage plan Phase 3 (admin handoff 2026-12-21).
import { describe, expect, it, vi, afterEach } from 'vitest'
import { Window } from 'happy-dom'

const BASE = 'https://rootmyandroid.com/v1'
const ACCOUNT = '1234567890123456'
const DEVICE = '3f2a9c1e-dead-beef-0001-000000000001'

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

const PAGE = `
<dl id="device-facts" data-package="com.topjohnwu.magisk" class="hidden">
  <dt>Present</dt><dd id="device-fact-present"></dd>
  <dt>Version</dt><dd id="device-fact-version"></dd>
  <dt>Kind</dt><dd id="device-fact-kind"></dd>
  <dt>Shared</dt><dd id="device-fact-shared"></dd>
  <dt>Count</dt><dd id="device-fact-count"></dd>
</dl>
<input id="device-account">
<select id="device-select"></select>
<p id="device-status"></p>
`

let win: Window = new Window()

async function freshStart(fetchMock: FetchMock, seed?: () => void): Promise<void> {
  win.happyDOM.close()
  vi.resetModules()
  win = new Window()
  vi.stubGlobal('document', win.document)
  vi.stubGlobal('window', win)
  vi.stubGlobal('localStorage', win.localStorage)
  win.document.body.innerHTML = PAGE
  seed?.()
  vi.stubGlobal('fetch', fetchMock)
  await import('./app-detail')
  win.document.dispatchEvent(new win.Event('DOMContentLoaded'))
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

const status = (): string => node('device-status').textContent ?? ''
const facts = (): HTMLElement => node('device-facts')

function happyFetch(overrides: {
  devices?: () => Response
  app?: () => Response
} = {}): FetchMock {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input)
    if (url === `${BASE}/guardian/devices/list`) {
      return (
        overrides.devices?.() ??
        jsonResponse(200, { ok: true, devices: [{ device_id: DEVICE, device_name: 'Pixel 5' }] })
      )
    }
    if (url === `${BASE}/guardian/apps/get`) {
      return (
        overrides.app?.() ??
        jsonResponse(200, {
          ok: true,
          app: { version: '28.1', system: false },
          collected_at: '2026-11-26T09:00:00Z',
          count: 27,
        })
      )
    }
    return jsonResponse(404, { ok: false, error: 'not_found' })
  })
}

describe('app-detail — the is-it-installed block', () => {
  it('boots empty (indexed pages reveal nothing); a stored account auto-loads', async () => {
    const fetchMock = happyFetch()
    await freshStart(fetchMock, () => {
      localStorage.setItem('rma.guardian.account', ACCOUNT)
    })
    await vi.waitFor(() => {
      expect(status()).toBe('Found on Pixel 5 — 3f2a9c1e….')
    })
    expect(facts().classList.contains('grid')).toBe(true)
    expect(node('device-fact-present').textContent).toContain('yes — in the list this device shared')
    expect(node('device-fact-version').textContent).toBe('28.1')
    expect(node('device-fact-kind').textContent).toBe('user-installed')
    expect(node('device-fact-count').textContent).toBe('27')
    // The wire: the package rides the app lookup.
    const call = callsOf(fetchMock).find(([u]) => String(u) === `${BASE}/guardian/apps/get`)
    expect(bodyOf(call?.[1])).toEqual({
      account_number: ACCOUNT,
      device_id: DEVICE,
      package: 'com.topjohnwu.magisk',
    })
  })

  it('not installed vs endpoint-missing vs account-missing: three distinct 404 answers', async () => {
    const cases: Array<[string, RegExp]> = [
      ['app_not_found', /Not in the app list this device shared/],
      ['not_found', /detail endpoint is not deployed yet/],
      ['', /account or device was not found/],
    ]
    for (const [wireError, text] of cases) {
      const fetchMock = happyFetch({
        app: () => jsonResponse(404, wireError ? { ok: false, error: wireError } : { ok: false }),
      })
      await freshStart(fetchMock, () => {
        localStorage.setItem('rma.guardian.account', ACCOUNT)
      })
      await vi.waitFor(() => {
        expect(status()).toMatch(text)
      })
      expect(facts().classList.contains('hidden')).toBe(true)
    }
  })

  it('429 / generic failure / network each land their own copy', async () => {
    const cases: Array<[() => Response | Promise<Response>, string]> = [
      [() => jsonResponse(429, { ok: false }), 'Too many lookups — wait a minute, then try again.'],
      [() => jsonResponse(500, { ok: false }), 'Could not check this package. Retry in a moment.'],
    ]
    for (const [responder, expected] of cases) {
      await freshStart(happyFetch({ app: responder as () => Response }), () => {
        localStorage.setItem('rma.guardian.account', ACCOUNT)
      })
      await vi.waitFor(() => {
        expect(status()).toBe(expected)
      })
    }
    await freshStart(
      vi.fn(async (input: RequestInfo | URL) => {
        if (String(input) === `${BASE}/guardian/devices/list`) {
          return jsonResponse(200, { ok: true, devices: [{ device_id: DEVICE, device_name: 'Pixel 5' }] })
        }
        throw new TypeError('fetch failed')
      }),
      () => {
        localStorage.setItem('rma.guardian.account', ACCOUNT)
      },
    )
    await vi.waitFor(() => {
      expect(status()).toBe('Network error — the API is not reachable from this browser.')
    })
  })

  it('an incomplete account never requests; typing the full number auto-loads after the debounce', async () => {
    const fetchMock = happyFetch()
    await freshStart(fetchMock)
    const input = node('device-account') as HTMLInputElement
    input.value = '12345'
    input.dispatchEvent(new win.Event('input') as unknown as Event)
    // A fresh page says NOTHING for an incomplete number (no stale-account
    // reset to announce) — and makes no request.
    expect(status()).toBe('')
    expect(callsOf(fetchMock).length).toBe(0)

    input.value = ACCOUNT
    input.dispatchEvent(new win.Event('input') as unknown as Event)
    await new Promise((r) => setTimeout(r, 550))
    const listCalls = callsOf(fetchMock).filter(([u]) => String(u).endsWith('/guardian/devices/list'))
    expect(listCalls.length).toBe(1)
    // The account + device persisted for the next visit.
    expect(localStorage.getItem('rma.guardian.account')).toBe(ACCOUNT)
    expect(localStorage.getItem('rma.guardian.device')).toBe(DEVICE)
  })

  it('a system app reports its kind honestly', async () => {
    await freshStart(happyFetch({ app: () => jsonResponse(200, { ok: true, app: { version: null, system: true }, count: 0 }) }), () => {
      localStorage.setItem('rma.guardian.account', ACCOUNT)
    })
    await vi.waitFor(() => {
      expect(node('device-fact-kind').textContent).toBe('system app')
    })
    expect(node('device-fact-version').textContent).toBe('—')
    expect(node('device-fact-count').textContent).toBe('0')
  })
})
