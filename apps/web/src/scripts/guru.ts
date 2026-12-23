// src/scripts/guru.ts — /guru purchase flow (framework-free). Reads the
// signed-in account number from localStorage (r.67 — this page never
// collects one) and posts the OPEN TOP-UP amount (owner ruling
// 2026-12-21: NO packs — any amount, minimum 1.00 GURU / $1.00) to the
// CRYPTO-ONLY whitelabel rail (owner ruling 2026-12-19):
// /v1/billing/guru/payment → the shared DepositPanel renders the address +
// QR (src/scripts/deposit.ts), polled to 'finished'. The hosted NOWPayments
// invoice page is never surfaced (white-label ruling; NOWPayments is
// crypto-only — no card rail exists on NOWPayments, cards are PayPal-only
// on /account).
// WIRE: the amount travels as integer µGURU typed String (the ledger's only
// representation — never a float; 1 µGURU = 1,000 nUSD, so $1.00 = 1,000,000
// µGURU = 100 cents × 10,000). Contract ask to the api lane:
// docs/HANDOFF-2026-12-21-REPLY-guru-topup-wire.md — POST /v1/billing/guru/
// payment accepts { account_number, amount, pay_currency } where amount is
// a µGURU integer string with a server-enforced minimum of 1000000 (1.00
// GURU). Until the api lane ships the amount-parameterized surface, this
// page fails HONESTLY (the route answers invalid_pack/400 and the notice
// copy shows) — the plan-crypto-entry precedent.
// Graceful degradation: a 502/503 from the rail renders the notice copy —
// the page never pretends a rail is down when it is up, or up when it is
// down. Runtime error strings come from the data-err-* attributes on
// non-English locales (Pay.astro pattern); English fallbacks live here.
import { createGuruPayment } from '../lib/api.js'
import { amountMicroGuru } from '../lib/micro-usd'
import { initDepositPanel, type DepositData } from './deposit'
import { showModal } from './modal'

function $<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id)
  if (!el) throw new Error(`missing element #${id}`)
  return el as T
}

const signedOut = $<HTMLDivElement>('signed-out')
const purchase = $<HTMLDivElement>('purchase')
const errorBox = $<HTMLDivElement>('error')
const amountInput = $<HTMLInputElement>('amount-input')
const coinInput = $<HTMLInputElement>('coin-input')
const buyBtn = $<HTMLButtonElement>('buy')

// The deposit panel + its status poller; only one payment tracked at a time.
const panel = initDepositPanel({
  onFinished: () => {
    showNotice('Payment confirmed — your GURU balance has been credited.')
  },
})

function errText(key: string, fallback: string): string {
  return errorBox.dataset[key] || fallback
}

function showError(msg: string): void {
  errorBox.textContent = msg
  errorBox.hidden = false
  // Owner report 2026-12-23 ("nothing happens when I click Continue"):
  // bring the feedback to the visitor — the box lives right under the
  // button now; this covers the last pixel of scroll distance.
  errorBox.scrollIntoView?.({ block: 'nearest' })
  // Owner order 2026-12-23: errors are TOO SUBTLE — anything that must
  // STOP the user takes the FULL-FOCUS overlay. The inline box stays as
  // the record of state; the modal is the attention layer.
  showModal({ body: msg })
}

function showNotice(msg: string): void {
  const notice = $('notice')
  notice.textContent = msg
  notice.hidden = false
  errorBox.hidden = true
  // The confirmed-payment moment is a MUST-SEE (the buyer's receipt).
  showModal({ tone: 'ok', body: msg })
}

// The open-top-up amount (owner ruling 2026-12-21) parses through the
// pure, fixture-pinned converter in lib/micro-usd.ts (amountMicroGuru):
// USD decimal → integer cents → integer µGURU string, minimum 1.00 GURU
// ($1.00); '' = invalid or below the minimum and the purchase is refused.

// r.67: the account number is the /account page's sign-in state, persisted
// in localStorage — this page only reads it.
function storedAccountNumber(): string | undefined {
  const raw = localStorage.getItem('rma.guardian.account') ?? ''
  return /^\d{16}$/.test(raw) ? raw : undefined
}

buyBtn.addEventListener('click', () => {
  void buy()
})

async function buy(): Promise<void> {
  const accountNumber = storedAccountNumber()
  if (!accountNumber) {
    showError(errText('errNoAccount', 'No account number found on this device. Sign in on the account page first.'))
    return
  }
  const amount = amountMicroGuru(amountInput.value)
  if (!amount) {
    showError(errText('errAmount', 'Enter a top-up amount of at least $1.00 (e.g. 2.50).'))
    return
  }
  buyBtn.disabled = true
  buyBtn.textContent = buyBtn.dataset['busyLabel'] || 'Working…'
  errorBox.hidden = true
  try {
    const payCurrency = coinInput.value.trim().toLowerCase()
    if (!/^[a-z0-9]{2,20}$/.test(payCurrency)) {
      showError(errText('errCoin', 'Enter the coin you will send, e.g. ltc.'))
      return
    }
    const res = await createGuruPayment({ accountNumber, amount, payCurrency })
    const data = res.data
    if (res.ok && data?.payment_id && data?.pay_address) {
      window.rmaEvent?.('guru_checkout', { amount, rail: 'crypto' })
      panel.showDeposit({
        payment_id: String(data.payment_id),
        pay_address: String(data.pay_address),
        pay_amount: Number(data.pay_amount),
        pay_currency: String(data.pay_currency),
        price_amount: Number(data.price_amount),
        price_currency: String(data.price_currency),
        expires_at: data.expires_at ? String(data.expires_at) : null,
      } satisfies DepositData)
      return
    }
    showError(
      errText(
        'errPayment',
        'Could not create the deposit request. Check the coin ticker and try again in a moment.',
      ),
    )
  } catch {
    showError(errText('errNetwork', 'Network error. Is the API reachable?'))
  } finally {
    buyBtn.disabled = false
    buyBtn.textContent = buyBtn.dataset['idleLabel'] || 'Continue'
  }
}

// Signed-out visitors see the /account CTA instead of the purchase UI.
const accountNumber = storedAccountNumber()

/* Pre-selected crypto option (owner order 2026-12-23): the common-coin
   chips from the /account rail, with Litecoin pre-picked server-side
   (the input ships value="ltc" + the ltc chip carries btn-primary).
   Chips here SELECT — unlike /account they never auto-run a checkout,
   because the open amount must be typed first; the input stays the
   search for every other coin. The visible selection moves with the
   pick (btn-primary + aria-pressed). */
const coinChips = Array.from(
  document.querySelectorAll<HTMLButtonElement>('#coin-chips [data-coin]'),
)

function selectCoin(ticker: string): void {
  coinInput.value = ticker
  for (const chip of coinChips) {
    const on = chip.dataset.coin === ticker
    chip.classList.toggle('btn-primary', on)
    chip.setAttribute('aria-pressed', on ? 'true' : 'false')
  }
  panel.closeDeposit()
}

coinChips.forEach((chip) => {
  chip.addEventListener('click', () => {
    const ticker = chip.dataset.coin ?? ''
    if (!/^[a-z0-9]{2,20}$/.test(ticker)) return
    window.rmaEvent?.('crypto_coin_chip', { coin: ticker })
    selectCoin(ticker)
  })
})

/* The deposit panel clears the moment the coin CHANGES (the /account
   rule, owner order 2026-12-20): a stale address/amount must never
   survive a new pick. */
coinInput.addEventListener('input', () => {
  panel.closeDeposit()
})

if (accountNumber) {
  purchase.hidden = false
} else {
  signedOut.hidden = false
}
