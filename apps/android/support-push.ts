/**
 * apps/android/support-push.ts — the Pushy.me push lane for the Concierge
 * (owner order 2026-12-30: the api shipped the server half —
 * rootmyandroid-api src/lib/support-push.js + support.js registerPushDevice
 * + the A2 notify-visitor hook fans an instant push to every device token
 * registered on a conversation when the HUMAN team replies). This app's
 * half: register THIS device's Pushy token on every conversation it holds
 * so a team reply alerts the holder even with the app closed. The
 * open-only 4s poll (POLL_OPEN_MS, owner ruling 2026-12-28) stays the
 * in-app surface — GURU turns are instant-ish and NOT pushed; only
 * admin/support replies push.
 *
 * PURE by design (the concierge.ts/telemetry.ts doctrine) — NO
 * react-native import, so jest drives every branch: the wire client (the
 * non-throwing {ok,status,data} envelope + the self-carried API base,
 * exactly like concierge.ts), the Pushy payload normalizer (the RN
 * bridge hands the listener a string|object), and the registered-device
 * bookkeeping (which (Pushy token, conversation) pairs already POSTed —
 * a Pushy token change re-registers every thread; the api's upsert is
 * idempotent so a redundant POST is free).
 *
 * WIRE (verified against the shipped api source 2026-12-30):
 *   POST /v1/support/conversations/{id}/push-devices (x-support-token)
 *     body { device_token, platform: 'android' }
 *     → { ok: true, registered: true }
 *     400 invalid_push_token | invalid_platform; 401 without the bearer.
 *   The push payload (api buildReplyPushPayload) data:
 *     { type: 'support_reply', conversation_id, title, message } — the
 *     api's strings are the GENERIC fallback copy (NO thread content on
 *     the lock screen); the client may localize from data.type (the api's
 *     own comment) — this app renders t()-localized copy and keeps the
 *     wire strings as the non-support-type fallback.
 *
 * @format
 */

// The same base the whole app talks to (concierge.ts owns the sibling
// copy with the same rationale — duplicated to keep this module
// react-native-free for jest).
const API_BASE = 'https://rootmyandroid.com/v1';

// ---- Wire envelope (concierge.ts request, verbatim port) --------------

export interface PushApiResult {
  ok: boolean;
  status: number;
  data: any;
}

/** Non-throwing fetch envelope — the endpoint resolves {ok,status,data}. */
async function request(path: string, init?: { method?: string; body?: object; headers?: Record<string, string> }): Promise<PushApiResult> {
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
    // Network death resolves like a 503 — the caller treats the whole
    // registration sweep as best-effort and retries on the next mount.
    return { ok: false, status: 0, data: null };
  }
}

// ---- Wire client ---------------------------------------------------------

/** The platform value we register — the api's PUSH_PLATFORMS enum
 *  ('android' | 'ios'; 'web' answers 400 invalid_platform). */
export const SUPPORT_PUSH_PLATFORM = 'android';

/** POST /support/conversations/{id}/push-devices — register this
 *  device's Pushy token on the conversation (visitor bearer, the same
 *  gate as messages). Idempotent upsert server-side; never throws. */
export function registerSupportPushDevice(opts: { conversationId: string; token: string; deviceToken: string }) {
  return request(`/support/conversations/${encodeURIComponent(opts.conversationId)}/push-devices`, {
    method: 'POST',
    headers: { 'x-support-token': opts.token },
    body: { device_token: opts.deviceToken, platform: SUPPORT_PUSH_PLATFORM },
  });
}

// ---- Account-scoped push registry (pending-order close, 2027-01-01) ------
// POST /account/push-device — the api's account-scoped registry the
// 60-minute pending-order nudge resolves tokens through (the pending
// accounts have no conversation carrying account_number). Body:
// { account_number, device_token, platform } → { ok: true, registered: true };
// 400 invalid_account_number | invalid_push_token | invalid_platform,
// 404 account_not_found. Idempotent upsert; one device, one account.
export function registerAccountPushDevice(opts: { accountNumber: string; deviceToken: string }) {
  return request('/account/push-device', {
    method: 'POST',
    body: {
      account_number: opts.accountNumber,
      device_token: opts.deviceToken,
      platform: SUPPORT_PUSH_PLATFORM,
    },
  });
}

/** The account push registration record (account number + Pushy token of
 *  record): a token change or an account switch re-POSTs. */
export interface AccountPushReg {
  accountNumber: string;
  token: string;
}

export function parseAccountPushReg(raw: string | null | undefined): AccountPushReg | null {
  try {
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === 'object' &&
      typeof parsed.accountNumber === 'string' &&
      typeof parsed.token === 'string' &&
      parsed.accountNumber.length > 0 &&
      parsed.token.length > 0
    ) {
      return { accountNumber: parsed.accountNumber, token: parsed.token };
    }
    return null;
  } catch {
    return null;
  }
}

export function serializeAccountPushReg(reg: AccountPushReg): string {
  return JSON.stringify({ accountNumber: reg.accountNumber, token: reg.token });
}

/** True when this (account, token) pair has not registered yet. */
export function accountPushRegPending(
  reg: AccountPushReg | null,
  accountNumber: string,
  pushyToken: string,
): boolean {
  if (!reg) return true;
  return reg.accountNumber !== accountNumber || reg.token !== pushyToken;
}

// ---- Payload parsing (the Pushy RN listener contract) --------------------

/** The api's push types (support-push.js buildReplyPushPayload +
 *  buildPendingOrderPushPayload). */
export const SUPPORT_PUSH_TYPE = 'support_reply';
export const PENDING_ORDER_PUSH_TYPE = 'pending_order';

export interface SupportPushPayload {
  type: string | null;
  conversationId: string | null;
  planId: string | null;
  title: string;
  message: string;
  isSupportReply: boolean;
  isPendingOrder: boolean;
}

/** The raw object form of a Pushy listener payload (string → parsed), so
 *  the notification we post keeps the ORIGINAL wire keys (the tap later
 *  re-parses them through parseSupportPush). null when not an object. */
export function pushPayloadObject(data: unknown): Record<string, unknown> | null {
  let obj: unknown = data;
  if (typeof data === 'string') {
    try {
      obj = JSON.parse(data);
    } catch {
      return null;
    }
  }
  return obj && typeof obj === 'object' ? (obj as Record<string, unknown>) : null;
}

/** Normalize a Pushy listener payload (string | object per the RN bridge)
 *  into the display shape; null when it carries nothing displayable. */
export function parseSupportPush(data: unknown): SupportPushPayload | null {
  const obj = pushPayloadObject(data);
  if (!obj) return null;
  const type = typeof obj.type === 'string' ? obj.type : null;
  const conversationId = typeof obj.conversation_id === 'string' ? obj.conversation_id : null;
  const planId = typeof obj.plan_id === 'string' ? obj.plan_id : null;
  const title = typeof obj.title === 'string' ? obj.title : '';
  const message = typeof obj.message === 'string' ? obj.message : '';
  if (!type && !title && !message) return null;
  return {
    type,
    conversationId,
    planId,
    title,
    message,
    isSupportReply: type === SUPPORT_PUSH_TYPE,
    isPendingOrder: type === PENDING_ORDER_PUSH_TYPE,
  };
}

// ---- Registered-device bookkeeping (the regs pref) -----------------------

/** What this device already registered: the Pushy token of record + the
 *  conversation ids that POSTed against it. A Pushy token change (fresh
 *  install, rotation) re-registers every conversation; the api's upsert
 *  makes the redundant POSTs free. */
export interface PushRegs {
  token: string;
  ids: string[];
}

/** Corrupted or absent storage degrades to null — the sweep then simply
 *  re-registers every conversation (idempotent, self-healing). */
export function parsePushRegs(raw: string | null | undefined): PushRegs | null {
  try {
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (
      parsed &&
      typeof parsed === 'object' &&
      typeof parsed.token === 'string' &&
      Array.isArray(parsed.ids) &&
      parsed.ids.every((id: unknown) => typeof id === 'string')
    ) {
      return { token: parsed.token, ids: parsed.ids };
    }
    return null;
  } catch {
    return null;
  }
}

export function serializePushRegs(regs: PushRegs): string {
  return JSON.stringify(regs);
}

/** The conversation ids still needing a registration POST: ALL of them
 *  when there is no record or the Pushy token changed; otherwise only the
 *  ones never recorded. Pure — jest-pinned. */
export function pushRegsPending(regs: PushRegs | null, pushyToken: string, convIds: string[]): string[] {
  const token = String(pushyToken ?? '');
  if (!regs || regs.token !== token) return convIds.slice();
  return convIds.filter((id) => !regs.ids.includes(id));
}

/** Record one successful registration (token of record set, id appended,
 *  deduped) — the caller persists the serialized result. */
export function pushRegsAfter(regs: PushRegs | null, pushyToken: string, convId: string): PushRegs {
  const token = String(pushyToken ?? '');
  const ids = regs && regs.token === token && Array.isArray(regs.ids) ? regs.ids.filter((id) => id !== convId) : [];
  return { token, ids: [...ids, convId] };
}
