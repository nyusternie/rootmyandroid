// src/scripts/rewards.ts — the /rewards referral-tracking page (owner
// order 2026-12-22). Lookup by account number → the EXISTING account
// wire renders the summary (invite code + lifetime referral_earned,
// µGURU string); then GET /v1/referrals/{n} renders the per-friend
// history. NO MOCK DATA, EVER (standing rule): while the history route
// 404s (the API lane's handoff is fresh —
// docs/HANDOFF-2026-12-22-API-REFERRAL-HISTORY-ROUTE.md), the section
// shows the honest pending line; the day it answers 200, the rows
// render themselves with zero web-side changes.
//
// The badge & stars program (owner orders 2026-12-31, api handoff
// docs/HANDOFF-2026-12-31-api-badges-d1.md): the grid renders FROM
// POST /v1/badges — the catalog owns names/ladders/max_stars and
// the progress is server-derived (never client-attested). Until the
// route answers, the section shows the honest pending line (no mock
// progress, ever). The Follow badge's handle-paste verification posts
// to /v1/badges/follow/verify (server-side, feature-flagged — a 503
// shows the honest "coming soon" note, never a faked state).
import A11yDialog from 'a11y-dialog'
import { getAccount, getBadges, getReferralHistory, verifyFollowBadge } from '../lib/api.js'
import {
  BADGE_FALLBACK_SRC,
  badgeArtUrl,
  mergeBadges,
  newlyUnlocked,
  parseBadges,
  type BadgeView,
} from '../lib/badges'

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
const badgesPanel = $<HTMLElement>('badges-panel')
const badgesBody = $<HTMLElement>('badges-body')

// The badge section's account-scoped state: the stored account number
// (every /v1/badges call rides it), the referral code (the Follow
// card's share action), and the follow-verified optimistic flag (a
// successful verify paints the unlocked card even if the follow-up
// refetch is slow or fails).
let currentAccount = ''
let referralCode: string | null = null
let followVerified = false
let badgeViewFired = false
const CELEBRATED_KEY = 'rma.badges.celebrated'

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

// The badge celebration list (localStorage — UI state only, never wire
// data): badge ids whose "+1 GURU" unlock moment already fired on this
// device, so the toast + animation play ONCE per badge per device.
function readCelebrated(): string[] {
  try {
    const raw = localStorage.getItem(CELEBRATED_KEY) ?? ''
    const parsed: unknown = JSON.parse(raw)
    return Array.isArray(parsed) ? parsed.filter((v): v is string => typeof v === 'string') : []
  } catch {
    return []
  }
}

function writeCelebrated(ids: string[]): void {
  try {
    localStorage.setItem(CELEBRATED_KEY, JSON.stringify(ids))
  } catch {
    /* storage unavailable — the toast simply re-fires next visit */
  }
}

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
              return `<li class="small relative pl-[1.1em]">${esc(label)} — —</li>`
            }
            if (credited === null) {
              return `<li class="small relative pl-[1.1em] before:absolute before:left-0 before:content-['✓']">${esc(label)} — ${esc(msg('m-pending', 'credit pending'))} (${esc(at)})</li>`
            }
            return `<li class="small relative pl-[1.1em] before:absolute before:left-0 before:content-['✓']">${esc(label)} — ${esc(credited)} (${esc(at)})</li>`
          })
          .join('')
        return `<div class="cyber-box mt-3 p-[0.75rem]"><p class="small mb-1"><code>${esc(masked)}</code> · ${esc(msg('bound-label', 'linked'))} ${esc(boundAt)}</p><ul class="list mb-0 list-none pl-0">${chips || '<li class="small">—</li>'}</ul></div>`
      })
      .join('')
    historyBody.innerHTML = items
  } catch {
    historyBody.innerHTML = `<p class="small muted mb-0">${esc(msg('history-pending', 'Per-friend tracking is on its way — your total above is live.'))}</p>`
  }
}

// ---------- the badge & stars grid (owner orders 2026-12-31) ----------
// Template interpolation for the data-msg-* copy (the {n}/{max} tokens).
function fmt(template: string, params: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in params ? params[k] : m))
}

// The star pips (UI, not art): filled up to the server-derived star
// count, hollow to the catalog's max_stars.
function pipsHtml(stars: number, maxStars: number): string {
  return Array.from({ length: maxStars }, (_, i) =>
    i < stars
      ? '<span class="badge-pip badge-pip-on" aria-hidden="true">★</span>'
      : '<span class="badge-pip" aria-hidden="true">☆</span>',
  ).join('')
}

function starsLabelOf(stars: number, maxStars: number): string {
  return fmt(msg('badge-stars-label', '{n} of {max} stars'), {
    n: String(stars),
    max: String(maxStars),
  })
}

// One badge card (owner order 2026-12-31: the grid cards carry ONLY the
// stars (centered ABOVE the art) + the HYBRID badge PNG loaded remotely
// from media.rootmyandroid.com; any load error swaps once to the locally
// bundled missing-badge graphic — no retry loop). Every detail lives in
// the badge's bottom sheet — tapping the card opens it. Locked cards are
// greyed (programmatic filter); at MAX the card un-greys + the unlock
// animation + the toast.
function badgeCardHtml(b: BadgeView, pop: boolean): string {
  const unlocked = b.unlocked || (b.id === 'follow' && followVerified)
  const stars = unlocked && b.id === 'follow' && followVerified ? b.maxStars : b.stars
  const starsLabel = starsLabelOf(stars, b.maxStars)
  return `<article class="panel badge-card ${unlocked ? 'badge-card-unlocked' : 'badge-card-locked'}${pop ? ' badge-card-pop' : ''}" data-badge-id="${esc(b.id)}">
    <button type="button" class="badge-card-btn" data-badge-open="${esc(b.id)}" aria-label="${esc(b.name)}">
      <div class="badge-pips" role="img" aria-label="${esc(starsLabel)}">${pipsHtml(stars, b.maxStars)}</div>
      <img class="badge-art" src="${esc(badgeArtUrl(b.id))}" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${BADGE_FALLBACK_SRC}'" />
    </button>
  </article>`
}

// The badge detail bottom sheet (owner order 2026-12-31): the full UI/UX
// per badge — the FULL-COLOR badge art top-right (never the locked grey
// filter in the sheet), name, stars + label, the unlocked note, the
// objective ladder from the catalog (done / next / todo), and any
// badge-specific requirement block (the Follow badge's verification form
// today).
function badgeSheetHtml(b: BadgeView): string {
  const unlocked = b.unlocked || (b.id === 'follow' && followVerified)
  const stars = unlocked && b.id === 'follow' && followVerified ? b.maxStars : b.stars
  const starsLabel = starsLabelOf(stars, b.maxStars)
  const ladder = b.ladder
    .map((step, i) => {
      const state = i < stars ? 'done' : i === stars ? 'next' : 'todo'
      const mark = state === 'done' ? '✓' : state === 'next' ? '▸' : '·'
      return `<li class="badge-step badge-step-${state}"><span aria-hidden="true">${mark}</span> ${esc(step)}</li>`
    })
    .join('')
  const unlockedNote = unlocked
    ? `<p class="badge-unlocked-note">${esc(msg('badge-unlocked', 'Unlocked'))}</p>`
    : ''
  const extra = b.id === 'follow' && !unlocked ? followHtml() : ''
  const art = `<img class="badge-art" src="${esc(badgeArtUrl(b.id))}" alt="" loading="lazy" decoding="async" onerror="this.onerror=null;this.src='${BADGE_FALLBACK_SRC}'" />`
  return `<div class="flex items-start justify-between gap-3">
    <div class="min-w-0 flex-1">
      <h2 id="badge-sheet-title" class="badge-name">${esc(b.name)}</h2>
      <div class="badge-pips mt-2" role="img" aria-label="${esc(starsLabel)}">${pipsHtml(stars, b.maxStars)}</div>
      ${unlockedNote}
    </div>
    ${art}
  </div>
  <ul class="badge-ladder mt-3">${ladder}</ul>
  ${extra}`
}

// The badge sheet's dialog (a11y-dialog — the site's dialog engine, same
// as the attention modal) + the last rendered badge views (the sheet
// re-renders from them after a refetch / follow verify).
let badgeViews: BadgeView[] = []
let sheetDialog: A11yDialog | null = null
let sheetRoot: HTMLElement | null = null
let sheetBodyEl: HTMLElement | null = null
let sheetOpenId: string | null = null

function buildSheet(): A11yDialog {
  sheetRoot = document.createElement('div')
  sheetRoot.id = 'badge-sheet'
  sheetRoot.className = 'fixed inset-0 z-[100] flex items-end justify-center bg-black/60 animate-modal-fade'
  sheetRoot.setAttribute('aria-labelledby', 'badge-sheet-title')
  sheetRoot.innerHTML = `
    <div data-a11y-dialog-hide class="absolute inset-0 cursor-pointer"></div>
    <div role="document" class="panel relative max-h-[85vh] w-full max-w-[30rem] overflow-y-auto p-[1.4rem] shadow-[0_24px_64px_rgba(0,0,0,0.55)] animate-modal-rise">
      <div class="mx-auto mb-3 h-1 w-8 rounded-full bg-line"></div>
      <div id="badge-sheet-body"></div>
      <div class="row mt-4 justify-end">
        <button type="button" class="btn" data-a11y-dialog-hide id="badge-sheet-close">${esc(msg('badge-sheet-close', 'Close'))}</button>
      </div>
    </div>`
  document.body.appendChild(sheetRoot)
  sheetBodyEl = document.getElementById('badge-sheet-body')
  const dialog = new A11yDialog(sheetRoot)
  dialog.on('hide', () => {
    sheetOpenId = null
  })
  sheetRoot.addEventListener('click', handleBadgeClick)
  return dialog
}

function openBadgeSheet(id: string): void {
  const view = badgeViews.find((b) => b.id === id)
  if (view === undefined) return
  if (sheetDialog === null || sheetRoot === null || !sheetRoot.isConnected) sheetDialog = buildSheet()
  if (sheetBodyEl === null) return
  sheetOpenId = id
  sheetBodyEl.innerHTML = badgeSheetHtml(view)
  sheetDialog.show()
}

function refreshSheet(): void {
  if (sheetOpenId === null || sheetBodyEl === null) return
  const view = badgeViews.find((b) => b.id === sheetOpenId)
  if (view === undefined) return
  sheetBodyEl.innerHTML = badgeSheetHtml(view)
}

// The Follow badge's gate UI (api handoff §4): the lock note + the
// share-referral action (the existing invite-link copy) + the
// handle-paste form. The verification is server-side and feature-flagged
// — the outcomes render honestly (a 503/404 = "coming soon").
function followHtml(): string {
  const lockNote = msg('badge-follow-locked', 'Post your referral link to X to unlock this badge')
  const share =
    referralCode !== null
      ? `<button type="button" class="btn" data-badge-action="share">${esc(msg('copy-btn', 'Copy invite link'))}</button>`
      : `<p class="small muted mb-0">${esc(msg('badge-follow-need-code', 'Get your invite code first — share it on X to open this badge.'))}</p>`
  return `<div class="badge-follow">
    <p class="small muted mb-0">${esc(lockNote)}</p>
    ${share}
    <div class="badge-follow-form">
      <label class="small" for="follow-handle">${esc(msg('badge-follow-handle-label', 'Enter your X handle'))}</label>
      <input class="mono mt-1" id="follow-handle" type="text" autocomplete="off" placeholder="${esc(msg('badge-follow-placeholder', '@yourhandle'))}" />
      <button type="button" class="btn" id="follow-verify">${esc(msg('badge-follow-verify', 'Verify'))}</button>
    </div>
    <p class="small mt-2 mb-0" id="follow-outcome" role="status" hidden></p>
  </div>`
}

function renderBadges(views: BadgeView[]): void {
  // The "+1 GURU" unlock moment: every unlocked badge not yet celebrated
  // on this device animates once and raises the toast (localStorage UI
  // state only — the progress itself is always the server's).
  const celebrated = readCelebrated()
  const fresh = newlyUnlocked(
    views.map((b) =>
      b.id === 'follow' && followVerified ? { ...b, stars: b.maxStars, unlocked: true } : b,
    ),
    celebrated,
  )
  if (fresh.length > 0) {
    writeCelebrated([...celebrated, ...fresh.map((b) => b.id)])
    showToast('+1 GURU')
  }
  const freshIds = new Set(fresh.map((b) => b.id))
  badgeViews = views
  badgesBody.innerHTML = `<div class="badge-grid">${views.map((b) => badgeCardHtml(b, freshIds.has(b.id))).join('')}</div>`
  refreshSheet()
}

async function loadBadges(accountNumber: string): Promise<void> {
  badgesPanel.hidden = false
  try {
    const res = await getBadges(accountNumber)
    if (!res.ok) {
      // 404 while the route is not live yet (or any transient failure):
      // the honest pending line — never mock progress.
      badgesBody.innerHTML = `<p class="small muted mb-0">${esc(msg('badges-pending', 'Badges are on their way — your progress will appear here the moment the API answers.'))}</p>`
      return
    }
    const wire = parseBadges(res.data)
    if (wire === null) {
      badgesBody.innerHTML = `<p class="small muted mb-0">${esc(msg('badges-pending', 'Badges are on their way — your progress will appear here the moment the API answers.'))}</p>`
      return
    }
    renderBadges(mergeBadges(wire))
    if (!badgeViewFired) {
      badgeViewFired = true
      window.rmaEvent?.('badge_view', {})
    }
  } catch {
    badgesBody.innerHTML = `<p class="small muted mb-0">${esc(msg('badges-pending', 'Badges are on their way — your progress will appear here the moment the API answers.'))}</p>`
  }
}

function setFollowOutcome(text: string | null, tone: 'ok' | 'err' = 'err'): void {
  const el = document.getElementById('follow-outcome')
  if (el === null) return
  if (text === null) {
    el.hidden = true
    el.textContent = ''
    return
  }
  el.hidden = false
  el.textContent = text
  el.className = tone === 'ok' ? 'small mt-2 mb-0 text-ok' : 'small mt-2 mb-0'
}

let followBusy = false
async function verifyFollow(): Promise<void> {
  if (followBusy || currentAccount === '') return
  const input = document.getElementById('follow-handle') as HTMLInputElement | null
  const raw = (input?.value ?? '').trim().replace(/^@+/, '')
  if (raw === '') {
    setFollowOutcome(msg('badge-follow-err-invalid', 'Enter a valid X handle.'))
    return
  }
  followBusy = true
  const btn = document.getElementById('follow-verify') as HTMLButtonElement | null
  if (btn !== null) {
    btn.disabled = true
    btn.style.opacity = '0.5'
  }
  setFollowOutcome(null)
  window.rmaEvent?.('follow_verify_attempt', { badge: 'follow' })
  try {
    const res = await verifyFollowBadge({ accountNumber: currentAccount, handle: raw })
    const data = res.data as Record<string, unknown> | null
    if (res.ok && data !== null && (data.ok === true || data.verified === true)) {
      followVerified = true
      window.rmaEvent?.('follow_verify_pass', { badge: 'follow' })
      await loadBadges(currentAccount)
      setFollowOutcome(msg('badge-follow-verified', 'Verified — badge unlocked!'), 'ok')
    } else if (
      res.status === 503 ||
      res.status === 404 ||
      data?.error === 'feature_disabled' ||
      data?.error === 'disabled' ||
      data?.error === 'follow_verification_disabled' ||
      data?.error === 'follow_verification_not_ready'
    ) {
      // The API's feature flag is off (the cost-probe gate): honest note.
      setFollowOutcome(msg('badge-follow-coming-soon', 'Coming soon — X verification is not enabled yet.'))
    } else {
      const code = typeof data?.error === 'string' ? data.error : ''
      if (code === 'no_referral_post') {
        setFollowOutcome(msg('badge-follow-err-no-post', 'No referral post found on that timeline.'))
      } else if (code === 'not_following') {
        setFollowOutcome(msg('badge-follow-err-not-following', 'Not following us yet.'))
      } else if (code === 'invalid_handle') {
        setFollowOutcome(msg('badge-follow-err-invalid', 'Enter a valid X handle.'))
      } else {
        setFollowOutcome(msg('badge-follow-err-generic', 'Verification failed. Try again.'))
      }
    }
  } catch {
    setFollowOutcome(msg('badge-follow-err-generic', 'Verification failed. Try again.'))
  } finally {
    followBusy = false
    const b = document.getElementById('follow-verify') as HTMLButtonElement | null
    if (b !== null) {
      b.disabled = false
      b.style.opacity = ''
    }
  }
}

// Event delegation for the re-rendered grid AND the badge sheet: the
// card tap (opens the badge's bottom sheet), the Follow gate's share
// action (the existing invite-link copy), and the Verify button.
function handleBadgeClick(ev: Event): void {
  const target = ev.target as HTMLElement | null
  if (target === null) return
  const opener = target.closest('[data-badge-open]')
  if (opener !== null) {
    const id = opener.getAttribute('data-badge-open')
    if (id !== null) openBadgeSheet(id)
    return
  }
  if (target.closest('[data-badge-action="share"]') !== null) {
    void copyInviteLink()
    return
  }
  if (target.closest('#follow-verify') !== null) {
    void verifyFollow()
  }
}
badgesBody.addEventListener('click', handleBadgeClick)

async function load(): Promise<void> {
  const account = storedAccount()
  if (account === '') {
    noAccountEl.hidden = false
    return
  }
  currentAccount = account
  accountEl.value = spaced(account)
  try {
    const res = await getAccount(account)
    if (res.ok) {
      summaryPanel.hidden = false
      const data = res.data as Record<string, unknown>
      const code = typeof data.referral_code === 'string' && data.referral_code !== '' ? data.referral_code : null
      referralCode = code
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
      void loadBadges(account)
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
async function copyInviteLink(): Promise<void> {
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
}

copyBtn.addEventListener('click', () => {
  void copyInviteLink()
})
