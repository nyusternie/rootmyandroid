// @vitest-environment happy-dom
// src/scripts/checkout.test.ts — boundary tests for the PayPal plan
// checkout (r.19): the boot cascade (config → SDK → instance → button),
// the clientId kebab-form death (2026-12-20 lesson — createInstance takes
// clientId, NOT client-id), and the TOP-LEVEL REDIRECT flow (no popup
// session anywhere — createOrder then location.href = approve_url). The
// /v1 legs run through the real api.js client. Coverage plan Phase 3 (the
// 90% grind; admin handoff 2026-12-21).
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

const PAGE = `
<input id="account-number">
<div id="paypal-mount"></div>
<p id="checkout-msg" hidden></p>
<p id="credit-days"></p><p id="guru-balance"></p><p id="balance" hidden></p>
<label><input type="radio" name="plan" value="rootz_pro"> Rootz Pro</label>
`

let win: Window = new Window()
const createInstance = vi.fn()

async function freshStart(
  fetchMock: FetchMock,
  seed?: () => void,
): Promise<void> {
  win.happyDOM.close()
  vi.resetModules()
  win = new Window()
  vi.stubGlobal('document', win.document)
  vi.stubGlobal('window', win)
  vi.stubGlobal('location', win.location)
  vi.stubGlobal('localStorage', win.localStorage)
  win.document.body.innerHTML = PAGE
  seed?.()
  vi.stubGlobal('fetch', fetchMock)
  await import('./checkout')
}

afterEach(() => {
  win.happyDOM.close()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

function msg(): string {
  const el = win.document.getElementById('checkout-msg')
  return el?.textContent ?? ''
}

function configFetch(config: Record<string, unknown> | null = { client_id: 'PUB-abc123', currency: 'EUR' }): FetchMock {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input)
    if (url === `${BASE}/billing/paypal/config`) {
      return config === null
        ? jsonResponse(503, { ok: false })
        : jsonResponse(200, { ok: true, ...config })
    }
    if (url === `${BASE}/billing/paypal/checkout`) {
      return jsonResponse(200, {
        ok: true, order_id: 'PAY-ORD-7', approve_url: 'https://www.paypal.com/checkoutnow?token=PAY-ORD-7',
      })
    }
    return jsonResponse(404, { ok: false })
  })
}

// Pre-seed window.paypal so loadSdkScript resolves without network.
function seedSdk(): void {
  ;(win as unknown as { paypal: unknown }).paypal = {
    createInstance: createInstance,
  }
  createInstance.mockReset()
  createInstance.mockResolvedValue({
    findEligibleMethods: async () => ({ isEligible: () => true }),
  })
}

describe('checkout — boot cascade', () => {
  it('config missing → the unavailable banner; no SDK script is ever appended', async () => {
    await freshStart(configFetch(null))
    await vi.waitFor(() => {
      expect(msg()).toBe('Card checkout is unavailable on this account right now.')
    })
    expect(win.document.querySelectorAll('script[src]').length).toBe(0)
  })

  it('config fetch throws → the load banner', async () => {
    await freshStart(
      vi.fn(async () => {
        throw new TypeError('fetch failed')
      }),
    )
    await vi.waitFor(() => {
      expect(msg()).toBe('The card checkout could not load. Please try again in a moment.')
    })
  })

  it('SDK script failure → the load banner', async () => {
    await freshStart(configFetch())
    // The boot appended the SDK script tag — fail its load.
    const script = win.document.querySelector('script[src]') as unknown as HTMLScriptElement
    expect(script?.src).toBe('https://www.paypal.com/web-sdk/v6/core')
    ;(script as unknown as { onerror: (e: unknown) => void }).onerror(new Event('error'))
    await vi.waitFor(() => {
      expect(msg()).toBe('The card checkout could not load. Please try again in a moment.')
    })
  })

  it('createInstance failure → the load banner', async () => {
    // A custom seed: window.paypal present (no SDK script needed) but the
    // instance call rejects.
    await freshStart(configFetch(), () => {
      ;(win as unknown as { paypal: unknown }).paypal = { createInstance }
      createInstance.mockReset()
      createInstance.mockRejectedValue(new Error('SdkInitError'))
    })
    await vi.waitFor(() => {
      expect(msg()).toBe('The card checkout could not load. Please try again in a moment.')
    })
  })

  it('happy boot: instance created with clientId (the kebab form is DEAD), button rendered, event fired', async () => {
    const fetchMock = configFetch()
    await freshStart(fetchMock, () => {
      seedSdk()
      ;(win as unknown as { rmaEvent: unknown }).rmaEvent = vi.fn()
    })
    await vi.waitFor(() => {
      expect(win.document.querySelector('paypal-button')).not.toBeNull()
    })
    expect(createInstance).toHaveBeenCalledWith({
      clientId: 'PUB-abc123',
      components: ['paypal-payments'],
      pageType: 'checkout',
    })
    const events = ((win as unknown as { rmaEvent: ReturnType<typeof vi.fn> }).rmaEvent).mock.calls
    expect(events).toContainEqual(['paypal_button_render', { currency: 'EUR' }])
    // The config wire.
    expect(callsOf(fetchMock).some(([u]) => String(u) === `${BASE}/billing/paypal/config`)).toBe(true)
  })
})

describe('checkout — the redirect flow', () => {
  async function bootedButton(
    fetchMock: FetchMock,
    seedAccount?: boolean,
  ): Promise<HTMLElement> {
    await freshStart(fetchMock, () => {
      seedSdk()
      ;(win as unknown as { rmaEvent: unknown }).rmaEvent = vi.fn()
      if (seedAccount) localStorage.setItem('rma.guardian.account', ACCOUNT)
    })
    await vi.waitFor(() => {
      expect(win.document.querySelector('paypal-button')).not.toBeNull()
    })
    return win.document.querySelector('paypal-button') as unknown as HTMLElement
  }

  it('click with no account → the account banner, no order created', async () => {
    const fetchMock = configFetch()
    const button = await bootedButton(fetchMock)
    button.click()
    await vi.waitFor(() => {
      expect(msg()).toBe('Enter your account number above first — then pick a plan.')
    })
    expect(callsOf(fetchMock).some(([u]) => String(u).endsWith('/billing/paypal/checkout'))).toBe(false)
  })

  it('click with an account but no plan → the FULL-SCREEN modal with clear guidance (owner order 2026-12-25)', async () => {
    const fetchMock = configFetch()
    const button = await bootedButton(fetchMock, true)
    // Nothing is pre-selected any more — no unchecking needed.
    button.click()
    await vi.waitFor(() => {
      expect(msg()).toBe('Pick a plan first — tap one of the plan cards above (the ✓ marks your choice), then pay with PayPal or a card.')
    })
    // The attention standard: the full-screen modal carries the same
    // guidance, not just the inline line.
    const modalBody = win.document.querySelector('#rma-modal p')
    expect(modalBody?.textContent).toContain('Pick a plan first — tap one of the plan cards above')
    expect(callsOf(fetchMock).some(([u]) => String(u).endsWith('/billing/paypal/checkout'))).toBe(false)
  })

  it('the full redirect: order created server-side, top-level navigate to approve_url, event fired', async () => {
    const fetchMock = configFetch()
    const button = await bootedButton(fetchMock, true)
    ;(win.document.querySelector('input[name="plan"][value="rootz_pro"]') as unknown as HTMLInputElement)
      .closest('label')!
      .click()
    button.click()
    await vi.waitFor(() => {
      expect(win.location.href).toBe('https://www.paypal.com/checkoutnow?token=PAY-ORD-7')
    })
    const createCall = callsOf(fetchMock).find(([u]) => String(u) === `${BASE}/billing/paypal/checkout`)
    expect(bodyOf(createCall?.[1])).toEqual({ account_number: ACCOUNT, plan: 'rootz_pro' })
    const events = ((win as unknown as { rmaEvent: ReturnType<typeof vi.fn> }).rmaEvent).mock.calls
    expect(events).toContainEqual(['paypal_button_click', { currency: 'EUR' }])
    expect(events).toContainEqual(['paypal_order_created', { plan: 'rootz_pro', order: 'PAY-ORD-7' }])
  })

  it('paypal_not_configured → the unavailable banner; other failures → the start banner', async () => {
    const notConfigured = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url === `${BASE}/billing/paypal/config`) {
        return jsonResponse(200, { ok: true, client_id: 'PUB-abc123', currency: 'EUR' })
      }
      return jsonResponse(503, { ok: false, error: 'paypal_not_configured' })
    })
    let button = await bootedButton(notConfigured, true)
    ;(win.document.querySelector('input[name="plan"][value="rootz_pro"]') as unknown as HTMLInputElement)
      .closest('label')!
      .click()
    button.click()
    await vi.waitFor(() => {
      expect(msg()).toBe('Card checkout is unavailable on this account right now.')
    })

    const genericFail = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url === `${BASE}/billing/paypal/config`) {
        return jsonResponse(200, { ok: true, client_id: 'PUB-abc123', currency: 'EUR' })
      }
      return jsonResponse(500, { ok: false, error: 'boom' })
    })
    button = await bootedButton(genericFail, true)
    ;(win.document.querySelector('input[name="plan"][value="rootz_pro"]') as unknown as HTMLInputElement)
      .closest('label')!
      .click()
    button.click()
    await vi.waitFor(() => {
      expect(msg()).toBe('Could not start checkout. Please try again in a moment.')
    })
  })
})
