// src/scripts/account.ts — /account page logic (framework-free).
// Calls the Root My Android API (rootmyandroid.com/v1). Bundled by Astro and
// loaded as a module; the rest of the site ships zero JavaScript.
import { createAccount, getAccount } from '../lib/api.js'

function $(id: string): HTMLElement {
  const el = document.getElementById(id)
  if (!el) throw new Error(`missing element #${id}`)
  return el
}

const numberInput = $('account-number') as HTMLInputElement

// The account number is the only credential and /account is the ONLY
// sign-in surface (owner ruling 2026-12-19, r.67): persist it to the
// shared localStorage key the widget + guardian surfaces read
// (`app-detail.ts` / `guardian.ts` carry the same constant).
const LS_ACCOUNT = 'rma.guardian.account'
const notice = $('notice')
const error = $('error')
const balance = $('balance')
const creditDays = $('credit-days')
const lookupBtn = $('lookup-btn') as HTMLButtonElement
const createBtn = $('create-btn') as HTMLButtonElement

let busy = false

function setBusy(v: boolean): void {
  busy = v
  lookupBtn.disabled = v
  createBtn.disabled = v
}

function show(el: HTMLElement, msg: string): void {
  el.textContent = msg
  el.hidden = !msg
}

// Localized runtime messages: non-English locales carry the copy in
// data-msg-* attributes on the notice element (rendered from
// src/i18n/<locale>/account.ts); English keeps the literal fallbacks below
// so the default-locale page stays byte-identical to the pre-i18n build.
function msg(key: string, fallback: string): string {
  return (notice.dataset as Record<string, string | undefined>)[key] ?? fallback
}

function clearMessages(): void {
  show(notice, '')
  show(error, '')
}

function accountNumber(): string {
  return numberInput.value.trim()
}

createBtn.addEventListener('click', async () => {
  setBusy(true)
  clearMessages()
  try {
    const res = await createAccount()
    if (res.ok && res.data?.account_number) {
      numberInput.value = res.data.account_number
      try {
        localStorage.setItem(LS_ACCOUNT, res.data.account_number)
      } catch {
        // storage unavailable — the number stays on screen only
      }
      creditDays.textContent = String(res.data.credit_days ?? 0)
      balance.hidden = false
      show(notice, msg('msgSaved', 'Save this number — it is the only way to access your account.'))
    } else {
      show(error, res.data?.error || msg('msgCreateFail', 'Could not create an account. Please try again.'))
    }
  } catch {
    show(error, msg('msgNetwork', 'Network error. Is the API reachable?'))
  } finally {
    setBusy(false)
  }
})

$('lookup-form').addEventListener('submit', async (e) => {
  e.preventDefault()
  setBusy(true)
  clearMessages()
  try {
    const res = await getAccount(accountNumber())
    if (res.ok) {
      try {
        localStorage.setItem(LS_ACCOUNT, accountNumber())
      } catch {
        // storage unavailable — the lookup still renders
      }
      creditDays.textContent = String(res.data.credit_days ?? 0)
      balance.hidden = false
    } else if (res.status === 404) {
      balance.hidden = true
      show(error, msg('msgNotFound', 'Account not found. Check the number and try again.'))
    } else if (res.status === 400) {
      balance.hidden = true
      show(error, msg('msgInvalidNumber', 'That does not look like a valid 16-digit account number.'))
    } else {
      show(error, res.data?.error || msg('msgLookupFail', 'Lookup failed.'))
    }
  } catch {
    show(error, msg('msgNetwork', 'Network error. Is the API reachable?'))
  } finally {
    setBusy(false)
  }
})

// Reflect ?paid=1 / ?cancelled=1 return URLs (legacy hosted-checkout flow).
const q = new URLSearchParams(location.search)
if (q.get('paid')) {
  show(notice, msg('msgPaid', 'Payment received — your balance will update shortly.'))
  window.rmaEvent?.('checkout_paid', { rail: 'return' })
}
if (q.get('cancelled')) {
  show(error, msg('msgCancelled', 'Checkout cancelled. No charge was made.'))
  window.rmaEvent?.('checkout_cancelled', { rail: 'return' })
}

// Deep link: ?payment=<id> forwards to the standalone invoice page, which
// rebuilds the deposit panel for an in-flight whitelabel payment.
const paymentParam = q.get('payment')
if (paymentParam) {
  location.replace(`/account/payment/${encodeURIComponent(paymentParam)}`)
}
