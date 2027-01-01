// @vitest-environment happy-dom
// src/scripts/account.test.ts — boundary tests for the /account page:
// create/lookup flows, the Invite card, the plan-time whitelabel crypto
// rail, and the PayPal redirect-return capture. The deposit panel is
// mocked at the './deposit' module boundary (it gets its own suite in a
// later wave); every /v1 call runs through the real api.js client
// against a routed fetch stub. Coverage plan Phase 2 (admin handoff
// 2026-12-21).
import { describe, expect, it, vi, afterEach } from 'vitest'
import { Window } from 'happy-dom'

const BASE = 'https://rootmyandroid.com/v1'
const ACCOUNT = '1234567890123456'
const ACCOUNT_SPACED = '1234 5678 9012 3456'

// The deposit panel contract: showDeposit/closeDeposit spies the page
// drives; onFinished captured for the credited callback.
const showDeposit = vi.fn()
const closeDeposit = vi.fn()
const onFinishedRef: { cb?: () => void } = {}
vi.mock('./deposit', () => ({
  initDepositPanel: (opts: { onFinished: () => void }) => {
    onFinishedRef.cb = opts.onFinished
    return { showDeposit, closeDeposit }
  },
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

const ACCOUNT_DATA = {
  account_number: ACCOUNT,
  credit_days: 0,
  credit_days_rootz_pro: 365,
  guru_balance: '1336501',
  referral_code: 'MMJKE7',
  referral_earned: '250000',
}

const PAGE = `
<input id="account-number">
<p id="notice" hidden></p><p id="error" hidden></p>
<p id="balance" hidden><span id="credit-days"></span></p>
<p id="guru-balance"></p>
<div id="guru-activity" hidden data-act-topup="GURU top-up" data-act-sage="Sage turn" data-act-elder="The Elder turn" data-act-referral="Referral reward" data-act-voucher="Voucher redeemed" data-act-other="GURU activity" data-act-after="Balance {balance}">
  <ul id="activity-list"></ul>
</div>
<div id="invite-panel" hidden>
  <span id="referral-code"></span><span id="referral-earned"></span>
  <button id="invite-copy">Copy</button>
</div>
<form id="lookup-form">
  <button id="lookup-btn" type="submit">Look up</button>
</form>
<button id="create-btn">Create</button>
<div>
  <label><input type="radio" name="plan" value="rootz_pro"> <span data-plan-name="rootz_pro">Rootz PRO</span></label>
  <label><input type="radio" name="plan" value="guardian_pro"> <span data-plan-name="guardian_pro">Guardian Angel PRO</span></label>
</div>
<div id="pending-cta" hidden data-pending-template="Your {plan} order is still waiting — finish it here." data-msg-checkout-start="Could not start checkout. Please try again in a moment." data-msg-pay-unavailable="Card checkout is unavailable on this account right now.">
  <p id="pending-cta-text"></p>
  <button id="pending-cta-btn" type="button">Pay with PayPal</button>
  <p id="pending-cta-msg" hidden></p>
</div>
<input id="plan-coin-input">
<button id="plan-crypto-btn">Pay with crypto</button>
<p id="crypto-msg" hidden></p>
<div id="coin-chips">
  <button data-coin="btc">BTC</button>
  <button data-coin="ltc">LTC</button>
  <button data-coin="xmr">XMR</button>
</div>
`

let win: Window = new Window()

async function freshStart(fetchMock: FetchMock, url = '/', seed?: () => void): Promise<void> {
  win.happyDOM.close()
  vi.resetModules()
  showDeposit.mockReset()
  closeDeposit.mockReset()
  win = new Window()
  vi.stubGlobal('document', win.document)
  vi.stubGlobal('window', win)
  vi.stubGlobal('localStorage', win.localStorage)
  vi.stubGlobal('location', win.location)
  vi.stubGlobal('history', win.history)
  win.location.href = `https://rootmyandroid.com${url}`
  win.document.body.innerHTML = PAGE
  seed?.()
  vi.stubGlobal('fetch', fetchMock)
  await import('./account')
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

// happy-dom's own Element types do not overlap the DOM-lib ones the test
// file is typed against — route every querySelector through unknown.
function qAll<T extends HTMLElement>(sel: string): T[] {
  return [...win.document.querySelectorAll(sel)] as unknown as T[]
}

const notice = (): string => node('notice').textContent ?? ''
const err = (): string => node('error').textContent ?? ''
const cryptoMsg = (): string => node('crypto-msg').textContent ?? ''

function pickRootzPro(): void {
  // The real-UX pick (owner order 2026-12-25: NO plan is pre-selected):
  // tap the plan card's label, then continue.
  ;(win.document.querySelector('input[name="plan"][value="rootz_pro"]') as unknown as HTMLInputElement)
    .closest('label')!
    .click()
}

function typeAccount(text: string): void {
  const input = node('account-number') as HTMLInputElement
  input.value = text
}

function submitLookup(): void {
  ;(node('lookup-form') as unknown as HTMLFormElement).dispatchEvent(
    new win.Event('submit', { cancelable: true }) as unknown as Event,
  )
}

function happyFetch(overrides: Record<string, () => Response> = {}): FetchMock {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input)
    if (url === `${BASE}/accounts`) {
      return overrides.accounts
        ? overrides.accounts()
        : jsonResponse(201, { ok: true, ...ACCOUNT_DATA })
    }
    // The account path may carry the spaced form (the module sends what
    // is typed; the API normalizes) — route by prefix.
    if (url.startsWith(`${BASE}/accounts/`)) {
      return overrides.account
        ? overrides.account()
        : jsonResponse(200, { ok: true, ...ACCOUNT_DATA })
    }
    // POST /v1/guru — the statement wire (§5). Default 404: callers
    // without an override exercise the fail-closed path.
    if (url === `${BASE}/guru`) {
      return overrides.guru ? overrides.guru() : jsonResponse(404, { ok: false })
    }
    if (url === `${BASE}/billing/crypto/checkout`) {
      return overrides.checkout
        ? overrides.checkout()
        : jsonResponse(200, {
        ok: true, payment_id: 'pay-1', pay_address: 'bc1q…', pay_amount: 0.0012,
        pay_currency: 'btc', price_amount: 15, price_currency: 'usd', expires_at: '2026-12-22T00:00:00Z',
      })
    }
    for (const [suffix, responder] of Object.entries(overrides)) {
      if (suffix !== 'accounts' && suffix !== 'account' && suffix !== 'checkout' && url.includes(suffix)) {
        return responder()
      }
    }
    return jsonResponse(404, { ok: false, error: 'not_found' })
  })
}

describe('account page — create + lookup', () => {
  it('creates an account: number shown, bare digits stored, plan days + invite rendered', async () => {
    const fetchMock = happyFetch()
    await freshStart(fetchMock)
    ;(node('create-btn') as HTMLButtonElement).click()
    await vi.waitFor(() => {
      expect(notice()).toContain('Save this number')
    })
    expect((node('account-number') as HTMLInputElement).value).toBe(ACCOUNT)
    // The shared key stores BARE digits (every reader tests ^\\d{16}$).
    expect(localStorage.getItem('rma.guardian.account')).toBe(ACCOUNT)
    expect(node('credit-days').textContent).toBe('Rootz Pro 365')
    expect(node('guru-balance').textContent).toBe('1.336501')
    expect((node('invite-panel') as HTMLElement).hidden).toBe(false)
    expect(node('referral-code').textContent).toBe('MMJKE7')
    expect(node('referral-earned').textContent).toBe('0.25')
  })

  it('a create failure surfaces the API error text', async () => {
    await freshStart(happyFetch({ accounts: () => jsonResponse(500, { ok: false, error: 'api down' }) }))
    ;(node('create-btn') as HTMLButtonElement).click()
    await vi.waitFor(() => {
      expect(err()).toBe('api down')
    })
  })

  it('looks up an account: plan days + GURU wallet + invite card from the same sync', async () => {
    const fetchMock = happyFetch()
    await freshStart(fetchMock)
    typeAccount(ACCOUNT_SPACED)
    submitLookup()
    await vi.waitFor(() => {
      expect(node('credit-days').textContent).toBe('Rootz Pro 365')
    })
    expect(localStorage.getItem('rma.guardian.account')).toBe(ACCOUNT)
    expect((node('balance') as HTMLElement).hidden).toBe(false)
    expect((node('invite-panel') as HTMLElement).hidden).toBe(false)
    // Wire: GET /accounts/<number>.
    expect(
      callsOf(fetchMock).some(([u]) => String(u).startsWith(`${BASE}/accounts/1234`)),
    ).toBe(true)
  })

  it('§5: a successful lookup renders the GURU activity rows (label · signed delta · balance after), fail-closed on error', async () => {
    const fetchMock = happyFetch({
      guru: () =>
        jsonResponse(200, {
          ok: true,
          account_number: ACCOUNT_SPACED,
          guru_balance: '1336501',
          recent: [
            { delta: '-330000', balance_after: '1336501', kind: 'agent_turn', service: 'elder', created_at: '2026-12-28T00:13:17.000Z' },
            { delta: '2500000', balance_after: '1666501', kind: 'purchase', created_at: '2026-12-27T18:00:00.000Z' },
          ],
        }),
    })
    await freshStart(fetchMock)
    typeAccount(ACCOUNT_SPACED)
    submitLookup()
    await vi.waitFor(() => {
      expect((node('guru-activity') as HTMLElement).hidden).toBe(false)
    }, { timeout: 5000 })
    const rows = node('activity-list').querySelectorAll('li')
    expect(rows.length).toBe(2)
    expect(rows[0].textContent).toContain('The Elder turn')
    expect(rows[0].textContent).toContain('−0.330000')
    expect(rows[0].textContent).toContain('Balance 1.336501')
    expect(rows[1].textContent).toContain('GURU top-up')
    expect(rows[1].textContent).toContain('+2.500000')
    // Wire: POST /v1/guru with the bare account number in the body.
    const guruCall = callsOf(fetchMock).find(
      ([u, i]) => String(u) === `${BASE}/guru` && i?.method === 'POST',
    )
    expect(guruCall).toBeDefined()
    expect(bodyOf(guruCall?.[1])).toEqual({ account_number: ACCOUNT })
    // Fail-closed: a failed statement keeps the panel hidden — the
    // balance itself already rendered.
    await freshStart(happyFetch({ guru: () => jsonResponse(500, { ok: false }) }))
    typeAccount(ACCOUNT_SPACED)
    submitLookup()
    await vi.waitFor(() => {
      expect(node('credit-days').textContent).toBe('Rootz Pro 365')
    }, { timeout: 5000 })
    expect((node('guru-activity') as HTMLElement).hidden).toBe(true)
  })

  it('lookup failures: 404 vs 400 are distinct honest states', async () => {
    await freshStart(happyFetch({ account: () => jsonResponse(404, { ok: false }) }))
    typeAccount(ACCOUNT)
    submitLookup()
    await vi.waitFor(() => {
      expect(err()).toBe('Account not found. Check the number and try again.')
    })
    await freshStart(happyFetch({ account: () => jsonResponse(400, { ok: false }) }))
    typeAccount('bad-input!')
    submitLookup()
    await vi.waitFor(() => {
      expect(err()).toContain('does not look like a valid 16-digit account number')
    })
  })

  it('no referral code → no invite card (fail-closed); zero GURU renders 0', async () => {
    await freshStart(happyFetch({ account: () => jsonResponse(200, { ok: true, guru_balance: '0' }) }))
    typeAccount(ACCOUNT)
    submitLookup()
    await vi.waitFor(() => {
      expect(node('guru-balance').textContent).toBe('0')
    })
    expect((node('invite-panel') as HTMLElement).hidden).toBe(true)
  })

  it('a stored account restores on load (spaced display) and auto-looks-up (r.67)', async () => {
    const fetchMock = happyFetch()
    await freshStart(fetchMock, '/', () => {
      localStorage.setItem('rma.guardian.account', ACCOUNT)
    })
    expect((node('account-number') as HTMLInputElement).value).toBe(ACCOUNT_SPACED)
    await vi.waitFor(() => {
      expect(node('credit-days').textContent).toBe('Rootz Pro 365')
    })
  })

  it('copies the invite link and reports the event; clipboard failure shows the link', async () => {
    const fetchMock = happyFetch()
    await freshStart(fetchMock)
    typeAccount(ACCOUNT)
    submitLookup()
    await vi.waitFor(() => {
      expect((node('invite-panel') as HTMLElement).hidden).toBe(false)
    })
    const clip = vi.fn(async () => {})
    vi.stubGlobal('navigator', { clipboard: { writeText: clip } })
    ;(node('invite-copy') as HTMLButtonElement).click()
    await vi.waitFor(() => {
      expect(notice()).toBe('Invite link copied.')
    })
    expect(clip).toHaveBeenCalledWith('https://rootmyandroid.com/r/MMJKE7')

    // Clipboard unavailable → the link itself is shown for manual copy.
    vi.stubGlobal('navigator', {})
    ;(node('invite-copy') as HTMLButtonElement).click()
    await vi.waitFor(() => {
      expect(notice()).toBe('Invite link: https://rootmyandroid.com/r/MMJKE7')
    })
  })
})

describe('account page — plan-time crypto rail', () => {
  async function bootWithAccount(fetchMock: FetchMock): Promise<void> {
    await freshStart(fetchMock)
    typeAccount(ACCOUNT_SPACED)
    submitLookup()
    await vi.waitFor(() => {
      expect(node('credit-days').textContent).toBe('Rootz Pro 365')
    })
  }

  it('creates a plan checkout: the wire carries bare account + plan + coin; the panel shows', async () => {
    const fetchMock = happyFetch()
    await bootWithAccount(fetchMock)
    pickRootzPro()
    ;(node('plan-coin-input') as HTMLInputElement).value = 'btc'
    ;(node('plan-crypto-btn') as HTMLButtonElement).click()
    await vi.waitFor(() => {
      expect(showDeposit).toHaveBeenCalled()
    })
    const checkoutCall = callsOf(fetchMock).find(([u]) => String(u) === `${BASE}/billing/crypto/checkout`)
    expect(bodyOf(checkoutCall?.[1])).toEqual({
      account_number: ACCOUNT,
      plan: 'rootz_pro',
      pay_currency: 'btc',
    })
  })

  it('a chip tap starts the checkout for that coin (and no account check happens first without one)', async () => {
    const fetchMock = happyFetch()
    await bootWithAccount(fetchMock)
    pickRootzPro()
    const chips = qAll<HTMLButtonElement>('#coin-chips [data-coin]')
    chips[1].click() // ltc
    await vi.waitFor(() => {
      expect(showDeposit).toHaveBeenCalled()
    })
    const checkoutCall = callsOf(fetchMock).find(([u]) => String(u) === `${BASE}/billing/crypto/checkout`)
    expect(bodyOf(checkoutCall?.[1])).toEqual({
      account_number: ACCOUNT,
      plan: 'rootz_pro',
      pay_currency: 'ltc',
    })
    expect((node('plan-coin-input') as HTMLInputElement).value).toBe('ltc')
  })

  it('guards first: bad ticker, no account, no plan — each with its own copy, no request', async () => {
    const fetchMock = happyFetch()
    await freshStart(fetchMock) // nothing typed at all
    ;(node('plan-crypto-btn') as HTMLButtonElement).click()
    expect(cryptoMsg()).toContain('Enter a coin ticker')

    // A valid coin but no account → the account guard.
    ;(node('plan-coin-input') as HTMLInputElement).value = 'btc'
    ;(node('plan-crypto-btn') as HTMLButtonElement).click()
    expect(cryptoMsg()).toContain('Enter your account number above first')

    // Account + coin but no plan picked → the plan guard.
    typeAccount(ACCOUNT_SPACED)
    for (const radio of qAll<HTMLInputElement>('input[name="plan"]')) {
      radio.checked = false
    }
    ;(node('plan-crypto-btn') as HTMLButtonElement).click()
    expect(cryptoMsg()).toContain('Pick a plan first')
    // NO PRE-SELECTED PLAN (owner order 2026-12-25): the full-screen
    // attention modal carries the guidance, not just the inline line.
    const modalBody = win.document.querySelector('#rma-modal p')
    expect(modalBody?.textContent).toContain('Pick a plan first — tap one of the plan cards above')
    expect(callsOf(fetchMock).filter(([u]) => String(u).endsWith('/billing/crypto/checkout'))).toEqual([])
  })

  it('400 and 503 land their own copy; the 502 renders the API detail raw', async () => {
    await freshStart(happyFetch({ checkout: () => jsonResponse(400, { ok: false }) }))
    typeAccount(ACCOUNT)
    submitLookup()
    await vi.waitFor(() => {
      expect(node('credit-days').textContent).toContain('Rootz Pro')
    })
    pickRootzPro()
    ;(node('plan-coin-input') as HTMLInputElement).value = 'btc'
    ;(node('plan-crypto-btn') as HTMLButtonElement).click()
    await vi.waitFor(() => {
      expect(cryptoMsg()).toContain('Check the plan and the coin ticker')
    })

    await freshStart(happyFetch({ checkout: () => jsonResponse(503, { ok: false }) }))
    typeAccount(ACCOUNT)
    submitLookup()
    await vi.waitFor(() => {
      expect(node('credit-days').textContent).toContain('Rootz Pro')
    })
    pickRootzPro()
    ;(node('plan-coin-input') as HTMLInputElement).value = 'btc'
    ;(node('plan-crypto-btn') as HTMLButtonElement).click()
    await vi.waitFor(() => {
      expect(cryptoMsg()).toContain('Crypto checkout is unavailable right now')
    })

    // 502: NOWPayments' own refusal text rides raw after the honest copy.
    await freshStart(
      happyFetch({ checkout: () => jsonResponse(502, { ok: false, detail: 'coin not available' }) }),
    )
    typeAccount(ACCOUNT)
    submitLookup()
    await vi.waitFor(() => {
      expect(node('credit-days').textContent).toContain('Rootz Pro')
    })
    pickRootzPro()
    ;(node('plan-coin-input') as HTMLInputElement).value = 'btc'
    ;(node('plan-crypto-btn') as HTMLButtonElement).click()
    await vi.waitFor(() => {
      expect(cryptoMsg()).toContain('that coin may be temporarily unavailable. Try another coin. — coin not available')
    })
  })

  it('typing in the coin input or switching the plan clears the deposit panel (owner order 2026-12-20)', async () => {
    const fetchMock = happyFetch()
    await bootWithAccount(fetchMock)
    pickRootzPro()
    const chip = win.document.querySelector('#coin-chips [data-coin]') as unknown as HTMLButtonElement
    chip.click()
    await vi.waitFor(() => {
      expect(showDeposit).toHaveBeenCalled()
    })
    // The checkout itself clears any stale panel first (owner order).
    const clearedByCheckout = closeDeposit.mock.calls.length
    expect(clearedByCheckout).toBeGreaterThanOrEqual(1)
    const coinInput = node('plan-coin-input') as HTMLInputElement
    coinInput.value = 'usdt'
    coinInput.dispatchEvent(new win.Event('input') as unknown as Event)
    expect(closeDeposit.mock.calls.length).toBe(clearedByCheckout + 1)
    // And the plan radio change clears it too.
    const other = qAll<HTMLInputElement>('input[name="plan"]')[1]
    other.checked = true
    other.dispatchEvent(new win.Event('change') as unknown as Event)
    expect(closeDeposit.mock.calls.length).toBe(clearedByCheckout + 2)
  })

  it('payment credited through the panel refreshes nothing by itself but says so', async () => {
    const fetchMock = happyFetch()
    await bootWithAccount(fetchMock)
    expect(onFinishedRef.cb).toBeDefined()
    onFinishedRef.cb!()
    expect(cryptoMsg()).toContain('plan time has been added to your account')
  })
})

describe('account page — PayPal redirect return', () => {
  it('capture the token from the return URL, then refresh the balance from the account record', async () => {
    const token = 'PAYID-XYZ987'
    const fetchMock = happyFetch({
      [`order/${token}/capture`]: () => jsonResponse(200, { ok: true }),
    })
    // The capture's account refresh reads the INPUT — a stored account
    // (restored by r.67 before the async capture resolves) fills it.
    await freshStart(fetchMock, `/?paid=1&token=${encodeURIComponent(token)}`, () => {
      localStorage.setItem('rma.guardian.account', ACCOUNT)
    })
    await vi.waitFor(() => {
      expect(notice()).toBe('Payment confirmed — plan time added to your account.')
    })
    // Wire: the capture POST + the follow-up account refresh.
    expect(
      callsOf(fetchMock).some(([u, i]) => String(u).endsWith(`/order/${token}/capture`) && i?.method === 'POST'),
    ).toBe(true)
    expect(
      callsOf(fetchMock).some(([u]) => String(u).startsWith(`${BASE}/accounts/1234`)),
    ).toBe(true)
  })

  it('a malformed token falls back to the generic paid message; cancelled says so', async () => {
    const fetchMock = happyFetch()
    await freshStart(fetchMock, '/?paid=1&token=ab')
    await vi.waitFor(() => {
      expect(notice()).toBe('Payment received — your balance will update shortly.')
    })
    await freshStart(fetchMock, '/?cancelled=1')
    await vi.waitFor(() => {
      expect(err()).toBe('Checkout cancelled. No charge was made.')
    })
  })

  it('a failed capture still tells the buyer the account self-heals', async () => {
    const token = 'PAYID-FAIL1'
    await freshStart(happyFetch({ [`order/${token}/capture`]: () => jsonResponse(422, { ok: false }) }), `/?paid=1&token=${token}`)
    await vi.waitFor(() => {
      expect(notice()).toContain('your account is credited automatically by the payment processor')
    })
  })

  it('a ?payment= deep link forwards to the standalone invoice page', async () => {
    await freshStart(happyFetch(), '/?payment=abc%2F123')
    // location.replace ran against the (stubbed) window location.
    expect(win.location.href).toBe('https://rootmyandroid.com/account/payment/abc%2F123')
  })
})


// ---- the /r invite bind (ruling 2026-12-22: account-entry is
// /account-ONLY — the landing sends ?invite= here and the bind fires
// right after the sanctioned sign-in) ----
describe('account page — the ?invite= referral bind', () => {
  function routedFetch(bindStatus = 200, bindBody: Record<string, unknown> | null = { ok: true }): FetchMock {
    return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input)
      if (url === `${BASE}/accounts/${ACCOUNT}`) return jsonResponse(200, ACCOUNT_DATA)
      if (url === `${BASE}/referral/bind`) return jsonResponse(bindStatus, bindBody ?? { ok: false })
      return jsonResponse(200, { ok: true })
    })
  }

  function bindCall(m: FetchMock): Record<string, unknown> | undefined {
    const call = callsOf(m).find(([u]) => String(u) === `${BASE}/referral/bind`)
    return call ? bodyOf(call[1]) : undefined
  }

  it('a lookup on /account?invite=CODE binds with source redirect + the linked notice', async () => {
    const fetchMock = routedFetch()
    await freshStart(fetchMock, '/account?invite=MMJKE7')
    ;(node('account-number') as HTMLInputElement).value = ACCOUNT
    submitLookup()
    await vi.waitFor(() => {
      expect(node('notice').textContent).toContain('Invite linked')
    })
    expect(bindCall(fetchMock)).toEqual({ account_number: ACCOUNT, code: 'MMJKE7', source: 'redirect' })
  })

  it('the invite is stripped from the URL after read', async () => {
    const fetchMock = routedFetch()
    await freshStart(fetchMock, '/account?invite=MMJKE7')
    expect(win.location.search).toBe('')
  })

  it('no invite param → the bind never fires', async () => {
    const fetchMock = routedFetch()
    await freshStart(fetchMock)
    ;(node('account-number') as HTMLInputElement).value = ACCOUNT
    submitLookup()
    await vi.waitFor(() => {
      expect(node('credit-days')).toBeTruthy()
    })
    expect(callsOf(fetchMock).some(([u]) => String(u) === `${BASE}/referral/bind`)).toBe(false)
  })

  it('409 self vs already-linked each land their own copy; 404 says unrecognized', async () => {
    const cases: Array<[number, Record<string, unknown> | null, string]> = [
      [409, { ok: false, error: 'self_referral' }, 'belongs to this account already'],
      [409, { ok: false }, 'already linked to an invite'],
      [404, { ok: false }, 'not recognized'],
    ]
    for (const [status, body, expected] of cases) {
      const fetchMock = routedFetch(status, body)
      await freshStart(fetchMock, '/account?invite=MMJKE7')
      ;(node('account-number') as HTMLInputElement).value = ACCOUNT
      submitLookup()
      await vi.waitFor(() => {
        expect(node('error').textContent).toContain(expected)
      })
        }
  })
})

describe('account page — the pending-order CTA (2027-01-01 §4)', () => {
  it('renders the CTA from GET /accounts pending_order and the button starts a FRESH checkout', async () => {
    const fetchMock = happyFetch({
      account: () =>
        jsonResponse(200, {
          ok: true,
          ...ACCOUNT_DATA,
          pending_order: { plan_id: 'rootz_pro', created_at: '2026-12-31T10:00:00Z' },
        }),
      'billing/paypal/checkout': () =>
        jsonResponse(200, {
          ok: true,
          order_id: 'ORD-1',
          approve_url: 'https://www.paypal.com/checkoutnow?token=ORD-1',
        }),
    })
    await freshStart(fetchMock)
    typeAccount(ACCOUNT_SPACED)
    submitLookup()
    await vi.waitFor(() => {
      expect((node('pending-cta') as HTMLElement).hidden).toBe(false)
    })
    expect(node('pending-cta-text').textContent).toBe('Your Rootz PRO order is still waiting — finish it here.')
    ;(node('pending-cta-btn') as HTMLButtonElement).click()
    await vi.waitFor(() => {
      const call = callsOf(fetchMock).find(
        ([u, i]) => String(u) === `${BASE}/billing/paypal/checkout` && i?.method === 'POST',
      )
      expect(call).toBeDefined()
      expect(bodyOf(call?.[1])).toEqual({ account_number: ACCOUNT, plan: 'rootz_pro' })
    })
  })

  it('hides the CTA when pending_order is null', async () => {
    const fetchMock = happyFetch({
      account: () => jsonResponse(200, { ok: true, ...ACCOUNT_DATA, pending_order: null }),
    })
    await freshStart(fetchMock)
    typeAccount(ACCOUNT_SPACED)
    submitLookup()
    await vi.waitFor(() => {
      expect(node('credit-days').textContent).toBe('Rootz Pro 365')
    })
    expect((node('pending-cta') as HTMLElement).hidden).toBe(true)
  })
})
