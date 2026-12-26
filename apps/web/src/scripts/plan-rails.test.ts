// @vitest-environment happy-dom
// src/scripts/plan-rails.test.ts — the product-page rails driver
// (owner order 2026-12-22 #5: /rootz + /guardian-angel carry the SAME
// upgrade rails as /account via the shared UpgradeRails.astro). The
// fixture below MIRRORS the component's production markup
// byte-for-byte (the /rewards toast lesson: fixture drift lets
// invisible-UI regress through green tests). Boundaries pinned:
//   - the STORE-ONLY account (account-entry ruling): the display field
//     prefills from rma.guardian.account; no store → the honest
//     sign-in line + the honest click-time message; there is no typed
//     path anywhere on these pages.
//   - the PayPal redirect flow: same wire as /account's checkout.ts
//     (config → SDK → createInstance(clientId) → order create →
//     location.href = approve_url).
//   - the crypto rail: same wire as account.ts (plan + coin →
//     billing/crypto/checkout → showDeposit; chips are one-tap; coin
//     and plan changes retire the panel).
import { describe, expect, it, vi, afterEach } from 'vitest'
import { Window } from 'happy-dom'

const BASE = 'https://rootmyandroid.com/v1'
const ACCOUNT = '1234567890123456'
const ACCOUNT_SPACED = '1234 5678 9012 3456'

// The deposit panel contract: showDeposit/closeDeposit spies the page
// drives (same mock as account.test.ts — the DepositPanel itself is
// pinned by the deposit + account suites).
const showDeposit = vi.fn()
const closeDeposit = vi.fn()
vi.mock('./deposit', () => ({
  initDepositPanel: () => ({ showDeposit, closeDeposit }),
}))

type FetchMock = ReturnType<typeof vi.fn>

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

// The UpgradeRails.astro markup (family="rootz"), production ids and
// structure — the readonly DISPLAY input, the hidden no-account line,
// the two status lines, the family-scoped plan radios (NONE pre-checked
// — owner order 2026-12-25), the PayPal mount, the coin chips + search
// + Pay button.
const PAGE = `
<div class="panel">
  <h2>Upgrade in seconds</h2>
  <p class="small muted">Account</p>
  <input class="input mono mt-2" id="rails-account" type="text" readonly disabled aria-readonly="true" placeholder="—">
  <p class="small mt-2 mb-0" id="rails-no-account" hidden>You need an account to pay — create one in seconds on <a href="/account">the account page</a>.</p>
  <p id="checkout-msg" class="small mt-3" hidden></p>
  <fieldset class="mt-3 border-0 p-0">
    <legend class="small muted">Choose a plan</legend>
    <div class="grid grid-cols-1 items-stretch gap-3 min-[720px]:grid-cols-2">
      <label>
        <input class="sr-only" type="radio" name="plan" value="rootz_lite">
        <span class="text-[1.05rem] font-bold">Rootz LITE</span>
        <span class="mt-auto"><span class="text-[1.5rem] font-bold">$2.00</span><span class="muted text-[0.9rem]"> / 30 days</span></span>
      </label>
      <label>
        <input class="sr-only" type="radio" name="plan" value="rootz_pro">
        <span class="text-[1.05rem] font-bold">Rootz PRO</span>
        <span class="mt-auto"><span class="text-[1.5rem] font-bold">$15.00</span><span class="muted text-[0.9rem]"> / 365 days</span></span>
      </label>
    </div>
  </fieldset>
  <div class="mt-3 rounded-[0.75rem] border border-line bg-linear-to-br from-accent/15 to-raise p-4">
  <p class="m-0 mb-1 font-bold">Pay with PayPal or a credit/debit card — no PayPal account needed for cards.</p>
  <div class="flex flex-wrap items-center gap-[0.5rem]" aria-label="Cards accepted by PayPal">
    <span class="rounded-[0.35rem] border border-line px-[0.4rem] py-[0.1rem] text-[0.7rem] font-bold tracking-wide">MAESTRO</span>
    <span class="rounded-[0.35rem] border border-line px-[0.4rem] py-[0.1rem] text-[0.7rem] font-bold tracking-wide">CARTE BANCAIRE</span>
  </div>
  <p class="small muted mt-2">Checkout note</p>
  <div id="paypal-mount" class="mt-3"></div>
  </div>
  <div class="mt-3 rounded-[0.75rem] border border-line bg-linear-to-br from-tertiary/15 to-raise p-4">
  <p class="small muted m-0">Crypto note</p>
  <div id="coin-chips" class="mt-2 flex flex-wrap gap-[0.5rem]">
    <button type="button" class="btn btn-sm" data-coin="btc">BTC</button>
    <button type="button" class="btn btn-sm" data-coin="ltc">LTC</button>
  </div>
  <div class="stack mt-2">
    <input id="plan-coin-input" type="text" autocomplete="off" spellcheck="false" aria-label="Search for another coin" placeholder="search another coin, e.g. usdttrc20">
    <div class="row">
      <button type="button" class="btn" id="plan-crypto-btn">Pay with crypto</button>
    </div>
  </div>
  <p id="crypto-msg" class="small mt-2 mb-0" hidden></p>
</div>
  </div>
`

let win: Window = new Window()
const createInstance = vi.fn()

function bodyOf(init?: RequestInit): Record<string, unknown> {
  return init?.body ? JSON.parse(String(init.body)) : {}
}

function railsFetch(): FetchMock {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input)
    if (url === `${BASE}/billing/paypal/config`) {
      return jsonResponse(200, { ok: true, client_id: 'PUB-abc123', currency: 'USD' })
    }
    if (url === `${BASE}/billing/paypal/checkout`) {
      return jsonResponse(200, {
        ok: true,
        order_id: 'PAY-ORD-9',
        approve_url: 'https://www.paypal.com/checkoutnow?token=PAY-ORD-9',
      })
    }
    if (url === `${BASE}/billing/crypto/checkout`) {
      return jsonResponse(200, {
        ok: true,
        payment_id: 'pm-77',
        pay_address: 'XrOpenDontGuess',
        pay_amount: 0.0021,
        pay_currency: 'ltc',
        price_amount: 2,
        price_currency: 'usd',
        expires_at: null,
      })
    }
    return jsonResponse(404, { ok: false })
  })
}

async function freshStart(seed?: () => void): Promise<FetchMock> {
  win.happyDOM.close()
  vi.resetModules()
  showDeposit.mockReset()
  closeDeposit.mockReset()
  win = new Window()
  vi.stubGlobal('document', win.document)
  vi.stubGlobal('window', win)
  vi.stubGlobal('location', win.location)
  vi.stubGlobal('localStorage', win.localStorage)
  win.document.body.innerHTML = PAGE
  seed?.()
  const fetchMock = railsFetch()
  vi.stubGlobal('fetch', fetchMock)
  await import('./plan-rails')
  return fetchMock
}

// Pre-seed window.paypal so loadSdkScript resolves without network.
function seedSdk(): void {
  ;(win as unknown as { paypal: unknown }).paypal = { createInstance }
  createInstance.mockReset()
  createInstance.mockResolvedValue({
    findEligibleMethods: async () => ({ isEligible: () => true }),
  })
}

afterEach(() => {
  win.happyDOM.close()
  vi.unstubAllGlobals()
  vi.useRealTimers()
})

function msgOf(id: string): string {
  return (win.document.getElementById(id)?.textContent ?? '')
}

// happy-dom's own Element types do not overlap the pinned DOM-lib ones
// (the account.test.ts note) — every helper casts through unknown.
function node(id: string): HTMLElement {
  const el = win.document.getElementById(id)
  if (!el) throw new Error(`missing ${id}`)
  return el as unknown as HTMLElement
}

function pickLite(): void {
  // The real-UX pick (owner order 2026-12-25: NO plan is pre-selected).
  ;(win.document.querySelector('input[name="plan"][value="rootz_lite"]') as unknown as HTMLInputElement)
    .closest('label')!
    .click()
}

function inputNode(id: string): HTMLInputElement {
  return node(id) as unknown as HTMLInputElement
}

function btnNode(id: string): HTMLButtonElement {
  return node(id) as unknown as HTMLButtonElement
}

async function bootedButton(fetchMock: FetchMock): Promise<HTMLElement> {
  await vi.waitFor(() => {
    expect(win.document.querySelector('paypal-button')).not.toBeNull()
  })
  expect(callsOfFetch(fetchMock).some(([u]) => String(u) === `${BASE}/billing/paypal/config`)).toBe(true)
  return win.document.querySelector('paypal-button') as unknown as HTMLElement
}

function callsOfFetch(m: FetchMock): [RequestInfo | URL, RequestInit | undefined][] {
  return m.mock.calls as unknown as [RequestInfo | URL, RequestInit | undefined][]
}

describe('plan-rails — the account display (store-only, the ruling)', () => {
  it('stored account → the readonly field prefills 4-4-4-4, sign-in line stays hidden', async () => {
    await freshStart(() => {
      localStorage.setItem('rma.guardian.account', ACCOUNT)
      seedSdk()
    })
    expect(inputNode('rails-account').value).toBe(ACCOUNT_SPACED)
    expect(node('rails-no-account').hidden).toBe(true)
  })

  it('no stored account → the honest sign-in line renders', async () => {
    await freshStart(() => {
      seedSdk()
    })
    expect(inputNode('rails-account').value).toBe('')
    expect(node('rails-no-account').hidden).toBe(false)
  })

  it('a NON-16-digit store value is refused, never displayed or used', async () => {
    await freshStart(() => {
      localStorage.setItem('rma.guardian.account', '12x45')
      seedSdk()
    })
    expect(inputNode('rails-account').value).toBe('')
    expect(node('rails-no-account').hidden).toBe(false)
  })
})

describe('plan-rails — the PayPal redirect flow (same wire as /account)', () => {
  it('click with no stored account → the honest account message, no order created', async () => {
    const fetchMock = await freshStart(() => {
      seedSdk()
    })
    const button = await bootedButton(fetchMock)
    button.click()
    await vi.waitFor(() => {
      expect(msgOf('checkout-msg')).toBe(
        'You need an account first — create or sign in on the account page, then pick a plan.',
      )
    })
    expect(callsOfFetch(fetchMock).some(([u]) => String(u).endsWith('/billing/paypal/checkout'))).toBe(false)
  })

  it('click with a stored account → order created for the STORE account + selected plan, top-level redirect', async () => {
    const fetchMock = await freshStart(() => {
      localStorage.setItem('rma.guardian.account', ACCOUNT)
      seedSdk()
    })
    pickLite()
    const button = await bootedButton(fetchMock)
    button.click()
    await vi.waitFor(() => {
      expect(win.location.href).toBe('https://www.paypal.com/checkoutnow?token=PAY-ORD-9')
    })
    const call = callsOfFetch(fetchMock).find(([u]) => String(u).endsWith('/billing/paypal/checkout'))
    expect(call).toBeDefined()
    expect(bodyOf(call?.[1])).toEqual({ account_number: ACCOUNT, plan: 'rootz_lite' })
  })

  it('click with an account but NO plan picked → the FULL-SCREEN modal with clear guidance (owner order 2026-12-25)', async () => {
    const fetchMock = await freshStart(() => {
      localStorage.setItem('rma.guardian.account', ACCOUNT)
      seedSdk()
    })
    const button = await bootedButton(fetchMock)
    button.click()
    await vi.waitFor(() => {
      expect(msgOf('checkout-msg')).toBe(
        'Pick a plan first — tap one of the plan cards above (the ✓ marks your choice), then pay with PayPal or a card.',
      )
    })
    const modalBody = win.document.querySelector('#rma-modal p')
    expect(modalBody?.textContent).toContain('Pick a plan first — tap one of the plan cards above')
    expect(callsOfFetch(fetchMock).some(([u]) => String(u).endsWith('/billing/paypal/checkout'))).toBe(false)
  })
})

describe('plan-rails — the crypto rail (same wire as /account)', () => {
  it('Pay button with NO plan picked → the FULL-SCREEN modal, no checkout call (owner order 2026-12-25)', async () => {
    const fetchMock = await freshStart(() => {
      localStorage.setItem('rma.guardian.account', ACCOUNT)
      seedSdk()
    })
    inputNode('plan-coin-input').value = 'ltc'
    ;btnNode('plan-crypto-btn').click()
    await vi.waitFor(() => {
      expect(msgOf('crypto-msg')).toContain('Pick a plan first — tap one of the plan cards above')
    })
    const modalBody = win.document.querySelector('#rma-modal p')
    expect(modalBody?.textContent).toContain('then choose a coin below')
    expect(callsOfFetch(fetchMock).filter(([u]) => String(u).endsWith('/billing/crypto/checkout'))).toEqual([])
  })

  it('Pay button with a stored account → checkout wire + the deposit panel shows', async () => {
    const fetchMock = await freshStart(() => {
      localStorage.setItem('rma.guardian.account', ACCOUNT)
      seedSdk()
    })
    pickLite()
    inputNode('plan-coin-input').value = 'ltc'
    ;btnNode('plan-crypto-btn').click()
    await vi.waitFor(() => {
      expect(showDeposit).toHaveBeenCalled()
    })
    const call = callsOfFetch(fetchMock).find(([u]) => String(u).endsWith('/billing/crypto/checkout'))
    expect(bodyOf(call?.[1])).toEqual({ account_number: ACCOUNT, plan: 'rootz_lite', pay_currency: 'ltc' })
    expect(showDeposit).toHaveBeenCalledWith({
      payment_id: 'pm-77',
      pay_address: 'XrOpenDontGuess',
      pay_amount: 0.0021,
      pay_currency: 'ltc',
      price_amount: 2,
      price_currency: 'usd',
      expires_at: null,
    })
  })

  it('no stored account → the honest account message, no checkout call', async () => {
    const fetchMock = await freshStart(() => {
      seedSdk()
    })
    inputNode('plan-coin-input').value = 'btc'
    ;btnNode('plan-crypto-btn').click()
    await vi.waitFor(() => {
      expect(msgOf('crypto-msg')).toBe(
        'You need an account first — create or sign in on the account page, then pick a plan.',
      )
    })
    expect(callsOfFetch(fetchMock).some(([u]) => String(u).endsWith('/billing/crypto/checkout'))).toBe(false)
  })

  it('an empty coin ticker → the ticker message, no checkout call', async () => {
    const fetchMock = await freshStart(() => {
      localStorage.setItem('rma.guardian.account', ACCOUNT)
      seedSdk()
    })
    ;btnNode('plan-crypto-btn').click()
    await vi.waitFor(() => {
      expect(msgOf('crypto-msg')).toBe('Enter a coin ticker, e.g. btc or usdttrc20.')
    })
    expect(callsOfFetch(fetchMock).some(([u]) => String(u).endsWith('/billing/crypto/checkout'))).toBe(false)
  })

  it('a default-coin chip selects the coin AND starts the checkout', async () => {
    const fetchMock = await freshStart(() => {
      localStorage.setItem('rma.guardian.account', ACCOUNT)
      seedSdk()
    })
    pickLite()
    const chip = win.document.querySelector('#coin-chips [data-coin="btc"]') as unknown as HTMLButtonElement
    chip.click()
    await vi.waitFor(() => {
      expect(showDeposit).toHaveBeenCalled()
    })
    expect((node('plan-coin-input') as HTMLInputElement).value).toBe('btc')
    const call = callsOfFetch(fetchMock).find(([u]) => String(u).endsWith('/billing/crypto/checkout'))
    expect(bodyOf(call?.[1])).toEqual({ account_number: ACCOUNT, plan: 'rootz_lite', pay_currency: 'btc' })
  })

  it('typing in the coin search retires the shown panel (owner order 2026-12-20)', async () => {
    await freshStart(() => {
      localStorage.setItem('rma.guardian.account', ACCOUNT)
      seedSdk()
    })
    pickLite()
    const input = inputNode('plan-coin-input')
    input.value = 'ltc'
    ;btnNode('plan-crypto-btn').click()
    await vi.waitFor(() => {
      expect(showDeposit).toHaveBeenCalled()
    })
    const clearedByCheckout = closeDeposit.mock.calls.length
    input.value = 'xmr'
    input.dispatchEvent(new win.Event('input') as unknown as Event)
    expect(closeDeposit.mock.calls.length).toBe(clearedByCheckout + 1)
  })

  it('switching the plan radio retires the shown panel (the amount was for the old plan)', async () => {
    await freshStart(() => {
      localStorage.setItem('rma.guardian.account', ACCOUNT)
      seedSdk()
    })
    const proRadio = win.document.querySelector('input[name="plan"][value="rootz_pro"]') as unknown as HTMLInputElement
    proRadio.click()
    expect(closeDeposit).toHaveBeenCalled()
  })
})
