/**
 * apps/android/funnel.ts — the scan-report sales funnel's pure core: the
 * plan-id map (app catalog ids → the api's PLANS ids), the PayPal
 * checkout / order-status response parsers, the pending-order pref
 * codec, the account-creation parser, and the install-source gate.
 *
 * The funnel rulings (owner, 2026-12-30): F-Droid + direct APK get the
 * tappable scan → upgrade funnel; Google Play / Apple Store builds keep
 * the plain-text direction (the plain-text path stays in code — the
 * store builds need it later). The gate is INSTALL SOURCE, not flavor
 * (the direct APK is the appstore flavor — same binary as the Play
 * build — apps/android/App.tsx updater precedent: installerIsPlay()).
 *
 * Wire contracts verified against rootmyandroid-api/src/index.js:
 *   • POST /v1/billing/paypal/checkout { account_number, plan } →
 *     { ok, order_id, approve_url, plan, price_amount, price_currency,
 *       days, account_number } (index.js:2271-2311)
 *   • GET  /v1/billing/paypal/order/{id} → { ok, order_id, order_status,
 *       credited, duplicate, account_number, credit_days } (index.js:2315-2387)
 *   • POST /v1/billing/paypal/order/{id}/capture → same shape (index.js:2389-2455)
 *   • POST /v1/accounts {} → { account_number } (the app's existing
 *       CreateTopUpBlock wire, AccountScreens.tsx:524-532)
 *   • GET /v1/billing/plans → { ok, plans: [{ id, label, price_amount,
 *       price_currency, days }] } — the api ids: guardian_lite (Guardian LITE),
 *       guardian_pro, rootz_lite, rootz_pro (verified live 2026-12-30).
 *
 * PURE by design — NO react-native import (the telemetry.ts doctrine):
 * every branch is fixture-testable in jest.
 *
 * @format
 */

import { installerIsPlay } from './apps';

// The same base the whole app talks to (shared.tsx API_BASE; duplicated
// here to keep this module react-native-free for jest — the
// concierge.ts/guardian.ts precedent).
const API_BASE = 'https://rootmyandroid.com/v1';

/** The app's planCatalog() ids (shared.tsx) → the api's PLANS ids
 *  (rootmyandroid-api PLANS). Rootz leads (ROOTZ-FIRST law). */
export const API_PLAN_IDS: Readonly<Record<string, string>> = {
  'rootz-lite': 'rootz_lite',
  'rootz-pro': 'rootz_pro',
  'guardian-lite': 'guardian_lite',
  'guardian-pro': 'guardian_pro',
};

/** Map an app catalog plan id to the api's plan id; null on an unknown id
 *  (never guess — the caller shows the honest failure). */
export function apiPlanIdOf(planId: string): string | null {
  return Object.prototype.hasOwnProperty.call(API_PLAN_IDS, planId) ? API_PLAN_IDS[planId] : null;
}

/** The install-source gate: non-Play installs (F-Droid + direct APK +
 *  sideload) get the tappable funnel; Play-installed builds keep the
 *  plain-text direction (as-is today — the store path stays in code). */
export function funnelEnabledFor(installerSource: string | null | undefined): boolean {
  return !installerIsPlay(installerSource ?? null);
}

/** Parsed PayPal order-creation response (POST /v1/billing/paypal/checkout). */
export interface PaypalCheckout {
  orderId: string;
  approveUrl: string;
  plan: string;
  priceAmount: number;
  priceCurrency: string;
  days: number;
}

/** Parse the checkout response; null unless ok + order_id + approve_url
 *  are all present (a malformed/error body never reaches the browser). */
export function parsePaypalCheckout(body: unknown): PaypalCheckout | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  if (b.ok !== true) return null;
  const orderId = typeof b.order_id === 'string' ? b.order_id.trim() : '';
  const approveUrl = typeof b.approve_url === 'string' ? b.approve_url.trim() : '';
  if (orderId === '' || !/^https:\/\//i.test(approveUrl)) return null;
  const plan = typeof b.plan === 'string' ? b.plan : '';
  const priceAmount = typeof b.price_amount === 'number' ? b.price_amount : Number(b.price_amount);
  const priceCurrency = typeof b.price_currency === 'string' ? b.price_currency : 'usd';
  const days = typeof b.days === 'number' ? b.days : Number(b.days);
  return {
    orderId,
    approveUrl,
    plan,
    priceAmount: Number.isFinite(priceAmount) ? priceAmount : 0,
    priceCurrency,
    days: Number.isFinite(days) ? days : 0,
  };
}

/** Parsed PayPal order status / capture response. */
export interface PaypalOrderStatus {
  orderId: string;
  orderStatus: string | null;
  credited: boolean;
  duplicate: boolean;
  accountNumber: string | null;
  creditDays: number | null;
  /** The api's error slug when ok is false (e.g. 'capture_incomplete'). */
  error: string | null;
}

/** Parse the order-status / capture response. Returns null only for a
 *  body that is not an object; error bodies come back with ok=false so
 *  the caller can read `error` (capture_incomplete = not approved yet). */
export function parsePaypalOrderStatus(body: unknown): PaypalOrderStatus | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  if (b.ok !== true) {
    return {
      orderId: typeof b.order_id === 'string' ? b.order_id : '',
      orderStatus: typeof b.order_status === 'string' ? b.order_status : null,
      credited: false,
      duplicate: false,
      accountNumber: null,
      creditDays: null,
      error: typeof b.error === 'string' ? b.error : 'unknown',
    };
  }
  return {
    orderId: typeof b.order_id === 'string' ? b.order_id : '',
    orderStatus: typeof b.order_status === 'string' ? b.order_status : null,
    credited: b.credited === true,
    duplicate: b.duplicate === true,
    accountNumber: typeof b.account_number === 'string' ? b.account_number : null,
    creditDays: typeof b.credit_days === 'number' ? b.credit_days : null,
    error: null,
  };
}

/** The locally-stored pending PayPal order (prefs key PREF_PENDING_ORDER).
 *  Stored at checkout start; cleared once the order is credited/terminal.
 *  NO approveUrl: the expiry rule (owner ruling 2027-01-01 §5) — every
 *  button ALWAYS re-runs checkout for a FRESH order; an old approval URL
 *  is never stored or re-opened. */
export interface PendingOrder {
  orderId: string;
  plan: string;
  label: string;
  /** Unix ms when checkout started. */
  ts: number;
}

/** Pending orders older than this are dropped (never poll a stale order
 *  forever). 7 days — PayPal orders expire well before that. */
export const PENDING_ORDER_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

export function serializePendingOrder(o: PendingOrder): string {
  return JSON.stringify(o);
}

/** Parse the stored pending order; null on absent/corrupt/stale. */
export function parsePendingOrder(
  raw: string | null | undefined,
  now: number = Date.now(),
): PendingOrder | null {
  if (typeof raw !== 'string' || raw.trim() === '') return null;
  let v: unknown;
  try {
    v = JSON.parse(raw);
  } catch {
    return null;
  }
  if (!v || typeof v !== 'object') return null;
  const o = v as Record<string, unknown>;
  const orderId = typeof o.orderId === 'string' ? o.orderId.trim() : '';
  const plan = typeof o.plan === 'string' ? o.plan : '';
  const label = typeof o.label === 'string' ? o.label : '';
  const ts = typeof o.ts === 'number' && Number.isFinite(o.ts) ? o.ts : 0;
  if (orderId === '' || plan === '' || ts <= 0) return null;
  if (now - ts > PENDING_ORDER_MAX_AGE_MS) return null;
  // Legacy records may carry an approveUrl — ignored (the expiry rule).
  return { orderId, plan, label, ts };
}

/** The api plan id for a stored pending-order plan value: accepts BOTH
 *  the app catalog ids ('rootz-lite' — PricingScreen's PendingOrder.plan)
 *  and the api ids ('rootz_lite' — the in-chat checkout choice / the
 *  fresh-checkout path). null on an unknown id (never guess). */
export function apiPlanIdForPending(plan: string): string | null {
  if (Object.prototype.hasOwnProperty.call(API_PLAN_IDS, plan)) return API_PLAN_IDS[plan];
  if (
    plan === 'rootz_lite' ||
    plan === 'rootz_pro' ||
    plan === 'guardian_lite' ||
    plan === 'guardian_pro'
  ) {
    return plan;
  }
  return null;
}

/** The result of a fresh PayPal checkout start (POST
 *  /v1/billing/paypal/checkout): the PendingOrder to persist + the fresh
 *  approve_url to open. The approve_url is NEVER persisted (the expiry
 *  rule). */
export interface CheckoutStart {
  pending: PendingOrder;
  approveUrl: string;
}

export type CheckoutStartOutcome =
  | { ok: true; checkout: CheckoutStart }
  | { ok: false; kind: 'unavailable' | 'account' | 'start' | 'network' };

/** POST /v1/billing/paypal/checkout for a plan → a FRESH order. Every
 *  checkout button (the Pricing screen, the in-chat checkout choice, the
 *  pending-order sheet's Finish) goes through this — the expiry rule. */
export async function startPaypalCheckout(
  accountNumber: string,
  apiPlanId: string,
  label: string,
): Promise<CheckoutStartOutcome> {
  const digits = accountNumber.replace(/\D/g, '');
  if (!/^\d{16}$/.test(digits) || !apiPlanId) return { ok: false, kind: 'start' };
  try {
    const res = await fetch(`${API_BASE}/billing/paypal/checkout`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ account_number: digits, plan: apiPlanId }),
    });
    const body = await res.json().catch(() => null);
    if (res.status === 503) return { ok: false, kind: 'unavailable' };
    if (res.status === 404) return { ok: false, kind: 'account' };
    const checkout = parsePaypalCheckout(body);
    if (!checkout) return { ok: false, kind: 'start' };
    return {
      ok: true,
      checkout: {
        pending: { orderId: checkout.orderId, plan: apiPlanId, label, ts: Date.now() },
        approveUrl: checkout.approveUrl,
      },
    };
  } catch {
    return { ok: false, kind: 'network' };
  }
}

/** Parsed plan-time crypto checkout response (POST
 *  /v1/billing/crypto/checkout — the whitelabel NOWPayments rail). */
export interface CryptoCheckout {
  paymentId: string;
  payAddress: string;
  payAmount: string;
  payCurrency: string;
  paymentStatus: string | null;
  expiresAt: string | null;
  plan: string;
  days: number;
  priceAmount: string;
  priceCurrency: string;
}

/** Parse the crypto checkout response; null unless ok + payment_id +
 *  pay_address + pay_amount are all present. */
export function parseCryptoCheckout(body: unknown): CryptoCheckout | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  if (b.ok !== true) return null;
  const paymentId = typeof b.payment_id === 'string' ? b.payment_id.trim() : '';
  const payAddress = typeof b.pay_address === 'string' ? b.pay_address.trim() : '';
  const payAmount = typeof b.pay_amount === 'string' || typeof b.pay_amount === 'number' ? String(b.pay_amount).trim() : '';
  if (paymentId === '' || payAddress === '' || payAmount === '') return null;
  const payCurrency = typeof b.pay_currency === 'string' ? b.pay_currency : '';
  const expiresAt = typeof b.expires_at === 'string' ? b.expires_at : null;
  const plan = typeof b.plan === 'string' ? b.plan : '';
  const days = typeof b.days === 'number' && Number.isFinite(b.days) ? b.days : 0;
  const priceAmount = typeof b.price_amount === 'string' || typeof b.price_amount === 'number' ? String(b.price_amount) : '';
  const priceCurrency = typeof b.price_currency === 'string' ? b.price_currency : '';
  return {
    paymentId,
    payAddress,
    payAmount,
    payCurrency,
    paymentStatus: typeof b.payment_status === 'string' ? b.payment_status : null,
    expiresAt,
    plan,
    days,
    priceAmount,
    priceCurrency,
  };
}

/** The BIP-21-style payment URI for the deposit (owner order 2027-01-01:
 *  "for the CRYPTO PAYMENT, there should definitely be an 'Open Wallet'
 *  button that implements BIP-21"). Bitcoin uses the BIP-21 `bitcoin:`
 *  scheme (`bitcoin:<address>?amount=<btc>`); the other supported coins
 *  use their own standard URI schemes; null for coins without a known
 *  scheme (the sheet then hides the Open Wallet button). */
export function paymentUri(coin: string, address: string, amount: string): string | null {
  const c = String(coin ?? '').trim().toLowerCase();
  const addr = String(address ?? '').trim();
  const amt = String(amount ?? '').trim();
  if (!addr) return null;
  const q = amt ? `?amount=${encodeURIComponent(amt)}` : '';
  switch (c) {
    case 'btc':
    case 'bitcoin':
      return `bitcoin:${addr}${q}`;
    case 'bch':
    case 'bitcoincash':
      return `bitcoincash:${addr}${q}`;
    case 'ltc':
    case 'litecoin':
      return `litecoin:${addr}${q}`;
    case 'zec':
    case 'zcash':
      return `zcash:${addr}${q}`;
    case 'xmr':
    case 'monero':
      return `monero:${addr}${amt ? `?tx_amount=${encodeURIComponent(amt)}` : ''}`;
    default:
      return null;
  }
}

export type CryptoCheckoutOutcome =
  | { ok: true; checkout: CryptoCheckout }
  | { ok: false; kind: 'coin' | 'unavailable' | 'account' | 'fail' | 'network'; detail?: string };

/** POST /v1/billing/crypto/checkout { account_number, plan, pay_currency }
 *  → the deposit address + amount (the whitelabel crypto rail). */
export async function startCryptoCheckout(
  accountNumber: string,
  apiPlanId: string,
  payCurrency: string,
): Promise<CryptoCheckoutOutcome> {
  const digits = accountNumber.replace(/\D/g, '');
  const coin = String(payCurrency ?? '').trim().toLowerCase();
  if (!/^\d{16}$/.test(digits) || !apiPlanId) return { ok: false, kind: 'fail' };
  if (!/^[a-z0-9]{2,20}$/.test(coin)) return { ok: false, kind: 'coin' };
  try {
    const res = await fetch(`${API_BASE}/billing/crypto/checkout`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ account_number: digits, plan: apiPlanId, pay_currency: coin }),
    });
    const body = await res.json().catch(() => null);
    if (res.status === 503) return { ok: false, kind: 'unavailable' };
    if (res.status === 404) return { ok: false, kind: 'account' };
    if (res.status === 400) return { ok: false, kind: 'coin' };
    const checkout = parseCryptoCheckout(body);
    if (!checkout) {
      const detail = body && typeof body === 'object' && typeof (body as Record<string, unknown>).detail === 'string'
        ? String((body as Record<string, unknown>).detail)
        : undefined;
      return { ok: false, kind: 'fail', detail };
    }
    return { ok: true, checkout };
  } catch {
    return { ok: false, kind: 'network' };
  }
}

/** The open-top-up amount converter (owner ruling 2026-12-21: NO packs —
 *  any amount, minimum 1.00 GURU / $1.00) — the web micro-usd.ts
 *  amountMicroGuru port: a USD decimal string → integer cents → integer
 *  µGURU string (1 cent = 10,000 µGURU; $1.00 = 1,000,000). Pure integer
 *  math — the never-a-float law; a malformed string or a sub-minimum
 *  amount fails closed to ''. */
export function amountMicroGuru(raw: string): string {
  const t = String(raw ?? '').trim().replace(/^\$+/, '');
  if (!/^\d{1,6}(\.\d{1,2})?$/.test(t)) return '';
  const [whole, frac = ''] = t.split('.');
  const cents = Number(whole) * 100 + Number(frac.padEnd(2, '0') || '0');
  if (cents < 100) return '';
  return String(cents * 10000);
}

export type GuruTopUpOutcome =
  | { ok: true; checkout: CryptoCheckout }
  | { ok: false; kind: 'amount' | 'coin' | 'account' | 'unavailable' | 'fail' | 'network'; detail?: string };

/** POST /v1/billing/guru/payment { account_number, amount, pay_currency }
 *  → the deposit address + amount (the GURU Energy crypto-only rail —
 *  owner order 2027-01-01: the in-app top-up, never the website; the
 *  api's handleGuruPayment, index.js:1927-1985). */
export async function startGuruTopUp(
  accountNumber: string,
  amountMicro: string,
  payCurrency: string,
): Promise<GuruTopUpOutcome> {
  const digits = accountNumber.replace(/\D/g, '');
  const coin = String(payCurrency ?? '').trim().toLowerCase();
  if (!/^\d{16}$/.test(digits)) return { ok: false, kind: 'account' };
  if (!/^\d+$/.test(amountMicro) || Number(amountMicro) < 1000000) return { ok: false, kind: 'amount' };
  if (!/^[a-z0-9]{2,20}$/.test(coin)) return { ok: false, kind: 'coin' };
  try {
    const res = await fetch(`${API_BASE}/billing/guru/payment`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ account_number: digits, amount: amountMicro, pay_currency: coin }),
    });
    const body = await res.json().catch(() => null);
    if (res.status === 503) return { ok: false, kind: 'unavailable' };
    if (res.status === 404) return { ok: false, kind: 'account' };
    if (res.status === 400) {
      const err = body && typeof body === 'object' ? String((body as Record<string, unknown>).error ?? '') : '';
      return { ok: false, kind: err === 'invalid_amount' ? 'amount' : 'coin' };
    }
    const checkout = parseCryptoCheckout(body);
    if (!checkout) {
      const detail = body && typeof body === 'object' && typeof (body as Record<string, unknown>).detail === 'string'
        ? String((body as Record<string, unknown>).detail)
        : undefined;
      return { ok: false, kind: 'fail', detail };
    }
    return { ok: true, checkout };
  } catch {
    return { ok: false, kind: 'network' };
  }
}

/** Parse the account-creation response (POST /v1/accounts) → bare 16
 *  digits, or null when the body carries no usable number. */
export function parseCreatedAccount(body: unknown): string | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as Record<string, unknown>;
  const raw = typeof b.account_number === 'string' ? b.account_number : '';
  const digits = raw.replace(/\D/g, '');
  return /^\d{16}$/.test(digits) ? digits : null;
}

/** The terminal check for a PayPal order status: COMPLETED (the order
 *  status from PayPal) — the api's status route credits it idempotently. */
export function isOrderComplete(s: PaypalOrderStatus | null): boolean {
  return !!s && s.orderStatus === 'COMPLETED';
}
