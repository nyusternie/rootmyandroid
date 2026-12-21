// @vitest-environment happy-dom
// src/scripts/guru.test.ts — boundary tests for the /guru open top-up
// (owner ruling 2026-12-21: no packs, any amount, minimum 1.00 GURU =
// $1.00, CRYPTO-ONLY): the signed-out CTA vs the purchase UI (r.67 — the
// page never collects an account number, it only reads localStorage), the
// real amountMicroGuru conversion (USD → cents → µGURU string), the wire
// contract {account_number, amount, pay_currency} to
// /v1/billing/guru/payment, and the honest failure window (the amount
// surface answers invalid_pack/400 until the api lane ships it). The
// deposit panel is mocked at the './deposit' boundary (covered for real in
// deposit.test.ts). Coverage plan Phase 3 (admin handoff 2026-12-21).
import { describe, expect, it, vi, afterEach } from 'vitest'
import { Window } from 'happy-dom'

const BASE = 'https://rootmyandroid.com/v1'
const ACCOUNT = '1234567890123456'

const showDeposit = vi.fn()
const closeDeposit = vi.fn()
vi.mock('./deposit', () => ({
  initDepositPanel: () => ({ showDeposit, closeDeposit }),
}))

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
<div id="signed-out" hidden>sign in first</div>
<div id="purchase" hidden>
  <input id="amount-input"><input id="coin-input">
  <button id="buy" data-busy-label="Working…" data-idle-label="Continue">Continue</button>
</div>
<div id="error" hidden></div><div id="notice" hidden></div>
`

let win: Window = new Window()

async function freshStart(fetchMock: FetchMock, seed?: () => void): Promise<void> {
  win.happyDOM.close()
  vi.resetModules()
  showDeposit.mockReset()
  closeDeposit.mockReset()
  win = new Window()
  vi.stubGlobal('document', win.document)
  vi.stubGlobal('window', win)
  vi.stubGlobal('localStorage', win.localStorage)
  win.document.body.innerHTML = PAGE
  seed?.()
  vi.stubGlobal('fetch', fetchMock)
  await import('./guru')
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

function happyFetch(payment: () => Response = () =>
  jsonResponse(200, {
    ok: true, payment_id: 'pay-9', pay_address: 'ltc1q…', pay_amount: 2.6,
    pay_currency: 'ltc', price_amount: 2.5, price_currency: 'usd',
    expires_at: '2026-12-22T00:00:00Z',
  }),
): FetchMock {
  return vi.fn(async (input: RequestInfo | URL) => {
    if (String(input) === `${BASE}/billing/guru/payment`) return payment()
    return jsonResponse(404, { ok: false })
  })
}

describe('guru page — sign-in gating (r.67)', () => {
  it('signed-out visitors see the /account CTA, not the purchase UI', async () => {
    await freshStart(happyFetch())
    expect((node('signed-out') as HTMLElement).hidden).toBe(false)
    expect((node('purchase') as HTMLElement).hidden).toBe(true)
  })

  it('a stored account shows the purchase UI', async () => {
    await freshStart(happyFetch(), () => {
      localStorage.setItem('rma.guardian.account', ACCOUNT)
    })
    expect((node('purchase') as HTMLElement).hidden).toBe(false)
    expect((node('signed-out') as HTMLElement).hidden).toBe(true)
  })
})

describe('guru page — the open top-up', () => {
  async function signedIn(fetchMock: FetchMock): Promise<void> {
    await freshStart(fetchMock, () => {
      localStorage.setItem('rma.guardian.account', ACCOUNT)
    })
    await vi.waitFor(() => {
      expect((node('purchase') as HTMLElement).hidden).toBe(false)
    })
  }

  it('refuses without an account, a bad amount, or a bad coin — each with its own copy, zero requests', async () => {
    const fetchMock = happyFetch()
    // No stored account at all.
    await freshStart(fetchMock)
    ;(node('buy') as HTMLButtonElement).click()
    expect(err()).toContain('No account number found on this device')

    await signedIn(fetchMock)
    // Amount below the $1.00 minimum / junk.
    for (const bad of ['', 'abc', '0.99', '-5']) {
      ;(node('amount-input') as HTMLInputElement).value = bad
      ;(node('buy') as HTMLButtonElement).click()
      expect(err()).toBe('Enter a top-up amount of at least $1.00 (e.g. 2.50).')
    }
    // Valid amount, junk coin.
    ;(node('amount-input') as HTMLInputElement).value = '2.50'
    ;(node('coin-input') as HTMLInputElement).value = 'X!'
    ;(node('buy') as HTMLButtonElement).click()
    expect(err()).toBe('Enter the coin you will send, e.g. ltc.')
    expect(callsOf(fetchMock).filter(([u]) => String(u).endsWith('/billing/guru/payment'))).toEqual([])
  })

  it('buys: the wire carries integer µGURU as a string, the panel shows the deposit, the button recovers', async () => {
    const fetchMock = happyFetch()
    await signedIn(fetchMock)
    ;(node('amount-input') as HTMLInputElement).value = '2.50'
    ;(node('coin-input') as HTMLInputElement).value = 'LTC'
    ;(node('buy') as HTMLButtonElement).click()
    await vi.waitFor(() => {
      expect(showDeposit).toHaveBeenCalled()
    })
    const call = callsOf(fetchMock).find(([u]) => String(u) === `${BASE}/billing/guru/payment`)
    expect(bodyOf(call?.[1])).toEqual({
      account_number: ACCOUNT,
      amount: '2500000',
      pay_currency: 'ltc',
    })
    expect(showDeposit.mock.calls[0][0]).toMatchObject({
      payment_id: 'pay-9',
      pay_address: 'ltc1q…',
      pay_currency: 'ltc',
    })
    // The busy label showed and the idle label returned.
    expect((node('buy') as HTMLButtonElement).textContent).toBe('Continue')
    expect((node('buy') as HTMLButtonElement).disabled).toBe(false)
  })

  it('exactly the $1.00 minimum is valid (1000000 µGURU)', async () => {
    const fetchMock = happyFetch()
    await signedIn(fetchMock)
    ;(node('amount-input') as HTMLInputElement).value = '1.00'
    ;(node('coin-input') as HTMLInputElement).value = 'btc'
    ;(node('buy') as HTMLButtonElement).click()
    await vi.waitFor(() => {
      expect(showDeposit).toHaveBeenCalled()
    })
    const call = callsOf(fetchMock).find(([u]) => String(u) === `${BASE}/billing/guru/payment`)
    expect(bodyOf(call?.[1]).amount).toBe('1000000')
  })

  it('the honest failure window: route not shipped (400 invalid_pack) or rail down — same honest copy, no panel', async () => {
    const fetchMock = happyFetch(() => jsonResponse(400, { ok: false, error: 'invalid_pack' }))
    await signedIn(fetchMock)
    ;(node('amount-input') as HTMLInputElement).value = '2.50'
    ;(node('coin-input') as HTMLInputElement).value = 'ltc'
    ;(node('buy') as HTMLButtonElement).click()
    await vi.waitFor(() => {
      expect(err()).toBe(
        'Could not create the deposit request. Check the coin ticker and try again in a moment.',
      )
    })
    expect(showDeposit).not.toHaveBeenCalled()

    const down = happyFetch(() => jsonResponse(502, { ok: false }))
    await signedIn(down)
    ;(node('amount-input') as HTMLInputElement).value = '2.50'
    ;(node('coin-input') as HTMLInputElement).value = 'ltc'
    ;(node('buy') as HTMLButtonElement).click()
    await vi.waitFor(() => {
      expect(err()).toBe(
        'Could not create the deposit request. Check the coin ticker and try again in a moment.',
      )
    })
  })

  it('a network failure shows the network copy and the button recovers', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      if (String(input) === `${BASE}/billing/guru/payment`) throw new TypeError('fetch failed')
      return jsonResponse(404, { ok: false })
    })
    await signedIn(fetchMock)
    ;(node('amount-input') as HTMLInputElement).value = '2.50'
    ;(node('coin-input') as HTMLInputElement).value = 'ltc'
    ;(node('buy') as HTMLButtonElement).click()
    await vi.waitFor(() => {
      expect(err()).toBe('Network error. Is the API reachable?')
    })
    expect((node('buy') as HTMLButtonElement).disabled).toBe(false)
    expect((node('buy') as HTMLButtonElement).textContent).toBe('Continue')
  })
})
