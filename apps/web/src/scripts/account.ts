// src/scripts/account.ts — /account page logic (framework-free).
// Calls the Root My Android API (rootmyandroid.com/v1). Bundled by Astro and
// loaded as a module; the rest of the site ships zero JavaScript.
import { bindReferral, capturePaypalOrder, createAccount, createPaypalCheckout, createPlanCryptoCheckout, formatPlanDays, getAccount, getGuruStatement } from '../lib/api.js'
import { formatMicroUsd } from '../lib/micro-usd'
import { parseGuruStatement, ledgerClassOf, formatGuruDelta, statementWhen } from '../lib/guru-statement'
import { showModal } from './modal'
import { initDepositPanel, type DepositData } from './deposit'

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
const guruBalance = $('guru-balance')
const invitePanel = $('invite-panel')
const referralCode = $('referral-code')
const referralEarned = $('referral-earned')
const inviteCopy = $('invite-copy') as HTMLButtonElement
const activityPanel = $('guru-activity')
const activityList = $('activity-list')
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

// Referral bind (ruling 2026-12-22): the /r landing sends
// /account?invite=<code>; the invite is remembered and STRIPPED from the
// URL, and the bind fires right after the sanctioned sign-in below —
// /r itself takes no account input anymore.
const pendingInvite = (() => {
  const params = new URLSearchParams(location.search)
  const code = (params.get('invite') ?? '').trim().toUpperCase()
  if (code === '') return null
  params.delete('invite')
  const clean = params.toString()
  try {
    history.replaceState(null, '', `${location.pathname}${clean ? '?' + clean : ''}`)
  } catch {
    /* replaceState unavailable — the param lingers harmlessly */
  }
  return code
})()

async function bindPendingInvite(): Promise<void> {
  if (pendingInvite === null) return
  try {
    const res = await bindReferral({
      accountNumber: accountNumber().replace(/\s+/g, ''),
      code: pendingInvite,
      source: 'redirect',
    })
    if (res.ok) {
      show(notice, msg('msgInviteLinked', 'Invite linked — rewards will credit both accounts as milestones complete.'))
    } else if (res.status === 404) {
      show(error, msg('msgInviteBad', 'This invite code is not recognized — it did not link.'))
    } else if (res.status === 409) {
      show(
        error,
        res.data?.error === 'self_referral'
          ? msg('msgInviteSelf', 'This invite code belongs to this account already.')
          : msg('msgInviteTaken', 'This account is already linked to an invite — one invite per account, lifetime.'),
      )
    } else {
      show(error, msg('msgInviteFail', 'Could not link the invite. Please try again in a moment.'))
    }
  } catch {
    show(error, msg('msgInviteFail', 'Could not link the invite. Please try again in a moment.'))
  }
}

function accountNumber(): string {
  return numberInput.value.trim()
}

// The account wire carries referral_code + referral_earned (µGURU string,
// r.38/r.79): render the Invite card when a code exists (the API returns
// null while the salt is unset — fail-closed: no code, no card). The
// card is quiet product surface. The GURU wallet balance (µGURU string,
// r.38 — the account's inference wallet, distinct from plan days: days
// buy time, GURU buys inference) rides the same sync so every lookup
// refreshes it.
function syncInvite(data: Record<string, unknown>): void {
  guruBalance.textContent = formatMicroUsd(
    typeof data.guru_balance === 'string' ? data.guru_balance : '0',
  )
  const code = typeof data.referral_code === 'string' && data.referral_code !== '' ? data.referral_code : null
  if (code === null) {
    invitePanel.hidden = true
    return
  }
  referralCode.textContent = code
  referralEarned.textContent = formatMicroUsd(
    typeof data.referral_earned === 'string' ? data.referral_earned : '0',
  )
  invitePanel.hidden = false
}

// §5 (the never-fail handoff): the GURU activity surface — the statement
// wire (POST /v1/guru) renders the 20 most recent ledger rows under the
// balance, so "view their activity history on the appropriate screen"
// lands somewhere real. Rows: localized label · signed 6-decimal delta ·
// locale-neutral stamp · balance after (µGURU verbatim, never Number()).
// Fail-closed: a failed/absent/empty statement keeps the panel hidden —
// the balance itself already rendered. Labels ride the container's
// data-act-* attributes (the same channel as data-msg-*: non-English
// locales carry them in the markup).
async function loadActivity(n: string): Promise<void> {
  try {
    const res = await getGuruStatement(n.replace(/\s+/g, ''))
    if (!res.ok) return
    const parsed = parseGuruStatement(res.data)
    if (!parsed || parsed.rows.length === 0) return
    const labels = activityPanel.dataset
    const labelOf: Record<string, string | undefined> = {
      topup: labels.actTopup,
      turn_sage: labels.actSage,
      turn_elder: labels.actElder,
      referral: labels.actReferral,
      voucher: labels.actVoucher,
    }
    activityList.textContent = ''
    for (const row of parsed.rows) {
      const li = document.createElement('li')
      li.className = 'flex flex-wrap items-baseline justify-between gap-x-3'
      const left = document.createElement('span')
      const label = document.createElement('span')
      label.textContent = labelOf[ledgerClassOf(row)] ?? labels.actOther ?? 'GURU activity'
      left.appendChild(label)
      const when = statementWhen(row.createdAtIso)
      if (when !== '') {
        const whenEl = document.createElement('span')
        whenEl.className = 'small muted'
        whenEl.textContent = ` ${when}`
        left.appendChild(whenEl)
      }
      const right = document.createElement('span')
      const delta = document.createElement('span')
      delta.textContent = formatGuruDelta(row.deltaMicro)
      right.appendChild(delta)
      const after = document.createElement('span')
      after.className = 'small muted'
      after.textContent = ` ${(labels.actAfter ?? 'Balance {balance}').replace('{balance}', formatMicroUsd(row.balanceAfterMicro))}`
      right.appendChild(after)
      li.appendChild(left)
      li.appendChild(right)
      activityList.appendChild(li)
    }
    activityPanel.hidden = false
  } catch {
    // network/parse failure — the panel stays hidden (fail-closed)
  }
}

createBtn.addEventListener('click', async () => {
  setBusy(true)
  clearMessages()
  try {
    const res = await createAccount()
    if (res.ok && res.data?.account_number) {
      numberInput.value = res.data.account_number
      try {
        // The shared key is bare-digits (every reader tests /^\d{16}$/);
        // the API returns the number space-formatted.
        localStorage.setItem(LS_ACCOUNT, res.data.account_number.replace(/\D/g, ''))
      } catch {
        // storage unavailable — the number stays on screen only
      }
      creditDays.textContent = formatPlanDays(res.data)
      balance.hidden = false
      syncInvite(res.data)
      show(notice, msg('msgSaved', 'Save this number — it is the only way to access your account.'))
      if (pendingInvite !== null) await bindPendingInvite()
      void loadActivity(res.data?.account_number ? String(res.data.account_number) : accountNumber())
    } else {
      show(error, res.data?.error || msg('msgCreateFail', 'Could not create an account. Please try again.'))
    }
  } catch {
    show(error, msg('msgNetwork', 'Network error. Is the API reachable?'))
  } finally {
    setBusy(false)
  }
})

// ---- THE PENDING-ORDER CTA (owner ruling 2027-01-01 §4; api handoff
// 2027-01-01 §4): GET /v1/accounts/{number} carries the additive
// pending_order { plan_id, created_at } (the latest status='created'
// PayPal order) or null. When present the CTA panel shows with a PayPal
// button that ALWAYS re-runs checkout (a FRESH order → a fresh
// approve_url — the expiry rule: an old approval URL is never stored or
// re-opened). The plan name comes from the plan cards' data-plan-name
// (the dictionary's plans list); the copy template rides the panel's
// data-pending-template (localized via the dict, English fallback here).
const pendingCta = document.getElementById('pending-cta') as HTMLDivElement | null
const pendingCtaText = document.getElementById('pending-cta-text') as HTMLParagraphElement | null
const pendingCtaBtn = document.getElementById('pending-cta-btn') as HTMLButtonElement | null
const pendingCtaMsg = document.getElementById('pending-cta-msg') as HTMLParagraphElement | null
let pendingPlanId = ''

function pendingMsg(key: string, fallback: string): string {
  const ds = (pendingCta?.dataset ?? {}) as Record<string, string | undefined>
  return ds[key] ?? fallback
}

function planNameOf(planId: string): string {
  const name = document.querySelector(`[data-plan-name="${planId}"]`)?.textContent?.trim() ?? ''
  return name || planId
}

function showPendingCta(data: Record<string, unknown>): void {
  if (!pendingCta || !pendingCtaText || !pendingCtaBtn || !pendingCtaMsg) return
  const pending = (data?.pending_order ?? null) as { plan_id?: unknown; created_at?: unknown } | null
  if (!pending || typeof pending.plan_id !== 'string' || !pending.plan_id) {
    pendingCta.hidden = true
    pendingPlanId = ''
    return
  }
  pendingPlanId = pending.plan_id
  const template = pendingMsg('pending-template', 'Your {plan} order is still waiting — finish it here.')
  pendingCtaText.textContent = template.replace('{plan}', planNameOf(pendingPlanId))
  pendingCtaMsg.hidden = true
  pendingCtaBtn.disabled = false
  pendingCta.hidden = false
}

if (pendingCtaBtn && pendingCtaMsg) {
  pendingCtaBtn.addEventListener('click', () => {
    const acct = accountNumber().replace(/\D/g, '')
    const planId = pendingPlanId
    if (!/^\d{16}$/.test(acct) || !planId) return
    pendingCtaBtn.disabled = true
    pendingCtaMsg.hidden = true
    void (async () => {
      try {
        const res = await createPaypalCheckout({ accountNumber: acct, plan: planId })
        if (!res.ok || !res.data?.order_id || !res.data?.approve_url) {
          pendingCtaBtn.disabled = false
          pendingCtaMsg.textContent =
            res.data?.error === 'paypal_not_configured'
              ? pendingMsg('pay-unavailable', 'Card checkout is unavailable on this account right now.')
              : pendingMsg('checkout-start', 'Could not start checkout. Please try again in a moment.')
          pendingCtaMsg.hidden = false
          return
        }
        window.rmaEvent?.('paypal_order_created', { plan: planId, order: String(res.data.order_id) })
        location.href = String(res.data.approve_url)
      } catch {
        pendingCtaBtn.disabled = false
        pendingCtaMsg.textContent = msg('msgNetwork', 'Network error. Is the API reachable?')
        pendingCtaMsg.hidden = false
      }
    })()
  })
}

$('lookup-form').addEventListener('submit', async (e) => {
  e.preventDefault()
  setBusy(true)
  clearMessages()
  try {
    const res = await getAccount(accountNumber())
    if (res.ok) {
      try {
        localStorage.setItem(LS_ACCOUNT, accountNumber().replace(/\D/g, ''))
      } catch {
        // storage unavailable — the lookup still renders
      }
      creditDays.textContent = formatPlanDays(res.data)
      balance.hidden = false
      syncInvite(res.data)
      showPendingCta(res.data)
      if (pendingInvite !== null) await bindPendingInvite()
      void loadActivity(accountNumber())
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

// Invite card: copy the shareable /r/<code> deep link (the card never
// announces itself elsewhere).
inviteCopy.addEventListener('click', async () => {
  const code = referralCode.textContent?.trim() ?? ''
  if (code === '' || code === '——') return
  const link = `${location.origin}/r/${encodeURIComponent(code)}`
  try {
    await navigator.clipboard.writeText(link)
    show(notice, msg('msgInviteCopied', 'Invite link copied.'))
    window.rmaEvent?.('referral_invite_copy', {})
  } catch {
    // Clipboard unavailable (old browser / permission): surface the link
    // itself so it can be selected and copied manually.
    show(notice, `Invite link: ${link}`)
  }
})

// The plan-time whitelabel crypto rail (api lane bc435af): the selected
// plan + the entered coin → POST /v1/billing/crypto/checkout → the shared
// DepositPanel renders the address + QR and polls /v1/billing/payment/{id}
// to 'finished' (plan time credits via the IPN + the self-healing status
// poll — webhook delivery is not on the critical path). Cards stay on the
// PayPal buttons above; NO card language on this rail (r.72).
const cryptoBtn = $('plan-crypto-btn') as HTMLButtonElement
const coinInput = $('plan-coin-input') as HTMLInputElement
const cryptoMsg = $('crypto-msg')
const depositPanel = initDepositPanel({
  onFinished: () => {
    show(cryptoMsg, msg('msgCryptoCredited', 'Payment received — plan time has been added to your account.'))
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
  const account = accountNumber().replace(/\s+/g, '')
  if (!/^\d{16}$/.test(account)) {
    show(cryptoMsg, msg('errNoAccountCheckout', 'Enter your account number above first — then pick a plan.'))
    return
  }
  const planRadio = document.querySelector<HTMLInputElement>('input[name="plan"]:checked')
  if (!planRadio) {
    // NO PRE-SELECTED PLAN (owner order 2026-12-25): continuing without
    // a pick fires the FULL-SCREEN attention modal with clear guidance.
    const text = msg('errCryptoPickPlan', 'Pick a plan first — tap one of the plan cards above (the ✓ marks your choice), then choose a coin below.')
    show(cryptoMsg, text)
    showModal({ tone: 'warn', body: text })
    return
  }
  cryptoBtn.disabled = true
  show(cryptoMsg, msg('errCryptoWorking', 'Creating the payment…'))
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
      show(cryptoMsg, msg('errCryptoInvalid', 'Check the plan and the coin ticker — e.g. btc or usdttrc20.'))
    } else if (res.status === 503) {
      show(cryptoMsg, msg('errCryptoDown', 'Crypto checkout is unavailable right now. Please try again in a moment.'))
    } else {
      // 502 = the rail answered but NOWPayments refused the pair (measured
      // live 2026-12-20: every coin worked except dash — pair-specific,
      // not a general outage; the copy says so honestly). The api lane
      // (bc435af window) ships a `detail` field carrying NOWPayments'
      // own refusal text — rendered raw when present so "coin
      // unavailable" is tellable from "rail down" (server diagnostic,
      // never translated).
      const detail =
        res.data && typeof res.data.detail === 'string' && res.data.detail.trim()
          ? res.data.detail.trim()
          : ''
      show(
        cryptoMsg,
        msg('errCryptoFail', 'Could not create the payment — that coin may be temporarily unavailable. Try another coin.') +
          (detail ? ` — ${detail}` : '')
      )
    }
  } catch {
    show(cryptoMsg, msg('msgNetwork', 'Network error. Is the API reachable?'))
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
    show(cryptoMsg, msg('errCryptoCoin', 'Enter a coin ticker, e.g. btc or usdttrc20.'))
    return
  }
  void runCryptoCheckout(payCurrency)
})

/* Default-coin chips (owner order 2026-12-20: "offer default options —
   Bitcoin (BTC), Monero (XMR), Zcash (ZEC), Bitcoin Cash (BCH), Dash
   (DASH), etc — then offer a search"): one tap selects the coin AND
   starts the checkout; the search input covers every other coin. */
document.querySelectorAll<HTMLButtonElement>('#coin-chips [data-coin]').forEach((chip) => {
  chip.addEventListener('click', () => {
    const ticker = chip.dataset.coin ?? ''
    if (!/^[a-z0-9]{2,20}$/.test(ticker)) return
    coinInput.value = ticker
    window.rmaEvent?.('crypto_coin_chip', { coin: ticker })
    void runCryptoCheckout(ticker)
  })
})

// Reflect ?paid=1 / ?cancelled=1 return URLs. With the PayPal REDIRECT
// flow (2026-12-20 — the popup session died in third-party-cookie-blocked
// browsers), PayPal appends token=<order_id> to the wired return_url: the
// capture that the popup's onApprove used to fire now happens HERE.
const q = new URLSearchParams(location.search)
if (q.get('paid')) {
  const token = (q.get('token') ?? '').trim()
  if (/^[A-Za-z0-9-]{5,64}$/.test(token)) {
    show(notice, msg('msgPaidConfirming', 'Confirming your payment…'))
    void (async () => {
      try {
        const res = await capturePaypalOrder(token)
        if (res.ok) {
          show(notice, msg('msgCaptured', 'Payment confirmed — plan time added to your account.'))
          window.rmaEvent?.('checkout_paid', { rail: 'paypal', order: token })
          // Refresh the visible plan time from the account record.
          const acct = accountNumber().replace(/\D/g, '')
          if (/^\d{16}$/.test(acct)) {
            const acctRes = await getAccount(acct)
            if (acctRes.ok) {
              creditDays.textContent = formatPlanDays(acctRes.data)
              syncInvite(acctRes.data)
              showPendingCta(acctRes.data)
              balance.hidden = false
            }
          }
        } else {
          show(notice, msg('msgCapture', 'Payment approved but the capture failed — your account is credited automatically by the payment processor; nothing to retry.'))
        }
      } catch {
        show(notice, msg('msgNetwork', 'Network error. Is the API reachable?'))
      }
    })()
  } else {
    show(notice, msg('msgPaid', 'Payment received — your balance will update shortly.'))
    window.rmaEvent?.('checkout_paid', { rail: 'return' })
  }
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

// r.67 parity with the scan page's prefilled save panel: restore the
// saved account number on load and auto-run the lookup. The page wrote
// the number to the shared key (rma.guardian.account) on every create
// and lookup but never read it back — one-way persistence, fixed per
// owner order 2026-12-20 ("SHOULDN'T IT SAVE!!"). The lookup is fired
// by a cancelable submit event on the existing form — the pinned DOM
// lib types predate requestSubmit (run 50599339146, ts(2349)), and a
// synthetic event rides the exact hand-typed path, preventDefault and
// all.
const storedAccount = localStorage.getItem(LS_ACCOUNT) ?? ''
if (/^\d{16}$/.test(storedAccount)) {
  // Display in the spaced 4-4-4-4 form; the stored key is bare digits.
  numberInput.value = storedAccount.replace(/(.{4})(?=.)/g, '$1 ')
  $('lookup-form').dispatchEvent(new Event('submit', { cancelable: true }))
}
