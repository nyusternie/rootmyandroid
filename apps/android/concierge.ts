/**
 * apps/android/concierge.ts — the Concierge tab's pure core (owner order
 * 2026-12-28: a 4th dock tab hosting the same chat client the web's
 * right-side panel runs). A 1:1 port of the web widget's logic layer:
 *   • wire client — apps/web/src/lib/api.js support/guru endpoints
 *     (non-throwing {ok,status,data} envelope + unwrap, verbatim)
 *   • resume/verify code parsing — apps/web/src/lib/support-code.ts +
 *     support-verify.ts (A0/A1/A2, ported verbatim)
 *   • thread registry — apps/web/src/lib/support-threads.ts (owner ruling
 *     2026-12-22: multiple conversations, {id,token,title,lastTs} records,
 *     nothing account-keyed; storage stays INJECTED so jest drives every
 *     branch without react-native)
 *   • the widget's state helpers — apps/web/src/scripts/support.ts
 *     (author mapping §4.1-F1, USD verbatim-string law §4.1-F2, the email
 *     nudge predicate, the send/create error classes, guru error classes,
 *     the nav-choice routing table)
 *
 * PURE by design — NO react-native import (the telemetry.ts doctrine):
 * the screen (screens/ConciergeScreen.tsx) owns all rendering, prefs
 * (AuditModule getPref/setPref), polling and beacons; everything here is
 * a pure function or a fetch wrapper against the public /v1 support
 * routes (rootmyandroid-api src/index.js:3654-3700 — unauthenticated, the
 * per-conversation bearer rides x-support-token).
 *
 * WIRE LAWS (mirror the api's own comments):
 *   • USD amounts are STRINGS rendered verbatim — never parsed, never
 *     arithmetic (§4.1-F2).
 *   • agent_lane: true opts a post out of the free Hazel auto-respond
 *     (owner ruling 2026-12-23); the composer lane leaves it undefined
 *     (JSON drops undefined — a false leaks, never send false).
 *   • Pending turns ride the poll payload as pending_guru, never message
 *     rows (§4.1-D).
 *   • account_number is REQUIRED on both guru endpoints (BE-1 amendment
 *     2026-12-19 — every turn bills; the backend answers 400
 *     missing_account_number otherwise).
 *
 * @format
 */

// The same base the whole app talks to (shared.tsx owns the canonical
// const at line 1103; duplicated here to keep this module react-native-
// free for jest, exactly like the web's api.js self-carries its base).
const API_BASE = 'https://rootmyandroid.com/v1';

// ---- Wire envelope (api.js request/unwrap, verbatim port) -------------

export interface ApiResult {
  ok: boolean;
  status: number;
  data: any;
}

/** Non-throwing fetch envelope — every endpoint resolves {ok,status,data}. */
async function request(path: string, init?: { method?: string; body?: object; headers?: Record<string, string> }): Promise<ApiResult> {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method: init?.method ?? 'GET',
      headers: {
        ...(init?.body !== undefined ? { 'content-type': 'application/json' } : {}),
        ...(init?.headers ?? {}),
      },
      body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
    const data = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, data };
  } catch {
    // Network death is the caller's catch — same shape as a 503 body-less
    // response, so the widget's 'down' notes own it either way.
    return { ok: false, status: 0, data: null };
  }
}

/** ApiError bridges the envelope to the widget's error paths: .code is the
 *  HTTP status STRING ('401', '429', '0' for network death), .error the
 *  response body's error slug, .data the raw payload (guru flows key on
 *  'account_not_found' / 'insufficient_guru_balance' + requiredUsd /
 *  balanceUsd). */
export interface ConciergeApiError extends Error {
  code?: string;
  error?: string;
  data?: { error?: string; [k: string]: unknown } | null;
}

export async function unwrap(p: Promise<ApiResult>): Promise<any> {
  const res = await p;
  if (!res.ok) {
    const err: ConciergeApiError = new Error(res.data?.error || `HTTP ${res.status}`);
    err.code = String(res.status);
    err.error = res.data?.error;
    err.data = res.data;
    throw err;
  }
  return res.data;
}

export function isApi404(err: unknown): boolean {
  return (err as ConciergeApiError)?.code === '404';
}

// ---- Types (support.ts SupportMessage/PendingGuru/SupportSession) -------

export interface GuruMeta {
  name: 'Sage' | 'The Elder';
  status: 'pending' | 'complete' | 'failed';
  chargeUsd: string | null; // USD string; render verbatim, never parse (§4.1-F2)
  cachedShare: number | null;
}

export type ConciergeAuthor = 'visitor' | 'team' | 'sage' | 'elder' | 'hazel' | 'system';

export interface ConciergeChoice {
  label: string;
  kind: 'nav' | 'reply' | 'guru' | 'checkout';
  route?: string;
  guru?: 'sage' | 'elder';
  /** kind 'checkout' only: the api plan id (the pending-order close,
   *  owner ruling 2027-01-01 — the click runs a FRESH PayPal checkout). */
  plan?: string;
}

export interface ConciergeMessage {
  id: number;
  sender: 'visitor' | 'admin' | 'system'; // 'system': the api's dead-air nudge rows (v2 §2)
  author?: ConciergeAuthor; // additive (§4.1-F1); absent on pre-Guru rows
  guru?: GuruMeta; // present on Guru turns only
  body: string;
  ts: number;
  // Server-owned choice buttons (the api's src/lib/choices.js catalog,
  // persisted on terminal turns — rendered verbatim, never client-composed).
  choices?: ConciergeChoice[];
}

/** AGENT TOOLS (Phase c, 2027-01-01): the device tool call parked on the
 *  pending turn — the app runs it through its own agent-tools registry and
 *  POSTs the result to /guru/tool-result (the app-executor bridge). */
export interface PendingGuruToolCall {
  id: string;
  name: string;
  args: Record<string, unknown>;
}

export interface PendingGuru {
  guru: 'sage' | 'elder' | 'hazel';
  name: 'Sage' | 'The Elder' | 'Hazel';
  submitted_ts: number;
  partial?: string | null;
  tool_call?: PendingGuruToolCall | null;
}

export interface ConciergeSession {
  id: string;
  token: string;
  nudgeDone?: boolean; // email nudge already saved or dismissed
}

export interface ThreadMeta {
  id: string;
  token: string;
  title: string;
  lastTs: number; // unix seconds of the last known activity
}

// ---- Constants (support.ts, verbatim values) ---------------------------

export const MAX_BODY_CHARS = 48000; // mirrors src/lib/support.js (raised 2026-11-08)
export const CONSENT_PREVIEW_CHARS = 2000; // longer bodies get the payload-preview + consent card
export const NUDGE_AFTER_MS = 60000; // no admin reply within a minute ⇒ team is likely away
export const POLL_OPEN_MS = 4000; // poll cadence while the Concierge tab is open (owner ruling 2026-12-28: ONLY while open — no closed heartbeat, no badge; a Pushy push lane may extend this later)
export const THREAD_TITLE_MAX = 48;
export const ACCOUNT_NUMBER_PATTERN = /^\d{16}$/; // 16-digit account number (digits only)
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/; // mirrors src/lib/support.js
const EMAIL_MAX_CHARS = 254;
// Verbatim zero test for USD strings off the quote wire — a display
// decision, never numeric parsing (§4.1-F2). Matches '0', '0.00', '0.000000'.
const ZERO_USD_RE = /^0+(?:\.0+)?$/;

export function emailValid(raw: string): boolean {
  const email = raw.trim();
  return email.length <= EMAIL_MAX_CHARS && EMAIL_PATTERN.test(email);
}

/** The verbatim zero test for GURU display decisions (§4.1-F2). */
export function zeroUsd(raw: string | null | undefined): boolean {
  return ZERO_USD_RE.test(String(raw ?? '').trim());
}

/** The GURU-billed personas' lock (owner order 2027-01-01: "Sage and
 *  The Elder should be GREY'D OUT, when there is NO GURU and NO active
 *  plan"): locked only when the account is signed in, the GURU balance
 *  reads zero (the account fetch OR the quote wire), and the account
 *  state says no plan is active. Unknown data (null) never locks —
 *  fail-open, never a false grey-out. */
export function gurusLockedOf(opts: {
  signedIn: boolean;
  guruSupported: boolean;
  guruBalance: string | null;
  balanceZero: boolean;
  hasActivePlan: boolean | null;
}): boolean {
  const noGuru = opts.balanceZero || (opts.guruBalance !== null && zeroUsd(opts.guruBalance));
  return opts.signedIn && opts.guruSupported && noGuru && opts.hasActivePlan === false;
}

// ---- Concierge conversation text size (owner order 2027-01-01: "make
// the concierge (conversation) text a little larger font size" +
// "adjustable from ACCOUNT SETTINGS") -------------------------------
export type ConciergeTextSize = 'small' | 'medium' | 'large';
/** The app-private pref key (AuditModule prefs). */
export const CONCIERGE_TEXT_SIZE_PREF = 'concierge_text_size';
/** The conversation-body metrics per step (px == dp): medium = 16/24 is
 *  the new default ("a little larger" than the old bodyMedium 14/20);
 *  small keeps the old 14/20; large = 18/26. */
export const CONCIERGE_TEXT_METRICS: Record<
  ConciergeTextSize,
  { fontSize: number; lineHeight: number }
> = {
  small: { fontSize: 14, lineHeight: 20 },
  medium: { fontSize: 16, lineHeight: 24 },
  large: { fontSize: 18, lineHeight: 26 },
};
/** Parse the stored pref; unknown/absent → the medium default. */
export function parseConciergeTextSize(raw: string | null | undefined): ConciergeTextSize {
  return raw === 'small' || raw === 'medium' || raw === 'large' ? raw : 'medium';
}
export function conciergeTextMetrics(size: ConciergeTextSize): { fontSize: number; lineHeight: number } {
  return CONCIERGE_TEXT_METRICS[size];
}

// ---- Author mapping (§4.1-F1) -------------------------------------------

/** `author` wins; legacy rows map sender 'admin' -> 'team', 'system' rows
 *  keep their own SYSTEM class (the api's dead-air nudge — never a fake
 *  agent name: a canned row stamped as an agent would enter future turns
 *  as words they never wrote). */
export function authorOf(msg: ConciergeMessage): ConciergeAuthor {
  return msg.author ?? (msg.sender === 'admin' ? 'team' : msg.sender === 'system' ? 'system' : 'visitor');
}

/** True when the row carries a clickable server-owned choice set that
 *  renders (failed turns never carry choices — the api persists none; the
 *  status guard is belt-and-braces like the web's renderChoices). */
export function rowHasChoices(msg: ConciergeMessage): boolean {
  if (!msg.choices?.length) return false;
  if (msg.guru?.status && msg.guru.status !== 'complete') return false;
  const a = authorOf(msg);
  return a === 'sage' || a === 'elder' || a === 'hazel' || a === 'system';
}

// ---- Render-row model (the list items the screen's FlatList renders) ---

export type ConciergeRow =
  | { kind: 'msg'; msg: ConciergeMessage }
  | { kind: 'transparency' } // the first-Sage-turn AI note (§3 step 2) — once per thread
  | { kind: 'savecode' } // the A0 creation-moment card (token surfaces exactly once)
  | { kind: 'localnote'; text: string } // a local system-styled row (e.g. email confirmed)
  | { kind: 'pending'; pg: PendingGuru }; // the thinking row pinned to the thread's end (§4.1-D)

/** Assemble the render list (pure — jest-pinned):
 *  • the transparency note inserts BEFORE the thread's first Sage row
 *    (per-thread once — a full-pool reset recomputes it from history, so no
 *    flag survives a switch);
 *  • the save-code card rides at the tail only while the creation flag
 *    says so (set after the creation poll, cleared on switch/new chat);
 *  • a local note (email-confirmed) lands at the tail — a full poll
 *    recomputes the list and drops it, exactly like the web's DOM row;
 *  • the pending thinking row is always the last row when a turn runs. */
export function buildRows(
  messages: ConciergeMessage[],
  opts: { saveCodeFor?: string | null; localNote?: string | null; pending?: PendingGuru | null },
): ConciergeRow[] {
  const rows: ConciergeRow[] = [];
  let transparencyInserted = false;
  for (const msg of messages) {
    if (!transparencyInserted && authorOf(msg) === 'sage') {
      rows.push({ kind: 'transparency' });
      transparencyInserted = true;
    }
    rows.push({ kind: 'msg', msg });
  }
  if (opts.saveCodeFor) rows.push({ kind: 'savecode' });
  if (opts.localNote) rows.push({ kind: 'localnote', text: opts.localNote });
  if (opts.pending) rows.push({ kind: 'pending', pg: opts.pending });
  return rows;
}

// ---- Resume / verify code parsing (support-code.ts + support-verify.ts,
//      ported verbatim) ---------------------------------------------------

const CONVERSATION_ID_HEX = 32;
const TOKEN_HEX = 64;
// One combined 96-hex block — no separators in the canonical form.
const RESUME_CODE_RE = new RegExp(`^[0-9a-f]{${CONVERSATION_ID_HEX + TOKEN_HEX}}$`, 'i');

/** The A0 save-code: id ++ token, one 96-hex string. */
export function resumeCodeFrom(id: string, token: string): string {
  return `${id}${token}`;
}

export interface ResumeSession {
  id: string;
  token: string;
}

/** Lenient paste parse (case-insensitive; internal whitespace and hyphens
 *  stripped) — null for anything that cannot be the 96-hex save-code. */
export function parseResumeCode(raw: string): ResumeSession | null {
  const compact = raw.replace(/[\s-]/g, '').toLowerCase();
  if (!RESUME_CODE_RE.test(compact)) return null;
  return {
    id: compact.slice(0, CONVERSATION_ID_HEX),
    token: compact.slice(CONVERSATION_ID_HEX),
  };
}

// The 64-hex resume token from an A2 reply email (link + code). Distinct
// from the save-code: a token alone addresses no conversation — it
// exchanges server-side via POST /v1/support/resume instead.
const RESUME_TOKEN_RE = new RegExp(`^[0-9a-f]{${TOKEN_HEX}}$`, 'i');

export function parseResumeToken(raw: string): string | null {
  const compact = raw.replace(/[\s-]/g, '').toLowerCase();
  return RESUME_TOKEN_RE.test(compact) ? compact : null;
}

// The A1 emailed one-time code: 32-hex, travels ONLY by mail, never in any
// API response (api support.js verifyConversationEmail).
const VERIFY_CODE_RE = /^[0-9a-f]{32}$/;

export function parseVerifyCode(raw: string): string | null {
  const compact = raw.replace(/[\s-]/g, '').toLowerCase();
  return VERIFY_CODE_RE.test(compact) ? compact : null;
}

/** The recovery input accepts BOTH shapes (owner ruling 2026-12-09). */
export function recoveryInputValid(raw: string): boolean {
  return parseResumeCode(raw) !== null || parseResumeToken(raw) !== null;
}

// ---- Thread registry (support-threads.ts, ported; storage injected) ----

/** A conversation's list title is its first message — collapsed to one
 *  line and trimmed; the empty case names itself honestly (localized by
 *  the caller — the web baked 'New conversation'; the app passes t()). */
export function deriveThreadTitle(firstBody: string, fallbackTitle: string): string {
  const collapsed = firstBody.replace(/\s+/g, ' ').trim();
  if (!collapsed) return fallbackTitle;
  return collapsed.length > THREAD_TITLE_MAX
    ? `${collapsed.slice(0, THREAD_TITLE_MAX - 1)}…`
    : collapsed;
}

/** Corrupted or absent storage degrades to an empty registry — threads
 *  re-add themselves on use; a bad record never poisons the rest. */
export function parseThreads(raw: string | null | undefined): ThreadMeta[] {
  try {
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const out: ThreadMeta[] = [];
    for (const item of parsed) {
      if (
        typeof item === 'object' &&
        item !== null &&
        typeof item.id === 'string' &&
        typeof item.token === 'string' &&
        typeof item.title === 'string' &&
        typeof item.lastTs === 'number'
      ) {
        out.push(item);
      }
    }
    return out;
  } catch {
    return [];
  }
}

export function serializeThreads(threads: ThreadMeta[]): string {
  return JSON.stringify(threads);
}

/** Add-or-refresh by id, most-recent activity first — a resumed or
 *  re-created thread moves to the head of the switcher. */
export function upsertThread(threads: ThreadMeta[], meta: ThreadMeta): ThreadMeta[] {
  const rest = threads.filter((t) => t.id !== meta.id);
  return [meta, ...rest];
}

export function removeThread(threads: ThreadMeta[], id: string): ThreadMeta[] {
  return threads.filter((t) => t.id !== id);
}

/** The registry-row title for a resumed thread — an already-known id keeps
 *  its title, an unknown pair takes the caller's localized fallback. */
export function resumedThreadTitle(threads: ThreadMeta[], id: string, fallbackTitle: string): string {
  return threads.find((x) => x.id === id)?.title ?? fallbackTitle;
}

// ---- The email-nudge predicate (support.ts nudgeDue, 2026-12-22 amend) --

export interface NudgeState {
  hasSession: boolean;
  nudgeDone: boolean;
  verifyOpen: boolean; // the verify card owns the flow while it is open
  statusOpen: boolean;
  lastVisitorTs: number; // ts of newest own message
  lastGuruTs: number; // ts of newest Guru answer (the 2026-12-22 amendment)
  pendingGuru: boolean; // a turn mid-flight means someone IS responding
  hasTeamMessage: boolean; // TEAM turns only — Guru turns never suppress the nudge
  nowS: number; // unix seconds
}

/** Only an UNANSWERED visitor message nags: no team reply ever, no Guru
 *  answer after it, no turn mid-flight, and ≥ NUDGE_AFTER_MS since the
 *  visitor's own newest message. */
export function nudgeDue(s: NudgeState): boolean {
  return !!(
    s.hasSession &&
    !s.nudgeDone &&
    !s.verifyOpen &&
    s.statusOpen &&
    s.lastVisitorTs > 0 &&
    s.lastVisitorTs > s.lastGuruTs &&
    !s.pendingGuru &&
    !s.hasTeamMessage &&
    s.nowS - s.lastVisitorTs >= NUDGE_AFTER_MS / 1000
  );
}

// ---- Relative activity labels (support.ts threadAgo) --------------------

export function threadAgo(ts: number, nowS: number): { kind: 'now' | 'min' | 'hour' | 'day'; n: number } {
  const s = Math.max(0, Math.floor(nowS - ts));
  if (s < 60) return { kind: 'now', n: 0 };
  if (s < 3600) return { kind: 'min', n: Math.floor(s / 60) };
  if (s < 86400) return { kind: 'hour', n: Math.floor(s / 3600) };
  return { kind: 'day', n: Math.floor(s / 86400) };
}

// ---- Error classification (the widget's note/guru error mapping) -------

export type SendErrorKind = 'down' | 'rate' | 'closed' | 'stale' | 'generic';

/** The send/create error classes (support.ts send() catch): 503 or the
 *  support_not_configured slug = the down note; 429 = the calm rate note;
 *  409 = the conversation closed server-side; 401/404 = stale session
 *  (drop it, offer a fresh start); anything else = the generic send error
 *  (the raw server detail renders verbatim when present — the 502-detail
 *  law). */
export function sendErrorOf(err: unknown): SendErrorKind {
  const code = (err as ConciergeApiError)?.code ?? '';
  if (code === '503' || (err as ConciergeApiError)?.error === 'support_not_configured') return 'down';
  if (code === '429') return 'rate';
  if (code === '409') return 'closed';
  if (code === '401' || code === '404') return 'stale';
  return 'generic';
}

export type GuruErrorKind =
  | { kind: 'account' } // account_not_found — no charge was made
  | { kind: 'insufficient'; requiredUsd: string; balanceUsd: string } // 402 — USD strings verbatim
  | { kind: 'capability' } // 404 — the backend predates BE-1; degrade the agent UI
  | { kind: 'pending' } // guru_turn_pending
  | { kind: 'closed' } // conversation_closed
  | { kind: 'generic' }; // raw detail verbatim, else the localized fallback

/** The guru flow's error classes (support.ts handleGuruError): the
 *  insufficient shape keeps the wire's USD strings EXACT — the screen
 *  interpolates them verbatim, never parsed (§4.1-F2). */
export function guruErrorOf(err: unknown): GuruErrorKind {
  const e = err as ConciergeApiError;
  if (e?.error === 'account_not_found') return { kind: 'account' };
  if (e?.error === 'guru_turn_pending') return { kind: 'pending' };
  if (e?.error === 'conversation_closed') return { kind: 'closed' };
  if (e?.error === 'insufficient_guru_balance' || e?.code === '402') {
    const d = (e?.data ?? {}) as { requiredUsd?: unknown; balanceUsd?: unknown };
    return {
      kind: 'insufficient',
      requiredUsd: String(d.requiredUsd ?? '?'),
      balanceUsd: String(d.balanceUsd ?? '?'),
    };
  }
  if (isApi404(err)) return { kind: 'capability' };
  return { kind: 'generic' };
}

// ---- Nav choices (owner-confirmed in-app routing table, 2026-12-28) -----

export type NavTarget =
  | { kind: 'scan' }
  | { kind: 'pricing'; path: string }
  | { kind: 'guru'; path: string }
  | { kind: 'web'; path: string };

/** A choice's route maps in-app: '/scan' opens the app's OWN Scan tab (the
 *  confirmed mapping). Owner ruling 2026-12-30 (the scan-report funnel):
 *  F-Droid + direct APK installs (non-Play — opts.allowPricing true) route
 *  the pricing/upgrade choices (/pricing, /rootz, /guardian-angel) to the
 *  in-app Pricing screen; Play-installed builds keep the plain-text path
 *  (the website guidance sheet — rich guidance to visit rootmyandroid.com
 *  in a browser, NO direct link), and every other route — /guru, /account,
 *  /pay and free web-only content /guides — renders the website guidance
 *  sheet either way. Trailing slashes normalize. */
export function navTargetOf(
  route: string | undefined,
  opts?: { allowPricing?: boolean },
): NavTarget | null {
  if (!route) return null;
  const path = route.startsWith('/') ? route : `/${route}`;
  const norm = path.replace(/\/+$/, '');
  if (norm === '/scan') return { kind: 'scan' };
  if (
    opts?.allowPricing === true &&
    (norm === '/pricing' || norm === '/rootz' || norm === '/guardian-angel')
  ) {
    return { kind: 'pricing', path };
  }
  // Owner order 2027-01-01: the /guru route opens the in-app GURU Energy
  // top-up screen (crypto only — mobile users never leave the app to
  // purchase GURU) on the same non-Play gate as the pricing funnel.
  if (opts?.allowPricing === true && norm === '/guru') return { kind: 'guru', path };
  return { kind: 'web', path };
}

// ---- Wire client (api.js support endpoints, same bodies/headers) --------

/** POST /support/conversations — open a conversation with its first
 *  message. agentLane: true opts out of the free Hazel auto-respond
 *  (owner ruling 2026-12-23); the composer lane leaves it undefined. */
export function createConversation(opts: { mode: 'realtime'; body: string; agentLane?: boolean }) {
  return request('/support/conversations', {
    method: 'POST',
    body: { mode: opts.mode, body: opts.body, agent_lane: opts.agentLane },
  });
}

/** GET /support/conversations/{id}/messages?after={msgId} — poll the
 *  thread (omit `after` for the full history, e.g. when resuming). */
export function getMessages(opts: { conversationId: string; token: string; after?: number }) {
  const suffix = opts.after ? `?after=${opts.after}` : '';
  return request(`/support/conversations/${encodeURIComponent(opts.conversationId)}/messages${suffix}`, {
    headers: { 'x-support-token': opts.token },
  });
}

/** POST /support/conversations/{id}/messages — visitor follow-up. */
export function postMessage(opts: { conversationId: string; token: string; body: string; agentLane?: boolean }) {
  return request(`/support/conversations/${encodeURIComponent(opts.conversationId)}/messages`, {
    method: 'POST',
    headers: { 'x-support-token': opts.token },
    body: { body: opts.body, agent_lane: opts.agentLane },
  });
}

/** POST /support/conversations/{id}/email — attach/replace the visitor's
 *  email and mail a one-time code (A1). Caps: one mint per conversation
 *  per hour, 24h code TTL — both server-side. */
export function setEmail(opts: { conversationId: string; token: string; email: string }) {
  return request(`/support/conversations/${encodeURIComponent(opts.conversationId)}/email`, {
    method: 'POST',
    headers: { 'x-support-token': opts.token },
    body: { email: opts.email },
  });
}

/** POST /support/conversations/{id}/email/verify — confirm the mailed code
 *  (uniform 400 invalid_code for every failure shape). */
export function verifyEmail(opts: { conversationId: string; token: string; code: string }) {
  return request(`/support/conversations/${encodeURIComponent(opts.conversationId)}/email/verify`, {
    method: 'POST',
    headers: { 'x-support-token': opts.token },
    body: { code: opts.code },
  });
}

/** POST /support/resume — exchange an emailed resume token (64-hex) for
 *  the conversation id + a fresh session-equivalent bearer (A2; uniform
 *  404 for every failure shape). */
export function exchangeResumeToken(opts: { token: string }) {
  return request('/support/resume', { method: 'POST', body: { token: opts.token } });
}

/** POST /support/conversations/{id}/guru/quote — the never-charging
 *  pre-request quote (BE-1): quoteUsd/balanceUsd/sufficient are USD
 *  STRINGS (verbatim), plus mode 'automated' (an active plan covers the
 *  turn — r.85) | 'assisted' (GURU-billed). Never runs a turn. */
export function guruQuote(opts: { conversationId: string; token: string; guru: 'sage' | 'elder'; accountNumber: string }) {
  return request(`/support/conversations/${encodeURIComponent(opts.conversationId)}/guru/quote`, {
    method: 'POST',
    headers: { 'x-support-token': opts.token },
    body: { guru: opts.guru, account_number: opts.accountNumber },
  });
}

/** POST /support/conversations/{id}/guru — request an agent turn against
 *  the existing thread (also the failed-turn retry: a re-POST replaces
 *  the failed job — no new visitor message, no double charge §4.1-D).
 *  account_number REQUIRED (BE-1: every turn bills; 400
 *  missing_account_number otherwise). */
export function guruTurn(opts: { conversationId: string; token: string; guru: 'sage' | 'elder' | 'hazel'; accountNumber: string }) {
  return request(`/support/conversations/${encodeURIComponent(opts.conversationId)}/guru`, {
    method: 'POST',
    headers: { 'x-support-token': opts.token },
    body: { guru: opts.guru, account_number: opts.accountNumber },
  });
}

/** POST /support/conversations/{id}/guru/tool-result — the app-executor
 *  bridge (AGENT TOOLS, 2027-01-01): the app posts the result of the
 *  device tool call parked on the pending turn (pending_guru.tool_call). */
export function postGuruToolResult(opts: { conversationId: string; token: string; callId: string; result: string }) {
  return request(`/support/conversations/${encodeURIComponent(opts.conversationId)}/guru/tool-result`, {
    method: 'POST',
    headers: { 'x-support-token': opts.token },
    body: { id: opts.callId, result: opts.result },
  });
}

// ---- Quote-wire parsing (the mode/balance source of truth) --------------

export interface QuoteInfo {
  mode: 'automated' | 'assisted' | null; // r.85 — automated = plan-covered, agent selection is system-only
  balanceUsd: string | null; // verbatim string off the never-charging quote wire
  balanceZero: boolean; // verbatim zero test — the proactive top-up CTA's flag
}

/** Parse the quote wire into the display state (support.ts
 *  resolveAgentMode/refreshGuruBalance, one shape): mode recorded only
 *  when the wire answers a known value; the zero flag is ASSISTED-only
 *  (an automated/plan-covered turn is never "empty"). */
export function quoteInfoOf(q: unknown): QuoteInfo {
  const data = (q ?? {}) as { mode?: unknown; balanceUsd?: unknown };
  const mode = data.mode === 'automated' || data.mode === 'assisted' ? data.mode : null;
  const balanceUsd = data.balanceUsd != null ? String(data.balanceUsd) : null;
  return {
    mode,
    balanceUsd,
    balanceZero: mode === 'assisted' && zeroUsd(balanceUsd),
  };
}
