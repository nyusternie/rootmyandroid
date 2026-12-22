// src/scripts/rewards.ts — the /rewards referral-tracking page (owner
// order 2026-12-22). Lookup by account number → the EXISTING account
// wire renders the summary (invite code + lifetime referral_earned,
// µGURU string); then GET /v1/referrals/{n} renders the per-friend
// history. NO MOCK DATA, EVER (standing rule): while the history route
// 404s (the API lane's handoff is fresh —
// docs/HANDOFF-2026-12-22-API-REFERRAL-HISTORY-ROUTE.md), the section
// shows the honest pending line; the day it answers 200, the rows
// render themselves with zero web-side changes.
import { getAccount, getReferralHistory } from '../lib/api.js'

function $<T extends HTMLElement>(id: string): T {
  return document.getElementById(id) as T
}

// The display field: READONLY, pre-populated from the store — typed
// input is impossible (owner clarification 2026-12-22), and the code
// below only ever WRITES .value, never reads it: every flow uses the
// stored account.
const accountEl = $<HTMLInputElement>('rewards-account')
const noAccountEl = $<HTMLElement>('no-account')
const errorEl = $<HTMLElement>('rewards-error')
const noticeEl = $<HTMLElement>('rewards-notice')
const summaryPanel = $<HTMLElement>('summary-panel')
const codeEl = $<HTMLElement>('referral-code')
const earnedEl = $<HTMLElement>('referral-earned')
const noCodeEl = $<HTMLElement>('no-code')
const copyBtn = $<HTMLButtonElement>('invite-copy')
const historyPanel = $<HTMLElement>('history-panel')
const historyBody = $<HTMLElement>('history-body')

// The locale-neutral message pattern (rule 4): English fallbacks live
// here; non-English locales ride the data-msg-* attributes the component
// renders.
const msg = (key: string, fallback: string): string => {
  const val = document.querySelector(`[data-msg-${key}]`)?.getAttribute(`data-msg-${key}`)
  return val && val !== '' ? val : fallback
}

// ACCOUNT-ENTRY IS /account-ONLY (owner ruling 2026-12-22): this page
// never accepts or processes an account-number input. It READS the
// store /account writes (rma.guardian.account) and displays the value;
// no store, no session — the honest sign-in line instead.
const ACCOUNT_KEY = 'rma.guardian.account'

function spaced(digits: string): string {
  return digits.replace(/(.{4})(?=.)/g, '$1 ')
}

function storedAccount(): string {
  try {
    const raw = localStorage.getItem(ACCOUNT_KEY) ?? ''
    return raw.replace(/\D/g, '')
  } catch {
    return ''
  }
}

function showError(text: string): void {
  errorEl.hidden = false
  errorEl.textContent = text
}

function formatMicroUsd(raw: string): string {
  const micro = BigInt(/^\d+$/.test(raw) ? raw : '0')
  const whole = micro / 1000000n
  const frac = (micro % 1000000n).toString().padStart(6, '0').replace(/0+$/, '')
  return frac === '' ? whole.toString() : `${whole}.${frac}`
}

// Known milestone keys map to localized labels — carried by the
// component's data-msg-m-* attributes (the locale-neutral pattern); msg
// is a const arrow defined above, so the map initializes after it.
// The keys are the API's r.79 FINAL reward slate (their as-built
// 2026-12-22, docs/HANDOFF-2026-12-22-api-referral-history-route.md):
// scan / monthly / guardian_pro / rootz_pro / rootz_lite. Unknown keys
// render VERBATIM — honest, never guessed (they never add unlisted
// keys without a handoff).
const MILESTONE_LABELS: Record<string, string> = {
  scan: msg('m-scan', 'First scan'),
  monthly: msg('m-monthly', 'Monthly plan'),
  guardian_pro: msg('m-guardian-pro', 'Guardian Pro plan'),
  rootz_pro: msg('m-rootz-pro', 'Rootz Pro plan'),
  rootz_lite: msg('m-rootz-lite', 'Rootz Lite plan'),
}

function esc(text: string): string {
  const div = document.createElement('div')
  div.textContent = text
  return div.innerHTML
}

// The toast (owner order 2026-12-22: unmissable feedback after the
// copy click — "otherwise, there's no way to know if it even worked").
// One element, reused; .toast-open rides the --animate-toast-in
// keyframe; auto-dismiss after 2.5 s with the timer reset per show.
const TOAST_MS = 2500
let toastEl: HTMLElement | null = null
let toastTimer: ReturnType<typeof setTimeout> | undefined

function showToast(text: string): void {
  if (toastEl === null) {
    toastEl = document.createElement('p')
    toastEl.className = 'toast'
    toastEl.setAttribute('role', 'status')
    toastEl.setAttribute('aria-live', 'polite')
    document.body.appendChild(toastEl)
  }
  toastEl.textContent = text
  toastEl.classList.remove('toast-open')
  // A frame closed-first so the animation replays on rapid re-taps.
  const raf = window.requestAnimationFrame?.bind(window) ?? ((cb: () => void) => setTimeout(cb, 16))
  raf(() => toastEl?.classList.add('toast-open'))
  if (toastTimer !== undefined) clearTimeout(toastTimer)
  // Bare setTimeout: identical to window.setTimeout in the browser, and
  // the test suite's fake timers can drive the auto-dismiss window.
  toastTimer = setTimeout(() => toastEl?.classList.remove('toast-open'), TOAST_MS)
}

async function loadHistory(accountNumber: string): Promise<void> {
  historyPanel.hidden = false
  try {
    const res = await getReferralHistory(accountNumber)
    if (!res.ok) {
      // 404 while the route is not live yet (or any transient failure):
      // the honest pending line — never an error state, never mock rows.
      historyBody.innerHTML = `<p class="small muted mb-0">${esc(msg('history-pending', 'Per-friend tracking is on its way — your total above is live.'))}</p>`
      return
    }
    const rows = Array.isArray(res.data?.referrals) ? res.data.referrals : []
    if (rows.length === 0) {
      historyBody.innerHTML = `<p class="small muted mb-0">${esc(msg('history-empty', 'No referrals yet — share your invite link.'))}</p>`
      return
    }
    const items = rows
      .map((row: Record<string, unknown>) => {
        const masked = typeof row.masked_account === 'string' ? row.masked_account : '—'
        const boundAt = typeof row.bound_at === 'string' ? row.bound_at.slice(0, 10) : '—'
        const milestones = Array.isArray(row.milestones) ? row.milestones : []
        const chips = milestones
          .map((m: Record<string, unknown>) => {
            const key = typeof m.key === 'string' ? m.key : ''
            const label = MILESTONE_LABELS[key] ?? key
            const credited =
              typeof m.credited_micro_guru === 'string' && m.credited_micro_guru !== ''
                ? `${formatMicroUsd(m.credited_micro_guru)} GURU`
                : null
            const at = typeof m.at === 'string' && m.at !== '' ? m.at.slice(0, 10) : null
            // The API's null semantics (as-built §"Null semantics"):
            // at=null → NOT reached → the quiet "—"; at set + credited
            // null → REACHED but uncredited (the scan's T+24h review
            // window, or capped rows) → "credit pending", never a
            // promise; credited set → the amount + date.
            if (at === null) {
              return `<li class="small">${esc(label)} — —</li>`
            }
            if (credited === null) {
              return `<li class="small">✓ ${esc(label)} — ${esc(msg('m-pending', 'credit pending'))} (${esc(at)})</li>`
            }
            return `<li class="small">✓ ${esc(label)} — ${esc(credited)} (${esc(at)})</li>`
          })
          .join('')
        return `<div class="mt-3 rounded-[0.5rem] border border-line bg-inset p-[0.75rem]"><p class="small mb-1"><code>${esc(masked)}</code> · ${esc(msg('bound-label', 'linked'))} ${esc(boundAt)}</p><ul class="list mb-0">${chips || '<li class="small">—</li>'}</ul></div>`
      })
      .join('')
    historyBody.innerHTML = items
  } catch {
    historyBody.innerHTML = `<p class="small muted mb-0">${esc(msg('history-pending', 'Per-friend tracking is on its way — your total above is live.'))}</p>`
  }
}

async function load(): Promise<void> {
  const account = storedAccount()
  if (account === '') {
    noAccountEl.hidden = false
    return
  }
  accountEl.value = spaced(account)
  try {
    const res = await getAccount(account)
    if (res.ok) {
      summaryPanel.hidden = false
      const data = res.data as Record<string, unknown>
      const code = typeof data.referral_code === 'string' && data.referral_code !== '' ? data.referral_code : null
      if (code === null) {
        // Fail-closed, same as the /account invite card: no code, no
        // share button — the honest no-code line instead.
        codeEl.textContent = '——'
        noCodeEl.hidden = false
        copyBtn.hidden = true
      } else {
        codeEl.textContent = code
        noCodeEl.hidden = true
        copyBtn.hidden = false
      }
      earnedEl.textContent = formatMicroUsd(
        typeof data.referral_earned === 'string' ? data.referral_earned : '0',
      )
      void loadHistory(account)
    } else if (res.status === 404) {
      showError(msg('msg-not-found', 'Account not found. Check the number and try again.'))
    } else {
      showError(msg('msg-lookup-fail', 'Lookup failed.'))
    }
  } catch {
    showError(msg('msg-network', 'Network error. Is the API reachable?'))
  }
}

void load()

// Copy the shareable /r/<code> deep link (the exact /account posture).
copyBtn.addEventListener('click', async () => {
  const code = codeEl.textContent?.trim() ?? ''
  if (code === '' || code === '——') return
  const link = `${location.origin}/r/${encodeURIComponent(code)}`
  try {
    await navigator.clipboard.writeText(link)
    errorEl.hidden = true
    noticeEl.hidden = false
    noticeEl.textContent = msg('msg-copied', 'Invite link copied.')
    showToast(msg('msg-copied', 'Invite link copied.'))
    window.rmaEvent?.('referral_invite_copy', {})
  } catch {
    // Clipboard unavailable: the toast says so, the line below carries
    // the link for manual copy.
    errorEl.hidden = true
    noticeEl.hidden = false
    noticeEl.textContent = `Invite link: ${link}`
    showToast(msg('msg-clipboard', 'Clipboard unavailable — the link is shown below.'))
  }
})
