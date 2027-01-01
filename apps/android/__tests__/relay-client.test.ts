/**
 * apps/android/__tests__/relay-client.test.ts — fixture tests for the
 * secure-sync app client (the web relay-client.test.ts twin): raw-32-byte
 * base64 pubkey, SHA-256-hex client_id, the signature over the DECODED
 * challenge bytes, the enroll-or-reuse decision table, and the async
 * storage adapter.
 *
 * @format
 */

import { generateKeyPairFromSeed, sign, verify } from '@stablelib/ed25519';
import { b64d, b64e, deviceIdFromPubkey } from '../e2e';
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
  parseStoredClient,
  type ApiResult,
  type RelayStorage,
} from '../relay-client';

const SEED = new Uint8Array(32).map((_, i) => i + 1);

function wireResponse(status: number, data: unknown): Promise<ApiResult> {
  return Promise.resolve({ ok: status >= 200 && status < 300, status, data });
}

/** Async in-memory storage double (the AuditModule prefs twin). */
function memoryStorage() {
  const map = new Map<string, string>();
  const storage: RelayStorage = {
    get: (key: string) => Promise.resolve(map.get(key) ?? null),
    set: (key: string, value: string) => {
      map.set(key, value);
      return Promise.resolve();
    },
  };
  return { map, storage };
}

const ACCOUNT = '1234567890123456';

describe('relay-client identity', () => {
  it('derives a deterministic identity: same seed → same pubkey + client id', () => {
    const a = identityFromSeed(SEED);
    const b = identityFromSeed(SEED);
    expect(b64e(a.publicKey)).toBe(b64e(b.publicKey));
    expect(a.clientId).toBe(b.clientId);
  });

  it('client_id is the SHA-256 hex of the RAW 32-byte public key (the device_id math)', () => {
    const identity = identityFromSeed(SEED);
    expect(identity.publicKey.length).toBe(32);
    expect(identity.clientId).toBe(deviceIdFromPubkey(identity.publicKey));
    expect(identity.clientId).toMatch(/^[0-9a-f]{64}$/);
  });

  it('fresh identities are 32-byte seeds with distinct client ids', () => {
    const a = newIdentity();
    const b = newIdentity();
    expect(a.seed.length).toBe(32);
    expect(a.clientId).not.toBe(b.clientId);
  });

  it('the client display rows are the app rows', () => {
    expect(RELAY_CLIENT_NAME).toBe('Android terminal');
    expect(RELAY_CLIENT_TYPE).toBe('android');
  });
});

describe('buildClientAuth — the key-mode /connect first message', () => {
  it('signs the DECODED challenge bytes; the signature verifies with the public key', () => {
    const identity = identityFromSeed(SEED);
    const challengeBytes = new Uint8Array(32).map((_, i) => 255 - i);
    const challenge = b64e(challengeBytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    const text = buildClientAuth(identity, challenge);
    const msg = JSON.parse(text) as { type: string; client_id: string; challenge: string; signature: string };
    expect(msg.type).toBe('client_auth');
    expect(msg.client_id).toBe(identity.clientId);
    expect(msg.challenge).toBe(challenge);
    const sig = b64d(msg.signature)!;
    expect(sig.length).toBe(64);
    expect(verify(identity.publicKey, challengeBytes, sig)).toBe(true);
  });

  it('a different challenge produces a different signature (single-use binding)', () => {
    const identity = identityFromSeed(SEED);
    const first = new Uint8Array(32).fill(7);
    const second = new Uint8Array(32).fill(9);
    const sig1 = JSON.parse(buildClientAuth(identity, b64e(first))) as { signature: string };
    const sig2 = JSON.parse(buildClientAuth(identity, b64e(second))) as { signature: string };
    expect(sig1.signature).not.toBe(sig2.signature);
  });

  it('rejects malformed challenges (not 32 decoded bytes)', () => {
    const identity = identityFromSeed(SEED);
    expect(() => buildClientAuth(identity, b64e(new Uint8Array(31)))).toThrow();
    expect(() => buildClientAuth(identity, 'not-base64!!')).toThrow();
  });
});

describe('isClientAuthed — the relay control frame', () => {
  const clientId = 'c'.repeat(64);
  it('accepts the matching client_authed frame', () => {
    expect(isClientAuthed(`{"type":"client_authed","client_id":"${clientId}"}`, clientId)).toBe(true);
  });
  it('rejects everything else', () => {
    expect(isClientAuthed(`{"type":"client_authed","client_id":"${'d'.repeat(64)}"}`, clientId)).toBe(false);
    expect(isClientAuthed('{"type":"hello","sid":"x"}', clientId)).toBe(false);
    expect(isClientAuthed('not json', clientId)).toBe(false);
  });
});

describe('loadStoredClient / parseStoredClient — record validation', () => {
  it('round-trips a well-formed record', () => {
    const identity = identityFromSeed(SEED);
    const record = JSON.stringify({ seedB64: b64e(identity.seed), account: ACCOUNT, clientId: identity.clientId });
    const stored = loadStoredClient((key) => (key === RELAY_CLIENT_STORE ? record : null));
    expect(stored).toEqual({ seedB64: b64e(identity.seed), account: ACCOUNT, clientId: identity.clientId });
  });
  it('rejects malformed records', () => {
    const identity = identityFromSeed(SEED);
    const good = { seedB64: b64e(identity.seed), account: ACCOUNT, clientId: identity.clientId };
    const cases: Array<string | null> = [
      null,
      '',
      'not json',
      JSON.stringify({ ...good, seedB64: b64e(new Uint8Array(31)) }),
      JSON.stringify({ ...good, account: '123' }),
      JSON.stringify({ ...good, clientId: 'zz' }),
    ];
    for (const value of cases) {
      expect(parseStoredClient(value)).toBeNull();
    }
  });
});

describe('ensureClient — the enroll-or-reuse decision table', () => {
  function fakeEnroll(answer: (pubkeyB64: string) => { status: number; body: unknown }) {
    const seen: string[] = [];
    const impl = ((accountNumber: string, pubkeyB64: string) => {
      seen.push(pubkeyB64);
      const { status, body } = answer(pubkeyB64);
      return wireResponse(status, body);
    }) as unknown as typeof import('../relay-client').enrollRelayClient;
    return { impl, seen };
  }

  it('first use: mints + enrolls a fresh identity and saves the SERVER-issued client id', async () => {
    const { map, storage } = memoryStorage();
    const serverClientId = 'a'.repeat(64);
    const { impl, seen } = fakeEnroll(() => ({
      status: 201,
      body: { ok: true, client_id: serverClientId, evicted_client_name: null },
    }));
    const result = await ensureClient(ACCOUNT, storage, impl);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.fresh).toBe(true);
    expect(seen).toHaveLength(1);
    expect(seen[0]).toBe(b64e(result.identity.publicKey));
    const stored = parseStoredClient(map.get(RELAY_CLIENT_STORE) ?? null);
    expect(stored).toEqual({
      seedB64: b64e(result.identity.seed),
      account: ACCOUNT,
      clientId: serverClientId,
    });
  });

  it('same account: reuses the stored identity (idempotent re-enroll)', async () => {
    const { map, storage } = memoryStorage();
    const identity = identityFromSeed(SEED);
    map.set(
      RELAY_CLIENT_STORE,
      JSON.stringify({ seedB64: b64e(identity.seed), account: ACCOUNT, clientId: identity.clientId }),
    );
    const { impl, seen } = fakeEnroll(() => ({
      status: 200,
      body: { ok: true, client_id: identity.clientId, evicted_client_name: null },
    }));
    const result = await ensureClient(ACCOUNT, storage, impl);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.fresh).toBe(false);
    expect(result.identity.clientId).toBe(identity.clientId);
    expect(seen).toHaveLength(1);
    expect(seen[0]).toBe(b64e(identity.publicKey));
  });

  it('account switch: a key never moves accounts — fresh identity for the new account', async () => {
    const { map, storage } = memoryStorage();
    const identity = identityFromSeed(SEED);
    map.set(
      RELAY_CLIENT_STORE,
      JSON.stringify({ seedB64: b64e(identity.seed), account: '9999999999999999', clientId: identity.clientId }),
    );
    const { impl, seen } = fakeEnroll(() => ({
      status: 201,
      body: { ok: true, client_id: 'f'.repeat(64), evicted_client_name: null },
    }));
    const result = await ensureClient(ACCOUNT, storage, impl);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.fresh).toBe(true);
    expect(result.identity.clientId).not.toBe(identity.clientId);
    expect(seen[0]).toBe(b64e(result.identity.publicKey));
    const stored = parseStoredClient(map.get(RELAY_CLIENT_STORE) ?? null);
    expect(stored?.account).toBe(ACCOUNT);
  });

  it('revoked stored key: fresh identity + retry (the kill switch is permanent PER KEY)', async () => {
    const { map, storage } = memoryStorage();
    const identity = identityFromSeed(SEED);
    map.set(
      RELAY_CLIENT_STORE,
      JSON.stringify({ seedB64: b64e(identity.seed), account: ACCOUNT, clientId: identity.clientId }),
    );
    let calls = 0;
    const { impl, seen } = fakeEnroll(() => {
      calls += 1;
      if (calls === 1) return { status: 403, body: { ok: false, error: 'client_revoked' } };
      return { status: 201, body: { ok: true, client_id: 'e'.repeat(64), evicted_client_name: null } };
    });
    const result = await ensureClient(ACCOUNT, storage, impl);
    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.fresh).toBe(true);
    expect(result.identity.clientId).not.toBe(identity.clientId);
    expect(seen).toHaveLength(2);
    expect(seen[0]).toBe(b64e(identity.publicKey));
  });

  it('plan_required: honest error, nothing saved (r.102 — the relay surface gate)', async () => {
    const { map, storage } = memoryStorage();
    const { impl } = fakeEnroll(() => ({ status: 402, body: { ok: false, error: 'plan_required', plan: 'rootz' } }));
    const result = await ensureClient(ACCOUNT, storage, impl);
    expect(result).toEqual({ ok: false, error: 'plan_required' });
    expect(parseStoredClient(map.get(RELAY_CLIENT_STORE) ?? null)).toBeNull();
  });

  it('network failure: honest error, nothing saved', async () => {
    const { map, storage } = memoryStorage();
    const impl = (async () => {
      throw new Error('offline');
    }) as unknown as typeof import('../relay-client').enrollRelayClient;
    const result = await ensureClient(ACCOUNT, storage, impl);
    expect(result).toEqual({ ok: false, error: 'network' });
    expect(parseStoredClient(map.get(RELAY_CLIENT_STORE) ?? null)).toBeNull();
  });

  it('cap eviction is surfaced (the 10-client cap, oldest out)', async () => {
    const { storage } = memoryStorage();
    const { impl } = fakeEnroll(() => ({
      status: 201,
      body: { ok: true, client_id: 'd'.repeat(64), evicted_client_name: 'Old laptop browser' },
    }));
    const result = await ensureClient(ACCOUNT, storage, impl);
    expect(result.ok && result.evictedClientName).toBe('Old laptop browser');
  });
});

describe('fetchChallenge — the single-use connect challenge', () => {
  it('parses the issuance', async () => {
    const impl = (async () =>
      wireResponse(200, { ok: true, challenge: 'abc-_=', expires_at: 5, ttl_seconds: 300 })) as unknown as typeof import('../relay-client').requestClientChallenge;
    const outcome = await fetchChallenge(ACCOUNT, 'c'.repeat(64), impl);
    expect(outcome).toEqual({ ok: true, challenge: 'abc-_=' });
  });
  it('maps revoked / not found / rate limited honestly', async () => {
    const cases: Array<{ status: number; body: unknown; error: string }> = [
      { status: 403, body: { ok: false, error: 'client_revoked' }, error: 'revoked' },
      { status: 404, body: { ok: false, error: 'client_not_found' }, error: 'not_found' },
      { status: 429, body: { ok: false, error: 'rate_limited' }, error: 'rate_limited' },
    ];
    for (const { status, body, error } of cases) {
      const impl = (async () => wireResponse(status, body)) as unknown as typeof import('../relay-client').requestClientChallenge;
      expect(await fetchChallenge(ACCOUNT, 'c'.repeat(64), impl)).toEqual({ ok: false, error });
    }
  });
});

describe('appRandomSource', () => {
  it('falls back to WebCrypto when the native module is absent (jest) and yields distinct bytes', () => {
    const { appRandomSource } = require('../random');
    const a: Uint8Array = appRandomSource.randomBytes(16);
    const b: Uint8Array = appRandomSource.randomBytes(16);
    expect(a.length).toBe(16);
    expect(b.length).toBe(16);
    expect(Array.from(a).join(',')).not.toBe(Array.from(b).join(','));
  });
});

describe('stablelib convention check', () => {
  it('the stablelib pubkey/signature round-trip verifies', () => {
    const kp = generateKeyPairFromSeed(SEED);
    const message = new Uint8Array(32).fill(42);
    const sig = sign(kp.secretKey, message);
    expect(verify(kp.publicKey, message, sig)).toBe(true);
    const tampered = new Uint8Array(message);
    tampered[0] ^= 1;
    expect(verify(kp.publicKey, tampered, sig)).toBe(false);
  });
});
