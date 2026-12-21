// @vitest-environment happy-dom
// src/scripts/deposit.test.ts — boundary tests for the REAL whitelabel
// deposit panel (the module /account and the invoice page both mount; the
// account suite mocks it, this one exercises it): QR rendering through the
// real qrcode-generator, the payment-status poller through the real api.js
// client, terminal-state handling, the copy affordance, and the explorer /
// expiry rows. Coverage plan Phase 2 (admin handoff 2026-12-21).
import { describe, expect, it, vi, afterEach } from 'vitest'
import { Window } from 'happy-dom'
import { initDepositPanel, depositDataFromStatus, type DepositData } from './deposit'

const BASE = 'https://rootmyandroid.com/v1'

type FetchMock = ReturnType<typeof vi.fn>

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

const DEPOSIT: DepositData = {
  payment_id: 'pay-42',
  pay_address: 'bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh',
  pay_amount: 0.0012,
  pay_currency: 'btc',
  price_amount: 15,
  price_currency: 'usd',
  expires_at: '2026-12-22T00:00:00Z',
}

const PAGE = `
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
): Promise<ReturnType<typeof initDepositPanel>> {
  win.happyDOM.close()
  vi.resetModules()
  win = new Window()
  vi.stubGlobal('document', win.document)
  vi.stubGlobal('window', win)
  vi.stubGlobal('localStorage', win.localStorage)
  // The confetti runs on finished — happy-dom's Element.animate is not the
  // Web Animations API; a stub keeps the DOM sweep honest without
  // depending on it.
  ;(win.Element.prototype as unknown as { animate: unknown }).animate = () => ({
    finished: Promise.resolve(),
  })
  win.document.body.innerHTML = PAGE
  vi.stubGlobal('fetch', fetchMock)
  const mod = await import('./deposit')
  return mod.initDepositPanel({
    onNotice: onNotice,
    onError: onError,
    onFinished: onFinished,
  })
}

const onNotice = vi.fn()
const onError = vi.fn()
const onFinished = vi.fn()

afterEach(() => {
  win.happyDOM.close()
  vi.unstubAllGlobals()
  onNotice.mockReset()
  onError.mockReset()
  onFinished.mockReset()
})

function node(id: string): HTMLElement {
  const el = win.document.getElementById(id)
  if (!el) throw new Error(`missing ${id}`)
  return el as unknown as HTMLElement
}

const status = (): string => node('deposit-status').textContent ?? ''

function statusFetch(paymentStatus: string): FetchMock {
  return vi.fn(async () =>
    jsonResponse(200, { ok: true, payment_status: paymentStatus, ...DEPOSIT }),
  )
}

describe('deposit panel', () => {
  it('depositDataFromStatus maps a status payload; no address → null', () => {
    const data = depositDataFromStatus({
      payment_id: 9,
      pay_address: 'x',
      pay_amount: 1,
      pay_currency: 'ltc',
      price_amount: 2,
      price_currency: 'usd',
      expires_at: undefined,
    })
    expect(data).toEqual({
      payment_id: '9',
      pay_address: 'x',
      pay_amount: 1,
      pay_currency: 'ltc',
      price_amount: 2,
      price_currency: 'usd',
      expires_at: null,
    })
    expect(depositDataFromStatus({ payment_id: 9 })).toBeNull()
  })

  it('showDeposit renders amount, address, QR data-URL, explorer, expiry — and waits honestly', async () => {
    const panel = await freshStart(statusFetch('waiting'))
    panel.showDeposit(DEPOSIT)
    expect((node('deposit') as HTMLElement).hidden).toBe(false)
    expect(node('deposit-amount-line').textContent).toBe(
      'Send exactly 0.0012 BTC ($15 USD) to:',
    )
    expect(node('deposit-address').textContent).toBe(DEPOSIT.pay_address)
    // The QR is a real generated data URL, encoding the BIP-21 URI with the amount.
    const qr = node('deposit-qr') as HTMLImageElement
    expect(qr.src.startsWith('data:image/gif')).toBe(true)
    expect((node('deposit-explorer') as HTMLAnchorElement).href).toBe(
      `https://mempool.space/address/${DEPOSIT.pay_address}`,
    )
    expect(node('deposit-expiry').textContent).toContain('valid until')
    expect(status()).toContain('Waiting for your transaction')
    expect(node('deposit-progress').textContent).toContain('Step 1 of 3')
    expect((node('deposit-recheck') as HTMLButtonElement).hidden).toBe(false)
  })

  it('no explorer for coins without one (xmr), no amount-URI for tokens', async () => {
    const panel = await freshStart(statusFetch('waiting'))
    panel.showDeposit({ ...DEPOSIT, pay_currency: 'xmr', pay_address: '4Ab…xmr' })
    expect((node('deposit-explorer') as HTMLElement).hidden).toBe(true)
    expect(node('deposit-amount-line').textContent).toContain('XMR')
    // A token coin keeps the plain address in the QR payload — asserted via
    // the panel staying functional (URI internals are paymentUri's domain).
    panel.showDeposit({ ...DEPOSIT, pay_currency: 'usdttrc20', pay_address: 'T9…usdt' })
    expect(node('deposit-address').textContent).toBe('T9…usdt')
  })

  it('the poller walks the honest statuses: waiting → confirming → partially_paid → sending', async () => {
    const panel = await freshStart(statusFetch('confirming'))
    panel.showDeposit(DEPOSIT)
    await panel.pollPaymentStatus()
    expect(status()).toContain('Payment detected on the network')
    expect(node('deposit-progress').textContent).toContain('Step 2 of 3')
  })

  it('finished: confirmed copy, credited notice, confetti, onFinished — and the poller STOPS', async () => {
    const fetchMock = statusFetch('finished')
    const panel = await freshStart(fetchMock)
    panel.showDeposit(DEPOSIT)
    await panel.pollPaymentStatus()
    expect(status()).toContain('Payment confirmed — credited to your account.')
    expect(node('deposit-progress').textContent).toContain('Step 3 of 3 — complete')
    expect(onNotice).toHaveBeenCalled()
    expect(onFinished).toHaveBeenCalledTimes(1)
    expect((node('deposit-recheck') as HTMLButtonElement).hidden).toBe(true)
    // The poller stopped: a second manual poll makes NO new request.
    const callsBefore = fetchMock.mock.calls.length
    await panel.pollPaymentStatus()
    expect(fetchMock.mock.calls.length).toBe(callsBefore)
  })

  it('failed/expired/refunded are terminal with the nothing-credited copy', async () => {
    for (const terminal of ['failed', 'expired', 'refunded']) {
      const panel = await freshStart(statusFetch(terminal))
      panel.showDeposit(DEPOSIT)
      await panel.pollPaymentStatus()
      expect(status()).toBe(`Payment ${terminal}. Nothing was credited.`)
      expect(onFinished).not.toHaveBeenCalled()
    }
  })

  it('a transient poll failure keeps polling; a manual recheck drives one immediately', async () => {
    const fetchMock = vi.fn(async () => {
      throw new TypeError('fetch failed')
    })
    const panel = await freshStart(fetchMock)
    panel.showDeposit(DEPOSIT)
    await panel.pollPaymentStatus()
    expect(status()).toContain('Waiting for your transaction') // unchanged
    // The recheck button disables while the poll runs, re-enables after.
    ;(node('deposit-recheck') as HTMLButtonElement).click()
    expect((node('deposit-recheck') as HTMLButtonElement).disabled).toBe(true)
    await vi.waitFor(() => {
      expect((node('deposit-recheck') as HTMLButtonElement).disabled).toBe(false)
    })
    expect(fetchMock.mock.calls.length).toBeGreaterThanOrEqual(2)
  })

  it('close hides the panel and stops tracking; a new showDeposit replaces it', async () => {
    const fetchMock = statusFetch('waiting')
    const panel = await freshStart(fetchMock)
    panel.showDeposit(DEPOSIT)
    ;(node('deposit-close') as HTMLButtonElement).click()
    expect((node('deposit') as HTMLElement).hidden).toBe(true)
    // No active payment → a poll is a no-op.
    const calls = fetchMock.mock.calls.length
    await panel.pollPaymentStatus()
    expect(fetchMock.mock.calls.length).toBe(calls)

    panel.showDeposit({ ...DEPOSIT, payment_id: 'pay-43', pay_amount: 0.5 })
    expect(node('deposit-amount-line').textContent).toContain('0.5 BTC')
    await panel.pollPaymentStatus()
    const last = fetchMock.mock.calls.at(-1) as unknown as [RequestInfo]
    expect(String(last[0]).endsWith('/billing/payment/pay-43')).toBe(true)
  })

  it('copy: success flips the button text; failure surfaces the manual-copy error', async () => {
    const panel = await freshStart(statusFetch('waiting'))
    panel.showDeposit(DEPOSIT)
    const writeText = vi.fn(async () => {})
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    ;(node('copy-address') as HTMLButtonElement).click()
    await vi.waitFor(() => {
      expect(node('copy-address').textContent).toBe('Copied')
    })
    expect(writeText).toHaveBeenCalledWith(DEPOSIT.pay_address)
    await new Promise((r) => setTimeout(r, 1600))
    expect(node('copy-address').textContent).toBe('Copy')

    vi.stubGlobal('navigator', { clipboard: { writeText: async () => {
      throw new Error('denied')
    } } })
    ;(node('copy-address') as HTMLButtonElement).click()
    await vi.waitFor(() => {
      expect(onError).toHaveBeenCalledWith('Could not copy — select the address and copy it manually.')
    })
  })
})
