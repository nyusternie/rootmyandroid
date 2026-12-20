// src/scripts/checkout.ts — PayPal plan checkout on /account (r.19: this
// page is THE single payment-processing page). Wires the live api rails
// (rootmyandroid-api §4.2, 2026-12-15):
//   GET  /billing/paypal/config          → public client id + currency
//   POST /billing/paypal/checkout        → order create (amount server-side)
//   POST /billing/paypal/order/<id>/capture → capture on approval
// Plan-time only — GURU is never sold on this rail (ruling 2026-12-15 #1;
// GURU credits live on /guru). The PayPal JS SDK v6 flow (per the verified
// handoff): createInstance(clientId) → findEligibleMethods → render the
// <paypal-button> web component → createPayPalOneTimePaymentSession →
// session.start({ presentationMode: 'auto' }, createOrder) — and v6's key
// contract: createOrder must resolve { orderId: <our order_id> }.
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
  try {
    const methods = await instance.findEligibleMethods({ currencyCode: currency })
    if (!methods.isEligible('paypal')) {
      show(msg('msgPayUnavailable', 'Card checkout is unavailable on this account right now.'), true)
      return
    }
  } catch {
    // eligibility probing is an optimization, not a gate — the button
    // itself reports ineligibility through onError at click time.
  }

  let lastOrderId: string | null = null

  let session: PaypalSession
  try {
    session = await instance.createPayPalOneTimePaymentSession({
    onApprove: () => {
      void (async () => {
        const orderId = lastOrderId
        if (!orderId) {
          show(msg('msgCapture', 'Payment approved but the capture failed — your account is credited automatically by the payment processor; nothing to retry.'), true)
          return
        }
        try {
          const res = await capturePaypalOrder(orderId)
          if (res.ok) {
            window.rmaEvent?.('checkout_paid', { rail: 'paypal', order: orderId })
            show(msg('msgCaptured', 'Payment confirmed — plan time added to your account.'))
            // Refresh the visible plan time from the account record.
            const acct = accountNumber()
            if (acct) {
              const acctRes = await getAccount(acct)
              if (acctRes.ok) {
                creditDays.textContent = formatPlanDays(acctRes.data)
                guruBalance.textContent = formatMicroUsd(
                  typeof acctRes.data.guru_balance === 'string' ? acctRes.data.guru_balance : '0',
                )
                balance.hidden = false
              }
            }
          } else {
            show(msg('msgCapture', 'Payment approved but the capture failed — your account is credited automatically by the payment processor; nothing to retry.'), true)
          }
        } catch {
          show(msg('msgCapture', 'Payment approved but the capture failed — your account is credited automatically by the payment processor; nothing to retry.'), true)
        }
      })()
    },
    onCancel: () => {
      window.rmaEvent?.('checkout_cancelled', { rail: 'paypal' })
      show(msg('msgCancelledCheckout', 'Checkout cancelled. No charge was made.'), true)
    },
    onError: () => {
      show(msg('msgCheckoutStart', 'Could not start checkout. Please try again in a moment.'), true)
    },
    })
  } catch {
    show(msg('msgSdkLoad', 'The card checkout could not load. Please try again in a moment.'), true)
    return
  }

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
      show(msg('msgCheckoutStart', 'Could not start checkout. Please try again in a moment.'), true)
      return
    }
    void session.start({ presentationMode: 'auto' }, async () => {
      const res = await createPaypalCheckout({ accountNumber: acct, plan })
      if (!res.ok || !res.data?.order_id) {
        const detail = res.data?.error ?? ''
        if (detail === 'paypal_not_configured') {
          show(msg('msgPayUnavailable', 'Card checkout is unavailable on this account right now.'), true)
        } else {
          show(msg('msgCheckoutStart', 'Could not start checkout. Please try again in a moment.'), true)
        }
        throw new Error(String(detail || 'checkout_failed'))
      }
      lastOrderId = String(res.data.order_id)
      return { orderId: lastOrderId }
    })
  })
}

void boot()
