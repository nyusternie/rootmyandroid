// src/scripts/guru.ts — /guru purchase flow (framework-free). Reads the
// signed-in account number from localStorage (r.67 — this page never
// collects one), posts the chosen pack to the live GURU rails:
//   card  → /v1/billing/guru/checkout → redirect to the hosted invoice_url
//   crypto → /v1/billing/guru/payment → the shared DepositPanel renders the
//            address + QR (src/scripts/deposit.ts), polled to 'finished'.
// Graceful degradation: 503 billing_not_configured / 502 from the rails
// render the same notice copy — the page never pretends a rail is down
// when it is up, or up when it is down. Runtime error strings come from
// the data-err-* attributes on non-English locales (Pay.astro pattern);
// English fallbacks live here.
import { createGuruCheckout, createGuruPayment } from '../lib/api.js'
import { initDepositPanel, type DepositData } from './deposit'

function $<T extends HTMLElement>(id: string): T {
  const el = document.getElementById(id)
  if (!el) throw new Error(`missing element #${id}`)
  return el as T
}

const signedOut = $<HTMLDivElement>('signed-out')
const purchase = $<HTMLDivElement>('purchase')
const errorBox = $<HTMLDivElement>('error')
const coinRow = $<HTMLDivElement>('coin-row')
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
}

function showNotice(msg: string): void {
  const notice = $('notice')
  notice.textContent = msg
  notice.hidden = false
  errorBox.hidden = true
}

function selectedPack(): string {
  const el = document.querySelector<HTMLInputElement>('input[name="pack"]:checked')
  return el?.value ?? ''
}

function selectedRail(): string {
  const el = document.querySelector<HTMLInputElement>('input[name="rail"]:checked')
  return el?.value ?? 'card'
}

// r.67: the account number is the /account page's sign-in state, persisted
// in localStorage — this page only reads it.
function storedAccountNumber(): string | undefined {
  const raw = localStorage.getItem('rma.guardian.account') ?? ''
  return /^\d{16}$/.test(raw) ? raw : undefined
}

function railChange(): void {
  coinRow.hidden = selectedRail() !== 'crypto'
}

document.querySelectorAll<HTMLInputElement>('input[name="rail"]').forEach((el) => {
  el.addEventListener('change', railChange)
})

buyBtn.addEventListener('click', () => {
  void buy()
})

async function buy(): Promise<void> {
  const accountNumber = storedAccountNumber()
  if (!accountNumber) {
    showError(errText('errNoAccount', 'No account number found on this device. Sign in on the account page first.'))
    return
  }
  const pack = selectedPack()
  if (!pack) {
    showError(errText('errPack', 'Choose a pack first.'))
    return
  }
  buyBtn.disabled = true
  buyBtn.textContent = buyBtn.dataset['busyLabel'] || 'Working…'
  errorBox.hidden = true
  try {
    if (selectedRail() === 'card') {
      const res = await createGuruCheckout({ accountNumber, pack })
      if (res.ok && res.data?.invoice_url) {
        window.rmaEvent?.('guru_checkout', { pack, rail: 'card' })
        window.location.assign(String(res.data.invoice_url))
        return // the hosted page takes it from here
      }
      showError(
        errText(
          'errCheckout',
          'Could not start the card checkout. The payment rail may be briefly unavailable — try again in a moment.',
        ),
      )
    } else {
      const payCurrency = coinInput.value.trim().toLowerCase()
      if (!/^[a-z0-9]{2,20}$/.test(payCurrency)) {
        showError(errText('errCoin', 'Enter the coin you will send, e.g. dash.'))
        return
      }
      const res = await createGuruPayment({ accountNumber, pack, payCurrency })
      const data = res.data
      if (res.ok && data?.payment_id && data?.pay_address) {
        window.rmaEvent?.('guru_checkout', { pack, rail: 'crypto' })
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
    }
  } catch {
    showError(errText('errNetwork', 'Network error. Is the API reachable?'))
  } finally {
    buyBtn.disabled = false
    buyBtn.textContent = buyBtn.dataset['idleLabel'] || 'Continue'
  }
}

// Signed-out visitors see the /account CTA instead of the purchase UI.
const accountNumber = storedAccountNumber()
if (accountNumber) {
  purchase.hidden = false
} else {
  signedOut.hidden = false
}
