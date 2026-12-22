// src/lib/relay-client.test.ts — fixture tests for the secure-sync browser
// client (owner orders 2026-12-22). Every convention pinned here is cited
// to the server contract extracted from the sibling repos (see
// relay-client.ts header): raw-32-byte base64 pubkey, SHA-256-hex
// client_id, the signature over the DECODED challenge bytes, the
// enroll-or-reuse decision table, and the api.js wire functions.
import { describe, expect, it } from 'vitest'
import { generateKeyPairFromSeed, verify } from '@stablelib/ed25519'
import { b64d, b64e } from './e2e.js'
import {
  RELAY_CLIENT_NAME,
  RELAY_CLIENT_STORE,
  RELAY_CLIENT_TYPE,
  buildClientAuth,
  ensureClient,
  fetchChallenge,
  identityFromSeed,
  isClientAuthed,
  loadStoredClient,
  newIdentity,
  type EnrollOutcome,
} from './relay-client.js'

// A fixed 32-byte seed for deterministic identity tests.
const SEED = new Uint8Array(32).map((_, i) => i + 1)

// The api.js request() wrapper shape — the doubles return what the wire
// functions actually resolve to, never a bare Response.
function wireResponse(status: number, data: unknown) {
  return Promise.resolve({ ok: status >= 200 && status < 300, status, data })
}

/** In-memory storage double for ensureClient round-trips. */
function memoryStorage() {
  const map = new Map<string, string>()
  return {
    map,
    get: (key: string) => map.get(key) ?? null,
    set: (key: string, value: string) => void map.set(key, value),
  }
}

const ACCOUNT = '1234567890123456'

describe('relay-client identity', () => {
  it('derives a deterministic identity: same seed → same pubkey + client id', () => {
    const a = identityFromSeed(SEED)
    const b = identityFromSeed(SEED)
    expect(b64e(a.publicKey)).toBe(b64e(b.publicKey))
    expect(a.clientId).toBe(b.clientId)
  })

  it('client_id is the SHA-256 hex of the RAW 32-byte public key (the device_id math)', async () => {
    const identity = identityFromSeed(SEED)
    expect(identity.publicKey.length).toBe(32)
    const digest = await crypto.subtle.digest('SHA-256', identity.publicKey.slice().buffer)
    const hex = Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, '0'))
      .join('')
    expect(identity.clientId).toBe(hex)
    expect(identity.clientId).toMatch(/^[0-9a-f]{64}$/)
  })

  it('fresh identities are 32-byte seeds with distinct client ids', () => {
    const a = newIdentity()
    const b = newIdentity()
    expect(a.seed.length).toBe(32)
    expect(a.clientId).not.toBe(b.clientId)
  })
})

describe('buildClientAuth — the key-mode /connect first message', () => {
  it('signs the DECODED challenge bytes; the signature verifies with the public key', () => {
    const identity = identityFromSeed(SEED)
    // base64url of 32 deterministic challenge bytes (the issuance shape).
    const challengeBytes = new Uint8Array(32).map((_, i) => 255 - i)
    const challenge = b64e(challengeBytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
    const text = buildClientAuth(identity, challenge)
    const msg = JSON.parse(text) as {
      type: string
      client_id: string
      challenge: string
      signature: string
    }
    expect(msg.type).toBe('client_auth')
    expect(msg.client_id).toBe(identity.clientId)
    expect(msg.challenge).toBe(challenge)
    // The relay verifies: sig over the decoded 32-byte challenge, std b64.
    const sig = b64d(msg.signature)!
    expect(sig.length).toBe(64)
    expect(verify(identity.publicKey, challengeBytes, sig)).toBe(true)
  })

  it('a different challenge produces a different signature (single-use binding)', () => {
    const identity = identityFromSeed(SEED)
    const first = new Uint8Array(32).fill(7)
    const second = new Uint8Array(32).fill(9)
    const sig1 = JSON.parse(buildClientAuth(identity, b64e(first))) as { signature: string }
    const sig2 = JSON.parse(buildClientAuth(identity, b64e(second))) as { signature: string }
    expect(sig1.signature).not.toBe(sig2.signature)
  })

  it('rejects malformed challenges (not 32 decoded bytes)', () => {
    const identity = identityFromSeed(SEED)
    expect(() => buildClientAuth(identity, b64e(new Uint8Array(31)))).toThrow()
    expect(() => buildClientAuth(identity, 'not-base64!!')).toThrow()
  })
})

describe('isClientAuthed — the relay control frame', () => {
  const clientId = 'c'.repeat(64)
  it('accepts the matching client_authed frame', () => {
    expect(isClientAuthed(`{"type":"client_authed","client_id":"${clientId}"}`, clientId)).toBe(true)
  })
  it('rejects everything else', () => {
    expect(isClientAuthed(`{"type":"client_authed","client_id":"d".repeat(64)}`, clientId)).toBe(false)
    expect(isClientAuthed('{"type":"hello","sid":"x"}', clientId)).toBe(false)
    expect(isClientAuthed('not json', clientId)).toBe(false)
  })
})

describe('loadStoredClient — record validation', () => {
  it('round-trips a well-formed record', () => {
    const identity = identityFromSeed(SEED)
    const record = JSON.stringify({ seedB64: b64e(identity.seed), account: ACCOUNT, clientId: identity.clientId })
    const stored = loadStoredClient((key) => (key === RELAY_CLIENT_STORE ? record : null))
    expect(stored).toEqual({ seedB64: b64e(identity.seed), account: ACCOUNT, clientId: identity.clientId })
  })
  it('rejects malformed records', () => {
    const identity = identityFromSeed(SEED)
    const good = { seedB64: b64e(identity.seed), account: ACCOUNT, clientId: identity.clientId }
    const cases: string[] = [
      '',
      'not json',
      JSON.stringify({ ...good, seedB64: b64e(new Uint8Array(31)) }),
      JSON.stringify({ ...good, account: '123' }),
      JSON.stringify({ ...good, clientId: 'zz' }),
    ]
    for (const value of cases) {
      expect(loadStoredClient(() => value)).toBeNull()
    }
  })
})

describe('ensureClient — the enroll-or-reuse decision table', () => {
  /** enrollImpl double: records the pubkey b64s it saw, answers per test. */
  function fakeEnroll(answer: (pubkeyB64: string) => { status: number; body: unknown }) {
    const seen: string[] = []
    const impl = ((accountNumber: string, pubkeyB64: string) => {
      seen.push(pubkeyB64)
      const { status, body } = answer(pubkeyB64)
      return wireResponse(status, body)
    }) as unknown as typeof import('./api.js').enrollRelayClient
    return { impl, seen }
  }

  it('first use: mints + enrolls a fresh identity and saves the SERVER-issued client id', async () => {
    const storage = memoryStorage()
    const serverClientId = 'a'.repeat(64)
    const { impl, seen } = fakeEnroll(() => ({
      status: 201,
      body: { ok: true, client_id: serverClientId, evicted_client_name: null },
    }))
    const result = await ensureClient(ACCOUNT, storage, impl)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.fresh).toBe(true)
    expect(seen).toHaveLength(1)
    expect(seen[0]).toBe(b64e(result.identity.publicKey))
    const stored = loadStoredClient(storage.get)
    expect(stored).toEqual({
      seedB64: b64e(result.identity.seed),
      account: ACCOUNT,
      clientId: serverClientId,
    })
  })

  it('same account: reuses the stored identity (idempotent re-enroll)', async () => {
    const storage = memoryStorage()
    // Pre-seed the store with the SEED identity.
    const identity = identityFromSeed(SEED)
    storage.set(RELAY_CLIENT_STORE, JSON.stringify({ seedB64: b64e(identity.seed), account: ACCOUNT, clientId: identity.clientId }))
    const { impl, seen } = fakeEnroll(() => ({
      status: 200,
      body: { ok: true, client_id: identity.clientId, evicted_client_name: null },
    }))
    const result = await ensureClient(ACCOUNT, storage, impl)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.fresh).toBe(false)
    expect(result.identity.clientId).toBe(identity.clientId)
    expect(seen).toHaveLength(1)
    expect(seen[0]).toBe(b64e(identity.publicKey))
  })

  it('account switch: a key never moves accounts — fresh identity for the new account', async () => {
    const storage = memoryStorage()
    const identity = identityFromSeed(SEED)
    storage.set(RELAY_CLIENT_STORE, JSON.stringify({ seedB64: b64e(identity.seed), account: '9999999999999999', clientId: identity.clientId }))
    const { impl, seen } = fakeEnroll(() => ({
      status: 201,
      body: { ok: true, client_id: 'f'.repeat(64), evicted_client_name: null },
    }))
    const result = await ensureClient(ACCOUNT, storage, impl)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.fresh).toBe(true)
    expect(result.identity.clientId).not.toBe(identity.clientId)
    expect(seen[0]).toBe(b64e(result.identity.publicKey))
    const stored = loadStoredClient(storage.get)
    expect(stored?.account).toBe(ACCOUNT)
  })

  it('revoked stored key: fresh identity + retry (the kill switch is permanent PER KEY)', async () => {
    const storage = memoryStorage()
    const identity = identityFromSeed(SEED)
    storage.set(RELAY_CLIENT_STORE, JSON.stringify({ seedB64: b64e(identity.seed), account: ACCOUNT, clientId: identity.clientId }))
    // First enroll call (stored key) → 403 revoked; second (fresh) → 201.
    let calls = 0
    const { impl, seen } = fakeEnroll(() => {
      calls += 1
      if (calls === 1) return { status: 403, body: { ok: false, error: 'client_revoked' } }
      return { status: 201, body: { ok: true, client_id: 'e'.repeat(64), evicted_client_name: null } }
    })
    const result = await ensureClient(ACCOUNT, storage, impl)
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.fresh).toBe(true)
    expect(result.identity.clientId).not.toBe(identity.clientId)
    expect(seen).toHaveLength(2)
    expect(seen[0]).toBe(b64e(identity.publicKey))
  })

  it('plan_required: honest error, nothing saved (r.102 — the relay surface gate)', async () => {
    const storage = memoryStorage()
    const { impl } = fakeEnroll(() => ({ status: 402, body: { ok: false, error: 'plan_required', plan: 'rootz' } }))
    const result = await ensureClient(ACCOUNT, storage, impl)
    expect(result).toEqual({ ok: false, error: 'plan_required' })
    expect(loadStoredClient(storage.get)).toBeNull()
  })

  it('network failure: honest error, nothing saved', async () => {
    const storage = memoryStorage()
    const impl = (async () => {
      throw new Error('offline')
    }) as unknown as typeof import('./api.js').enrollRelayClient
    const result = await ensureClient(ACCOUNT, storage, impl)
    expect(result).toEqual({ ok: false, error: 'network' })
  })

  it('cap eviction is surfaced (the 10-client cap, oldest out)', async () => {
    const storage = memoryStorage()
    const { impl } = fakeEnroll(() => ({
      status: 201,
      body: { ok: true, client_id: 'd'.repeat(64), evicted_client_name: 'Old laptop browser' },
    }))
    const result = await ensureClient(ACCOUNT, storage, impl)
    expect(result.ok && result.evictedClientName).toBe('Old laptop browser')
  })
})

describe('fetchChallenge — the single-use connect challenge', () => {
  it('parses the issuance', async () => {
    const impl = (async () => wireResponse(200, { ok: true, challenge: 'abc-_=', expires_at: 5, ttl_seconds: 300 })) as unknown as typeof import('./api.js').requestClientChallenge
    const outcome = await fetchChallenge(ACCOUNT, 'c'.repeat(64), impl)
    expect(outcome).toEqual({ ok: true, challenge: 'abc-_=' })
  })
  it('maps revoked / not found / rate limited honestly', async () => {
    const cases: Array<{ status: number; body: unknown; error: string }> = [
      { status: 403, body: { ok: false, error: 'client_revoked' }, error: 'revoked' },
      { status: 404, body: { ok: false, error: 'client_not_found' }, error: 'not_found' },
      { status: 429, body: { ok: false, error: 'rate_limited' }, error: 'rate_limited' },
    ]
    for (const { status, body, error } of cases) {
      const impl = (async () => wireResponse(status, body)) as unknown as typeof import('./api.js').requestClientChallenge
      expect(await fetchChallenge(ACCOUNT, 'c'.repeat(64), impl)).toEqual({ ok: false, error })
    }
  })
})

describe('stablelib ↔ server convention cross-check', () => {
  it('the stablelib pubkey/signature round-trip through WebCrypto Ed25519 verify (the worker math)', async () => {
    // The relay node verifies with crypto.subtle (relay.js:414-421); this
    // pins that OUR stablelib output verifies under the same primitive.
    const kp = generateKeyPairFromSeed(SEED)
    const message = new Uint8Array(32).fill(42)
    const sig = sign64(kp.secretKey, message)
    const key = await crypto.subtle.importKey('raw', kp.publicKey.slice().buffer, { name: 'Ed25519' }, false, ['verify'])
    expect(await crypto.subtle.verify({ name: 'Ed25519' }, key, sig.slice().buffer, message.slice().buffer)).toBe(true)
  })
})

// Local helper so the cross-check uses the same import as production code.
import { sign as sign64 } from '@stablelib/ed25519'

// Silence the unused-lint for the display constants (asserted by the wire
// pins in api.test.js: RELAY_CLIENT_NAME / RELAY_CLIENT_TYPE).
void RELAY_CLIENT_NAME
void RELAY_CLIENT_TYPE
void (undefined as unknown as EnrollOutcome)
