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
  apiPlanIdForPending,
  parsePendingOrder,
  serializePendingOrder,
  startPaypalCheckout,
  parseCryptoCheckout,
  startCryptoCheckout,
  amountMicroGuru,
  startGuruTopUp,
  paymentUri,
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
    plan: 'rootz-lite',
    label: 'Rootz LITE',
    ts: 1000,
  };
  it('round-trips a pending order (NO approveUrl — the expiry rule)', () => {
    expect(parsePendingOrder(serializePendingOrder(pending), 2000)).toEqual(pending);
    expect(serializePendingOrder(pending)).not.toContain('approveUrl');
  });
  it('a legacy record with an approveUrl parses WITHOUT it (the URL is never re-opened)', () => {
    const legacy = JSON.stringify({
      ...pending,
      approveUrl: 'https://www.paypal.com/checkoutnow?token=5O190127TN364715T',
    });
    const parsed = parsePendingOrder(legacy, 2000);
    expect(parsed).toEqual(pending);
    expect(parsed && 'approveUrl' in parsed).toBe(false);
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

describe('apiPlanIdForPending — the api plan id from a stored plan value', () => {
  it('maps the app catalog ids and passes the api ids through', () => {
    expect(apiPlanIdForPending('rootz-lite')).toBe('rootz_lite');
    expect(apiPlanIdForPending('rootz-pro')).toBe('rootz_pro');
    expect(apiPlanIdForPending('guardian-lite')).toBe('guardian_lite');
    expect(apiPlanIdForPending('guardian-pro')).toBe('guardian_pro');
    expect(apiPlanIdForPending('rootz_lite')).toBe('rootz_lite');
    expect(apiPlanIdForPending('guardian_pro')).toBe('guardian_pro');
  });
  it('unknown ids yield null (never guess)', () => {
    expect(apiPlanIdForPending('')).toBeNull();
    expect(apiPlanIdForPending('monthly')).toBeNull();
    expect(apiPlanIdForPending('nope')).toBeNull();
  });
});

describe('startPaypalCheckout — the fresh-checkout wire (the expiry rule)', () => {
  const origFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = origFetch;
  });
  function mockFetch(answer: (url: string, init?: RequestInit) => { status: number; body: unknown }) {
    const calls: Array<{ url: string; body: Record<string, unknown> }> = [];
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const body = init?.body ? JSON.parse(String(init.body)) : {};
      calls.push({ url, body });
      const a = answer(url, init);
      return new Response(JSON.stringify(a.body), {
        status: a.status,
        headers: { 'content-type': 'application/json' },
      });
    }) as typeof fetch;
    return calls;
  }

  it('POSTs /billing/paypal/checkout and returns the pending order + the FRESH approveUrl', async () => {
    const calls = mockFetch(() => ({
      status: 200,
      body: {
        ok: true,
        order_id: 'ORD-1',
        approve_url: 'https://www.paypal.com/checkoutnow?token=ORD-1',
        plan: 'rootz_lite',
      },
    }));
    const outcome = await startPaypalCheckout('1234 5678 9012 3456', 'rootz_lite', 'Rootz LITE');
    expect(calls[0].url).toBe('https://rootmyandroid.com/v1/billing/paypal/checkout');
    expect(calls[0].body).toEqual({ account_number: '1234567890123456', plan: 'rootz_lite' });
    expect(outcome.ok).toBe(true);
    if (!outcome.ok) return;
    expect(outcome.checkout.approveUrl).toBe('https://www.paypal.com/checkoutnow?token=ORD-1');
    expect(outcome.checkout.pending).toMatchObject({ orderId: 'ORD-1', plan: 'rootz_lite', label: 'Rootz LITE' });
    expect('approveUrl' in outcome.checkout.pending).toBe(false);
  });

  it('maps 503 → unavailable, 404 → account, a malformed body → start, a throw → network', async () => {
    mockFetch(() => ({ status: 503, body: { ok: false, error: 'paypal_not_configured' } }));
    expect(await startPaypalCheckout('1234567890123456', 'rootz_lite', 'x')).toEqual({ ok: false, kind: 'unavailable' });
    mockFetch(() => ({ status: 404, body: { ok: false, error: 'account_not_found' } }));
    expect(await startPaypalCheckout('1234567890123456', 'rootz_lite', 'x')).toEqual({ ok: false, kind: 'account' });
    mockFetch(() => ({ status: 200, body: { ok: true } }));
    expect(await startPaypalCheckout('1234567890123456', 'rootz_lite', 'x')).toEqual({ ok: false, kind: 'start' });
    globalThis.fetch = (async () => {
      throw new Error('offline');
    }) as typeof fetch;
    expect(await startPaypalCheckout('1234567890123456', 'rootz_lite', 'x')).toEqual({ ok: false, kind: 'network' });
    // Invalid account / plan short-circuits before any fetch.
    expect(await startPaypalCheckout('123', 'rootz_lite', 'x')).toEqual({ ok: false, kind: 'start' });
  });
});

describe('parseCryptoCheckout / startCryptoCheckout (POST /v1/billing/crypto/checkout)', () => {
  const origFetch = globalThis.fetch;
  afterEach(() => {
    globalThis.fetch = origFetch;
  });
  function mockFetch(answer: (url: string, init?: RequestInit) => { status: number; body: unknown }) {
    const calls: Array<{ url: string; body: Record<string, unknown> }> = [];
    globalThis.fetch = (async (input: RequestInfo | URL, init?: RequestInit) => {
      const url = String(input);
      const body = init?.body ? JSON.parse(String(init.body)) : {};
      calls.push({ url, body });
      const a = answer(url, init);
      return new Response(JSON.stringify(a.body), {
        status: a.status,
        headers: { 'content-type': 'application/json' },
      });
    }) as typeof fetch;
    return calls;
  }
  const body = {
    ok: true,
    rail: 'nowpayments',
    payment_id: 'pay-1',
    pay_address: 'bc1qexample',
    pay_amount: '0.00042',
    pay_currency: 'btc',
    payment_status: 'waiting',
    expires_at: '2027-01-01T12:00:00Z',
    plan: 'rootz_lite',
    days: 30,
    price_amount: '2.00',
    price_currency: 'usd',
  };

  it('parses a valid deposit response', () => {
    const c = parseCryptoCheckout(body);
    expect(c).toEqual({
      paymentId: 'pay-1',
      payAddress: 'bc1qexample',
      payAmount: '0.00042',
      payCurrency: 'btc',
      paymentStatus: 'waiting',
      expiresAt: '2027-01-01T12:00:00Z',
      plan: 'rootz_lite',
      days: 30,
      priceAmount: '2.00',
      priceCurrency: 'usd',
    });
  });

  it('rejects error / malformed bodies', () => {
    expect(parseCryptoCheckout(null)).toBeNull();
    expect(parseCryptoCheckout({ ok: false })).toBeNull();
    expect(parseCryptoCheckout({ ...body, pay_address: '' })).toBeNull();
    expect(parseCryptoCheckout({ ...body, payment_id: '' })).toBeNull();
    expect(parseCryptoCheckout({ ...body, pay_amount: '' })).toBeNull();
  });

  it('posts account_number + plan + pay_currency and maps the failures', async () => {
    mockFetch(() => ({ status: 200, body }));
    const ok = await startCryptoCheckout('1234 5678 9012 3456', 'rootz_lite', 'BTC');
    expect(ok.ok).toBe(true);
    mockFetch(() => ({ status: 503, body: { ok: false } }));
    expect(await startCryptoCheckout('1234567890123456', 'rootz_lite', 'btc')).toEqual({ ok: false, kind: 'unavailable' });
    mockFetch(() => ({ status: 404, body: { ok: false } }));
    expect(await startCryptoCheckout('1234567890123456', 'rootz_lite', 'btc')).toEqual({ ok: false, kind: 'account' });
    mockFetch(() => ({ status: 400, body: { ok: false } }));
    expect(await startCryptoCheckout('1234567890123456', 'rootz_lite', 'btc')).toEqual({ ok: false, kind: 'coin' });
    expect(await startCryptoCheckout('1234567890123456', 'rootz_lite', '!!')).toEqual({ ok: false, kind: 'coin' });
    mockFetch(() => ({ status: 200, body: { ok: true } }));
    expect(await startCryptoCheckout('1234567890123456', 'rootz_lite', 'btc')).toEqual({ ok: false, kind: 'fail', detail: undefined });
    globalThis.fetch = (async () => {
      throw new Error('offline');
    }) as typeof fetch;
    expect(await startCryptoCheckout('1234567890123456', 'rootz_lite', 'btc')).toEqual({ ok: false, kind: 'network' });
    expect(await startCryptoCheckout('123', 'rootz_lite', 'btc')).toEqual({ ok: false, kind: 'fail' });
  });
});

describe('paymentUri — the BIP-21 Open Wallet link', () => {
  it('builds the BIP-21 bitcoin URI with the amount', () => {
    expect(paymentUri('btc', 'bc1qexample', '0.04963433')).toBe('bitcoin:bc1qexample?amount=0.04963433');
  });

  it('builds the other coin schemes', () => {
    expect(paymentUri('ltc', 'ltc1qexample', '1.5')).toBe('litecoin:ltc1qexample?amount=1.5');
    expect(paymentUri('bch', 'bitcoincash:qexample', '0.5')).toBe('bitcoincash:bitcoincash:qexample?amount=0.5');
    expect(paymentUri('zec', 't1example', '0.25')).toBe('zcash:t1example?amount=0.25');
    expect(paymentUri('xmr', '4example', '2.0')).toBe('monero:4example?tx_amount=2.0');
  });

  it('returns null for an unknown coin or an empty address', () => {
    expect(paymentUri('usdttrc20', 'Texample', '10')).toBeNull();
    expect(paymentUri('btc', '', '0.1')).toBeNull();
  });

  it('omits the amount when it is empty', () => {
    expect(paymentUri('btc', 'bc1qexample', '')).toBe('bitcoin:bc1qexample');
  });
});

describe('the GURU Energy top-up wire (owner order 2027-01-01)', () => {
  it('amountMicroGuru: USD decimal → integer µGURU string (min $1.00)', () => {
    expect(amountMicroGuru('1')).toBe('1000000');
    expect(amountMicroGuru('1.00')).toBe('1000000');
    expect(amountMicroGuru('2.50')).toBe('2500000');
    expect(amountMicroGuru('$2.50')).toBe('2500000');
    expect(amountMicroGuru(' 0.99 ')).toBe('');
    expect(amountMicroGuru('0')).toBe('');
    expect(amountMicroGuru('abc')).toBe('');
    expect(amountMicroGuru('')).toBe('');
    expect(amountMicroGuru('1.234')).toBe('');
  });

  it('startGuruTopUp fails closed before any fetch on bad inputs', async () => {
    const orig = globalThis.fetch;
    let called = 0;
    globalThis.fetch = (async () => { called++; return new Response('{}'); }) as any;
    try {
      expect(await startGuruTopUp('1234', '1000000', 'ltc')).toEqual({ ok: false, kind: 'account' });
      expect(await startGuruTopUp('1234567890123456', '999999', 'ltc')).toEqual({ ok: false, kind: 'amount' });
      expect(await startGuruTopUp('1234567890123456', '1000000', '!!')).toEqual({ ok: false, kind: 'coin' });
      expect(called).toBe(0);
    } finally {
      globalThis.fetch = orig;
    }
  });
});
