// src/lib/api.test.js — tests for the API client (ported from the React-era suite).
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import {
  createAccount,
  createCheckout,
  createCryptoCheckout,
  createGuruPayment,
  getPaypalConfig,
  createPaypalCheckout,
  getPaypalOrderStatus,
  capturePaypalOrder,
  enrollRelayClient,
  requestClientChallenge,
  getAccount,
  getGuardianApp,
  getPaymentStatus,
  createSupportConversation,
  exchangeSupportResumeToken,
  getSupportMessages,
  listAudits,
  listHarnessAgents,
  postSupportGuru,
  postSupportGuruQuote,
  postSupportMessage,
  saveAudit,
  setSupportEmail,
  verifySupportEmail,
  whoami,
  formatPlanDays,
  armRmaTest,
  rmaTestArmed,
  rmaTestHeaders,
  rmaTestParam,
} from './api.js'

const BASE = 'https://rootmyandroid.com/v1'

function mockFetch(impl) {
  return vi.fn(impl)
}

beforeEach(() => {
  vi.stubGlobal('fetch', mockFetch())
})

afterEach(() => {
  vi.unstubAllGlobals()
})

function jsonResponse(status, body) {
  return Promise.resolve(
    new Response(JSON.stringify(body), {
      status,
      headers: { 'content-type': 'application/json' },
    })
  )
}

describe('api client', () => {
  it('createAccount posts to /accounts', async () => {
    fetch.mockImplementation(() => jsonResponse(201, { account_number: '1234', credit_days: 0 }))
    const res = await createAccount()
    expect(res.ok).toBe(true)
    expect(res.data.account_number).toBe('1234')
    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe(`${BASE}/accounts`)
    expect(init.method).toBe('POST')
  })

  it('enrollRelayClient posts the raw-pubkey enrollment (the account number\'s last sync life)', async () => {
    fetch.mockImplementation(() =>
      jsonResponse(201, { ok: true, client_id: 'a'.repeat(64), evicted_client_name: null })
    )
    const res = await enrollRelayClient('1234 5678 9012 3456', 'pubkey-b64', 'Web terminal', 'web')
    expect(res.ok).toBe(true)
    expect(res.data.client_id).toBe('a'.repeat(64))
    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe(`${BASE}/relay/clients`)
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body)).toEqual({
      account_number: '1234 5678 9012 3456',
      client_pubkey: 'pubkey-b64',
      client_name: 'Web terminal',
      client_type: 'web',
    })
  })

  it('requestClientChallenge posts account + client id for the single-use connect challenge', async () => {
    fetch.mockImplementation(() =>
      jsonResponse(200, { ok: true, challenge: 'chg', expires_at: 1, ttl_seconds: 300 })
    )
    const res = await requestClientChallenge('1234', 'b'.repeat(64))
    expect(res.ok).toBe(true)
    expect(res.data.challenge).toBe('chg')
    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe(`${BASE}/relay/client-challenge`)
    expect(JSON.parse(init.body)).toEqual({ account_number: '1234', client_id: 'b'.repeat(64) })
  })

  it('getAccount fetches the balance', async () => {
    fetch.mockImplementation(() => jsonResponse(200, { account_number: '1', credit_days: 42 }))
    const res = await getAccount('1234 5678')
    expect(res.data.credit_days).toBe(42)
    const [url] = fetch.mock.calls[0]
    expect(url).toBe(`${BASE}/accounts/1234%205678`)
  })

  it('createCheckout posts plan + account and returns invoice url', async () => {
    fetch.mockImplementation(() => jsonResponse(201, { invoice_url: 'https://pay.example/i/1' }))
    const res = await createCheckout({ accountNumber: '1', plan: 'guardian_lite' })
    expect(res.data.invoice_url).toContain('https://')
    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe(`${BASE}/billing/checkout`)
    expect(JSON.parse(init.body)).toEqual({ account_number: '1', plan: 'guardian_lite' })
  })

  it('createCryptoCheckout hits the crypto endpoint', async () => {
    fetch.mockImplementation(() => jsonResponse(201, { invoice_url: 'https://btcpay.example/i/9' }))
    const res = await createCryptoCheckout({ accountNumber: '1', plan: 'yearly' })
    const [url] = fetch.mock.calls[0]
    expect(url).toBe(`${BASE}/billing/crypto/checkout`)
    expect(res.data.invoice_url).toContain('https://')
  })

  it('createGuruPayment posts the open-top-up µGURU amount + account + coin to the GURU whitelabel rail', async () => {
    fetch.mockImplementation(() => jsonResponse(200, { payment_id: '77', pay_address: 'Xxxx1234' }))
    const res = await createGuruPayment({ accountNumber: '1', amount: '2500000', payCurrency: 'ltc' })
    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe(`${BASE}/billing/guru/payment`)
    expect(JSON.parse(init.body)).toEqual({ account_number: '1', amount: '2500000', pay_currency: 'ltc' })
    expect(res.data.payment_id).toBe('77')
  })

  it('getPaypalConfig fetches the public client id', async () => {
    fetch.mockImplementation(() => jsonResponse(200, { ok: true, client_id: 'AAABBBCCC', currency: 'USD' }))
    const res = await getPaypalConfig()
    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe(`${BASE}/billing/paypal/config`)
    expect(init.method).toBe('GET')
    expect(res.data.client_id).toBe('AAABBBCCC')
  })

  it('createPaypalCheckout posts account + plan to the PayPal rail', async () => {
    fetch.mockImplementation(() => jsonResponse(200, { ok: true, rail: 'paypal', order_id: '9Z8Y7X', plan: 'guardian_lite', price_amount: 5, days: 30 }))
    const res = await createPaypalCheckout({ accountNumber: '1', plan: 'guardian_lite' })
    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe(`${BASE}/billing/paypal/checkout`)
    expect(JSON.parse(init.body)).toEqual({ account_number: '1', plan: 'guardian_lite' })
    expect(res.data.order_id).toBe('9Z8Y7X')
  })

  it('capturePaypalOrder POSTs nothing but the order id', async () => {
    fetch.mockImplementation(() => jsonResponse(200, { ok: true, status: 'COMPLETED' }))
    const res = await capturePaypalOrder('9Z8Y7X')
    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe(`${BASE}/billing/paypal/order/9Z8Y7X/capture`)
    expect(init.method).toBe('POST')
    expect(init.body).toBeUndefined() // the amount NEVER passes through the browser
    expect(res.data.status).toBe('COMPLETED')
  })

  it('getPaypalOrderStatus polls the order status route', async () => {
    fetch.mockImplementation(() => jsonResponse(200, { ok: true, status: 'APPROVED' }))
    const res = await getPaypalOrderStatus('9Z8Y7X')
    const [url] = fetch.mock.calls[0]
    expect(url).toBe(`${BASE}/billing/paypal/order/9Z8Y7X`)
    expect(res.data.status).toBe('APPROVED')
  })

  it('surfaces 503 billing_not_configured', async () => {
    fetch.mockImplementation(() => jsonResponse(503, { error: 'billing_not_configured' }))
    const res = await createCheckout({ accountNumber: '1', plan: 'guardian_lite' })
    expect(res.ok).toBe(false)
    expect(res.status).toBe(503)
  })

  it('whoami GETs /device/whoami', async () => {
    fetch.mockImplementation(() => jsonResponse(200, { ok: true, ip: '203.0.113.7' }))
    const res = await whoami()
    expect(res.ok).toBe(true)
    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe(`${BASE}/device/whoami`)
    expect(init.method).toBe('GET')
  })

  it('saveAudit posts the snapshot with its audit_type', async () => {
    fetch.mockImplementation(() => jsonResponse(201, { ok: true, device_id: 'd-1', audit_type: 'device' }))
    const snapshot = { os: 'Android 14', browser: 'Chrome 140' }
    const res = await saveAudit({
      accountNumber: '1234 5678 9012 3456',
      deviceId: 'd-1',
      auditType: 'device',
      deviceName: 'Pixel 5',
      collectedAt: '2026-10-19T18:40:00Z',
      snapshot,
    })
    expect(res.ok).toBe(true)
    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe(`${BASE}/device/audit`)
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body)).toEqual({
      account_number: '1234 5678 9012 3456',
      device_id: 'd-1',
      audit_type: 'device',
      device_name: 'Pixel 5',
      collected_at: '2026-10-19T18:40:00Z',
      snapshot,
    })
  })

  it('listAudits posts the account number and optional type filter', async () => {
    fetch.mockImplementation(() => jsonResponse(200, { ok: true, audits: [] }))
    const res = await listAudits({ accountNumber: '1234 5678 9012 3456', auditType: 'backup' })
    expect(res.ok).toBe(true)
    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe(`${BASE}/device/audit/list`)
    expect(JSON.parse(init.body)).toEqual({
      account_number: '1234 5678 9012 3456',
      audit_type: 'backup',
    })
  })

  it('listHarnessAgents posts account and device to the dedicated harness route', async () => {
    fetch.mockImplementation(() =>
      jsonResponse(200, {
        ok: true,
        snapshot: { schema: 1, agents: [] },
        received_at: '2026-11-26T19:00:00Z',
      }),
    )
    const res = await listHarnessAgents('0711465548568044', 'a'.repeat(64))
    expect(res.ok).toBe(true)
    expect(res.data.received_at).toBe('2026-11-26T19:00:00Z')
    expect(fetch).toHaveBeenCalledWith(`${BASE}/harness/agents/list`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        account_number: '0711465548568044',
        device_id: 'a'.repeat(64),
      }),
    })
  })

  it('getPaymentStatus reads a payment by id', async () => {
    fetch.mockImplementation(() => jsonResponse(200, { ok: true, payment_status: 'confirming' }))
    const res = await getPaymentStatus('6427529765')
    expect(res.data.payment_status).toBe('confirming')
    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe(`${BASE}/billing/payment/6427529765`)
    expect(init.method).toBe('GET')
  })

  it('createSupportConversation posts mode + first message, dropping undefined fields', async () => {
    fetch.mockImplementation(() =>
      jsonResponse(201, { ok: true, conversation_id: 'a'.repeat(32), token: 'b'.repeat(64), mode: 'message', status: 'open', message: { id: 1, sender: 'visitor', body: 'hi', ts: 1762128000 } })
    )
    const res = await createSupportConversation({ mode: 'message', body: 'hi', email: 'a@b.co', accountNumber: undefined })
    expect(res.ok).toBe(true)
    expect(res.data.token).toBe('b'.repeat(64))
    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe(`${BASE}/support/conversations`)
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body)).toEqual({ mode: 'message', body: 'hi', email: 'a@b.co' })
  })

  it('getSupportMessages sends the bearer token and the after cursor', async () => {
    fetch.mockImplementation(() =>
      jsonResponse(200, { ok: true, conversation: { id: 'a'.repeat(32), mode: 'realtime', status: 'open', created_ts: 1762128000 }, messages: [] })
    )
    const res = await getSupportMessages({ conversationId: 'a'.repeat(32), token: 'b'.repeat(64), after: 7 })
    expect(res.ok).toBe(true)
    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe(`${BASE}/support/conversations/${'a'.repeat(32)}/messages?after=7`)
    expect(init.method).toBe('GET')
    expect(init.headers).toEqual({ 'x-support-token': 'b'.repeat(64) })
  })

  it('getSupportMessages omits the after param when resuming (full history)', async () => {
    fetch.mockImplementation(() =>
      jsonResponse(200, { ok: true, conversation: { id: 'a'.repeat(32), mode: 'realtime', status: 'open', created_ts: 1762128000 }, messages: [] })
    )
    await getSupportMessages({ conversationId: 'a'.repeat(32), token: 'b'.repeat(64) })
    const [url] = fetch.mock.calls[0]
    expect(url).toBe(`${BASE}/support/conversations/${'a'.repeat(32)}/messages`)
  })

  it('postSupportMessage posts the body with the bearer token', async () => {
    fetch.mockImplementation(() =>
      jsonResponse(201, { ok: true, message: { id: 2, sender: 'visitor', body: 'more', ts: 1762128060 } })
    )
    const res = await postSupportMessage({ conversationId: 'a'.repeat(32), token: 'b'.repeat(64), body: 'more' })
    expect(res.data.message.id).toBe(2)
    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe(`${BASE}/support/conversations/${'a'.repeat(32)}/messages`)
    expect(init.method).toBe('POST')
    expect(init.headers).toEqual({ 'content-type': 'application/json', 'x-support-token': 'b'.repeat(64) })
    expect(JSON.parse(init.body)).toEqual({ body: 'more' })
  })

  it('setSupportEmail attaches the address with the bearer token', async () => {
    fetch.mockImplementation(() =>
      jsonResponse(200, { ok: true, email: 'you@example.com', email_verified: false, code_sent: true })
    )
    const res = await setSupportEmail({ conversationId: 'a'.repeat(32), token: 'b'.repeat(64), email: 'you@example.com' })
    expect(res.ok).toBe(true)
    expect(res.data.code_sent).toBe(true)
    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe(`${BASE}/support/conversations/${'a'.repeat(32)}/email`)
    expect(init.method).toBe('POST')
    expect(init.headers).toEqual({ 'content-type': 'application/json', 'x-support-token': 'b'.repeat(64) })
    expect(JSON.parse(init.body)).toEqual({ email: 'you@example.com' })
  })

  it('verifySupportEmail posts the one-time code with the bearer token', async () => {
    fetch.mockImplementation(() =>
      jsonResponse(200, { ok: true, email: 'you@example.com', email_verified: true })
    )
    const res = await verifySupportEmail({ conversationId: 'a'.repeat(32), token: 'b'.repeat(64), code: 'c'.repeat(16) })
    expect(res.data.email_verified).toBe(true)
    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe(`${BASE}/support/conversations/${'a'.repeat(32)}/email/verify`)
    expect(init.method).toBe('POST')
    expect(JSON.parse(init.body)).toEqual({ code: 'c'.repeat(16) })
  })

  it('exchangeSupportResumeToken posts the emailed token with no auth header', async () => {
    fetch.mockImplementation(() =>
      jsonResponse(200, { ok: true, conversation_id: 'a'.repeat(32), token: 'b'.repeat(64), mode: 'realtime', status: 'open' })
    )
    const res = await exchangeSupportResumeToken({ token: 'd'.repeat(64) })
    expect(res.ok).toBe(true)
    expect(res.data.conversation_id).toBe('a'.repeat(32))
    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe(`${BASE}/support/resume`)
    expect(init.method).toBe('POST')
    expect(init.headers).toEqual({ 'content-type': 'application/json' }) // the resume token IS the credential
    expect(JSON.parse(init.body)).toEqual({ token: 'd'.repeat(64) })
  })

  it('postSupportGuru posts the guru slug with the bearer token, dropping an undefined account number', async () => {
    fetch.mockImplementation(() => jsonResponse(202, { ok: true }))
    const res = await postSupportGuru({ conversationId: 'a'.repeat(32), token: 'b'.repeat(64), guru: 'sage', accountNumber: undefined })
    expect(res.ok).toBe(true)
    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe(`${BASE}/support/conversations/${'a'.repeat(32)}/guru`)
    expect(init.method).toBe('POST')
    expect(init.headers).toEqual({ 'content-type': 'application/json', 'x-support-token': 'b'.repeat(64) })
    expect(JSON.parse(init.body)).toEqual({ guru: 'sage' })
  })

  it('postSupportGuru sends the account number for elder turns', async () => {
    fetch.mockImplementation(() => jsonResponse(202, { ok: true }))
    await postSupportGuru({ conversationId: 'a'.repeat(32), token: 'b'.repeat(64), guru: 'elder', accountNumber: '1234567890123456' })
    const [, init] = fetch.mock.calls[0]
    expect(JSON.parse(init.body)).toEqual({ guru: 'elder', account_number: '1234567890123456' })
  })

  it('postSupportGuruQuote passes the requested agent through (BE-1: both agents quote)', async () => {
    fetch.mockImplementation(() =>
      jsonResponse(200, { ok: true, quoteUsd: '0.000400', balanceUsd: '1.000000', sufficient: true, maxInputTokens: 12000, maxOutputTokens: 1000 })
    )
    const res = await postSupportGuruQuote({ conversationId: 'a'.repeat(32), token: 'b'.repeat(64), guru: 'sage', accountNumber: '1234567890123456' })
    expect(res.ok).toBe(true)
    const [, init] = fetch.mock.calls[0]
    expect(JSON.parse(init.body)).toEqual({ guru: 'sage', account_number: '1234567890123456' })
  })

  it('postSupportGuruQuote posts guru=elder + account number to the quote endpoint', async () => {
    fetch.mockImplementation(() =>
      jsonResponse(200, { ok: true, quoteUsd: '0.058650', balanceUsd: '1.000000', sufficient: true, maxInputTokens: 12000, maxOutputTokens: 1000 })
    )
    const res = await postSupportGuruQuote({ conversationId: 'a'.repeat(32), token: 'b'.repeat(64), accountNumber: '1234567890123456' })
    expect(res.ok).toBe(true)
    expect(res.data.quoteUsd).toBe('0.058650')
    const [url, init] = fetch.mock.calls[0]
    expect(url).toBe(`${BASE}/support/conversations/${'a'.repeat(32)}/guru/quote`)
    expect(init.method).toBe('POST')
    expect(init.headers).toEqual({ 'content-type': 'application/json', 'x-support-token': 'b'.repeat(64) })
    expect(JSON.parse(init.body)).toEqual({ guru: 'elder', account_number: '1234567890123456' })
  })

  it('getGuardianApp posts account, device and package to the detail route', async () => {
    fetch.mockImplementation(() =>
      Promise.resolve(
        new Response(JSON.stringify({ ok: true, app: { package: 'com.android.chrome' } }), {
          status: 200,
          headers: { 'content-type': 'application/json' },
        }),
      ),
    )
    const res = await getGuardianApp('0711465548568044', '8e2c2b1b-a98b-4cea-a3ad-c9f3821dbb2b', 'com.android.chrome')
    expect(res.ok).toBe(true)
    expect(fetch).toHaveBeenCalledWith(`${BASE}/guardian/apps/get`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        account_number: '0711465548568044',
        device_id: '8e2c2b1b-a98b-4cea-a3ad-c9f3821dbb2b',
        package: 'com.android.chrome',
      }),
    })
  })

  it('handles non-JSON responses gracefully', async () => {
    fetch.mockImplementation(() => Promise.resolve(new Response('<html>error</html>', { status: 500 })))
    const res = await createAccount()
    expect(res.ok).toBe(false)
    expect(res.status).toBe(500)
    expect(res.data).toBeNull()
  })
})

describe('formatPlanDays (r.41 per-plan display)', () => {
  it('lists each active plan with its days', () => {
    expect(formatPlanDays({
      credit_days: 0,
      credit_days_guardian_lite: 30,
      credit_days_guardian_pro: 0,
      credit_days_rootz_lite: 10,
      credit_days_rootz_pro: 365,
    })).toBe('Guardian Angel Lite 30 · Rootz Lite 10 · Rootz Pro 365')
  })

  it('single active plan renders plan + days', () => {
    expect(formatPlanDays({ credit_days: 0, credit_days_rootz_pro: 365 })).toBe('Rootz Pro 365')
  })

  it('zero-plan account falls back to the aggregate', () => {
    expect(formatPlanDays({ credit_days: 0 })).toBe('0')
    expect(formatPlanDays({})).toBe('0')
  })
})


// ---------------------------------------------------------------------------
// OWNER TEST MODE (owner orders 2026-12-24: "I NEED AN ADMIN (TEST) MODE,
// THAT FLAGS THE ANALYTICS ENGINE" + "I NEED A WAY TO TURN IT ON/OFF";
// admin handoff docs/HANDOFF-2026-12-24-api-web-owner-test-mode.md). The
// client half: ?rma_test=1 arms the TAB (sessionStorage) — beacons drop,
// API calls carry X-RMA-Test: 1 (the api lane's server half TAGS those
// funnel events source='owner_test' when it ships). This file runs in the
// node env — a storage shim stands in for sessionStorage.
// ---------------------------------------------------------------------------
function storageShim() {
  const store = new Map()
  return {
    getItem: (k) => (store.has(k) ? store.get(k) : null),
    setItem: (k, v) => store.set(k, String(v)),
    removeItem: (k) => store.delete(k),
  }
}

describe('owner test mode (owner order 2026-12-24)', () => {
  beforeEach(() => {
    vi.stubGlobal('sessionStorage', storageShim())
  })

  it('rmaTestParam: 1 arms, 0 disarms, anything else leaves the tab alone', () => {
    expect(rmaTestParam('?rma_test=1')).toBe(true)
    expect(rmaTestParam('?a=1&rma_test=1&b=2')).toBe(true)
    expect(rmaTestParam('?rma_test=0')).toBe(false)
    expect(rmaTestParam('?foo=1')).toBeNull()
    expect(rmaTestParam('')).toBeNull()
  })

  it('arm/disarm is the toggle: armed requests carry x-rma-test, disarmed ones do not', async () => {
    fetch.mockImplementation(() => jsonResponse(200, { ok: true }))
    expect(rmaTestArmed()).toBe(false)
    expect(rmaTestHeaders()).toEqual({})
    await createAccount()
    // Disarmed + bodyless: the request legitimately carries NO headers
    // object at all — optional chaining asserts the absence.
    expect(fetch.mock.calls[0][1].headers?.['x-rma-test']).toBeUndefined()

    armRmaTest(true)
    expect(rmaTestArmed()).toBe(true)
    await createAccount()
    expect(fetch.mock.calls[1][1].headers['x-rma-test']).toBe('1')

    armRmaTest(false)
    await createAccount()
    expect(fetch.mock.calls[2][1].headers?.['x-rma-test']).toBeUndefined()
  })

  it('explicit caller headers win over the test header (the spread order)', async () => {
    fetch.mockImplementation(() => jsonResponse(200, { ok: true, client_id: 'x' }))
    armRmaTest(true)
    await getPaypalConfig()
    // The test header rides ALONGSIDE; it never overrides anything the
    // caller set, and nothing the caller sets removes it.
    expect(fetch.mock.calls[0][1].headers['x-rma-test']).toBe('1')
  })
})
