// src/scripts/checkout.ts — PayPal plan checkout on /account (r.19: this
// page is THE single payment-processing page). Wires the live api rails
// (rootmyandroid-api §4.2, 2026-12-15):
//   GET  /billing/paypal/config          → public client id + currency
//   POST /billing/paypal/checkout        → order create (amount server-side)
//   POST /billing/paypal/order/<id>/capture → capture on approval
// Plan-time only — GURU is never sold on this rail (ruling 2026-12-15 #1;
// GURU credits live on /guru). The PayPal JS SDK v6 flow (per the verified
// handoff): createInstance(clientId) → render the <paypal-button> web
// component. REDIRECT FLOW (owner report 2026-12-20: the v6 popup opens
// and CLOSES INSTANTLY in third-party-cookie-blocked browsers — Chrome's
// modern default; the owner runs NO ad-blocker, and the same popup was
// verified working at the 12-19 launch): the click opens NO popup session
// — it creates the order and navigates the TOP-LEVEL page to PayPal's
// approve_url (first-party there, immune to the popup-session block). The
// api wires returnUrl/cancelUrl on every order (?paid=1 / ?cancelled=1,
// PayPal appends token=<order_id>) and the /account return handler
// captures on the token.
// 2026-12-20: PayPal's moving v6 beta renamed createInstance's key
// client-id → clientId overnight (SdkInitError: "must provide either
// clientToken or clientId"; the current core bundle carries clientId ×36,
// client-id ×0 — the kebab form that worked at the 12-19 live verification
// is dead). The session await now carries the same failure banner as every
// other boot stage — it was the one bare await; if the beta moves the
// session call too, the page says so instead of dying silently.
// Amounts NEVER pass through the browser — the api creates the order for
// the exact catalog amount and captures server-side (idempotent).
// Runtime strings come from the data-msg-* attributes on non-English
// locales (Account.astro pattern); English fallbacks live here.
import {
  capturePaypalOrder,
  createPaypalCheckout,
  formatPlanDays,
  getAccount,
  getPaypalConfig,
} from '../lib/api.js'
import { formatMicroUsd } from '../lib/micro-usd'
import { showModal } from './modal'

function $<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id)
  if (!el) throw new Error(`missing element #${id}`)
  return el as T
}

const mount = $<HTMLDivElement>('paypal-mount')
const statusLine = $<HTMLParagraphElement>('checkout-msg')
const numberInput = $<HTMLInputElement>('account-number')
const creditDays = $<HTMLElement>('credit-days')
const guruBalance = $<HTMLElement>('guru-balance')
const balance = $<HTMLElement>('balance')

const LS_ACCOUNT = 'rma.guardian.account'

function msg(key: string, fallback: string): string {
  return (statusLine.dataset as Record<string, string | undefined>)[key] ?? fallback
}

function show(msgText: string, warn = false): void {
  statusLine.textContent = msgText
  statusLine.hidden = !msgText
  statusLine.className = warn ? 'notice notice-warn' : 'notice notice-ok'
  // Owner order 2026-12-23 (the attention-modal standard) + 2026-12-25
  // (the no-preselected-plan ruling): warnings get the FULL-FOCUS
  // overlay — the inline line stays as the record; parity with
  // plan-rails.ts's show().
  if (msgText && warn) showModal({ tone: 'warn', body: msgText })
}

function selectedPlan(): string {
  const el = document.querySelector<HTMLInputElement>('input[name="plan"]:checked')
  return el?.value ?? ''
}

function accountNumber(): string {
  const typed = numberInput.value.trim()
  if (/^\d{16}$/.test(typed)) return typed
  try {
    const stored = localStorage.getItem(LS_ACCOUNT) ?? ''
    return /^\d{16}$/.test(stored) ? stored : ''
  } catch {
    return ''
  }
}

// ---- PayPal JS SDK v6 ambient surface (loaded lazily) --------------------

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

// ---- Flow -----------------------------------------------------------------

async function boot(): Promise<void> {
  let config: { client_id?: string; currency?: string }
  try {
    const res = await getPaypalConfig()
    if (!res.ok || !res.data?.client_id) {
      show(msg('msgPayUnavailable', 'Card checkout is unavailable on this account right now.'), true)
      return
    }
    config = res.data as { client_id?: string; currency?: string }
  } catch {
    show(msg('msgSdkLoad', 'The card checkout could not load. Please try again in a moment.'), true)
    return
  }
  try {
    await loadSdkScript()
  } catch {
    show(msg('msgSdkLoad', 'The card checkout could not load. Please try again in a moment.'), true)
    return
  }
  if (!window.paypal) {
    show(msg('msgSdkLoad', 'The card checkout could not load. Please try again in a moment.'), true)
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
    show(msg('msgSdkLoad', 'The card checkout could not load. Please try again in a moment.'), true)
    return
  }

  const currency = config.currency || 'USD'
  let lastOrderId: string | null = null


  const button = document.createElement('paypal-button')
  button.style.display = 'block'
  button.style.maxWidth = '24rem'
  mount.appendChild(button)
  window.rmaEvent?.('paypal_button_render', { currency })

  button.addEventListener('click', () => {
    window.rmaEvent?.('paypal_button_click', { currency })
    const acct = accountNumber()
    const plan = selectedPlan()
    if (!acct) {
      show(msg('msgNoAccountCheckout', 'Enter your account number above first — then pick a plan.'), true)
      return
    }
    if (!plan) {
      // NO PRE-SELECTED PLAN (owner order 2026-12-25): nothing is checked
      // by default — continuing without a pick fires the FULL-SCREEN
      // attention modal with clear guidance (the modal standard).
      show(msg('err-no-plan', 'Pick a plan first — tap one of the plan cards above (the ✓ marks your choice), then pay with PayPal or a card.'), true)
      return
    }
    // Top-level redirect (see header): create the order, then navigate.
    // No popup session — popups die instantly where the browser blocks
    // third-party cookie sessions (the owner's live report).
    void (async () => {
      show(msg('msgCheckoutWorking', 'Opening PayPal…'), true)
      const res = await createPaypalCheckout({ accountNumber: acct, plan })
      if (!res.ok || !res.data?.order_id || !res.data?.approve_url) {
        const detail = res.data?.error ?? ''
        if (detail === 'paypal_not_configured') {
          show(msg('msgPayUnavailable', 'Card checkout is unavailable on this account right now.'), true)
        } else {
          show(msg('msgCheckoutStart', 'Could not start checkout. Please try again in a moment.'), true)
        }
        return
      }
      lastOrderId = String(res.data.order_id)
      window.rmaEvent?.('paypal_order_created', { plan, order: lastOrderId })
      location.href = String(res.data.approve_url)
    })()
  })
}

void boot()
