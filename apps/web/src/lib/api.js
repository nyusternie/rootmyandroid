// src/lib/api.js — thin client for the Root My Android API (rootmyandroid.com/v1).
// Plain browser JS — no framework. Used by the /account page's inline script
// and unit-tested with Vitest.

// Default to the production API. Override for local dev by serving the site
// with a <meta name="rma-api-base" content="http://localhost:8787/v1"> or by
// setting window.__RMA_API_BASE__ before the account script runs.
const DEFAULT_BASE = 'https://rootmyandroid.com/v1'

export function apiBase() {
  if (typeof window !== 'undefined' && window.__RMA_API_BASE__) {
    return window.__RMA_API_BASE__.replace(/\/$/, '')
  }
  return DEFAULT_BASE
}

// ---------------------------------------------------------------------------
// OWNER TEST MODE (owner orders 2026-12-24: "I NEED AN ADMIN (TEST) MODE,
// THAT FLAGS THE ANALYTICS ENGINE" + "I NEED A WAY TO TURN IT ON/OFF";
// admin handoff docs/HANDOFF-2026-12-24-api-web-owner-test-mode.md).
// The visitor identity is SERVER-DERIVED (SHA-256 of date|salt|IP|UA) —
// incognito changes neither IP nor UA, so the owner's test drives minted
// real rows regardless. This is the client half: ?rma_test=1 arms the
// mode for the TAB (sessionStorage), ?rma_test=0 disarms it. While
// armed: the analytics collector DROPS every beacon (pv/dur/ev — no rows
// from the test session, ever) and every API request carries the
// X-RMA-Test: 1 header, so the api lane's server half can TAG its
// funnel events (source='owner_test' — tagged, not dropped; their ship).
// Same-origin calls need no CORS allow-list entry; cross-origin callers
// (the app) are out of scope for the web half.
// ---------------------------------------------------------------------------

export const RMA_TEST_KEY = 'rma.test'

/** Is test mode armed in this tab? Storage can throw (privacy modes) — a
 *  throw reads as disarmed; test mode never breaks a page. */
export function rmaTestArmed() {
  try {
    return sessionStorage.getItem(RMA_TEST_KEY) === '1'
  } catch {
    return false
  }
}

/** Arm or disarm for this tab. The × on the badge and ?rma_test=0 both
 *  land here. */
export function armRmaTest(on) {
  try {
    if (on) sessionStorage.setItem(RMA_TEST_KEY, '1')
    else sessionStorage.removeItem(RMA_TEST_KEY)
  } catch {
    /* storage unavailable — mode cannot arm; the page works normally */
  }
}

/** Read ?rma_test= from a URL's search string: '1' → true (arm), '0' →
 *  false (disarm), absent → null (leave the tab's state alone). Pure —
 *  fixture-tested. */
export function rmaTestParam(search) {
  const q = new URLSearchParams(search)
  const value = q.get('rma_test')
  if (value === '1') return true
  if (value === '0') return false
  return null
}

/** The header set an armed tab's API calls carry. */
export function rmaTestHeaders() {
  return rmaTestArmed() ? { 'x-rma-test': '1' } : {}
}

async function request(path, { method = 'GET', body, headers } = {}) {
  const allHeaders = { ...rmaTestHeaders(), ...headers }
  if (body) allHeaders['content-type'] = 'application/json'
  const res = await fetch(`${apiBase()}${path}`, {
    method,
    headers: Object.keys(allHeaders).length ? allHeaders : undefined,
    body: body ? JSON.stringify(body) : undefined,
  })
  let data = null
  try {
    data = await res.json()
  } catch {
    /* non-JSON body */
  }
  return { ok: res.ok, status: res.status, data }
}

export function createAccount() {
  return request('/accounts', { method: 'POST' })
}

export function getAccount(accountNumber) {
  return request(`/accounts/${encodeURIComponent(accountNumber)}`)
}

/**
 * Per-plan day display for the account balance. The r.41 catalog carries four
 * independent plan-day counters (credit_days_guardian_lite/pro,
 * credit_days_rootz_lite/pro); the legacy credit_days aggregate reads 0 while
 * per-plan days are live, so it is only the zero-plan fallback. Returns the
 * number part — the localized unit word is rendered by the page markup.
 */
export function formatPlanDays(acct) {
  const parts = []
  if (acct?.credit_days_guardian_lite > 0) parts.push(`Guardian Angel Lite ${acct.credit_days_guardian_lite}`)
  if (acct?.credit_days_guardian_pro > 0) parts.push(`Guardian Angel Pro ${acct.credit_days_guardian_pro}`)
  if (acct?.credit_days_rootz_lite > 0) parts.push(`Rootz Lite ${acct.credit_days_rootz_lite}`)
  if (acct?.credit_days_rootz_pro > 0) parts.push(`Rootz Pro ${acct.credit_days_rootz_pro}`)
  return parts.length ? parts.join(' · ') : String(acct?.credit_days ?? 0)
}

/**
 * POST /v1/referral/bind — link a referee account to a referrer's code
 * (r.38): one invite per account, lifetime. Errors: 404 code_not_found,
 * 409 self_referral / already_bound, 400 invalid input. source: 'link'
 * (the /r deep-link flow) | 'manual' (typed in-app). The API owns the
 * referral_code_entered funnel event — clients never duplicate it.
 */
export function bindReferral({ accountNumber, code, source = 'link' }) {
  return request('/referral/bind', {
    method: 'POST',
    body: { account_number: accountNumber, code, source },
  })
}

// POST /v1/guru — an account's GURU balance plus its 20 most recent
// guru_ledger rows (POST not GET so the account number travels in the
// body, never the URL/logs — the same convention as /referral/bind).
// The statement wire: µGURU strings kept verbatim, parsed by
// src/lib/guru-statement.ts (the app's twin). Powers the /account
// activity surface — the "view their activity history on the
// appropriate screen" pointer's landing (never-fail handoff §5).
export function getGuruStatement(accountNumber) {
  return request('/guru', {
    method: 'POST',
    body: { account_number: accountNumber },
  })
}

// GET /v1/referrals/{n} — the per-friend referral history (API-lane
// proposal 2026-12-22, docs/HANDOFF-2026-12-22-API-REFERRAL-HISTORY-
// ROUTE.md): masked_account rows + milestone keys + credited µGURU
// strings. Ships client-side BEFORE the route exists — callers treat
// any non-200 as "history not live yet" and render the honest pending
// line; the section fills itself in the day the API answers 200.
export function getReferralHistory(accountNumber) {
  return request(`/referrals/${encodeURIComponent(accountNumber)}`)
}

// POST /v1/badges — the badge & stars program's read wire (api
// handoff 2026-12-31 §5, docs/HANDOFF-2026-12-31-api-badges-d1.md): the
// code-owned 11-badge catalog + the account's server-derived progress.
// POST with the account in the body (the house account-body pattern —
// /guru, /referral/bind). Callers treat any non-200 as "badges not live
// yet" and render the honest pending line — never mock progress.
export function getBadges(accountNumber) {
  return request('/badges', {
    method: 'POST',
    body: { account_number: accountNumber },
  })
}

// POST /v1/badges/follow/verify — the Follow badge's handle-paste
// verification (api handoff §4): { account_number, handle }. The X
// verification is server-side and feature-flagged (503
// follow_verification_disabled / follow_verification_not_ready while the
// cost probe gate is closed — the caller shows the honest "coming soon"
// note, never a faked state).
export function verifyFollowBadge({ accountNumber, handle }) {
  return request('/badges/follow/verify', {
    method: 'POST',
    body: { account_number: accountNumber, handle },
  })
}

// POST /v1/relay/devices/list — the relay devices paired to an account
// (device_id, device_name, created_at). POST so the account number travels
// in the body, never the URL. Rate-limited per IP and per account.
export function listRelayDevices(accountNumber) {
  return request('/relay/devices/list', {
    method: 'POST',
    body: { account_number: accountNumber },
  })
}

// POST /v1/relay/clients — secure-sync CLIENT enrollment (owner orders
// 2026-12-22; the admin lane's AS-BUILT: rootmyandroid-api 7bb8a89). This
// is the account number's LAST life as a sync credential: the browser
// enrolls its Ed25519 public key ONCE and authenticates by key afterwards
// (key-mode /connect + the on-device approval ceremony). client_pubkey is
// standard base64 of the RAW 32-byte key; client_id is derived server-side
// as SHA-256 hex of it. Responses: 201/200 {client_id, …}; 409
// client_already_enrolled (a key never moves accounts); 403
// client_revoked (kill switch — permanent per key); 402 plan_required
// (the relay surface's Rootz LITE-or-PRO gate, r.102); evicted_client_name
// when the 10-client cap's oldest eviction fires.
export function enrollRelayClient(accountNumber, clientPubkey, clientName, clientType) {
  return request('/relay/clients', {
    method: 'POST',
    body: {
      account_number: accountNumber,
      client_pubkey: clientPubkey,
      client_name: clientName,
      client_type: clientType,
    },
  })
}

// POST /v1/relay/client-challenge — the single-use connect challenge an
// enrolled client signs with its Ed25519 key at the relay node's key-mode
// /connect handshake. Issuance is the sync-start moment: it stamps the
// client's last_ip + last_sync_at (the owner's transparency list).
export function requestClientChallenge(accountNumber, clientId) {
  return request('/relay/client-challenge', {
    method: 'POST',
    body: { account_number: accountNumber, client_id: clientId },
  })
}

/**
 * Devices paired to an account (web /guardian picker).
 * Contract: docs/HANDOFF-2026-11-25-guardian-device-list.md — the route is
 * requested from the API team; until it ships this answers 404 not_found.
 * @param {string} accountNumber
 */
export function listGuardianDevices(accountNumber) {
  return request('/guardian/devices/list', {
    method: 'POST',
    body: { account_number: accountNumber },
  })
}

/**
 * POST /v1/guardian/consent — grant or revoke one monitoring scope's
 * recorded acknowledgement (r.26 §5; scopes: messages | calls | media |
 * camera). The on-device prompt originates the ack; this is the account
 * holder's management surface (a revoke refuses that scope's uploads
 * server-side). The response carries the FULL consents list for the
 * device — the only state read the rail offers (there is no read-only
 * route; state renders from action responses).
 * @param {string} accountNumber
 * @param {string} deviceId
 * @param {string} scope
 * @param {'grant'|'revoke'} action
 */
export function guardianConsent(accountNumber, deviceId, scope, action) {
  return request('/guardian/consent', {
    method: 'POST',
    body: { account_number: accountNumber, device_id: deviceId, scope, action },
  })
}

/**
 * POST /v1/guardian/media/list — the media/camera-roll index rows for one
 * device (both slots interleave; rows carry `slot` to tell them apart).
 * PRO-gated SERVER-SIDE: a Lite account answers 402 plan_required and the
 * client renders the locked upgrade state from that answer — never a
 * client-side tier guess.
 * @param {string} accountNumber
 * @param {string} deviceId
 */
export function listGuardianMedia(accountNumber, deviceId) {
  return request('/guardian/media/list', {
    method: 'POST',
    body: { account_number: accountNumber, device_id: deviceId },
  })
}

/**
 * POST /v1/guardian/media/fetch — one blob's bytes (PRO). Deliberately NOT
 * the JSON request() helper: the response body is the raw image/video
 * bytes with the row's content-type. The caller wraps them in an object
 * URL and OWNS revoking it when the view moves on.
 * @param {string} accountNumber
 * @param {number} id
 * @returns {Promise<Response>}
 */
export async function fetchGuardianMedia(accountNumber, id) {
  return fetch(`${apiBase()}/guardian/media/fetch`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', ...rmaTestHeaders() },
    body: JSON.stringify({ account_number: accountNumber, id }),
  })
}

/**
 * Latest audit snapshots for an account (optionally one audit_type).
 * Used by /guardian to render the installed-app inventory the Guardian
 * Angel app uploads (audit_type "guardian-apps").
 * @param {string} accountNumber
 * @param {string} [auditType]
 */
export function listDeviceAudits(accountNumber, auditType) {
  return request('/device/audit/list', {
    method: 'POST',
    body: { account_number: accountNumber, audit_type: auditType },
  })
}

/**
 * Latest harness snapshot for one device (web /harness, Option B).
 * Contract: docs/HANDOFF-2026-11-26-harness-api.md §5 — LIVE (API f209b18).
 * On 404 the page falls back to the existing `harness-agents` audit snapshot;
 * `account_not_found` is the exception (the page shows the account error).
 * @param {string} accountNumber
 * @param {string} deviceId
 */
export function listHarnessAgents(accountNumber, deviceId) {
  return request('/harness/agents/list', {
    method: 'POST',
    body: { account_number: accountNumber, device_id: deviceId },
  })
}

/**
 * One app from a device's shared inventory (web /guardian detail dialog).
 * Contract: docs/HANDOFF-2026-11-26-guardian-app-detail.md — requested from
 * the API team; until it ships this answers 404 not_found and the page falls
 * back to the list snapshot it already has.
 * @param {string} accountNumber
 * @param {string} deviceId
 * @param {string} packageName
 */
export function getGuardianApp(accountNumber, deviceId, packageName) {
  return request('/guardian/apps/get', {
    method: 'POST',
    body: { account_number: accountNumber, device_id: deviceId, package: packageName },
  })
}

export function createCheckout({ accountNumber, plan }) {
  return request('/billing/checkout', {
    method: 'POST',
    body: { account_number: accountNumber, plan },
  })
}

export function createCryptoCheckout({ accountNumber, plan }) {
  return request('/billing/crypto/checkout', {
    method: 'POST',
    body: { account_number: accountNumber, plan },
  })
}

// POST /billing/guru/payment — GURU pack, whitelabel crypto rail (the
// ONLY GURU purchase rail per owner ruling 2026-12-19): WE render the
// deposit panel (address + amount + QR via src/scripts/deposit.ts);
// pay_currency is the coin the customer chooses (server-validated).
export function createGuruPayment({ accountNumber, amount, payCurrency }) {
  // Open top-up (owner ruling 2026-12-21): `amount` is integer µGURU,
  // typed String — the ledger's only representation (never a float);
  // minimum 1,000,000 = 1.00 GURU = $1.00. Contract:
  // docs/HANDOFF-2026-12-21-REPLY-guru-topup-wire.md
  return request('/billing/guru/payment', {
    method: 'POST',
    body: { account_number: accountNumber, amount, pay_currency: payCurrency },
  })
}

/**
 * POST /v1/billing/crypto/checkout — the PLAN-time whitelabel crypto rail
 * (api lane bc435af; r.72: NOWPayments is 100% crypto-only — never card
 * language near this rail). Mirrors createGuruPayment's DepositData
 * response (payment_id, pay_address, pay_amount, pay_currency,
 * expires_at, price_amount, price_currency) — the shared DepositPanel and
 * the /v1/billing/payment/{id} status poll consume it unchanged; plan time
 * credits through the IPN + the self-healing status poll.
 */
export function createPlanCryptoCheckout({ accountNumber, plan, payCurrency }) {
  return request('/billing/crypto/checkout', {
    method: 'POST',
    body: { account_number: accountNumber, plan, pay_currency: payCurrency },
  })
}

// GET /billing/payment/{id} — poll a whitelabel payment's status while the
// deposit panel is open (waiting -> confirming -> finished).
export function getPaymentStatus(paymentId) {
  return request(`/billing/payment/${encodeURIComponent(paymentId)}`)
}

// GET /billing/paypal/config — the public PayPal client id + currency for
// the JS SDK (the client SECRET never appears in frontend code — the api
// fails the checkout route closed without its server-side env).
export function getPaypalConfig() {
  return request('/billing/paypal/config')
}

// POST /billing/paypal/checkout — create a PLAN order (r.19: plan-time only,
// GURU is never sold on this rail). Amount + days are decided server-side
// from the api's PLANS catalog; the response drives the JS SDK's v6
// createOrder, which must resolve { orderId } (the v6 contract).
export function createPaypalCheckout({ accountNumber, plan }) {
  return request('/billing/paypal/checkout', {
    method: 'POST',
    body: { account_number: accountNumber, plan },
  })
}

// GET /billing/paypal/order/{id} — status poll for the return page.
export function getPaypalOrderStatus(orderId) {
  return request(`/billing/paypal/order/${encodeURIComponent(orderId)}`)
}

// POST /billing/paypal/order/{id}/capture — server-side capture on the
// SDK's onApprove (the client posts nothing but the order id; idempotent
// api-side — a duplicate answers duplicate:true and never double-credits).
export function capturePaypalOrder(orderId) {
  return request(`/billing/paypal/order/${encodeURIComponent(orderId)}/capture`, {
    method: 'POST',
  })
}

// GET /device/whoami — the caller's network identity echoed from edge
// metadata. Used by the /audit live scan.
export function whoami() {
  return request('/device/whoami')
}

// POST /device/audit — store an audit snapshot (audit_type classifies the
// audit: "device" for the web live scan, "backup" for the Rootz app's
// backup coverage, ...). Undefined fields are dropped by JSON.stringify.
export function saveAudit({ accountNumber, deviceId, auditType, deviceName, collectedAt, snapshot }) {
  return request('/device/audit', {
    method: 'POST',
    body: {
      account_number: accountNumber,
      device_id: deviceId,
      audit_type: auditType,
      device_name: deviceName,
      collected_at: collectedAt,
      snapshot,
    },
  })
}

// POST /device/audit/list — latest audit snapshot per device for an account,
// optionally restricted to one audit class.
export function listAudits({ accountNumber, auditType }) {
  return request('/device/audit/list', {
    method: 'POST',
    body: { account_number: accountNumber, audit_type: auditType },
  })
}

// --- Support conversations (visitor side; wire contract + token model: ----
// rootmyandroid-api src/lib/support.js). Anonymous: creating a conversation
// returns a one-time 64-hex bearer token, presented from then on in the
// x-support-token header (in the API's CORS allow-headers).

// POST /support/conversations — open a conversation ('realtime' | 'message')
// with its first message. `email` is required iff mode='message' (stored
// unverified); `accountNumber` is optional and format-checked only.
// Undefined fields are dropped by JSON.stringify.
export function createSupportConversation({ mode, body, email, accountNumber, agentLane }) {
  return request('/support/conversations', {
    method: 'POST',
    // agent_lane: true = the Gurus' picker flow — opts out of the free
    // Hazel auto-respond (owner ruling 2026-12-23) so an agent pick
    // never double-answers.
    body: { mode, body, email, account_number: accountNumber, agent_lane: agentLane },
  })
}

// GET /support/conversations/{id}/messages?after={msgId} — poll a thread.
// Omit `after` (or 0) for the full history, e.g. when resuming.
export function getSupportMessages({ conversationId, token, after }) {
  const suffix = after ? `?after=${after}` : ''
  return request(
    `/support/conversations/${encodeURIComponent(conversationId)}/messages${suffix}`,
    { headers: { 'x-support-token': token } }
  )
}

// POST /support/conversations/{id}/messages — visitor follow-up message.
export function postSupportMessage({ conversationId, token, body, agentLane }) {
  return request(
    `/support/conversations/${encodeURIComponent(conversationId)}/messages`,
    { method: 'POST', headers: { 'x-support-token': token }, body: { body, agent_lane: agentLane } }
  )
}

// POST /support/conversations/{id}/email — attach/replace the visitor's
// email and mail a one-time verification code (Feature A / A1,
// docs/HANDOFF-2026-12-09-support-emails-api.md §2). Caps: one code mint
// per conversation per hour, 24 h code TTL — both server-side.
export function setSupportEmail({ conversationId, token, email }) {
  return request(
    `/support/conversations/${encodeURIComponent(conversationId)}/email`,
    { method: 'POST', headers: { 'x-support-token': token }, body: { email } }
  )
}

// POST /support/conversations/{id}/email/verify — confirm the emailed
// one-time code (uniform 400 invalid_code for every failure shape).
export function verifySupportEmail({ conversationId, token, code }) {
  return request(
    `/support/conversations/${encodeURIComponent(conversationId)}/email/verify`,
    { method: 'POST', headers: { 'x-support-token': token }, body: { code } }
  )
}

// POST /support/resume — exchange an emailed resume token (64-hex) for the
// conversation id + a fresh session-equivalent bearer (Feature A / A2+A3,
// the api handoff §3; uniform 404 for every failure shape).
export function exchangeSupportResumeToken({ token }) {
  return request('/support/resume', { method: 'POST', body: { token } })
}

// POST /support/conversations/{id}/guru — request an agent turn against
// the existing thread (agent retry after a failed turn, or a paid turn).
// No message body is sent — the backend re-runs against thread context.
// `account_number` is REQUIRED FOR BOTH agents (BE-1 amendment, 2026-12-19:
// every turn bills — the backend enforces 400 missing_account_number; the
// signed-in number arrives from localStorage `rma.guardian.account`, r.67)
// and dropped by JSON.stringify when undefined.
// Contract: docs/HANDOFF-2026-11-08-guru-support-chat.md §4 + §4.1-D/G,
// amended by the BE-1 handoff (2026-12-19) §2.1.
export function postSupportGuru({ conversationId, token, guru, accountNumber }) {
  return request(
    `/support/conversations/${encodeURIComponent(conversationId)}/guru`,
    { method: 'POST', headers: { 'x-support-token': token }, body: { guru, account_number: accountNumber } }
  )
}

// POST /support/conversations/{id}/guru/quote — pre-request maximum-charge
// quote for an agent turn (BE-1 amendment, 2026-12-19: both agents quote —
// `guru: 'sage' | 'elder'`, defaulting to 'elder' for the shipped call
// sites; quoteUsd/balanceUsd are USD STRINGS, render verbatim). Never runs
// a turn, never charges.
// Contract: docs/HANDOFF-2026-11-08-guru-support-chat.md §4.1-A, amended by
// the BE-1 handoff (2026-12-19) §2.2.
/**
 * BE-1 estimated-charge quote for an agent turn (never runs a turn, never
 * charges). The response carries quoteUsd/balanceUsd/sufficient (USD
 * strings) plus mode: 'automated' (an active Guardian plan covers it —
 * quotes 0.00, agent selection is system-only per r.85) | 'assisted'
 * (GURU-billed).
 */
export function postSupportGuruQuote({ conversationId, token, guru = 'elder', accountNumber }) {
  return request(
    `/support/conversations/${encodeURIComponent(conversationId)}/guru/quote`,
    { method: 'POST', headers: { 'x-support-token': token }, body: { guru, account_number: accountNumber } }
  )
}
