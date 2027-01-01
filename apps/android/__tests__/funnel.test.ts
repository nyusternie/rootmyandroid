/**
 * apps/android/__tests__/funnel.test.ts — the scan-report funnel's pure
 * core (funnel.ts): the api plan-id map, the PayPal checkout / order-
 * status parsers, the pending-order pref codec, the account-creation
 * parser, and the install-source gate (non-Play = funnel; Play = the
 * plain-text path kept in code).
 *
 * @format
 */

import {
  API_PLAN_IDS,
  PENDING_ORDER_MAX_AGE_MS,
  apiPlanIdOf,
  funnelEnabledFor,
  isOrderComplete,
  parseCreatedAccount,
  parsePaypalCheckout,
  parsePaypalOrderStatus,
  parsePendingOrder,
  serializePendingOrder,
  type PendingOrder,
} from '../funnel';

describe('the api plan-id map (app catalog ids → api PLANS ids)', () => {
  it('maps all four catalog ids to the live api ids', () => {
    expect(apiPlanIdOf('rootz-lite')).toBe('rootz_lite');
    expect(apiPlanIdOf('rootz-pro')).toBe('rootz_pro');
    expect(apiPlanIdOf('guardian-lite')).toBe('guardian_lite');
    expect(apiPlanIdOf('guardian-pro')).toBe('guardian_pro');
    expect(Object.keys(API_PLAN_IDS)).toHaveLength(4);
  });
  it('returns null on an unknown id — never a guess', () => {
    expect(apiPlanIdOf('nope')).toBeNull();
    expect(apiPlanIdOf('')).toBeNull();
    expect(apiPlanIdOf('toString')).toBeNull();
  });
});

describe('the install-source gate (the 2026-12-30 funnel ruling)', () => {
  it('Play-installed builds keep the plain-text path (funnel off)', () => {
    expect(funnelEnabledFor('com.android.vending')).toBe(false);
  });
  it('F-Droid + direct APK / sideload / unknown get the tappable funnel', () => {
    expect(funnelEnabledFor('org.fdroid.fdroid')).toBe(true);
    expect(funnelEnabledFor(null)).toBe(true);
    expect(funnelEnabledFor(undefined)).toBe(true);
    expect(funnelEnabledFor('com.google.android.packageinstaller')).toBe(true);
  });
});

describe('parsePaypalCheckout (POST /v1/billing/paypal/checkout)', () => {
  const good = {
    ok: true,
    rail: 'paypal',
    order_id: '5O190127TN364715T',
    approve_url: 'https://www.sandbox.paypal.com/checkoutnow?token=5O190127TN364715T',
    plan: 'rootz_lite',
    price_amount: 2,
    price_currency: 'usd',
    days: 30,
    account_number: '1234 5678 9012 3456',
  };
  it('parses the verified api response shape', () => {
    expect(parsePaypalCheckout(good)).toEqual({
      orderId: '5O190127TN364715T',
      approveUrl: good.approve_url,
      plan: 'rootz_lite',
      priceAmount: 2,
      priceCurrency: 'usd',
      days: 30,
    });
  });
  it('rejects error bodies, missing ids and non-https approve urls', () => {
    expect(parsePaypalCheckout({ ok: false, error: 'order_creation_failed' })).toBeNull();
    expect(parsePaypalCheckout({ ...good, order_id: '' })).toBeNull();
    expect(parsePaypalCheckout({ ...good, approve_url: '' })).toBeNull();
    expect(parsePaypalCheckout({ ...good, approve_url: 'http://paypal.test/x' })).toBeNull();
    expect(parsePaypalCheckout(null)).toBeNull();
    expect(parsePaypalCheckout('x')).toBeNull();
  });
});

describe('parsePaypalOrderStatus (GET order / POST capture)', () => {
  it('parses a credited COMPLETED order', () => {
    const st = parsePaypalOrderStatus({
      ok: true,
      order_id: 'ABC',
      order_status: 'COMPLETED',
      credited: true,
      duplicate: false,
      account_number: '1234 5678 9012 3456',
      credit_days: 30,
    });
    expect(st).toEqual({
      orderId: 'ABC',
      orderStatus: 'COMPLETED',
      credited: true,
      duplicate: false,
      accountNumber: '1234 5678 9012 3456',
      creditDays: 30,
      error: null,
    });
    expect(isOrderComplete(st)).toBe(true);
  });
  it('parses an APPROVED order (not yet captured)', () => {
    const st = parsePaypalOrderStatus({ ok: true, order_id: 'ABC', order_status: 'APPROVED', credited: false, duplicate: false });
    expect(st?.orderStatus).toBe('APPROVED');
    expect(st?.credited).toBe(false);
    expect(isOrderComplete(st)).toBe(false);
  });
  it('keeps the error slug on a 409 capture_incomplete body', () => {
    const st = parsePaypalOrderStatus({ ok: false, error: 'capture_incomplete', order_status: 'CREATED' });
    expect(st).toEqual({
      orderId: '',
      orderStatus: 'CREATED',
      credited: false,
      duplicate: false,
      accountNumber: null,
      creditDays: null,
      error: 'capture_incomplete',
    });
    expect(isOrderComplete(st)).toBe(false);
  });
  it('returns null only for non-objects', () => {
    expect(parsePaypalOrderStatus(null)).toBeNull();
    expect(parsePaypalOrderStatus(undefined)).toBeNull();
    expect(parsePaypalOrderStatus('x')).toBeNull();
  });
});

describe('the pending-order pref codec', () => {
  const pending: PendingOrder = {
    orderId: '5O190127TN364715T',
    approveUrl: 'https://www.paypal.com/checkoutnow?token=5O190127TN364715T',
    plan: 'rootz-lite',
    label: 'Rootz LITE',
    ts: 1000,
  };
  it('round-trips a pending order', () => {
    expect(parsePendingOrder(serializePendingOrder(pending), 2000)).toEqual(pending);
  });
  it('rejects absent, corrupt and incomplete payloads', () => {
    expect(parsePendingOrder(null)).toBeNull();
    expect(parsePendingOrder('')).toBeNull();
    expect(parsePendingOrder('not json')).toBeNull();
    expect(parsePendingOrder(JSON.stringify({ orderId: 'x' }))).toBeNull();
    expect(parsePendingOrder(JSON.stringify({ ...pending, orderId: '' }))).toBeNull();
    expect(parsePendingOrder(JSON.stringify({ ...pending, ts: 0 }))).toBeNull();
  });
  it('drops a stale order (older than the 7-day window)', () => {
    expect(parsePendingOrder(serializePendingOrder(pending), pending.ts + PENDING_ORDER_MAX_AGE_MS)).toEqual(pending);
    expect(parsePendingOrder(serializePendingOrder(pending), pending.ts + PENDING_ORDER_MAX_AGE_MS + 1)).toBeNull();
  });
});

describe('parseCreatedAccount (POST /v1/accounts)', () => {
  it('normalizes the space-formatted number to bare digits', () => {
    expect(parseCreatedAccount({ account_number: '1234 5678 9012 3456' })).toBe('1234567890123456');
    expect(parseCreatedAccount({ account_number: '1234567890123456' })).toBe('1234567890123456');
  });
  it('returns null for missing / malformed numbers', () => {
    expect(parseCreatedAccount({})).toBeNull();
    expect(parseCreatedAccount({ account_number: '1234' })).toBeNull();
    expect(parseCreatedAccount(null)).toBeNull();
  });
});
