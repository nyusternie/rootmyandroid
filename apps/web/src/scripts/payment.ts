// src/scripts/payment.ts — /account/payment/<id> standalone invoice page.
// The Pages _redirects file rewrites /account/payment/* to this page, so the
// payment id comes from the URL path (a ?payment=<id> query also works).
import { getPaymentStatus } from '../lib/api.js'
import { showModal } from './modal'
import { depositDataFromStatus, initDepositPanel } from './deposit.js'

function $(id: string): HTMLElement {
  const el = document.getElementById(id)
  if (!el) throw new Error(`missing element #${id}`)
  return el
}

const notice = $('notice')
const error = $('error')
const loading = $('loading')

function show(el: HTMLElement, msg: string, modal?: 'warn' | 'ok'): void {
  el.textContent = msg
  el.hidden = !msg
  // Owner order 2026-12-23: payment-flow messages that MUST be seen take
  // the full-focus overlay — errors as warn, the credited moment as ok.
  if (msg && modal) showModal({ tone: modal, body: msg })
}

// Localized runtime messages: non-English locales carry the copy in
// data-err-* attributes on the error element (rendered from
// src/i18n/<locale>/pay.ts); English keeps the literal fallbacks below so
// the default-locale page stays byte-identical to the pre-i18n build.
function msg(key: string, fallback: string): string {
  return (error.dataset as Record<string, string | undefined>)[key] ?? fallback
}

const depositPanel = initDepositPanel({
  onNotice: (msg) => show(notice, msg, 'ok'),
  onError: (msg) => show(error, msg, 'warn'),
})

// Payment id from the path (/account/payment/<id>) or, as a fallback, from
// the query string (?payment=<id>).
const pathMatch = location.pathname.match(/\/account\/payment\/([^/]+)/)
const paymentId =
  pathMatch?.[1] || new URLSearchParams(location.search).get('payment') || ''

if (!paymentId) {
  // 2026-12-24 (owner: the bare page was "completely USELESS" — the
  // no-id dead-end state is deleted): a visitor without a payment id is
  // simply on the wrong URL — forward to the payment entry where both
  // rails start. No modal: nothing needs their attention, they need the
  // right page.
  location.replace('/account')
} else {
  getPaymentStatus(paymentId)
    .then((res) => {
      loading.textContent = ''
      const data = res.ok ? depositDataFromStatus(res.data) : null
      if (data) {
        depositPanel.showDeposit(data)
        // Surface the current status immediately rather than waiting 15s.
        depositPanel.pollPaymentStatus()
      } else if (res.status === 400) {
        show(error, msg('errInvalidId', 'That does not look like a valid payment id.'), 'warn')
      } else {
        show(error, msg('errExpired', 'Could not load that payment. It may have expired.'), 'warn')
      }
    })
    .catch(() => {
      loading.textContent = ''
      show(error, msg('errNetwork', 'Network error. Is the API reachable?'), 'warn')
    })
}
