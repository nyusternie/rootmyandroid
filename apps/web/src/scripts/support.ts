// src/scripts/support.ts — visitor support widget (framework-free): a
// floating chat button bottom-right on the app pages. CHAT-FIRST design
// (owner decision 2026-11-03): no mode picker — the panel opens straight
// onto the thread and the visitor just sends a message. Conversations are
// always created 'realtime' (anonymous); if no admin reply arrives within
// NUDGE_AFTER_MS we ask ONCE for an email — A1 (2026-12-09): the address
// now attaches server-side (POST .../email) and a one-time code is
// emailed for confirmation (.../email/verify), replacing the old
// post-into-the-thread flow (Feature A handoff §2 nudge interplay). Anonymous by design: no sign-in, no cookies. Identity is a
// 64-hex bearer token returned ONCE at creation, kept in
// localStorage['rma-support'] and presented as x-support-token. Safety:
// message bodies render via textContent only (never innerHTML); pre-wrap
// keeps multi-line formatting.
// GURU LAYER (docs/HANDOFF-2026-11-08-guru-support-chat.md §4/§4.1, amended by
// the BE-1 + api-to-web handoffs 2026-12-19): TWO agents, Sage and The
// Elder, BOTH billed from GURU balance — every turn is explicit (pick
// agent -> quote -> consent -> POST .../guru); there is NO free AI and NO
// auto-answering. There is NO escalate endpoint (grep-verified dead —
// the human path is its own surface, never an AI-to-human handoff route).
// Pending turns are NOT messages: they arrive as `pending_guru` on the poll
// payload; only terminal states (complete|failed) become thread rows with
// `author` + `guru` metadata. All USD amounts are strings rendered verbatim.
// Graceful degradation: a 404 from any Guru endpoint hides the Guru UI
// (pre-BE-1 backends) and the widget behaves exactly as before.
// GURUS' OWN CHAT (owner order 2026-12-21, admin handoff
// HANDOFF-2026-12-21-web-gurus-own-chat.md): TAB 1 is a full chat surface —
// its own input + the shared thread; the typed question posts with the
// confirmed turn. Fresh threads carry the question as the creation message
// (the create endpoint requires one — api src/lib/support.js missing_body);
// a cancelled fresh quote says plainly the message was saved to the chat,
// no human-team framing (owner ruling 2026-12-22 supersedes the old copy).
// Unsigned visitors get a real /account path on TAB 1. The launcher icon is
// SAGE for signed-in visitors; an empty GURU balance
// (verbatim zero string from the quote wire — never parsed) surfaces the
// /guru top-up CTA.
// A0 RESUME (docs/HANDOFF-2026-12-09-support-emails-web.md §2): the API
// returns the bearer token exactly ONCE, so the widget surfaces it
// deliberately — a creation-moment "save your code" card + a persistent
// copy-code row under the composer. The resume code is id ++ token (96
// hex, src/lib/support-code.ts — the poll route is addressed by id, so a
// token alone can never resume). The greeting state offers "Resume a
// previous chat" recovery; 401/404 render identically (neutral
// not-found — the API's distinct codes never reach the visitor). The
// unread badge PULSES while a response is waiting (owner ruling
// 2026-12-09).
// A3 RESUME LINK (same handoff §3, owner-ruled: the chat window IS the
// resume surface — no new page): an emailed https://rootmyandroid.com/?supportid=<token>
// link exchanges server-side (POST /v1/support/resume) for a fresh
// session-equivalent bearer; the panel auto-opens on the resumed thread.
// Every failure shape renders identically; the A0 recovery input is the
// fallback path.
import {
  createPaypalCheckout,
  createSupportConversation,
  exchangeSupportResumeToken,
  getSupportMessages,
  postSupportGuru,
  postSupportGuruQuote,
  postSupportMessage,
  setSupportEmail,
  verifySupportEmail,
} from '../lib/api.js'
import { parseResumeCode, parseResumeToken, resumeCodeFrom } from '../lib/support-code.js'
import {
  deriveThreadTitle,
  loadThreads,
  migrateSessionThread,
  removeThread as removeThreadMeta,
  saveThreads,
  upsertThread,
  type SupportThreadMeta,
} from '../lib/support-threads.js'
import { parseVerifyCode } from '../lib/support-verify.js'

interface SupportSession {
  id: string
  token: string
  nudgeDone?: boolean // email nudge already saved or dismissed
  seen?: number       // highest message id the visitor has seen (unread badge)
}

interface GuruMeta {
  name: 'Sage' | 'The Elder'
  status: 'pending' | 'complete' | 'failed'
  chargeUsd: string | null // USD string; render verbatim, never parse (§4.1-F2)
  cachedShare: number | null
}

type Author = 'visitor' | 'team' | 'sage' | 'elder' | 'hazel' | 'system'

interface SupportMessage {
  id: number
  sender: 'visitor' | 'admin' | 'system' // 'system': the api's dead-air nudge rows (admin handoff 2026-12-26, v2 §2)
  author?: Author // additive (§4.1-F1); absent on pre-Guru rows
  guru?: GuruMeta // present on Guru turns only
  body: string
  ts: number
  // Clickable choices (owner order 2026-12-23): 2-3 code-owned buttons
  // persisted on agent terminal turns by the api's choice catalog
  // (src/lib/choices.js) — rendered verbatim, never client-composed.
  // kind 'nav' routes the page; kind 'reply' sends the label as the
  // visitor's next message; kind 'guru' (the api's INTENT:gurus
  // hand-off — the 2026-12-26 conversion-leak fix: 9 Hazel hand-off
  // turns, ZERO switches, because the client type never carried the
  // kind) hands the thread to the named Resident Guru; kind 'checkout'
  // (the pending-order close, owner ruling 2027-01-01) is the in-chat
  // PayPal finish-order button — the click ALWAYS re-runs checkout (a
  // fresh order → a fresh approve_url — never an old URL) and the plan
  // id rides the choice (api choices.js). Absent on
  // legacy/failed/suppressed rows.
  choices?: {
    label: string
    kind: 'nav' | 'reply' | 'guru' | 'checkout'
    route?: string
    guru?: 'sage' | 'elder'
    plan?: string
  }[]
}

// Pending Guru turns ride the poll payload, not message rows (§4.1-D).
// STREAMING (api handoff 2026-12-29): partial carries the visible
// answer-so-far while the turn runs — null until the first content chunk;
// the terminal thread row replaces it. guru can be 'hazel' on the free
// lane (the api serializes her pending turns identically) — the widget
// renders her pending row with her own avatar/lane styling. Optional on
// the wire: an older deployed api may omit the key.
interface PendingGuru {
  guru: 'sage' | 'elder' | 'hazel'
  name: 'Sage' | 'The Elder' | 'Hazel'
  submitted_ts: number
  partial?: string | null
}

// `author` wins; legacy rows map sender 'admin' -> 'team' (§4.1-F1); the
// api's dead-air nudge rows carry their own SYSTEM class (admin handoff
// 2026-12-26, v2 §2 — never a fake agent name: a canned row stamped as an
// agent would enter future turns as words they never wrote).
function authorOf(msg: SupportMessage): Author {
  return msg.author ?? (msg.sender === 'admin' ? 'team' : msg.sender === 'system' ? 'system' : 'visitor')
}

const MAX_BODY_CHARS = 48000 // mirrors src/lib/support.js (raised 2026-11-08, handoff §4.1-E)
const CONSENT_PREVIEW_CHARS = 2000 // longer bodies get the payload-preview + consent card (§3 step 5)
const ACCOUNT_NUMBER_PATTERN = /^\d{16}$/ // 16-digit account number (digits only after stripping spaces)
// Persona avatars — the Cyberpunk 2077 cyborg makeover (owner orders
// 2027-01-01: "I WANT A 'CYBERPUNK 2077' THEME FOR ALL PERSONAS", "DO NOT
// MAKE THE PERSONAS LOOK LIKE REAL PEOPLE — THEY SHOULD LOOK LIKE CYBORGS,
// WITH ETHNICITIES"): the live /img/personas/ namespace
// (docs/HANDOFF-2027-01-01-PERSONA-MAKEOVER.md). The old
// /img/brand/*.webp files stay live until the client switch lands.
const GURU_AVATARS: Record<'sage' | 'elder' | 'hazel', { src: string; mono: string }> = {
  sage: { src: 'https://media.rootmyandroid.com/img/personas/sage.webp', mono: 'S' },
  elder: { src: 'https://media.rootmyandroid.com/img/personas/the-elder.webp', mono: 'E' },
  // HAZEL (owner ruling 2026-12-23) — the free CS agent; the cyborg avatar
  // is live in /img/personas/ and the monogram stays as the onerror fallback.
  hazel: { src: 'https://media.rootmyandroid.com/img/personas/hazel.webp', mono: 'H' },
}
const STORAGE_KEY = 'rma-support'
// The signed-in account number lives ONLY in localStorage — /account is the
// exclusive sign-in surface (owner ruling 2026-12-19, r.67); the widget
// reads it, never asks for it.
const LS_ACCOUNT = 'rma.guardian.account'
const POLL_OPEN_MS = 4000 // handoff-suggested cadence, panel open
const POLL_CLOSED_MS = 30000 // slow heartbeat while closed — powers the unread badge
// STREAMING (api handoff 2026-12-29): while a Guru turn is pending the poll
// carries partial — the growing answer, flushed at most once per second
// server-side — so the open-panel cadence tightens to 1s while a turn
// runs (the 4s open cadence would render the stream in 4s chunks).
const POLL_PENDING_MS = 1000
const NUDGE_AFTER_MS = 60000 // no admin reply within a minute ⇒ team is likely away
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/ // mirrors src/lib/support.js
const EMAIL_MAX_CHARS = 254
// Verbatim zero test for USD strings off the quote wire — a display
// decision, never numeric parsing (§4.1-F2). Matches '0', '0.00', '0.000000'.
const ZERO_USD_RE = /^0+(?:\.0+)?$/
const PLACEHOLDERS = [
  'Ask about rooting your phone…',
  'Question about your account or subscription?',
  'Payment issue? We can help…',
]

function loadSession(): SupportSession | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return null
    const parsed = JSON.parse(raw) as Partial<SupportSession>
    if (typeof parsed.id === 'string' && typeof parsed.token === 'string') {
      return parsed as SupportSession
    }
  } catch {
    // corrupted storage — start fresh
  }
  return null
}

function saveSession(session: SupportSession) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(session))
}

function clearSession() {
  localStorage.removeItem(STORAGE_KEY)
}

// Registry plumbing (owner ruling 2026-12-22): upsert/remove are wrapped
// in the same storage-try discipline as the session helpers.
function threadUpsert(id: string, token: string, title: string) {
  try {
    saveThreads(
      localStorage,
      upsertThread(loadThreads(localStorage), {
        id,
        token,
        title,
        lastTs: Math.floor(Date.now() / 1000),
      }),
    )
  } catch {
    // storage unavailable — the conversation still works, just unlisted
  }
  syncThreadButton()
}

function threadRemove(id: string) {
  try {
    saveThreads(localStorage, removeThreadMeta(loadThreads(localStorage), id))
  } catch {
    // storage unavailable — nothing to clean
  }
  syncThreadButton()
}

function el<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className?: string,
  text?: string,
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text !== undefined) node.textContent = text
  return node
}

// api.js returns a non-throwing { ok, status, data } envelope; the widget's
// error paths key on err.code. unwrap() bridges that: !ok throws an Error
// whose .code is the HTTP status string ('401', '429', ...) and whose
// .error/.data carry the response body's error slug and payload (Guru flows
// need 'account_not_found', 'insufficient_guru_balance', requiredUsd, ...).
interface ApiError extends Error {
  code?: string
  error?: string
  data?: { error?: string; [k: string]: unknown } | null
}

async function unwrap(p: Promise<{ ok: boolean; status: number; data: any }>): Promise<any> {
  const res = await p
  if (!res.ok) {
    const err: ApiError = new Error(res.data?.error || `HTTP ${res.status}`)
    err.code = String(res.status)
    err.error = res.data?.error
    err.data = res.data
    throw err
  }
  return res.data
}

function isApi404(err: unknown): boolean {
  return (err as ApiError)?.code === '404'
}

// ---- DOM ---------------------------------------------------------------

const root = el('div', 'support-widget')
root.hidden = true

// [REMOVED per owner order 2026-12-28: the permanent agent RAIL below
// replaces EVERY launcher surface — the text pill AND the floating bubble
// toggle are both gone; the rail is the one engagement entry, and it
// renders on EVERY page (Base.astro ships this module site-wide).
// Hazel's PERSONA law (2026-12-26) is superseded BY THE SAME ORDER in
// this one placement: the owner's rail spec lists Hazel first — free
// support — as a launcher tab.]
// THE PERMANENT RAIL (owner order 2026-12-28 — "EVERY PAGE MUST ENCOURAGE
// USER ENGAGEMENT"): a fixed vertical sidebar card, bottom-right, always
// visible, one tab per agent — Hazel (free support), Sage (GURU energy),
// The Elder (GURU energy). A tab expands the docked chat DIRECTLY onto
// that agent — NO tabs or picker cards inside the chat. Mobile-first:
// avatar-only circles (44px touch targets); labels join at 640px. Each
// agent eventually gets its own custom UI/UX (owner note, 2026-12-28) —
// the rail buttons are the seam those surfaces will hang from.
const rail = el('nav', 'support-rail')
rail.setAttribute('aria-label', 'Chat with us')
// The unread badge (was the bubble toggle's) rides the rail card.
const railBadge = el('span', 'support-badge')
railBadge.hidden = true
rail.appendChild(railBadge)
// The CONCIERGE wordmark (owner order 2026-12-28, the letters UPRIGHT,
// starting at the top and coming down — never rotated): a stacked brand
// column riding the bar's lower half under the top-aligned agents.
// Owner order 2026-12-29: the banner gets full contrast (font-black,
// full on-accent ink) + a subtle hairline divider rides between the
// agents and the wordmark. Owner order 2026-12-30: "REMOVE 'RMA' AND
// JUST LEAVE 'CONCIERGE' ON THE NAVBAR BUT MAKE THE FONT EXTRA BOLD AND
// LARGER — MAYBE GIVE IT A PULSE — IT NEEDS TO DRAW ATTENTION".
const railDivider = el('div', 'support-rail-divider')
rail.appendChild(railDivider)
// Owner order 2026-12-30: the wordmark is now just "Concierge" — the
// RMA prefix is GONE — and the .support-rail-brand CSS carries the
// Orbitron display face, the larger black size and the pulse. The word
// rides .support-rail-brand-word in the contrasting page token
// (near-black on the dark-mode green bar; the light theme keeps
// on-accent white per its confirmed-good ruling).
const railBrand = el('span', 'support-rail-brand')
railBrand.appendChild(el('span', 'support-rail-brand-word', 'Concierge'))
rail.appendChild(railBrand)
type RailAgent = 'hazel' | 'sage' | 'elder'
// The owner's own list order: Hazel first, then the two Residents.
const RAIL_LABELS: Record<RailAgent, { name: string; note: string; aria: string }> = {
  hazel: { name: 'Hazel', note: 'free support', aria: 'Chat with Hazel — free support' },
  sage: { name: 'Sage', note: 'GURU energy', aria: 'Chat with Sage — billed per turn in GURU' },
  elder: { name: 'The Elder', note: 'GURU energy', aria: 'Chat with The Elder — billed per turn in GURU' },
}
const railBtns: Record<RailAgent, HTMLButtonElement> = {} as Record<RailAgent, HTMLButtonElement>
for (const agent of ['hazel', 'sage', 'elder'] as RailAgent[]) {
  const btn = el('button', `support-rail-btn support-rail-${agent}`)
  btn.type = 'button'
  const spec = RAIL_LABELS[agent]
  const img = el('img') as HTMLImageElement
  img.src = GURU_AVATARS[agent].src
  img.alt = ''
  img.width = 44
  img.height = 44
  img.loading = 'lazy'
  // Asset failure must never blank the tab — the monogram tile shows.
  img.onerror = () => {
    img.remove()
    btn.insertBefore(el('span', 'support-rail-mono', GURU_AVATARS[agent].mono), btn.firstChild)
  }
  btn.appendChild(img)
  // Labels BENEATH the avatars (owner order 2026-12-28, second refinement:
  // top-aligned agents, more spacing, the names back under each avatar).
  const label = el('span', 'support-rail-label')
  label.appendChild(el('strong', '', spec.name))
  label.appendChild(el('em', '', spec.note))
  btn.appendChild(label)
  btn.setAttribute('aria-label', spec.aria)
  btn.title = `${spec.name} — ${spec.note}`
  btn.addEventListener('click', () => {
    // The tab IS the pick (owner order 2026-12-28): signed-in opens go
    // straight onto the agent. Anonymous: Hazel opens her free composer
    // lane; Sage/The Elder open the honest /account path — GURU turns
    // bill, no bypass.
    if (signedIn) selectAgent(agent)
    if (!panelOpen) openPanel()
  })
  rail.appendChild(btn)
  railBtns[agent] = btn
}

const panel = el('section', 'support-panel')
// Docked drawer (owner order 2026-12-22): the panel is ALWAYS in the DOM
// — closed = translate-x-full, open = .support-panel-open + the body push
// class. The old hidden toggle died with the pop-up panel.
panel.setAttribute('aria-label', 'Support chat')

const head = el('header', 'support-head')
const headText = el('div', 'support-head-text')
// The title, made over (owner order 2026-12-28: "24x7 Concierge" was too
// boring): a 24x7 badge + the CONCIERGE wordmark in the brand gradient
// (green → cyan). The textContent still reads "24x7 Concierge".
const headTitle = el('p', 'support-title')
headTitle.appendChild(el('span', 'support-title-badge', '24x7'))
headTitle.appendChild(document.createTextNode(' '))
headTitle.appendChild(el('span', 'support-title-main', 'Concierge'))
headText.appendChild(headTitle)
const headStatus = el('p', 'support-sub', 'No sign-in needed')
// The compact head (owner order 2026-12-28 evening: "the header is
// WASTED VERTICAL SPACE"): the status pill + the GURU pill share ONE
// pills row under the title; the agent chip shrinks INLINE beside it —
// no third full row.
const headPills = el('div', 'support-head-pills')
headPills.appendChild(headStatus)
headText.appendChild(headStatus)
// THE GURU BALANCE chip (owner order 2026-12-28: the balance was plain
// text — "bland" — it now rides a designed energy pill, tertiary-cyan
// family, linking /guru; the balance STRING stays verbatim off the quote
// wire, 6 decimals and all. Owner order 2026-12-29: the label leads —
// GURU Energy, then the bolt, then the balance).
const headBalance = el('a', 'support-guru-balance')
headBalance.href = '/guru'
headBalance.hidden = true
headBalance.appendChild(el('span', '', 'GURU Energy'))
headBalance.appendChild(el('em', '', '⚡'))
const headBalanceText = el('strong', '', '')
headBalance.appendChild(headBalanceText)
headPills.appendChild(headBalance)
headText.appendChild(headPills)
// THE ACTIVE AGENT rides the header (owner orders 2026-12-28: the
// name SMALL + NOT BOLD with the agent's DESCRIPTION under it
// ("free support" / "GURU energy") — the evening compact pass makes the
// chip INLINE: the stacked name + note beside a 36px avatar, no own
// row) — the picked Guru; Hazel for the anonymous free lane.
const headAgent = el('div', 'support-head-agent')
headAgent.hidden = true
const headAgentImg = el('img') as HTMLImageElement
headAgentImg.alt = ''
headAgentImg.width = 36
headAgentImg.height = 36
headAgentImg.loading = 'lazy'
const headAgentInfo = el('div', 'support-head-agent-info')
const headAgentName = el('span', '')
const headAgentNote = el('small', '')
headAgentInfo.appendChild(headAgentName)
headAgentInfo.appendChild(headAgentNote)
headAgent.appendChild(headAgentInfo)
headAgent.appendChild(headAgentImg)
const closeBtn = el('button', 'support-close', '×')
closeBtn.type = 'button'
closeBtn.setAttribute('aria-label', 'Close support chat')
head.appendChild(headText)
head.appendChild(headAgent)
head.appendChild(closeBtn)

const body = el('div', 'support-body')

const messagesEl = el('div', 'support-messages')
messagesEl.setAttribute('aria-live', 'polite')

const composer = el('div', 'support-composer')
const composerInput = el('textarea', 'support-input support-composer-input')
composerInput.placeholder = PLACEHOLDERS[0]
composerInput.rows = 2
composerInput.maxLength = MAX_BODY_CHARS
const sendBtn = el('button', 'btn btn-primary support-send')
sendBtn.type = 'button'
sendBtn.disabled = true
sendBtn.setAttribute('aria-label', 'Send message')
sendBtn.innerHTML =
  '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>'
composer.appendChild(composerInput)
composer.appendChild(sendBtn)

// The GUARANTEED scan quick-action (owner order 2026-12-24: “she need
// to offer a 'SCAN' button, directly in the chat”; admin handoff
// docs/HANDOFF-2026-12-24-hazel-scan-button.md): the catalog's own scan
// offer (api choices.js: 'Run the free scan' → /scan) as a PERSISTENT
// chip on Hazel's lane — visible from TAB OPEN, before any turn,
// independent of the model emitting INTENT:scan and of the greeting
// (returning sessions see it too). Composer-adjacent so it never
// scrolls away mid-thread. The click beacon is this build's funnel
// metric (hazel_scan_offer_click); rmaEvent rides sendBeacon, which
// survives the navigation that follows it.
// CONTEXT-AWARE (admin handoff 2026-12-25, the mobile dead-end funnel:
// “the guaranteed scan chip becomes context-aware — its mobile variant
// offers the app scan instead”): a phone cannot WebUSB-scan itself (the
// 12-23 ruling), so on mobile devices the chip becomes a DIRECT APK
// anchor (the Riyadh buyer's class of recovery — dead-end → app scan)
// and the beacon carries an 'app_scan' detail. Same coarse detection
// as scan.ts — MIRRORED, keep both in sync. The APK href is
// byte-identical to Download.astro's (same-source law).
const chipIsMobile =
  window.matchMedia?.('(pointer: coarse)')?.matches === true ||
  /Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)
const APP_APK_URL =
  'https://github.com/nyusternie/rootmyandroid/releases/download/android-apk/rootmyandroid.apk'
const scanChipRow = el('div', 'support-choices-row support-scan-chip-row')
let scanChip: HTMLButtonElement | HTMLAnchorElement
// The guided-install seeding (admin handoffs
// HANDOFF-2026-12-25-hazel-guided-install + -install-tracking; the api
// half rides Hazel's system prompt, live since api 487bad5): the APK
// tap fires the download auto-track with src=hazel_chat AND seeds the
// conversation — the composer lane's free auto-Hazel walks the
// sideload steps while the download runs (Android's download intercept
// keeps the page alive). The "Help me install" chip stays available
// afterward for the user who comes back stuck; the beacon
// hazel_install_guide (detail chat|panel) pairs with the tracking
// chain: offer → download(src) → guide started → app_first_open.
const INSTALL_QUESTION = "I'm downloading the Android app — how do I install it?"
function seedInstallGuide(detail: 'chat' | 'panel'): void {
  openPanel()
  window.rmaEvent?.('hazel_install_guide', detail)
  if (sending || conversationStatus === 'closed') return
  composerInput.value = INSTALL_QUESTION
  void send()
}
if (chipIsMobile) {
  const a = el('a', 'support-choice-btn', 'Scan on this phone instead')
  a.href = APP_APK_URL
  a.dataset.rmaSrc = 'hazel_chat'
  a.addEventListener('click', () => {
    window.rmaEvent?.('hazel_scan_offer_click', 'app_scan')
    helpInstallChip.hidden = false
    seedInstallGuide('chat')
  })
  scanChip = a
} else {
  const b = el('button', 'support-choice-btn', 'Run the free scan')
  b.type = 'button'
  b.addEventListener('click', () => {
    window.rmaEvent?.('hazel_scan_offer_click')
    window.location.assign('/scan')
  })
  scanChip = b
}
scanChipRow.appendChild(scanChip)
let helpInstallChip = el('button', 'support-choice-btn', 'Help me install')
if (chipIsMobile) {
  // Revealed by the APK tap (the guided-install handoff); the chip is
  // the second recovery path — the tap seeded the conversation once.
  helpInstallChip.type = 'button'
  helpInstallChip.hidden = true
  helpInstallChip.addEventListener('click', () => seedInstallGuide('chat'))
  scanChipRow.appendChild(helpInstallChip)
}

const closedNote = el('p', 'support-note', 'This conversation is closed. ')
const newChatLink = el('button', 'support-link', 'Start a new chat')
newChatLink.type = 'button'
closedNote.appendChild(newChatLink)
closedNote.hidden = true

// [REMOVED per owner ruling 2026-12-22: "REMOVE the Human Support tab
// ENTIRELY" — humans are the troubleshooting backstop, NEVER a chat
// option users pick; the 24-hour human-reply promise died with the tab.
// The old note ("Human replies can take up to 24 hours…") is gone.]

const rateNote = el('p', 'support-note', 'Slow down a little — message not sent. Try again in a minute.')
rateNote.hidden = true

const downNote = el('p', 'support-note')
downNote.appendChild(document.createTextNode('Support chat is unavailable right now — please email '))
const downMail = el('a', 'support-link', 'hello@rootmyandroid.com')
downMail.href = 'mailto:hello@rootmyandroid.com'
downNote.appendChild(downMail)
downNote.appendChild(document.createTextNode(' instead.'))
downNote.hidden = true

const staleNote = el('p', 'support-note', 'This chat session expired. ')
const staleLink = el('button', 'support-link', 'Start a new chat')
staleLink.type = 'button'
staleNote.appendChild(staleLink)
staleNote.hidden = true

const sendError = el('p', 'support-error')
sendError.hidden = true

// One-time email nudge — appears inline when no admin reply has arrived
// within NUDGE_AFTER_MS of the visitor's latest message.
const nudgeCard = el('div', 'support-nudge')
nudgeCard.hidden = true
nudgeCard.appendChild(el('p', 'support-nudge-text', 'The team looks away right now — your message is delivered and replies land here. Want their reply by email too? Leave your address and we’ll send a code to confirm it.'))
const nudgeRow = el('div', 'support-nudge-row')
const nudgeInput = el('input', 'support-input support-nudge-input')
nudgeInput.type = 'email'
nudgeInput.placeholder = 'you@example.com'
nudgeInput.maxLength = EMAIL_MAX_CHARS
nudgeInput.setAttribute('aria-label', 'Email address (optional)')
const nudgeSave = el('button', 'btn btn-primary btn-sm', 'Save')
nudgeSave.type = 'button'
const nudgeSkip = el('button', 'support-link', 'Not now')
nudgeSkip.type = 'button'
nudgeRow.appendChild(nudgeInput)
nudgeRow.appendChild(nudgeSave)
nudgeRow.appendChild(nudgeSkip)
nudgeCard.appendChild(nudgeRow)
const nudgeError = el('p', 'support-error')
nudgeError.hidden = true
nudgeCard.appendChild(nudgeError)

// A1 verify-email step (handoff §2 nudge interplay): after the nudge
// submits the address to POST .../email, this card takes over — the
// one-time code arrives by mail and is pasted back here. Reuses the nudge
// card classes (an inline ask); no new styling.
const verifyCard = el('div', 'support-nudge')
verifyCard.hidden = true
const verifyText = el('p', 'support-nudge-text')
verifyCard.appendChild(verifyText)
const verifyRow = el('div', 'support-nudge-row')
const verifyInput = el('input', 'support-input support-nudge-input')
verifyInput.type = 'text'
verifyInput.autocomplete = 'one-time-code'
verifyInput.spellcheck = false
verifyInput.maxLength = 100 // room for pasted separators; the parser strips them
verifyInput.setAttribute('aria-label', 'Verification code')
const verifyConfirm = el('button', 'btn btn-primary btn-sm', 'Confirm')
verifyConfirm.type = 'button'
verifyConfirm.disabled = true
const verifySkip = el('button', 'support-link', 'Not now')
verifySkip.type = 'button'
verifyRow.appendChild(verifyInput)
verifyRow.appendChild(verifyConfirm)
verifyRow.appendChild(verifySkip)
verifyCard.appendChild(verifyRow)
const verifyError = el('p', 'support-error')
verifyError.hidden = true
verifyCard.appendChild(verifyError)

// A0 recovery (handoff §2): the greeting state links here — new device,
// cleared storage. Accepts the 96-hex resume code (id ++ token).
const resumeLink = el('button', 'support-link', 'Resume a previous chat')
resumeLink.type = 'button'
const recoveryCard = el('div', 'support-recovery')
recoveryCard.hidden = true
recoveryCard.appendChild(
  el('p', 'support-recovery-text', 'Paste the code you saved from that chat — or the one from our reply email:'),
)
const recoveryRow = el('div', 'support-recovery-row')
const recoveryInput = el('input', 'support-input support-recovery-input')
recoveryInput.type = 'text'
recoveryInput.autocomplete = 'off'
recoveryInput.spellcheck = false
recoveryInput.maxLength = 200 // room for pasted group separators; the parser strips them
recoveryInput.placeholder = 'Paste your code'
recoveryInput.setAttribute('aria-label', 'Resume code')
const recoveryResume = el('button', 'btn btn-primary btn-sm', 'Resume chat')
recoveryResume.type = 'button'
recoveryResume.disabled = true
const recoveryCancel = el('button', 'support-link', 'Cancel')
recoveryCancel.type = 'button'
recoveryRow.appendChild(recoveryInput)
recoveryRow.appendChild(recoveryResume)
recoveryRow.appendChild(recoveryCancel)
recoveryCard.appendChild(recoveryRow)
const recoveryError = el('p', 'support-error')
recoveryError.hidden = true
recoveryCard.appendChild(recoveryError)

// A0 save-your-code row (handoff §2): persistent one-line affordance under
// the composer; the full-stakes card rides the creation moment instead.
const codeRow = el('div', 'support-code-row')
codeRow.hidden = true
codeRow.appendChild(el('span', '', 'Reopen this chat anywhere:'))
const codeCopyBtn = el('button', 'support-link', 'Copy code')
codeCopyBtn.type = 'button'
codeCopyBtn.setAttribute('aria-label', 'Copy the resume code for this chat')
const codeBox = el('span', 'support-code-box') // clipboard-fallback reveal
codeBox.hidden = true
codeRow.appendChild(codeCopyBtn)
codeRow.appendChild(codeBox)

// [REMOVED per owner order 2026-12-28: the tab row and the in-chat
// agent-picker cards are gone — the PERMANENT RAIL owns agent selection;
// the chat inside the drawer carries no tabs or pickers.]

// ---- Conversation switcher (owner ruling 2026-12-22): users with -----
// ---- Resident-Guru access keep MULTIPLE conversations and switch -----
// ---- between them easily. The registry is browser-local ({id, -------
// ---- token, title, lastTs} — the SAME per-conversation bearers the -----
// ---- single-session model used; nothing account-keyed) and the human --
// ---- tab rides the ACTIVE thread (setTab: both surfaces act on the ---
// ---- same conversation), so one switcher serves the whole widget. ----
const threadBar = el('div', 'support-thread-bar')
threadBar.hidden = true
const threadBtn = el('button', 'support-thread-btn')
threadBtn.type = 'button'
const threadLabel = el('span', 'support-thread-label', 'Conversations')
const threadCount = el('span', 'support-thread-count')
const threadCaret = el('span', 'support-thread-caret', '▾')
threadBtn.appendChild(threadLabel)
threadBtn.appendChild(threadCount)
threadBtn.appendChild(threadCaret)
const threadList = el('div', 'support-thread-list')
threadList.hidden = true
const threadNewBtn = el('button', 'support-thread-new', '＋ New conversation')
threadNewBtn.type = 'button'
threadList.appendChild(threadNewBtn)
threadBar.appendChild(threadBtn)
threadBar.appendChild(threadList)

// Agent card (TAB 1): agent picker -> quote -> consent -> run. The account
// number comes from localStorage only (r.67 — /account is the exclusive
// sign-in surface; no in-widget entry field, not even as a fallback).
// Rates are PROVISIONAL (r.58) — no per-turn price copy in the picker.
const agentCard = el('div', 'support-guru-card support-agent-card')
agentCard.hidden = true
const agentPick = el('div', 'support-guru-state')
const agentPickNote = el('p', 'support-guru-text')
agentPick.appendChild(agentPickNote)
const agentPickError = el('p', 'support-error')
agentPickError.hidden = true
agentPick.appendChild(agentPickError)
// Fresh-thread cancel note (§2.2 fallback): a TAB-1 create posts the
// question to the team BEFORE the quote — cancelling must say so plainly.
// A separate element: refreshAgentPick owns agentPickNote's text.
const agentCancelNote = el('p', 'support-note')
agentCancelNote.hidden = true
agentPick.appendChild(agentCancelNote)
// (The picker cards are gone — the permanent rail selects; the AUTOMATED
// collapse hides The Elder's RAIL TAB instead.)
// (The per-turn quote card is GONE — owner ruling 2026-12-22: no
// confirmation gate before engagements; the header balance + each
// response's receipt are the transparency.)
const agentTopUp = el('a', 'support-link', 'Top up your GURU energy →')
agentTopUp.href = '/guru'
agentTopUp.hidden = true
agentCard.appendChild(agentPick)
agentCard.appendChild(agentTopUp)
// The picker guard's hint chip (admin handoff 2026-12-26, the dead-air
// fix): an unpicked send is never a silent no-op — this chip (and, on
// send, the rail flash) points at the PERMANENT RAIL. Never blocks send.
const agentPickHint = el(
  'p',
  'support-agent-hint',
  'Pick Hazel, Sage or The Elder on the rail at the bottom-right — your question is saved to this chat.',
)
agentPickHint.hidden = true
agentCard.appendChild(agentPickHint)
// Unsigned visitors (§2.3): a real path, not a silent no-op —
// agent turns bill the GURU balance; /account is the exclusive sign-in
// surface (r.58/67).
const agentSignInCard = el('div', 'support-guru-state support-agent-signin')
agentSignInCard.appendChild(
  el(
    'p',
    'support-guru-text',
    'Resident Gurus answer here — every turn bills your GURU energy. Sign in with your account number at /account, then pick a Guru.',
  ),
)
const agentSignInLink = el('a', 'btn btn-primary btn-sm', 'Sign in at /account')
agentSignInLink.href = '/account'
agentSignInCard.appendChild(agentSignInLink)
agentCard.appendChild(agentSignInCard)

// TAB 1's own input (§2.1): pick a Resident Guru FIRST (owner copy,
// 2026-12-21: "Pick a Resident Guru, then ask your question below"),
// then type + Send — the Guru cards SELECT (no network, no billing);
// the Send triggers the quote, and the quote card is the consent gate
// (r.56: picker → quote → consent → run — nothing auto-fires). Enter
// sends, Shift+Enter makes a newline (chat convention).
const agentInputRow = el('div', 'support-composer support-agent-input-row')
const agentInput = el('textarea', 'support-input support-composer-input support-agent-input')
agentInput.placeholder = 'Pick a Guru, then type your question…'
agentInput.rows = 2
agentInput.maxLength = MAX_BODY_CHARS
const agentSendBtn = el('button', 'btn btn-primary support-send support-agent-send')
agentSendBtn.type = 'button'
agentSendBtn.disabled = true
agentSendBtn.setAttribute('aria-label', 'Ask your Guru')
agentSendBtn.innerHTML =
  '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>'
agentInputRow.appendChild(agentInput)
agentInputRow.appendChild(agentSendBtn)

// Long-payload consent card (§3 step 5): preview what will be sent, name
// the provider class, send only on explicit consent.
const consentCard = el('div', 'support-consent')
consentCard.hidden = true
const consentText = el('p', 'support-guru-text')
consentCard.appendChild(consentText)
const consentPreview = el('div', 'support-consent-preview')
consentCard.appendChild(consentPreview)
const consentRow = el('div', 'support-guru-row')
const consentSend = el('button', 'btn btn-primary btn-sm', 'Send')
consentSend.type = 'button'
const consentCancel = el('button', 'support-link', 'Cancel')
consentCancel.type = 'button'
consentRow.appendChild(consentSend)
consentRow.appendChild(consentCancel)
consentCard.appendChild(consentRow)

const view = el('div', 'support-view')
view.appendChild(messagesEl)
view.appendChild(recoveryCard)
view.appendChild(nudgeCard)
view.appendChild(verifyCard)
view.appendChild(agentCard)
view.appendChild(consentCard)
view.appendChild(scanChipRow)
view.appendChild(codeRow)
view.appendChild(sendError)
view.appendChild(closedNote)
view.appendChild(rateNote)
view.appendChild(downNote)
// THE PINNED FOOT (owner order 2026-12-28 evening: users must NOT have
// to scroll to the bottom to send a new message): BOTH composers — the
// free-lane composer and the GURU agentInputRow — live OUTSIDE the
// scroll body, pinned at the panel's bottom. The body scrolls ONLY the
// conversation + its state cards.
const foot = el('div', 'support-foot')
foot.appendChild(composer)
foot.appendChild(agentInputRow)
view.appendChild(staleNote)
body.appendChild(view)
panel.appendChild(head)
panel.appendChild(threadBar)
panel.appendChild(body)
panel.appendChild(foot)

root.appendChild(rail)
root.appendChild(panel)
document.body.appendChild(root)
root.hidden = false

// ---- State ---------------------------------------------------------------

let session: SupportSession | null = loadSession()
// Multi-conversation registry (owner ruling 2026-12-22): every thread the
// visitor starts is kept browser-locally so Guru-access users switch
// easily. The pre-existing single session seeds the registry exactly once.
try {
  if (session) {
    saveThreads(
      localStorage,
      migrateSessionThread(loadThreads(localStorage), session, Math.floor(Date.now() / 1000)),
    )
  }
} catch {
  // storage unavailable — the widget degrades to single-session mode
}
let lastMessageId = 0
let lastVisitorTs = 0 // ts of newest own message — drives the email nudge
let hasTeamMessage = false // TEAM turns only — Guru turns never suppress the email nudge (ruling 2026-11-08)
let conversationStatus: 'open' | 'closed' = 'open'
// The tab setTab last armed — new-chat/switch resets re-apply the
// picker visibility the tab owns (the fix for the picker never coming
// back on a fresh conversation, owner bug report 2026-12-23).
let activeTab: 'agent' | 'human' = 'agent'
let transparencyShown = false // the first-Sage-turn transparency note (§3 step 2)
let pendingGuru: PendingGuru | null = null
let pendingRowEl: HTMLElement | null = null
let pendingTick: ReturnType<typeof setInterval> | null = null
// §3.1 never-fail timer (owner order 2026-12-28): the pending row's
// per-second count — cleared on every row teardown/kill path and
// self-limiting if the row detaches out from under it (never a
// bare-setTimeout zombie — the test-window law).
function stopPendingTick(): void {
  if (pendingTick !== null) {
    clearInterval(pendingTick)
    pendingTick = null
  }
}
let agentBusy = false
// r.85 mode state, learned from the quote wire (the server owns billing
// either way): 'automated' = an active Guardian plan covers the turn (zero
// burn, The Elder plans, Sage executes); 'assisted' = GURU-billed, both
// agents selectable. Keyed by conversation id; one probe attempt per
// conversation.
let agentModeBy: { id: string; mode: 'automated' | 'assisted' } | null = null
let agentModeProbedFor: string | null = null
// Sign-in state (r.67): a stored account number IS the sign-in. The tab
// row renders for EVERYONE since 2026-12-21 (§2.3 — unsigned visitors get
// the Gurus tab with a real /account path); the DEFAULT differs: signed-in
// starts on the Gurus (r.57), unsigned keeps the anonymous human chat.
const signedIn = storedAccountNumber() !== undefined
let pendingAgentBody: string | null = null // TAB-1 question held for the confirmed turn
let agentTabCreated = false // fresh thread created via the TAB-1 send (create-with-body)
let agentPicked: 'sage' | 'elder' | 'hazel' | null = null // the owner's pick-then-ask flow (2026-12-21): cards select, Send runs
// Energy display (owner ruling 2026-12-22: the balance rides the chat
// header — the user self-monitors; no per-turn confirmation gate;
// 2026-12-23 branding: the display term is GURU energy — Guru⚡, the
// app chip's form). Verbatim USD string off the never-charging quote
// wire — never parsed.
let agentBalanceUsd: string | null = null
let lastBalanceMsgId = 0 // newest completed Guru turn already balance-refreshed
// Empty-GURU-balance flag from the never-charging quote wire (owner order
// 2026-12-21: surface the /guru top-up CTA proactively). Verbatim-string
// zero test — no numeric parsing ever (§4.1-F2).
let agentBalanceZero = false
let guruSupported = true // optimistic; a 404 from any Guru endpoint degrades the agent tab (pre-BE-1 backends)
let pendingConsentBody: string | null = null // long message awaiting the payload-consent card
let pollTimer: ReturnType<typeof setTimeout> | null = null
let sending = false
let resumeBusy = false
let verifyBusy = false
// Docked-drawer open state (owner order 2026-12-22): the panel never
// hides — closed is translate-x-full; open adds .support-panel-open + the
// body push class. This flag replaces every old panel.hidden read.
let panelOpen = false
// Newest Guru-answer timestamp — 2026-12-22 amendment to the 2026-11-08
// nudge ruling (owner-approved): a thread whose NEWEST message is a Guru
// answer is not "waiting" — the email nudge fires only when the newest
// message is the visitor's own, unanswered (no team reply ever, no Guru
// answer after it, and no turn mid-flight).
let lastGuruTs = 0
let pendingVerifyEmail: string | null = null // the address a code was minted for
let unread = 0
let placeholderIndex = 0
let greetingEl: HTMLElement | null = null

// ---- Thread rendering + polling ------------------------------------------

declare global {
  interface Window {
    /** Opens the support drawer on the Resident Gurus tab (set by
     * support.ts; consumed by in-page CTAs like /scan's READY TO ROOT). */
    rmaOpenGurus?: () => void
    /** Opens the support drawer seeded for Hazel's guided install —
     * the /scan dead-end panel's "Help me install" chip (scan.ts). */
    rmaOpenHazelInstall?: () => void
  }
}

function updateBadge() {
  railBadge.hidden = unread === 0
  railBadge.textContent = unread > 9 ? '9+' : String(unread)
  // Pulsing notification indicator (owner ruling 2026-12-09): a response
  // is waiting while unread > 0 (openPanel resets unread to 0).
  railBadge.classList.toggle('support-badge-pulse', unread > 0)
}

function showGreeting() {
  if (greetingEl || session) return
  // 'support-greeting' centers the intro vertically in the tall drawer
  // (owner order 2026-12-22: my-auto splits the free space above/below
  // while the greeting is the only child; it is removed on first message).
  greetingEl = el(
    'div',
    'support-msg support-msg-system support-greeting',
    'Hi! Ask us anything about rooting, your account, or payments — no sign-in, no email needed. Hazel, our free support agent, answers here instantly.',
  )
  greetingEl.appendChild(resumeLink) // A0: recovery entry rides the greeting (handoff §2)
  messagesEl.appendChild(greetingEl)
}

// Avatar + name/marker row above Guru bubbles. The image hides itself on
// error (asset not deployed yet) leaving the monogram tile as fallback.
function guruHead(author: 'sage' | 'elder' | 'hazel', name: 'Sage' | 'The Elder' | 'Hazel') {
  const head = el('div', 'support-msg-head')
  const avatar = el('span', `support-avatar support-avatar-${author}`, GURU_AVATARS[author].mono)
  const img = el('img') as HTMLImageElement
  img.src = GURU_AVATARS[author].src
  img.alt = ''
  img.loading = 'lazy'
  img.onerror = () => {
    img.remove()
  }
  avatar.appendChild(img)
  head.appendChild(avatar)
  head.appendChild(el('span', 'support-msg-label', name))
  head.appendChild(el('span', 'support-msg-tag', author === 'sage' ? 'standard' : author === 'hazel' ? 'free' : 'premium'))
  return head
}

// Clickable choices (owner order 2026-12-23: "ALL support agents offer
// 2 or 3 CHOICES at the end of each turn… CTA and funneling into our
// PAID PLAN OPTIONS"). The button sets are SERVER-OWNED — built from
// the api's code catalog (src/lib/choices.js), persisted on the message,
// rendered here VERBATIM. The model never writes buttons; the client
// never composes them. kind 'nav' routes the page; kind 'reply' sends
// the label as the visitor's next message down whichever input lane is
// active (picked Guru -> the agent flow; otherwise the free composer).
function renderChoices(row: HTMLDivElement, msg: SupportMessage) {
  if (!msg.choices?.length) return
  // Failed turns never carry choices (the api persists none) — the
  // status guard is belt-and-braces for any odd row.
  if (msg.guru?.status && msg.guru.status !== 'complete') return
  const choicesRow = el('div', 'support-choices-row')
  for (const choice of msg.choices) {
    const btn = el('button', 'support-choice-btn', choice.label)
    btn.type = 'button'
    btn.addEventListener('click', () => {
      if (choice.kind === 'nav') {
        if (choice.route) window.location.assign(choice.route)
        return
      }
      // Checkout kind — the pending-order close (owner ruling 2027-01-01:
      // "can we put their last payment option DIRECTLY IN THE CHAT? ...
      // just present them with the PAYPAL button for their pending order").
      // The click ALWAYS calls POST /v1/billing/paypal/checkout for a FRESH
      // order → a fresh approve_url (the expiry rule: an old approval URL
      // is never stored or re-opened). The plan id rides the choice (the
      // api's buildChoices materializes it from the live catalog).
      if (choice.kind === 'checkout') {
        if (typeof choice.plan !== 'string' || !choice.plan) return
        const accountNumber = storedAccountNumber()
        if (!accountNumber) {
          // No stored account (the ACCOUNT-ENTRY ruling: the number is the
          // credential the /account page owns) — the account page is where
          // it is looked up; the pending CTA lives there too.
          window.location.assign('/account')
          return
        }
        for (const b of Array.from(choicesRow.children) as HTMLButtonElement[]) b.disabled = true
        void (async () => {
          try {
            const res = await createPaypalCheckout({ accountNumber, plan: choice.plan })
            if (!res.ok || !res.data?.order_id || !res.data?.approve_url) {
              for (const b of Array.from(choicesRow.children) as HTMLButtonElement[]) b.disabled = false
              sendError.textContent =
                res.data?.error === 'paypal_not_configured'
                  ? 'Card checkout is unavailable on this account right now.'
                  : 'Could not start checkout. Please try again in a moment.'
              sendError.hidden = false
              return
            }
            window.rmaEvent?.('paypal_order_created', { plan: choice.plan, order: String(res.data.order_id) })
            window.location.assign(String(res.data.approve_url))
          } catch {
            for (const b of Array.from(choicesRow.children) as HTMLButtonElement[]) b.disabled = false
            sendError.textContent = 'Network error. Is the API reachable?'
            sendError.hidden = false
          }
        })()
        return
      }
      // Guru kind — the hand-off COMPLETES here. One shot like 'reply'
      // (the pick is done; re-clicking the row must not re-fire), then
      // TAB 1 + the sticky pick + focus. Anonymous visitors land on the
      // same tab's honest sign-in card (GURU turns are billed — no
      // bypass); the pick survives their sign-in, so the hand-off
      // resumes where it left off.
      if (choice.kind === 'guru') {
        if (choice.guru !== 'sage' && choice.guru !== 'elder') return
        for (const b of Array.from(choicesRow.children) as HTMLButtonElement[]) b.disabled = true
        window.rmaEvent?.('support_guru_choice', choice.guru)
        setTab('agent')
        selectAgent(choice.guru)
        return
      }
      // Reply kind — one shot: the row disables as the message leaves.
      for (const b of Array.from(choicesRow.children) as HTMLButtonElement[]) b.disabled = true
      if (signedIn && activeTab === 'agent' && agentPicked) {
        agentInput.value = choice.label
        syncAgentInput()
        agentSendBtn.disabled = false
        agentSendBtn.click()
      } else {
        composerInput.value = choice.label
        sendBtn.disabled = false
        sendBtn.click()
      }
    })
    choicesRow.appendChild(btn)
  }
  row.appendChild(choicesRow)
}

function renderMessage(msg: SupportMessage) {
  if (greetingEl) {
    greetingEl.remove()
    greetingEl = null
  }
  const author = authorOf(msg)
  // Track the newest Guru answer — drives the nudge amendment (2026-12-22).
  if ((author === 'sage' || author === 'elder') && msg.ts > lastGuruTs) {
    lastGuruTs = msg.ts
  }
  // A completed turn changed the balance — refresh the header display
  // silently (owner order 2026-12-22; once per turn).
  if (
    (author === 'sage' || author === 'elder') &&
    msg.guru?.status === 'complete' &&
    msg.id > lastBalanceMsgId
  ) {
    lastBalanceMsgId = msg.id
    void refreshGuruBalance()
  }
  // One-line transparency note rides the FIRST Sage turn of the thread (§3 step 2).
  if (author === 'sage' && !transparencyShown) {
    transparencyShown = true
    messagesEl.appendChild(
      el(
        'div',
        'support-msg support-msg-system',
        'Sage is a Resident Guru — it explains and guides; it never runs device commands.',
      ),
    )
  }
  const row = el('div', `support-msg support-msg-${author}`)
  if (author === 'sage' || author === 'elder' || author === 'hazel') {
    row.appendChild(
      guruHead(author, msg.guru?.name ?? (author === 'sage' ? 'Sage' : author === 'hazel' ? 'Hazel' : 'The Elder')),
    )
  }
  // The api's dead-air nudge (admin handoff 2026-12-26): a SYSTEM row —
  // the distinct system styling, no avatar, no agent-name attribution —
  // carrying the Sage/Elder pick buttons in its choices.
  if (author === 'system') row.classList.add('support-msg-nudge')
  const bubble = el('div', 'support-msg-body', msg.body)
  row.appendChild(bubble)
  // The clickable choices ride under the agent's answer (owner order
  // 2026-12-23) — before the failed-note/receipt/time rows. System rows
  // carry them too (the nudge's pick buttons — shape-gated, not
  // sender-gated, per v2 §2).
  if (author === 'sage' || author === 'elder' || author === 'hazel' || author === 'system') {
    renderChoices(row, msg)
  }
  // Failed Guru turn: apology + free retry + human-path offer; failed paid
  // turns are NOT charged (§3.1). The retry re-POSTs .../guru — no new
  // visitor message, no double charge (§4.1-D).
  if ((author === 'sage' || author === 'elder' || author === 'hazel') && msg.guru?.status === 'failed') {
    row.appendChild(
      el(
        'p',
        'support-msg-failed-note',
        author === 'sage'
          ? 'Sage could not answer that turn.'
          : author === 'hazel'
            ? 'Hazel could not answer that one — try again.'
            : 'The Elder could not answer that turn — you were not charged.',
      ),
    )
    const retryRow = el('div', 'support-retry-row')
    const retryBtn = el(
      'button',
      'support-link',
      author === 'sage' ? 'Retry Sage' : 'Retry The Elder',
    )
    retryBtn.type = 'button'
    retryBtn.addEventListener('click', () => {
      void retryGuru(author, retryBtn)
    })
    retryRow.appendChild(retryBtn)
    row.appendChild(retryRow)
  }
  // Compact receipt on completed agent turns: the charge string verbatim,
  // straight off guru.chargeUsd (§4 — the receipt rides the message; BE-1
  // amendment: chargeUsd is set on completed turns for BOTH agents).
  if ((author === 'sage' || author === 'elder') && msg.guru?.status === 'complete' && msg.guru.chargeUsd) {
    row.appendChild(
      el('p', 'support-receipt', `Charged ${msg.guru.chargeUsd} USD from GURU energy`),
    )
  }
  const time = el('time', 'support-msg-meta')
  time.dateTime = new Date(msg.ts * 1000).toISOString()
  time.textContent = new Date(msg.ts * 1000).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  })
  row.appendChild(time)
  messagesEl.appendChild(row)
  messagesEl.scrollTop = messagesEl.scrollHeight
  if (author === 'team') {
    hasTeamMessage = true
    nudgeCard.hidden = true // team is here — the nudge is moot
  }
  if (author !== 'visitor') {
    // Unread badge counts team + Sage + Elder turns (ruling 2026-11-08).
    if (!panelOpen && session && msg.id > (session.seen ?? 0)) {
      unread += 1
      updateBadge()
    }
  } else if (msg.ts > lastVisitorTs) {
    lastVisitorTs = msg.ts
  }
}

// Header identity line (owner order 2026-12-21: "Anonymous — no sign-in"
// read to SIGNED-IN visitors as their sign-in not being recognized —
// handoff §1). The human chat needs no sign-in; the Gurus bill the
// signed-in account (r.58/67).
function syncHeadStatus() {
  const balanceLive = signedIn && agentBalanceUsd !== null
  headBalance.hidden = !balanceLive
  if (balanceLive) headBalanceText.textContent = agentBalanceUsd as string
  const base = !signedIn
    ? 'No sign-in needed'
    : balanceLive
      ? '' // the chip says it — the sub goes quiet (the de-clutter law)
      : 'Signed in — the Gurus bill your account'
  headStatus.textContent = conversationStatus === 'closed' ? `${base ? base + ' · ' : ''}closed` : base
  syncHeadAgent()
}

// The ACTIVE AGENT chip (owner orders 2026-12-28 → 2026-12-29 final:
// the Guru's AVATAR AND DETAILS always ride the header, placed to the
// LEFT of the closing × — NEVER a bare header, even signed-in-unpicked):
// the picked Guru; the Resident Sage for the signed-in unpicked state
// (presence, not selection — the rail's active class still marks only a
// REAL pick); Hazel for the anonymous free lane (her auto-responder
// owns that composer).
function syncHeadAgent() {
  const active: RailAgent = agentPicked ?? (signedIn ? 'sage' : 'hazel')
  headAgentImg.src = GURU_AVATARS[active].src
  headAgentName.textContent = RAIL_LABELS[active].name
  headAgentNote.textContent = RAIL_LABELS[active].note
  headAgent.hidden = false
}

function syncStatus(status: string | undefined) {
  if (status === 'open' || status === 'closed') conversationStatus = status
  const closed = conversationStatus === 'closed'
  closedNote.hidden = !closed
  composerInput.disabled = closed
  sendBtn.disabled = closed || composerInput.value.trim() === ''
  syncHeadStatus()
  refreshAgentPick()
}

// Tab switching (r.57/68; owner ruling 1(a) 2026-12-19, extended
// 2026-12-21): TAB 1 = the Resident Gurus is the DEFAULT for signed-in
// visitors; TAB 2 = the human chat. The thread is shared — both surfaces
// act on the same conversation. The Gurus' own input lives on the agent
// tab, the human composer on the human tab; unsigned visitors get the
// agent tab too, with the /account sign-in card instead of the picker.
function setTab(tab: 'agent' | 'human') {
  activeTab = tab
  agentCard.hidden = tab !== 'agent'
  agentPick.hidden = !signedIn
  agentSignInCard.hidden = signedIn
  agentInputRow.hidden = tab !== 'agent' || !signedIn
  // Owner ruling 2026-12-23 (amending the tab removal): the composer is
  // the unsigned visitor's input — NOT a fallback. No surface ever routes
  // to humans; humans MONITOR all chats silently and intervene at their
  // own discretion. The composer becomes the free CS agent's lane
  // (auto-respond) when it ships.
  composer.hidden = tab !== 'human' && signedIn
  // The switcher lives on the Resident Gurus tab only (owner ruling
  // 2026-12-22) — the human tab keeps its single-active-thread surface.
  threadBar.hidden = tab !== 'agent'
  threadList.hidden = true
  if (tab === 'agent') {
    syncThreadButton()
    refreshAgentPick()
    void resolveAgentMode()
  }
}

// The TAB-1 input freezes while a quote is open or a turn is busy — the
// held question is the one being quoted (§2.2) — and a closed
// conversation accepts nothing.
function syncAgentInput() {
  agentInput.disabled = conversationStatus === 'closed' || agentBusy
}

// The Send button's paper-plane mark — restored whenever no Guru is
// picked (picked state carries the words: "Ask Sage").
const AGENT_SEND_ICON =
  '<svg xmlns="http://www.w3.org/2000/svg" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="22" y1="2" x2="11" y2="13"></line><polygon points="22 2 15 22 11 13 2 9 22 2"></polygon></svg>'

// Stateful Send (owner de-clutter order 2026-12-22): icon-only until a
// Guru is picked, then the button IS the confirmation — "Ask Sage" /
// "Ask The Elder". No instruction sentence needed.
function syncAgentSendLabel() {
  if (agentPicked) {
    const name = agentPicked === 'sage' ? 'Sage' : agentPicked === 'hazel' ? 'Hazel' : 'The Elder'
    agentSendBtn.textContent = `Ask ${name}`
    agentSendBtn.setAttribute('aria-label', `Ask ${name}`)
  } else {
    agentSendBtn.innerHTML = AGENT_SEND_ICON
    agentSendBtn.setAttribute('aria-label', 'Ask your Guru')
  }
}

// Pick-then-ask (owner order 2026-12-21): a Guru card tap SELECTS — no
// network, no billing — and focuses the question box. The Send button
// triggers the quote; the quote card is the consent gate (r.56).
function selectAgent(agent: 'sage' | 'elder' | 'hazel') {
  if (agentBusy || pendingGuru !== null) return
  agentPicked = agent
  agentPickHint.hidden = true // the guard's job is done once a pick lands
  railBtns.sage.classList.toggle('support-rail-btn-active', agent === 'sage')
  railBtns.elder.classList.toggle('support-rail-btn-active', agent === 'elder')
  railBtns.hazel.classList.toggle('support-rail-btn-active', agent === 'hazel')
  syncAgentSendLabel()
  refreshAgentPick()
  syncHeadAgent()
  agentInput.focus()
}

// Refresh the picker's note, disabled states, Send state and balance CTA
// from live session state. agentBalanceZero arrives from the
// never-charging quote wire (resolveAgentMode / refreshGuruBalance).
function refreshAgentPick() {
  syncAgentInput()
  if (!signedIn) return
  if (!guruSupported) {
    agentPickNote.textContent = 'The Resident Gurus are unavailable right now.'
    railBtns.sage.disabled = true
    railBtns.elder.disabled = true
    agentSendBtn.disabled = true
    return
  }
  // r.85: in AUTOMATED mode agent selection is SYSTEM-ONLY (The Elder
  // plans, Sage executes) — no GURU is charged. SUPERSEDED IN PART
  // (owner order 2026-12-29): the rail keeps ALL THREE agents VISIBLE
  // at every width (the r.95-era tab-hiding is dead — their desktop
  // ran an automated thread and lost The Elder while mobile kept it);
  // the automated no-burn + plan-covered notes below still live.
  const automated =
    agentModeBy !== null &&
    session !== null &&
    agentModeBy.id === session.id &&
    agentModeBy.mode === 'automated'
  railBtns.sage.disabled = pendingGuru !== null
  railBtns.elder.disabled = pendingGuru !== null
  // The Send button gates on: a typed question, a live thread state,
  // and no busy turn. An UNPICKED send is legal (the dead-air fix,
  // 2026-12-26): the message posts and the picker guard fires — the
  // pick is the affordance, never the blocker.
  agentSendBtn.disabled =
    conversationStatus === 'closed' ||
    agentBusy ||
    agentInput.value.trim() === '' ||
    pendingGuru !== null
  if (session && agentBalanceZero && !automated) {
    // Owner order 2026-12-21: an empty GURU energy surfaces the /guru
    // top-up CTA proactively (crypto is the only top-up rail there).
    // Owner ruling 2026-12-22: NO human-support pointing — humans are the
    // troubleshooting backstop, never a chat option; the questions are
    // saved to the thread.
    agentPickNote.textContent =
      'Your GURU energy is empty — top up on /guru, then ask the Gurus here. Your questions are saved to this chat in the meantime.'
    agentPickNote.hidden = false
    agentTopUp.hidden = false
    return
  }
  // Notes are SILENT in the default states (owner de-clutter order
  // 2026-12-22): fresh, picked, and plain-assisted say nothing — the
  // placeholder carries the pick hint and the stateful Ask button carries
  // the pick. Only ACTIONABLE notes render: the zero-balance CTA above
  // and the AUTOMATED plan-covered copy (both owner-ruled).
  if (session && automated) {
    agentPickNote.textContent =
      'Your plan covers agent turns — Sage runs them for you, and no GURU energy is charged.'
    agentPickNote.hidden = false
    return
  }
  agentPickNote.hidden = true
}

// Silent balance refresh (owner order 2026-12-22): the never-charging
// quote wire is the balance display's source — fires after each completed
// turn so the header stays current; mode + zero-CTA refresh with it.
async function refreshGuruBalance() {
  const accountNumber = storedAccountNumber()
  if (!session || !accountNumber) return
  try {
    const q = await unwrap(
      postSupportGuruQuote({ conversationId: session.id, token: session.token, guru: 'sage', accountNumber }),
    )
    if (session && (q.mode === 'automated' || q.mode === 'assisted')) {
      agentModeBy = { id: session.id, mode: q.mode }
    }
    agentBalanceZero = q.mode === 'assisted' && ZERO_USD_RE.test(String(q.balanceUsd ?? '').trim())
    agentBalanceUsd = q.balanceUsd != null ? String(q.balanceUsd) : agentBalanceUsd
  } catch {
    // silent — the display keeps its last known value
  } finally {
    syncHeadStatus()
    refreshAgentPick()
  }
}

// r.85: resolve the conversation's agent mode once per conversation from
// the never-charging quote wire (the sanctioned mode source). In AUTOMATED
// the picker collapses before any selection is offered; on failure we keep
// today's two-agent picker until a real quote answers.
async function resolveAgentMode() {
  const accountNumber = storedAccountNumber()
  if (!session || !accountNumber || agentBusy || pendingGuru !== null) return
  if (agentModeBy !== null && agentModeBy.id === session.id) return
  if (agentModeProbedFor === session.id) return
  agentModeProbedFor = session.id
  agentBusy = true
  railBtns.sage.disabled = true
  railBtns.elder.disabled = true
  try {
    const q = await unwrap(
      postSupportGuruQuote({ conversationId: session.id, token: session.token, guru: 'sage', accountNumber }),
    )
    if (session && (q.mode === 'automated' || q.mode === 'assisted')) {
      agentModeBy = { id: session.id, mode: q.mode }
    }
    // Zero-balance capture from the probe itself — the CTA shows on tab
    // entry, before any turn is attempted (owner order 2026-12-21) — and
    // the balance rides the header (owner order 2026-12-22).
    agentBalanceZero = q.mode === 'assisted' && ZERO_USD_RE.test(String(q.balanceUsd ?? '').trim())
    agentBalanceUsd = q.balanceUsd != null ? String(q.balanceUsd) : agentBalanceUsd
    syncHeadStatus()
  } catch {
    // Unknown mode: the full picker stays (assisted-style) until a quote answers.
  } finally {
    agentBusy = false
    refreshAgentPick()
  }
}

async function poll(after?: number) {
  if (!session) return
  const incremental = after !== undefined
  try {
    const data = await unwrap(
      getSupportMessages({
        conversationId: session.id,
        token: session.token,
        after,
      }),
    )
    syncStatus(data.conversation?.status)
    if (!incremental) {
      messagesEl.textContent = ''
      greetingEl = null
      pendingRowEl = null
      stopPendingTick()
      lastMessageId = 0
      lastVisitorTs = 0
      lastGuruTs = 0
      hasTeamMessage = false
      transparencyShown = false // re-inserted before the first Sage turn of the re-rendered history
    }
    for (const msg of (data.messages ?? []) as SupportMessage[]) {
      if (msg.id > lastMessageId) {
        renderMessage(msg)
        lastMessageId = msg.id
      }
    }
    // Keep the pending row pinned LAST: incremental polls append new
    // messages below it (it was appended before they existed) — e.g. the
    // terminal answer renders under the row it replaces for one frame.
    // Re-pin without rebuilding (the in-place streaming law).
    if (pendingRowEl && pendingRowEl.isConnected && pendingRowEl !== messagesEl.lastElementChild) {
      messagesEl.appendChild(pendingRowEl)
    }
    renderPendingGuru((data.pending_guru ?? null) as PendingGuru | null)
    if (panelOpen) {
      session.seen = lastMessageId
      saveSession(session)
    }
    maybeShowNudge()
  } catch (err) {
    const code = (err as { code?: string }).code
    if (code === '401' || code === '404') {
      // Stale/unknown token (e.g. DB was reset) — drop it and offer a fresh start.
      if (session) threadRemove(session.id)
      clearSession()
      session = null
      stopPolling()
      staleNote.hidden = false
      nudgeCard.hidden = true
      verifyCard.hidden = true
      composerInput.disabled = true
      sendBtn.disabled = true
      headStatus.textContent = 'Session expired'
      syncCodeRow()
    }
    // anything else: transient — the next scheduled poll retries
  }
}

function nextPollDelay(): number | null {
  // The `typeof document` guard: the poll chain self-perpetuates (each
  // completed poll schedules the next), and in the test environment the
  // timer can fire AFTER the suite tears the DOM down — without the guard
  // that fires an unhandled `document is not defined` rejection which
  // vitest turns into a CI failure (measured 2026-12-24: all 408 tests
  // green, run still red). In a real browser document always exists —
  // zero production behavior change.
  if (!session || typeof document === 'undefined' || document.visibilityState !== 'visible') return null
  if (!panelOpen) return POLL_CLOSED_MS
  // Streaming: a pending turn polls at the partial-flush cadence.
  return pendingGuru !== null ? POLL_PENDING_MS : POLL_OPEN_MS
}

function schedulePoll() {
  if (pollTimer) clearTimeout(pollTimer)
  const delay = nextPollDelay()
  if (delay === null) {
    pollTimer = null
    return
  }
  pollTimer = setTimeout(() => {
    // `|| 0`, never `|| undefined`: an undefined after is the FULL
    // re-render trigger — while the thread has no rendered messages yet
    // (lastMessageId 0) that would tear the pending row down + rebuild it
    // on EVERY scheduled poll, a per-second flicker under the streaming
    // cadence. after=0 sends the identical wire request (no suffix) and
    // renders incrementally — the pending row (and its ticker) survive.
    void poll(lastMessageId || 0).then(schedulePoll)
  }, delay)
}

function stopPolling() {
  if (pollTimer) clearTimeout(pollTimer)
  pollTimer = null
}

// ---- Email nudge ----------------------------------------------------------

function nudgeDue(): boolean {
  return !!(
    session &&
    !session.nudgeDone &&
    verifyCard.hidden && // the verify card owns the flow while it is open
    conversationStatus === 'open' &&
    lastVisitorTs > 0 &&
    // 2026-12-22 amendment: only an UNANSWERED visitor message nags — the
    // newest thread activity must be the visitor's own (a Guru answer or a
    // mid-flight turn means someone IS responding).
    lastVisitorTs > lastGuruTs &&
    pendingGuru === null &&
    !hasTeamMessage &&
    Date.now() / 1000 - lastVisitorTs >= NUDGE_AFTER_MS / 1000
  )
}

function maybeShowNudge() {
  if (nudgeCard.hidden && nudgeDue()) nudgeCard.hidden = false
}

// Slow tick covers "sent, then waited" without any new poll activity.
// Same timer-outlives-DOM guard class as the rotator below.
setInterval(() => {
  if (typeof document === 'undefined') return
  maybeShowNudge()
}, 10000)

function markNudgeDone() {
  nudgeCard.hidden = true
  if (session) {
    session.nudgeDone = true
    saveSession(session)
  }
}

// ---- A1 verify-email (handoff §2 nudge interplay) -------------------------
// The nudge no longer posts the address into the thread: it attaches
// server-side (POST .../email) and a one-time code is emailed; the verify
// card below takes over. nudgeDone is deliberately NOT set on mint — a
// visitor who abandons mid-flow still gets the nudge back next visit so
// the flow can complete (the code lives 24 h server-side); "Not now" and
// a successful verify are the only paths that retire the ask.

function showVerifyCard(email: string) {
  pendingVerifyEmail = email
  verifyText.textContent = `We sent a code to ${email} — paste it below so the team's reply can reach your inbox too.`
  verifyInput.value = ''
  verifyError.hidden = true
  verifyConfirm.disabled = true
  nudgeCard.hidden = true
  verifyCard.hidden = false
  verifyInput.focus()
}

function showEmailConfirmed(email: string) {
  verifyCard.hidden = true
  nudgeCard.hidden = true
  const note = el(
    'p',
    'support-msg support-msg-system',
    `${email} confirmed — the team's reply will reach your inbox.`,
  )
  messagesEl.appendChild(note)
  messagesEl.scrollTop = messagesEl.scrollHeight
}

async function confirmEmailCode() {
  const code = parseVerifyCode(verifyInput.value)
  verifyError.hidden = true
  if (!code || !session || verifyBusy) return
  verifyBusy = true
  verifyConfirm.disabled = true
  try {
    const data = await unwrap(
      verifySupportEmail({ conversationId: session.id, token: session.token, code }),
    )
    pendingVerifyEmail = null
    window.rmaEvent?.('support_email_verified')
    showEmailConfirmed(String(data.email))
    markNudgeDone()
  } catch (err) {
    const e = err as ApiError
    if (e?.code === '400') {
      // Uniform invalid_code server-side (malformed/unknown/expired are
      // indistinguishable) — one neutral message, never a distinction.
      verifyError.textContent = 'That code doesn’t match — check the email we sent you.'
      verifyError.hidden = false
    } else if (e?.code === '401' || e?.code === '404') {
      // Stale session (e.g. the conversation's bearer was rotated by a
      // resume-link exchange on another device) — same neutral handling
      // as every other flow.
      verifyError.textContent = 'This chat session expired — start a new chat to reach the team.'
      verifyError.hidden = false
    } else {
      verifyError.textContent = e?.message || 'Could not confirm — try again.'
      verifyError.hidden = false
    }
  } finally {
    verifyBusy = false
    verifyConfirm.disabled = parseVerifyCode(verifyInput.value) === null
  }
}

async function saveEmail() {
  const email = nudgeInput.value.trim()
  nudgeError.hidden = true
  if (!EMAIL_PATTERN.test(email)) {
    nudgeError.textContent = 'Enter a valid email address.'
    nudgeError.hidden = false
    return
  }
  if (!session || sending) return
  sending = true
  nudgeSave.disabled = true
  try {
    // A1 (handoff §2 nudge interplay): the address attaches server-side
    // and a one-time code is emailed — NOT posted into the thread anymore.
    const data = await unwrap(
      setSupportEmail({ conversationId: session.id, token: session.token, email }),
    )
    nudgeInput.value = ''
    window.rmaEvent?.('support_email')
    if (data.email_verified === true) {
      // Re-submitting an already-confirmed address: the server sent no new
      // mail — just confirm and retire the nudge.
      pendingVerifyEmail = null
      showEmailConfirmed(String(data.email))
      markNudgeDone()
    } else {
      showVerifyCard(String(data.email))
    }
  } catch (err) {
    const e = err as ApiError
    if (e?.code === '429') {
      // One code mint per conversation per hour, server-side (api §2) — a
      // code is already out there; the verify input can still confirm it.
      nudgeError.textContent =
        'A code was already sent recently — check your inbox, or try again within the hour.'
      nudgeError.hidden = false
      if (session && pendingVerifyEmail) showVerifyCard(pendingVerifyEmail)
    } else {
      nudgeError.textContent = e?.message || 'Could not save — try again.'
      nudgeError.hidden = false
    }
  } finally {
    sending = false
    nudgeSave.disabled = false
  }
}

// ---- A0 resume: save-your-code + recovery (handoff §2) --------------------

// The code row tracks the session's existence; the codeBox reveal is reset
// with it (it can only ever hold the current session's code or nothing).
function syncCodeRow() {
  codeRow.hidden = !session
  if (!session) {
    codeBox.hidden = true
    codeBox.textContent = ''
  }
}

async function copyCodeToClipboard(reveal: HTMLElement, btn: HTMLButtonElement) {
  if (!session) return
  const code = resumeCodeFrom(session.id, session.token)
  try {
    await navigator.clipboard.writeText(code)
    btn.textContent = 'Copied!'
    window.rmaEvent?.('support_code_copy')
    setTimeout(() => {
      btn.textContent = 'Copy code'
    }, 2500)
  } catch {
    // Clipboard blocked (permission/insecure context) — reveal the raw code
    // selected so the visitor can copy it manually.
    reveal.hidden = false
    reveal.textContent = code
    const range = document.createRange()
    range.selectNodeContents(reveal)
    const sel = window.getSelection()
    sel?.removeAllRanges()
    sel?.addRange(range)
    btn.textContent = 'Press Ctrl+C'
  }
}

// Creation-moment line (A0 §2, amended 2026-12-22 — owner de-clutter
// order): ONE compact system row pointing at the persistent code row —
// the 96-hex wall is gone; the copy button + the codeRow's clipboard-
// fallback reveal carry the value. The token still surfaces exactly
// once, at creation.
function showSaveCodeCard() {
  if (!session) return
  const card = el('div', 'support-msg support-msg-system support-save-code')
  card.appendChild(el('span', '', 'Chat saved — reopen it on any device with the code below.'))
  const copyBtn = el('button', 'btn btn-primary btn-sm', 'Copy code')
  copyBtn.type = 'button'
  copyBtn.setAttribute('aria-label', 'Copy the resume code for this chat')
  copyBtn.addEventListener('click', () => {
    void copyCodeToClipboard(codeBox, copyBtn)
  })
  card.appendChild(copyBtn)
  messagesEl.appendChild(card)
  messagesEl.scrollTop = messagesEl.scrollHeight
}

function showRecovery() {
  recoveryInput.value = ''
  recoveryError.hidden = true
  recoveryResume.disabled = true
  recoveryCard.hidden = false
  recoveryInput.focus()
}

function hideRecovery() {
  recoveryCard.hidden = true
}

// Shared core for BOTH resume paths: exchange an emailed resume token
// (64-hex) for a fresh session-equivalent bearer. The exchange rotates
// the conversation's bearer server-side, so any previously stored
// session is wholly replaced.
async function applyResumeToken(token: string): Promise<void> {
  const data = await unwrap(exchangeSupportResumeToken({ token }))
  clearSession()
  session = { id: String(data.conversation_id), token: String(data.token) }
  saveSession(session)
  // The exchange rotates the bearer — the registry row refreshes with it
  // (owner ruling 2026-12-22), keeping the thread's known title.
  let resumedTitle = 'Resumed conversation'
  try {
    resumedTitle =
      loadThreads(localStorage).find((x) => x.id === session?.id)?.title ?? resumedTitle
  } catch {
    // storage unavailable — default title
  }
  threadUpsert(session.id, session.token, resumedTitle)
  syncCodeRow()
}

// The recovery input accepts BOTH shapes (owner ruling 2026-12-09,
// smoke-test session): the 96-hex save-code (id ++ session token) and
// the 64-hex resume token pasted from an A2 reply email.
function recoveryInputValid(): boolean {
  return (
    parseResumeCode(recoveryInput.value) !== null ||
    parseResumeToken(recoveryInput.value) !== null
  )
}

async function resumeWithCode() {
  const raw = recoveryInput.value
  const parsed = parseResumeCode(raw)
  const emailToken = parsed ? null : parseResumeToken(raw)
  recoveryError.hidden = true
  if (!parsed && !emailToken) {
    recoveryError.textContent = 'That code doesn’t look right — copy it again as one block.'
    recoveryError.hidden = false
    return
  }
  if (session || resumeBusy) return
  resumeBusy = true
  recoveryResume.disabled = true
  try {
    if (parsed) {
      // Probe the pair BEFORE storing anything — a failed resume must
      // leave the widget exactly as it was. 401 and 404 render
      // identically here (handoff §2): the API's distinct codes never
      // reach the visitor.
      await unwrap(getSupportMessages({ conversationId: parsed.id, token: parsed.token, after: undefined }))
      session = { id: parsed.id, token: parsed.token }
      saveSession(session)
      // A resumed thread joins the registry (owner ruling 2026-12-22) —
      // an already-known id keeps its title, an unknown pair is named as
      // a resume.
      let resumedTitle = 'Resumed conversation'
      try {
        resumedTitle =
          loadThreads(localStorage).find((x) => x.id === parsed.id)?.title ?? resumedTitle
      } catch {
        // storage unavailable — default title
      }
      threadUpsert(parsed.id, parsed.token, resumedTitle)
    } else if (emailToken) {
      // The reply-email code: exchanges server-side instead of probing
      // the poll route (a resume token is not a session bearer).
      await applyResumeToken(emailToken)
    }
    hideRecovery()
    syncCodeRow()
    window.rmaEvent?.('support_resume')
    await poll() // full history render through the existing pipeline
    schedulePoll()
    composerInput.focus()
  } catch (err) {
    const code = (err as { code?: string }).code
    if (code === '401' || code === '404') {
      recoveryError.textContent = 'We couldn’t find that chat — check the code, or start a new one.'
      recoveryError.hidden = false
      window.rmaEvent?.('support_resume_fail', { reason: 'not_found' })
    } else {
      recoveryError.textContent = 'Could not reach the server — try again.'
      recoveryError.hidden = false
    }
  } finally {
    resumeBusy = false
    recoveryResume.disabled = !recoveryInputValid()
  }
}

// ---- A3: the magic resume link (handoff §3) -------------------------------
// Owner-ruled: the chat window IS the resume surface — an emailed
// https://rootmyandroid.com/?supportid=<token> link exchanges
// server-side for a fresh session-equivalent bearer and the panel
// auto-opens on the resumed thread. Every failure shape renders
// identically (the API answers a uniform 404); the A0 recovery input is
// the fallback path. Param RENAMED from ?resume= by the owner later the
// same day (smoke-test session) so the URL self-describes its purpose
// and tells one story with the mail's pasteable code — the value is the
// same 64-hex token either way, so the old param stays honored as a
// silent fallback.

const RESUME_PARAM = 'supportid'
const LEGACY_RESUME_PARAM = 'resume'
const RESUME_TOKEN_RE = /^[0-9a-f]{64}$/

function resumeTokenFromUrl(): string | null {
  try {
    const params = new URLSearchParams(window.location.search)
    const raw = params.get(RESUME_PARAM) ?? params.get(LEGACY_RESUME_PARAM)
    if (!raw) return null
    const token = raw.trim().toLowerCase()
    return RESUME_TOKEN_RE.test(token) ? token : null
  } catch {
    return null
  }
}

async function resumeFromLink(token: string) {
  resumeBusy = true
  try {
    await applyResumeToken(token)
    window.rmaEvent?.('support_resume_link')
    // Spend the link param on success: the session is stored, and a spent
    // token must not linger in the URL bar (refresh would re-exchange;
    // shared screens must not keep it).
    try {
      history.replaceState(null, '', window.location.pathname)
    } catch {
      // no History API — the param just stays, harmless
    }
    openPanel() // auto-open directly on the resumed thread (owner ruling)
  } catch (err) {
    const code = (err as { code?: string }).code
    // The chat window is the resume surface — failures land here too.
    openPanel()
    showRecovery()
    if (code === '404') {
      // Uniform not-found for unknown/expired/rotated tokens — the same
      // neutral rendering as every other resume failure.
      recoveryError.textContent = 'We couldn’t open that chat from this link — it may have expired.'
      recoveryError.hidden = false
      window.rmaEvent?.('support_resume_link_fail', { reason: 'not_found' })
    } else {
      recoveryError.textContent = 'Could not reach the server — try the code path instead.'
      recoveryError.hidden = false
    }
  } finally {
    resumeBusy = false
  }
}

// ---- Guru turns (both agents billed, explicit turns only) ----------------
// Contract: docs/HANDOFF-2026-11-08-guru-support-chat.md §4/§4.1.

// Pending turns ride the poll payload (pending_guru), never message rows
// (§4.1-D) — render/replace a thinking row pinned to the end of the thread.
// Typical waits: Sage ~4-5 s, The Elder ~5-9 s; large logcat payloads up to
// ~2 min on Sage (§3.1) — the hint appears once the wait gets long.
// STREAMING (api handoff 2026-12-29): while the turn is pending, partial
// carries the visible answer-so-far. Null → the thinking line only;
// non-null → the growing answer renders in the agent's own bubble styling
// ABOVE the §3.1 timer line (the wait stays visible mid-answer). The
// growth update is IN PLACE — the row, its head, and the ticker survive
// every poll (a remove/recreate per poll would flicker mid-stream and
// scroll-jack), and the panel auto-scrolls only while the visitor is
// pinned to the bottom. Terminal: pending clears + the thread row lands
// (the poll renders messages before the pending row is removed).
let pendingBodyEl: HTMLElement | null = null
let pendingThinkingEl: HTMLElement | null = null
let pendingPartialLast: string | null = null
function renderPendingGuru(pg: PendingGuru | null) {
  const partial = pg && typeof pg.partial === 'string' && pg.partial ? pg.partial : null
  const sameRow =
    pg !== null &&
    pendingRowEl !== null &&
    pendingRowEl.isConnected &&
    pendingGuru !== null &&
    pendingGuru.guru === pg.guru
  pendingGuru = pg
  refreshAgentPick()
  if (!pg) {
    stopPendingTick()
    if (pendingRowEl) {
      pendingRowEl.remove()
      pendingRowEl = null
    }
    pendingBodyEl = null
    pendingThinkingEl = null
    pendingPartialLast = null
    return
  }
  if (sameRow) {
    // In-place growth: swap only the body text; the row + the §3.1 timer
    // line + the 1s ticker survive untouched.
    if (partial !== pendingPartialLast) {
      const pinned = messagesEl.scrollHeight - messagesEl.scrollTop - messagesEl.clientHeight < 80
      pendingPartialLast = partial
      if (partial === null) {
        pendingBodyEl?.remove()
        pendingBodyEl = null
      } else if (pendingBodyEl) {
        pendingBodyEl.textContent = partial
      } else if (pendingThinkingEl) {
        pendingBodyEl = el('div', 'support-msg-body', partial)
        pendingRowEl!.insertBefore(pendingBodyEl, pendingThinkingEl)
      }
      if (pinned) messagesEl.scrollTop = messagesEl.scrollHeight
    }
    return
  }
  stopPendingTick()
  if (pendingRowEl) {
    pendingRowEl.remove()
    pendingRowEl = null
  }
  pendingBodyEl = null
  pendingThinkingEl = null
  pendingPartialLast = partial
  const row = el('div', `support-msg support-msg-${pg.guru}`)
  row.appendChild(guruHead(pg.guru, pg.name))
  if (partial !== null) {
    pendingBodyEl = el('div', 'support-msg-body', partial)
    row.appendChild(pendingBodyEl)
  }
  // §3.1: the wait is VISIBLE — a per-second count off submitted_ts
  // (locale-neutral digits ride a bare span inside .support-thinking,
  // inheriting its token pair — zero new CSS; the 90s api-side cap +
  // provider fallback ride the api lane, the long-wait hint stays honest).
  const waitedS = Math.max(0, Math.floor(Date.now() / 1000 - (pg.submitted_ts || 0)))
  const hint = waitedS >= 90 ? ' — large logs can take a couple of minutes' : ''
  const thinking = el('div', 'support-thinking')
  thinking.appendChild(el('span', '', `${pg.name} is thinking… `))
  const tickEl = el('span', '', `${waitedS}s`)
  thinking.appendChild(tickEl)
  if (hint) thinking.appendChild(el('span', '', hint))
  row.appendChild(thinking)
  pendingThinkingEl = thinking
  messagesEl.appendChild(row)
  pendingRowEl = row
  messagesEl.scrollTop = messagesEl.scrollHeight
  pendingTick = setInterval(() => {
    if (!pendingRowEl || !pendingGuru || !tickEl.isConnected) {
      stopPendingTick()
      return
    }
    tickEl.textContent = `${Math.max(0, Math.floor(Date.now() / 1000 - (pendingGuru.submitted_ts || 0)))}s`
  }, 1000)
}

// A 404 from any Guru endpoint means the deployed backend predates BE-1 —
// degrade the agent tab to its unavailable note.
function guruCapabilityLost() {
  if (!guruSupported) return
  guruSupported = false
  refreshAgentPick()
}

function guruErrorText(err: unknown, fallback: string): string {
  const e = err as ApiError
  if (e?.error === 'guru_turn_pending') return 'A Guru turn is already running in this conversation.'
  if (e?.error === 'conversation_closed') return 'This conversation is closed.'
  return (err as Error)?.message || fallback
}

function handleGuruError(err: unknown, target: HTMLElement) {
  const e = err as ApiError
  if (e?.error === 'account_not_found') {
    target.textContent = 'Account not found — check the 16-digit number and try again. No charge was made.'
    target.hidden = false
    return
  }
  if (isApi404(err)) {
    guruCapabilityLost()
    return
  }
  if (e?.error === 'insufficient_guru_balance' || e?.code === '402') {
    const d = e?.data ?? {}
    // USD strings verbatim — never arithmetic on them (§4.1-F2).
    target.textContent = `Insufficient GURU energy — this turn is estimated at ${String(d.requiredUsd ?? '?')} USD; your energy is ${String(d.balanceUsd ?? '?')} USD.`
    target.hidden = false
    agentTopUp.hidden = false
    return
  }
  target.textContent = guruErrorText(err, 'Could not reach the Guru — try again.')
  target.hidden = false
}

// ---- Agent flow (TAB 1): picker -> quote -> consent -> run (r.55/56/57) --

function hideAgentCard() {
  agentCard.hidden = true
}

// §2.2 fallback: the fresh-thread question already went to the team as
// the creation message — say so plainly wherever the turn dies.
function showAgentWentToTeamNote() {
  agentTabCreated = false
  agentCancelNote.textContent =
    'Your question was saved to this chat — no charge. Ask our Resident Gurus anytime for instant answers.'
  agentCancelNote.hidden = false
}

// ---- Ask a Guru (owner ruling 2026-12-22: NO per-turn confirmation ----
// ---- gate — amends r.56; the balance + per-response cost are the -----
// ---- transparency, the user self-monitors) -----------------------------
// Send = the question posts + the turn fires, one action, zero
// interstitials. Fresh threads carry the question as the creation message
// (the create endpoint requires one — api support.js missing_body). The
// never-charging quote wire remains the SILENT source for the balance
// display, the r.85 AUTOMATED collapse and the zero-balance CTA.
async function askAgent(agent: 'sage' | 'elder' | 'hazel') {
  if (agentBusy) return
  const accountNumber = storedAccountNumber()
  if (!accountNumber) return
  if (!session && agentInput.value.trim() === '') return
  agentBusy = true
  railBtns.sage.disabled = true
  railBtns.elder.disabled = true
  agentPickError.hidden = true
  agentCancelNote.hidden = true
  // The fresh-thread fact for THIS turn — captured locally so no render/
  // switch reset of agentTabCreated can race the catch below (the 402
  // note regression, CI 51228604386).
  let createdFreshThread = false
  try {
    let conv = session
    if (!conv) {
      const body = agentInput.value.trim()
      try {
        // Realtime — identical to the human-tab create; the stored account
        // rides so the pending-order row + checkout choice can render
        // (owner order 2027-01-01: the in-chat PayPal button).
        const data = await unwrap(
          createSupportConversation({
            mode: 'realtime',
            body,
            email: undefined,
            accountNumber: storedAccountNumber(),
            // The agent lane opts out of the free Hazel auto-respond
            // (owner ruling 2026-12-23) — the picker's own turn answers.
            agentLane: true,
          }),
        )
        conv = { id: String(data.conversation_id), token: String(data.token) }
        session = conv
        saveSession(session)
        threadUpsert(conv.id, conv.token, deriveThreadTitle(body))
        syncCodeRow()
        window.rmaEvent?.('support_start', { mode: 'realtime' })
        agentTabCreated = true
        createdFreshThread = true
        agentInput.value = ''
        staleNote.hidden = true // the fresh thread is live — expiry notes die
        await poll(lastMessageId || undefined) // renders the question in the thread
        schedulePoll()
        showSaveCodeCard() // A0: the bearer is surfaced exactly once, at creation
      } catch (err) {
        // Creation mirrors send()'s error mapping — the visitor sees the
        // same notes as the human-tab path.
        const code = (err as { code?: string }).code ?? ''
        if (code === '503' || code === 'support_not_configured') {
          downNote.hidden = false
        } else if (code === '429') {
          rateNote.hidden = false
          setTimeout(() => {
            rateNote.hidden = true
          }, 15000)
        } else {
          agentPickError.textContent = (err as Error).message || 'Could not send — try again.'
          agentPickError.hidden = false
        }
        return
      }
      pendingAgentBody = null // the question went in as the creation message
    } else {
      // Existing thread: the typed question posts as a regular visitor
      // message right before the turn fires (§2.1: one thread is the
      // agent's memory; §2.4: staff-queue parity is intended).
      pendingAgentBody = agentInput.value.trim() || null
    }
    if (pendingAgentBody) {
      await unwrap(
        postSupportMessage({ conversationId: conv.id, token: conv.token, body: pendingAgentBody, agentLane: true }),
      )
      pendingAgentBody = null
      agentInput.value = ''
    }
    await unwrap(
      postSupportGuru({
        conversationId: conv.id,
        token: conv.token,
        guru: agent,
        // r.67: both agents bill the account number from localStorage.
        accountNumber,
      }),
    )
    window.rmaEvent?.('support_guru_ask', { guru: agent })
    hideAgentCard()
    await poll(lastMessageId || undefined) // picks up pending_guru
    schedulePoll()
  } catch (err) {
    handleGuruError(err, agentPickError)
    // A fresh-thread question already went to the team — the turn dying
    // (network, capability loss, insufficient balance) must still say so.
    if (agentTabCreated || createdFreshThread) showAgentWentToTeamNote()
  } finally {
    agentBusy = false
    refreshAgentPick()
  }
}

// The picker guard (admin handoff 2026-12-26, retargeted to the rail
// 2026-12-28): the rail is always on screen — onSend flashes it (never a
// scroll-jack); the typing arm shows the chip alone.
function showAgentPickHint(onSend: boolean) {
  agentPickHint.hidden = false
  if (onSend) {
    rail.classList.add('support-rail-flash')
    setTimeout(() => rail.classList.remove('support-rail-flash'), 1600)
  }
}

// The unpicked TAB-1 send (admin handoff 2026-12-26, the dead-air fix):
// the typed question posts to the thread (agent_lane: true — the api's
// system nudge answers it server-side with the Sage/Elder pick buttons)
// and the guard fires. NEVER a silent no-op, NEVER a turn without a pick.
async function sendAgentUnpicked() {
  if (agentBusy) return
  const body = agentInput.value.trim()
  if (!body) return
  agentBusy = true
  showAgentPickHint(true)
  agentCancelNote.hidden = true
  agentPickError.hidden = true
  let createdFreshThread = false
  try {
    if (!session) {
      try {
        // Realtime — identical to the picked-lane create; the stored
        // account rides (owner order 2027-01-01); agentLane keeps the
        // free Hazel auto-responder off this lane (owner ruling
        // 2026-12-23) so the GURU nudge owns the silence.
        const data = await unwrap(
          createSupportConversation({
            mode: 'realtime',
            body,
            email: undefined,
            accountNumber: storedAccountNumber(),
            agentLane: true,
          }),
        )
        session = { id: String(data.conversation_id), token: String(data.token) }
        saveSession(session)
        threadUpsert(session.id, session.token, deriveThreadTitle(body))
        syncCodeRow()
        window.rmaEvent?.('support_start', { mode: 'realtime' })
        agentTabCreated = true
        createdFreshThread = true
        agentInput.value = ''
        staleNote.hidden = true
      } catch (err) {
        // Creation mirrors askAgent's error mapping — same notes, same tone.
        const code = (err as { code?: string }).code ?? ''
        if (code === '503' || code === 'support_not_configured') {
          downNote.hidden = false
        } else if (code === '429') {
          rateNote.hidden = false
          setTimeout(() => {
            rateNote.hidden = true
          }, 15000)
        } else {
          agentPickError.textContent = (err as Error).message || 'Could not send — try again.'
          agentPickError.hidden = false
        }
        return
      }
    } else {
      await unwrap(
        postSupportMessage({ conversationId: session.id, token: session.token, body, agentLane: true }),
      )
      agentInput.value = ''
    }
    await poll(lastMessageId || undefined) // renders the question; the api nudge lands server-side
    schedulePoll()
    // A0 rides LAST on a fresh thread — askAgent's order exactly: the
    // full poll WIPES the thread before re-rendering history, so the
    // save-code card must append after it.
    if (createdFreshThread) showSaveCodeCard()
  } catch (err) {
    agentPickError.textContent = (err as Error).message || 'Could not send — try again.'
    agentPickError.hidden = false
    if (createdFreshThread) showAgentWentToTeamNote()
  } finally {
    agentBusy = false
    refreshAgentPick()
  }
}

// The signed-in account number from localStorage (r.67) — validated
// against the 16-digit pattern; unreadable storage or an absent/garbled
// value yields undefined and the backend answers 400 missing_account_number.
function storedAccountNumber(): string | undefined {
  try {
    const n = localStorage.getItem(LS_ACCOUNT)
    return n !== null && ACCOUNT_NUMBER_PATTERN.test(n) ? n : undefined
  } catch {
    return undefined
  }
}

// Failed-turn retry (owner ruling 2026-11-08): a re-POST replaces the
// failed job — no new visitor message, no double charge (§4.1-D).
async function retryGuru(author: 'sage' | 'elder' | 'hazel', btn: HTMLButtonElement) {
  if (!session || agentBusy) return
  const accountNumber = storedAccountNumber()
  if (!accountNumber) return
  agentBusy = true
  btn.disabled = true
  sendError.hidden = true
  try {
    await unwrap(
      postSupportGuru({
        conversationId: session.id,
        token: session.token,
        guru: author,
        // r.67: both agents bill the account number from localStorage;
        // undefined → backend 400s missing_account_number (handleGuruError).
        accountNumber,
      }),
    )
    window.rmaEvent?.('support_guru_retry', { guru: author })
    await poll(lastMessageId || undefined)
    schedulePoll()
  } catch (err) {
    handleGuruError(err, sendError)
  } finally {
    agentBusy = false
    btn.disabled = false
  }
}

// ---- Long-payload consent (§3 step 5) -------------------------------------

function showConsent(body: string) {
  pendingConsentBody = body
  // r.55 (2026-12-19): no free auto-answering Sage — visitor messages reach
  // the human team only; agent turns are a separate, explicit action. The
  // old "processed by Sage" consent copy died with auto-answer.
  consentText.textContent = `This message is ${body.length.toLocaleString()} characters. It will be posted to your support thread. No account or email is attached.`
  consentPreview.textContent = body.length > 1200 ? `${body.slice(0, 1200)}…` : body
  consentSend.textContent = 'Send to the team'
  consentCard.hidden = false
}

function hideConsent() {
  pendingConsentBody = null
  consentCard.hidden = true
}

// ---- Conversation switching (owner ruling 2026-12-22) --------------------

// Relative activity label for the switcher rows — coarse buckets only.
function threadAgo(ts: number): string {
  const s = Math.max(0, Math.floor(Date.now() / 1000) - ts)
  if (s < 60) return 'just now'
  if (s < 3600) return `${Math.floor(s / 60)}m ago`
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`
  return `${Math.floor(s / 86400)}d ago`
}

// The bar label shows the ACTIVE thread's title (or the plain word when
// no thread is active); the count badge is the registry size.
function syncThreadButton() {
  let threads: SupportThreadMeta[] = []
  try {
    threads = loadThreads(localStorage)
  } catch {
    // storage unavailable — empty registry, label stays plain
  }
  const active = session ? threads.find((x) => x.id === session?.id) : undefined
  threadLabel.textContent = active ? active.title : 'Conversations'
  threadCount.textContent = threads.length > 0 ? String(threads.length) : ''
  threadCount.hidden = threads.length === 0
}

function renderThreadList() {
  threadList.textContent = ''
  threadList.appendChild(threadNewBtn)
  let threads: SupportThreadMeta[] = []
  try {
    threads = loadThreads(localStorage)
  } catch {
    // storage unavailable — the list shows the new-chat entry only
  }
  for (const meta of threads) {
    const row = el('button', 'support-thread-row')
    row.type = 'button'
    if (session?.id === meta.id) row.classList.add('support-thread-row-active')
    row.appendChild(el('span', 'support-thread-title', meta.title))
    row.appendChild(el('span', 'support-thread-time', threadAgo(meta.lastTs)))
    row.addEventListener('click', () => {
      threadList.hidden = true
      switchThread(meta.id)
    })
    threadList.appendChild(row)
  }
}

// Switch the active conversation to a registry row: swap the session
// bearer, reset every per-thread surface, and re-render the full history
// through the standard poll pipeline (its non-incremental branch owns the
// render-state reset). The human tab follows automatically — both
// surfaces act on the same conversation.
function switchThread(id: string) {
  let meta: SupportThreadMeta | undefined
  try {
    meta = loadThreads(localStorage).find((x) => x.id === id)
  } catch {
    // storage unavailable — nothing to switch to
  }
  if (!meta || (session && session.id === id)) return
  session = { id: meta.id, token: meta.token }
  saveSession(session)
  syncCodeRow()
  stopPolling()
  // Belt-and-braces UI reset — poll() re-derives the authoritative
  // conversation status on arrival; these make the surface safe even
  // on a transient poll failure.
  hideRecovery()
  verifyCard.hidden = true
  pendingVerifyEmail = null
  nudgeCard.hidden = true
  staleNote.hidden = true
  closedNote.hidden = true
  downNote.hidden = true
  sendError.hidden = true
  agentCancelNote.hidden = true
  // Every thread entry RESTORES the picker (owner bug report 2026-12-23:
  // hideAgentCard() on the switch left threads with NO Guru cards —
  // nothing to select). Tab-aware: the human tab keeps its own surface.
  agentCard.hidden = activeTab !== 'agent'
  hideConsent()
  pendingAgentBody = null
  agentTabCreated = false
  pendingGuru = null
  conversationStatus = 'open'
  // The picked Guru is the visitor's STICKY choice (owner bug report
  // 2026-12-23: resetting it on every switch left the Send button
  // disabled on all conversations — the plane icon IS the unpicked
  // state). Re-sync the rail highlight + label + button state to the
  // pick — AFTER the per-thread state resets so it computes fresh.
  railBtns.sage.classList.toggle('support-rail-btn-active', agentPicked === 'sage')
  railBtns.elder.classList.toggle('support-rail-btn-active', agentPicked === 'elder')
  railBtns.hazel.classList.toggle('support-rail-btn-active', agentPicked === 'hazel')
  syncAgentSendLabel()
  agentInput.value = ''
  refreshAgentPick()
  composerInput.disabled = false
  sendBtn.disabled = true
  syncThreadButton()
  window.rmaEvent?.('support_thread_switch', {})
  void poll().then(schedulePoll)
}

// ---- Send + session lifecycle --------------------------------------------

function startNewChat() {
  clearSession()
  session = null
  stopPolling()
  hideRecovery()
  verifyCard.hidden = true
  pendingVerifyEmail = null
  syncCodeRow()
  messagesEl.textContent = ''
  greetingEl = null
  pendingRowEl = null
  stopPendingTick()
  lastMessageId = 0
  lastVisitorTs = 0
  hasTeamMessage = false
  conversationStatus = 'open'
  transparencyShown = false
  pendingGuru = null
  // A fresh conversation RESTORES the picker (owner bug report 2026-12-23:
  // hideAgentCard() here left new conversations with NO Guru cards —
  // nothing to select; the greeting state's contract is pick + type +
  // send). Tab-aware: the human tab keeps its own surface.
  agentCard.hidden = activeTab !== 'agent'
  hideConsent()
  pendingAgentBody = null
  agentTabCreated = false
  // Keep the picked Guru (the sticky-choice fix, 2026-12-23): a new
  // conversation inherits the visitor's Guru — the Send button stays
  // in the picked state, ready for the first question.
  railBtns.sage.classList.toggle('support-rail-btn-active', agentPicked === 'sage')
  railBtns.elder.classList.toggle('support-rail-btn-active', agentPicked === 'elder')
  railBtns.hazel.classList.toggle('support-rail-btn-active', agentPicked === 'hazel')
  syncAgentSendLabel()
  refreshAgentPick()
  agentInput.value = ''
  agentCancelNote.hidden = true
  staleNote.hidden = true
  closedNote.hidden = true
  downNote.hidden = true
  sendError.hidden = true
  nudgeCard.hidden = true
  composerInput.disabled = false
  sendBtn.disabled = true
  syncHeadStatus()
  syncThreadButton()
  showGreeting()
  composerInput.focus()
}

async function send(opts?: { consentGiven?: boolean }) {
  const body = composerInput.value.trim()
  if (!body || sending || conversationStatus === 'closed') return
  // Long payloads (e.g. a pasted logcat) go through the payload-preview +
  // consent card first (§3 step 5); its confirm button re-enters consented.
  if (!opts?.consentGiven && body.length > CONSENT_PREVIEW_CHARS) {
    showConsent(body)
    return
  }
  hideConsent()
  sending = true
  sendBtn.disabled = true
  sendError.hidden = true
  try {
    let createdNew = false
    if (!session) {
      // First message creates the conversation — realtime; the stored
      // account rides (owner order 2027-01-01: the pending-order row +
      // checkout choice need the account on the conversation).
      // agentLane: undefined (explicit) — the composer lane; the field
      // stays OFF the wire (JSON drops undefined) so the server's free
      // Hazel auto-respond fires (owner ruling 2026-12-23).
      const data = await unwrap(
        createSupportConversation({
          mode: 'realtime',
          body,
          email: undefined,
          accountNumber: storedAccountNumber(),
          agentLane: undefined,
        }),
      )
      session = {
        id: data.conversation_id as string,
        token: data.token as string,
      }
      saveSession(session)
      threadUpsert(session.id, session.token, deriveThreadTitle(body))
      syncCodeRow()
      window.rmaEvent?.('support_start', { mode: 'realtime' })
      createdNew = true
    } else {
      await unwrap(postSupportMessage({ conversationId: session.id, token: session.token, body, agentLane: undefined }))
    }
    composerInput.value = ''
    await poll(lastMessageId || undefined)
    if (createdNew) {
      // A0 (handoff §2): the token is shown exactly once — at creation,
      // after the full render so the card lands in the thread.
      showSaveCodeCard()
    }
    schedulePoll()
  } catch (err) {
    const code = (err as { code?: string }).code ?? ''
    if (code === '503' || code === 'support_not_configured') {
      downNote.hidden = false
    } else if (code === '429') {
      // Rate-limited (60 messages/conversation/day server-side): calm note, not an error.
      rateNote.hidden = false
      setTimeout(() => {
        rateNote.hidden = true
      }, 15000)
    } else if (code === '409') {
      syncStatus('closed')
      await poll(lastMessageId || undefined).catch(() => undefined)
    } else if (code === '401' || code === '404') {
      clearSession()
      session = null
      staleNote.hidden = false
      composerInput.disabled = true
      syncCodeRow()
    } else {
      sendError.textContent = (err as Error).message || 'Could not send — try again.'
      sendError.hidden = false
    }
  } finally {
    sending = false
    // composerInput.disabled already reflects a closed conversation (syncStatus).
    sendBtn.disabled = composerInput.disabled || composerInput.value.trim() === ''
  }
}

// ---- Panel + wiring --------------------------------------------------------

// Docked drawer (owner order 2026-12-22, console-like): open slides the
// full-height panel in AND pushes the page body left by the panel width
// (body.support-dock-open). No auto-focus on open — MOBILE-FRIENDLY is
// critical (owner order): popping the on-screen keyboard over a freshly
// opened panel is hostile on phones; the visitor taps the input when
// ready. Mid-flow focuses (recovery, new chat) stay.
function openPanel() {
  panelOpen = true
  panel.classList.add('support-panel-open')
  document.body.classList.add('support-dock-open')
  // The bar DISAPPEARS while the drawer is open (owner order, final:
  // the drawer owns the right edge — no bar resting against the panel
  // edge or the page scrollbar); it returns on close.
  rail.hidden = true
  unread = 0
  updateBadge()
  refreshAgentPick()
  if (session) {
    session.seen = lastMessageId
    saveSession(session)
    void poll(lastMessageId || undefined)
  } else {
    showGreeting()
  }
  schedulePoll()
}

function closePanel() {
  panelOpen = false
  panel.classList.remove('support-panel-open')
  document.body.classList.remove('support-dock-open')
  rail.hidden = false
  if (session) {
    session.seen = lastMessageId
    saveSession(session)
  }
  schedulePoll() // switches to the slow closed-panel heartbeat
}

// In-page CTAs (the /scan READY TO ROOT "Ask a Resident Guru" button,
// owner order 2026-12-22) open the drawer directly ON the Resident
// Gurus tab — the automated solution lane. Declared once here; other
// page scripts call it through the merged Window interface.
window.rmaOpenGurus = () => {
  // The rail era: the CTA opens straight onto Sage — the executor — for
  // signed-in visitors; anonymous visitors get the honest /account path.
  if (signedIn) selectAgent('sage')
  if (!panelOpen) openPanel()
}
window.rmaOpenHazelInstall = () => {
  seedInstallGuide('panel')
}
closeBtn.addEventListener('click', closePanel)
sendBtn.addEventListener('click', () => {
  void send()
})
newChatLink.addEventListener('click', startNewChat)
staleLink.addEventListener('click', startNewChat)
threadBtn.addEventListener('click', () => {
  if (threadList.hidden) {
    renderThreadList()
    threadList.hidden = false
  } else {
    threadList.hidden = true
  }
})
threadNewBtn.addEventListener('click', () => {
  threadList.hidden = true
  startNewChat()
})
// [The rail buttons wire their own clicks at build time (see the rail
// block); the in-chat picker card listeners died with the cards —
// owner order 2026-12-28.]
agentSendBtn.addEventListener('click', () => {
  // The dead-air fix (2026-12-26): unpicked sends post the question +
  // fire the picker guard — the message always goes through.
  if (agentPicked) void askAgent(agentPicked)
  else void sendAgentUnpicked()
})
consentSend.addEventListener('click', () => {
  if (pendingConsentBody) void send({ consentGiven: true })
})
consentCancel.addEventListener('click', hideConsent)
nudgeSave.addEventListener('click', () => {
  void saveEmail()
})
nudgeSkip.addEventListener('click', markNudgeDone)
verifyConfirm.addEventListener('click', () => {
  void confirmEmailCode()
})
verifySkip.addEventListener('click', () => {
  verifyCard.hidden = true
  markNudgeDone()
})
verifyInput.addEventListener('input', () => {
  verifyConfirm.disabled = parseVerifyCode(verifyInput.value) === null
})
verifyInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault()
    void confirmEmailCode()
  }
})
resumeLink.addEventListener('click', showRecovery)
recoveryCancel.addEventListener('click', hideRecovery)
recoveryResume.addEventListener('click', () => {
  void resumeWithCode()
})
recoveryInput.addEventListener('input', () => {
  recoveryResume.disabled = !recoveryInputValid()
})
recoveryInput.addEventListener('keydown', (e) => {
  if (e.key === 'Enter') {
    e.preventDefault()
    void resumeWithCode()
  }
})
codeCopyBtn.addEventListener('click', () => {
  void copyCodeToClipboard(codeBox, codeCopyBtn)
})

composerInput.addEventListener('input', () => {
  sendBtn.disabled =
    conversationStatus === 'closed' || composerInput.value.trim() === ''
})
// The TAB-1 question toggles the Send button + picker states.
agentInput.addEventListener('input', () => {
  refreshAgentPick()
  // The picker guard's typing arm (admin handoff 2026-12-26): typing with
  // no pick surfaces the hint chip — the send itself scrolls + posts.
  if (signedIn && !agentPicked && agentInput.value.trim() !== '') showAgentPickHint(false)
})
agentInput.addEventListener('keydown', (e) => {
  // Chat convention: Enter sends, Shift+Enter inserts a newline.
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    if (agentPicked && !agentSendBtn.disabled) void askAgent(agentPicked)
    else if (!agentPicked && !agentSendBtn.disabled) void sendAgentUnpicked()
  }
})
composerInput.addEventListener('keydown', (e) => {
  // Chat convention: Enter sends, Shift+Enter inserts a newline.
  if (e.key === 'Enter' && !e.shiftKey) {
    e.preventDefault()
    void send()
  }
})

// Rotating placeholder keeps the empty composer inviting; never while typing.
// The `typeof document` guard (the timer-outlives-DOM law, third instance
// of the class — the poll chain was first, CI-measured 2026-12-24): a
// module-scope interval can fire after the test environment tears the DOM
// down, and touching the `document` global then throws an unhandled
// ReferenceError that fails the whole CI run. In a browser document always
// exists — zero production behavior change.
setInterval(() => {
  if (typeof document === 'undefined') return
  if (!panelOpen) return
  if (composerInput.value || document.activeElement === composerInput) return
  placeholderIndex = (placeholderIndex + 1) % PLACEHOLDERS.length
  composerInput.placeholder = PLACEHOLDERS[placeholderIndex]
}, 5000)

// Poll only while the tab is visible (same pattern as src/scripts/analytics.ts).
document.addEventListener('visibilitychange', schedulePoll)

// A3 (handoff §3): a ?supportid=<token> param (legacy ?resume= still
// honored) takes precedence over any stored session — the emailed link
// is the freshest intent.
const resumeLinkToken = resumeTokenFromUrl()
if (resumeLinkToken) {
  void resumeFromLink(resumeLinkToken)
} else if (session) {
  schedulePoll() // heartbeat runs even before first open — powers the unread badge
  syncCodeRow() // A0: the copy-code row follows a stored session
} else {
  showGreeting()
}

// Tabs (r.57/68 + 1(a), extended 2026-12-21): the RAIL is the only tab
// surface now (owner order 2026-12-28) — signed-in visitors open onto
// the agent lane, unsigned visitors onto the anonymous composer chat
// (Hazel's free lane). The rail itself renders for everyone, on every
// page.
if (signedIn) {
  setTab('agent')
} else {
  setTab('human')
}
syncHeadStatus()
// syncHeadStatus chains syncHeadAgent — the Guru's avatar + details
// ALWAYS ride the header now (owner order 2026-12-29), armed at boot
// right here.

export {}
