// src/scripts/plan-rails.ts — the product-page upgrade-rails driver
// (owner order 2026-12-22 #5): /rootz and /guardian-angel carry the SAME
// rails as /account via the shared UpgradeRails.astro component — this
// module drives them there. Flows are the ones proven live on /account:
//   PayPal:  GET /billing/paypal/config → JS SDK v6 createInstance →
//            the top-level REDIRECT flow (create the order, navigate to
//            approve_url — no popup session; popups die instantly in
//            third-party-cookie-blocked browsers, the owner's live
//            2026-12-20 report).
//   Crypto:  the plan-time whitelabel rail — selected plan + coin →
//            POST /v1/billing/crypto/checkout → the shared DepositPanel
//            (address + QR + poll to 'finished'). NOWPayments is
//            crypto-only forever (r.72) — no card language anywhere.
// ACCOUNT-ENTRY RULING (owner, 2026-12-22): /account is the ONLY
// account-number input sitewide — this driver reads the account from
// the store (rma.guardian.account, written only by /account) and
// DISPLAYS it in the readonly/disabled field; there is no typed-input
// path here. No stored account → the honest sign-in line + the honest
// click-time message; the store is re-read per click, so an account
// created in another tab works on the next attempt without a reload.
// The ?paid/?cancelled return handler stays on /account: the api wires
// return_url there server-side, so a buyer who starts here is captured
// and confirmed on /account.
// Runtime strings ride the data-msg-* attributes on non-English
// locales (the component renders them); English fallbacks live here.
import {
  createPaypalCheckout,
  createPlanCryptoCheckout,
  getPaypalConfig,
} from '../lib/api.js'
import { initDepositPanel, type DepositData } from './deposit'
import { showModal } from './modal'

function $<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id)
  if (!el) throw new Error(`missing element #${id}`)
  return el as T
}

const accountEl = $<HTMLInputElement>('rails-account')
const noAccountEl = $<HTMLElement>('rails-no-account')
const mount = $<HTMLDivElement>('paypal-mount')
const statusLine = $<HTMLParagraphElement>('checkout-msg')
const cryptoBtn = $<HTMLButtonElement>('plan-crypto-btn')
const coinInput = $<HTMLInputElement>('plan-coin-input')
const cryptoMsg = $<HTMLParagraphElement>('crypto-msg')

// The locale-neutral message pattern (rule 4): query the component's
// data-msg-* attributes; English fallbacks live here.
function msg(key: string, fallback: string): string {
  const val = document.querySelector(`[data-msg-${key}]`)?.getAttribute(`data-msg-${key}`)
  return val && val !== '' ? val : fallback
}

function show(line: HTMLParagraphElement, text: string, warn = false): void {
  line.textContent = text
  line.hidden = !text
  line.className = warn ? 'small notice notice-warn' : 'small notice notice-ok'
  // Owner order 2026-12-23: warnings get the FULL-FOCUS overlay — the
  // inline line stays as the record; the modal is the attention layer.
  // The credited-confirmation lands on the non-warn path as tone 'ok'.
  if (text) showModal({ tone: warn ? 'warn' : 'ok', body: text })
}

// ---- The stored account (account-entry ruling: store-only here) ------

const ACCOUNT_KEY = 'rma.guardian.account'

function storedAccount(): string {
  try {
    const raw = localStorage.getItem(ACCOUNT_KEY) ?? ''
    const digits = raw.replace(/\D/g, '')
    return /^\d{16}$/.test(digits) ? digits : ''
  } catch {
    return ''
  }
}

function spaced(digits: string): string {
  return digits.replace(/(.{4})(?=.)/g, '$1 ')
}

// Display once at boot: the readonly field shows the stored account in
// the 4-4-4-4 form, or the honest sign-in line renders instead.
{
  const stored = storedAccount()
  if (stored !== '') {
    accountEl.value = spaced(stored)
  } else {
    noAccountEl.hidden = false
  }
}

function accountOrHonestError(): string | null {
  const acct = storedAccount()
  if (acct === '') {
    show(statusLine, msg('err-no-account', 'You need an account first — create or sign in on the account page, then pick a plan.'), true)
    return null
  }
  return acct
}

function selectedPlan(): string {
  const el = document.querySelector<HTMLInputElement>('input[name="plan"]:checked')
  return el?.value ?? ''
}

// ---- PayPal JS SDK v6 ambient surface (loaded lazily) ----------------

interface PaypalSession {
  start: (opts: { presentationMode: string }, createOrder: () => Promise<{ orderId: string }>) => Promise<void>
}

interface PaypalInstance {
  findEligibleMethods: (q: { currencyCode: string }) => Promise<{ isEligible: (method: string) => boolean }>
  createPayPalOneTimePaymentSession: (cbs: {
    onApprove: (data: unknown) => void
    onCancel: () => void
    onError: (err: unknown) => void
  }) => Promise<PaypalSession>
}

interface PaypalSdk {
  createInstance: (o: {
    'client-id'?: string
    clientId?: string
    components?: string[]
    pageType?: string
  }) => Promise<PaypalInstance>
}

declare global {
  interface Window {
    paypal?: PaypalSdk
  }
}

function loadSdkScript(): Promise<void> {
  return new Promise((resolve, reject) => {
    if (window.paypal) {
      resolve()
      return
    }
    const s = document.createElement('script')
    s.src = 'https://www.paypal.com/web-sdk/v6/core'
    s.async = true
    s.onload = () => resolve()
    s.onerror = () => reject(new Error('sdk_load_failed'))
    document.head.appendChild(s)
  })
}

// ---- PayPal boot (same cascade + wire as /account's checkout.ts) ------

async function bootPaypal(): Promise<void> {
  let config: { client_id?: string; currency?: string }
  try {
    const res = await getPaypalConfig()
    if (!res.ok || !res.data?.client_id) {
      show(statusLine, msg('msg-pay-unavailable', 'Card checkout is unavailable on this account right now.'), true)
      return
    }
    config = res.data as { client_id?: string; currency?: string }
  } catch {
    show(statusLine, msg('msg-sdk-load', 'The card checkout could not load. Please try again in a moment.'), true)
    return
  }
  try {
    await loadSdkScript()
  } catch {
    show(statusLine, msg('msg-sdk-load', 'The card checkout could not load. Please try again in a moment.'), true)
    return
  }
  if (!window.paypal) {
    show(statusLine, msg('msg-sdk-load', 'The card checkout could not load. Please try again in a moment.'), true)
    return
  }

  let instance: PaypalInstance
  try {
    instance = await window.paypal.createInstance({
      clientId: config.client_id,
      components: ['paypal-payments'],
      pageType: 'checkout',
    })
  } catch {
    show(statusLine, msg('msg-sdk-load', 'The card checkout could not load. Please try again in a moment.'), true)
    return
  }
  void instance

  const currency = config.currency || 'USD'

  const button = document.createElement('paypal-button')
  button.style.display = 'block'
  button.style.maxWidth = '24rem'
  mount.appendChild(button)
  window.rmaEvent?.('paypal_button_render', { currency })

  button.addEventListener('click', () => {
    window.rmaEvent?.('paypal_button_click', { currency })
    const acct = accountOrHonestError()
    if (acct === null) return
    const plan = selectedPlan()
    if (!plan) {
      // NO PRE-SELECTED PLAN (owner order 2026-12-25): nothing is checked
      // by default — continuing without a pick fires the FULL-SCREEN
      // attention modal with clear guidance (the modal standard).
      show(statusLine, msg('err-no-plan', 'Pick a plan first — tap one of the plan cards above (the ✓ marks your choice), then pay with PayPal or a card.'), true)
      return
    }
    // Top-level redirect (see header): create the order, then navigate.
    void (async () => {
      show(statusLine, msg('msg-checkout-working', 'Opening PayPal…'), true)
      const res = await createPaypalCheckout({ accountNumber: acct, plan })
      if (!res.ok || !res.data?.order_id || !res.data?.approve_url) {
        const detail = res.data?.error ?? ''
        if (detail === 'paypal_not_configured') {
          show(statusLine, msg('msg-pay-unavailable', 'Card checkout is unavailable on this account right now.'), true)
        } else {
          show(statusLine, msg('msg-checkout-start', 'Could not start checkout. Please try again in a moment.'), true)
        }
        return
      }
      window.rmaEvent?.('paypal_order_created', { plan, order: String(res.data.order_id) })
      location.href = String(res.data.approve_url)
    })()
  })
}

void bootPaypal()

// ---- The plan-time whitelabel crypto rail (same wire as account.ts) --

const depositPanel = initDepositPanel({
  onFinished: () => {
    show(cryptoMsg, msg('msg-crypto-credited', 'Payment received — plan time has been added to your account.'))
    window.rmaEvent?.('checkout_paid', { rail: 'crypto' })
  },
})

/* The checkout runner shared by the Pay button and the default-coin
   chips (owner order 2026-12-20: the common coins are one-tap; the
   input stays the search for every other coin). */
async function runCryptoCheckout(payCurrency: string): Promise<void> {
  // Owner order 2026-12-20: the "Complete your payment" section CLEARS
  // when the coin changes — any new checkout starts from a hidden panel
  // (the old address/amount is stale the moment coin or plan changes).
  depositPanel.closeDeposit()
  const account = storedAccount()
  if (account === '') {
    show(cryptoMsg, msg('err-no-account', 'You need an account first — create or sign in on the account page, then pick a plan.'), true)
    return
  }
  const planRadio = document.querySelector<HTMLInputElement>('input[name="plan"]:checked')
  if (!planRadio) {
    // NO PRE-SELECTED PLAN (owner order 2026-12-25): the modal carries
    // the clear guidance (the show() warn path fires showModal).
    show(cryptoMsg, msg('err-crypto-pick-plan', 'Pick a plan first — tap one of the plan cards above (the ✓ marks your choice), then choose a coin below.'), true)
    return
  }
  cryptoBtn.disabled = true
  show(cryptoMsg, msg('err-crypto-working', 'Creating the payment…'), true)
  try {
    const res = await createPlanCryptoCheckout({ accountNumber: account, plan: planRadio.value, payCurrency })
    const data = res.data
    if (res.ok && data?.payment_id && data?.pay_address) {
      window.rmaEvent?.('plan_crypto_checkout', { plan: planRadio.value })
      show(cryptoMsg, '')
      depositPanel.showDeposit({
        payment_id: String(data.payment_id),
        pay_address: String(data.pay_address),
        pay_amount: Number(data.pay_amount),
        pay_currency: String(data.pay_currency),
        price_amount: Number(data.price_amount),
        price_currency: String(data.price_currency),
        expires_at: data.expires_at ? String(data.expires_at) : null,
      } satisfies DepositData)
    } else if (res.status === 400) {
      show(cryptoMsg, msg('err-crypto-invalid', 'Check the plan and the coin ticker — e.g. btc or usdttrc20.'), true)
    } else if (res.status === 503) {
      show(cryptoMsg, msg('err-crypto-down', 'Crypto checkout is unavailable right now. Please try again in a moment.'), true)
    } else {
      // 502 = the rail answered but NOWPayments refused the pair (measured
      // live 2026-12-20 on /account: every coin worked except dash —
      // pair-specific, not a general outage; the copy says so honestly).
      // The api ships a `detail` field carrying NOWPayments' own refusal
      // text — rendered raw when present (server diagnostic, never
      // translated).
      const detail =
        res.data && typeof res.data.detail === 'string' && res.data.detail.trim()
          ? res.data.detail.trim()
          : ''
      show(
        cryptoMsg,
        msg('err-crypto-fail', 'Could not create the payment — that coin may be temporarily unavailable. Try another coin.') +
          (detail ? ` — ${detail}` : ''),
        true,
      )
    }
  } catch {
    show(cryptoMsg, msg('msg-network', 'Network error. Is the API reachable?'), true)
  } finally {
    cryptoBtn.disabled = false
  }
}

/* The deposit panel clears the moment the coin CHANGES: typing in the
   search input retires the shown address (owner order 2026-12-20), and
   so does switching the plan — the amount on the panel was for the old
   plan. */
coinInput.addEventListener('input', () => {
  depositPanel.closeDeposit()
})
document.querySelectorAll<HTMLInputElement>('input[name="plan"]').forEach((radio) => {
  radio.addEventListener('change', () => {
    depositPanel.closeDeposit()
  })
})

cryptoBtn.addEventListener('click', () => {
  const payCurrency = coinInput.value.trim().toLowerCase()
  if (!/^[a-z0-9]{2,20}$/.test(payCurrency)) {
    show(cryptoMsg, msg('err-crypto-coin', 'Enter a coin ticker, e.g. btc or usdttrc20.'), true)
    return
  }
  void runCryptoCheckout(payCurrency)
})

/* Default-coin chips (owner order 2026-12-20): one tap selects the coin
   AND starts the checkout; the search input covers every other coin. */
document.querySelectorAll<HTMLButtonElement>('#coin-chips [data-coin]').forEach((chip) => {
  chip.addEventListener('click', () => {
    const ticker = chip.dataset.coin ?? ''
    if (!/^[a-z0-9]{2,20}$/.test(ticker)) return
    coinInput.value = ticker
    window.rmaEvent?.('crypto_coin_chip', { coin: ticker })
    void runCryptoCheckout(ticker)
  })
})
