// @vitest-environment happy-dom
// src/scripts/payment.test.ts — boundary tests for the standalone invoice
// page (/account/payment/<id>): the payment id from the URL path (or the
// ?payment= query fallback), the status load through the real api.js
// client, the REAL deposit panel mounting the invoice, and the honest
// no-id / invalid-id / expired / network states. Coverage plan Phase 3
// (admin handoff 2026-12-21).
import { describe, expect, it, vi, afterEach } from 'vitest'
import { Window } from 'happy-dom'

const BASE = 'https://rootmyandroid.com/v1'

type FetchMock = ReturnType<typeof vi.fn>
type FetchCall = [input: RequestInfo | URL, init?: RequestInit]
const callsOf = (m: FetchMock): FetchCall[] => m.mock.calls as unknown as FetchCall[]

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

const STATUS_BODY = {
  ok: true,
  payment_status: 'waiting',
  payment_id: 'pay-9',
  pay_address: 'ltc1q…',
  pay_amount: 2.6,
  pay_currency: 'ltc',
  price_amount: 2.5,
  price_currency: 'usd',
  expires_at: '2026-12-22T00:00:00Z',
}

// The page mounts the REAL deposit panel — the full deposit markup.
const PAGE = `
<p id="notice" hidden></p><p id="error" hidden></p><p id="loading">Loading…</p>
<div id="deposit" hidden>
  <p id="deposit-amount-line"></p>
  <p id="deposit-address"></p>
  <img id="deposit-qr" alt="QR">
  <p id="deposit-status"></p><p id="deposit-progress"></p>
  <a id="deposit-explorer" hidden>explorer</a>
  <p id="deposit-expiry"></p>
  <button id="copy-address">Copy</button>
  <button id="deposit-close">Close</button>
  <button id="deposit-recheck" hidden>Check again</button>
</div>
`

let win: Window = new Window()

async function freshStart(
  fetchMock: FetchMock,
  url: string,
  seedOnWindow?: (w: Window) => void
): Promise<void> {
  win.happyDOM.close()
  vi.resetModules()
  win = new Window()
  vi.stubGlobal('document', win.document)
  vi.stubGlobal('window', win)
  vi.stubGlobal('location', win.location)
  vi.stubGlobal('localStorage', win.localStorage)
  ;(win.Element.prototype as unknown as { animate: unknown }).animate = () => ({
    finished: Promise.resolve(),
  })
  win.location.href = `https://rootmyandroid.com${url}`
  win.document.body.innerHTML = PAGE
  vi.stubGlobal('fetch', fetchMock)
  // Runs AFTER the location stub exists but BEFORE the module import —
  // the no-id branch executes at import time.
  seedOnWindow?.(win)
  await import('./payment')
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

const err = (): string => node('error').textContent ?? ''

function statusFetch(status = 200, body: Record<string, unknown> | null = STATUS_BODY): FetchMock {
  return vi.fn(async () => jsonResponse(status, body ?? { ok: false }))
}

describe('payment invoice page', () => {
  it('no payment id in the link → the visitor is FORWARDED to the payment entry (2026-12-24: the dead-end state is deleted — owner called the bare page "completely USELESS"; no modal, just the right page)', async () => {
    const replace = vi.fn()
    await freshStart(statusFetch(), '/account/payment', (w) => {
      Object.defineProperty(w.location, 'replace', { value: replace, configurable: true })
    })
    // The forward fires at import time — synchronously with the branch.
    expect(replace).toHaveBeenCalledWith('/account')
    // The dead-end modal never fired: no error box, no attention overlay.
    expect((node('error') as HTMLElement).hidden).toBe(true)
  })

  it('loads the invoice from the path id: panel shown, immediate status poll fired', async () => {
    const fetchMock = statusFetch()
    await freshStart(fetchMock, '/account/payment/pay-9')
    await vi.waitFor(() => {
      expect((node('deposit') as HTMLElement).hidden).toBe(false)
    })
    expect(node('deposit-address').textContent).toBe('ltc1q…')
    expect(node('deposit-amount-line').textContent).toContain('2.6 LTC')
    // The wire: GET /billing/payment/pay-9 — twice (initial load + the
    // immediate first poll the page fires so the status shows without
    // waiting the 15 s interval).
    const statusCalls = callsOf(fetchMock).filter(([u]) => String(u).endsWith('/billing/payment/pay-9'))
    expect(statusCalls.length).toBeGreaterThanOrEqual(2)
  })

  it('the ?payment= query fallback works when the path has no id', async () => {
    const fetchMock = statusFetch()
    await freshStart(fetchMock, '/some/other?payment=pay-9')
    await vi.waitFor(() => {
      expect((node('deposit') as HTMLElement).hidden).toBe(false)
    })
    expect(callsOf(fetchMock).some(([u]) => String(u).endsWith('/billing/payment/pay-9'))).toBe(true)
  })

  it('400 → invalid id; other failures → the expired copy; network → the network copy', async () => {
    await freshStart(statusFetch(400, { ok: false }), '/account/payment/pay-9')
    await vi.waitFor(() => {
      expect(err()).toBe('That does not look like a valid payment id.')
    })
    await freshStart(statusFetch(404, { ok: false }), '/account/payment/pay-9')
    await vi.waitFor(() => {
      expect(err()).toBe('Could not load that payment. It may have expired.')
    })
    // ok response but no usable deposit payload (no address) → expired copy.
    await freshStart(statusFetch(200, { ok: true, payment_status: 'waiting' }), '/account/payment/pay-9')
    await vi.waitFor(() => {
      expect(err()).toBe('Could not load that payment. It may have expired.')
    })
    await freshStart(
      vi.fn(async () => {
        throw new TypeError('fetch failed')
      }),
      '/account/payment/pay-9',
    )
    await vi.waitFor(() => {
      expect(err()).toBe('Network error. Is the API reachable?')
    })
  })
})
