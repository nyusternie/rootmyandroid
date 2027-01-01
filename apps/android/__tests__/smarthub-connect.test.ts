/**
 * apps/android/__tests__/smarthub-connect.test.ts — fixture tests for the
 * SmartHub session connect: the QR parse, the Ed25519 challenge signature
 * (the relay convention), the enroll-or-reuse decision table, and the
 * claim outcome mapping.
 *
 * @format
 */

import { verify } from '@stablelib/ed25519';
import { b64d, b64e, deviceIdFromPubkey } from '../e2e';
import {
  SMARTHUB_CLIENT_NAME,
  SMARTHUB_CLIENT_STORE,
  claimSmarthubConnect,
  ensureSmarthubClient,
  identityFromSeed,
  newIdentity,
  parseSmarthubConnectQr,
  parseStoredClient,
  signSmarthubChallenge,
  type ApiResult,
  type SmarthubStorage,
} from '../smarthub-connect';

const SEED = new Uint8Array(32).map((_, i) => i + 1);
const ACCOUNT = '1234567890123456';
// A 43-char base64url challenge (32 random bytes — the wire shape).
const CHALLENGE = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';

function wireResponse(status: number, data: unknown): Promise<ApiResult> {
  return Promise.resolve({ ok: status >= 200 && status < 300, status, data });
}

function memoryStorage() {
  const map = new Map<string, string>();
  const storage: SmarthubStorage = {
    get: (key: string) => Promise.resolve(map.get(key) ?? null),
    set: (key: string, value: string) => {
      map.set(key, value);
      return Promise.resolve();
    },
  };
  return { map, storage };
}

describe('parseSmarthubConnectQr', () => {
  it('extracts the challenge from the smarthub + hub connect URLs', () => {
    expect(parseSmarthubConnectQr(`https://smarthub.rootmyandroid.com/connect?c=${CHALLENGE}`)).toEqual({
      challengeId: CHALLENGE,
    });
    expect(parseSmarthubConnectQr(`https://hub.rootmyandroid.com/connect/?c=${CHALLENGE}`)).toEqual({
      challengeId: CHALLENGE,
    });
  });

  it('rejects any other QR (host, path, challenge shape, protocol)', () => {
    expect(parseSmarthubConnectQr(`https://rootmyandroid.com/connect?c=${CHALLENGE}`)).toBeNull();
    expect(parseSmarthubConnectQr(`https://smarthub.rootmyandroid.com/other?c=${CHALLENGE}`)).toBeNull();
    expect(parseSmarthubConnectQr(`https://smarthub.rootmyandroid.com/connect?c=short`)).toBeNull();
    expect(parseSmarthubConnectQr(`http://smarthub.rootmyandroid.com/connect?c=${CHALLENGE}`)).toBeNull();
    expect(parseSmarthubConnectQr('not a url')).toBeNull();
    expect(parseSmarthubConnectQr('')).toBeNull();
  });
});

describe('signSmarthubChallenge', () => {
  it('signs the DECODED 32-byte challenge (standard base64) — verifiable with the public key', () => {
    const identity = identityFromSeed(SEED);
    const signature = signSmarthubChallenge(identity, CHALLENGE);
    const sig = b64d(signature);
    expect(sig).not.toBeNull();
    expect(sig!.length).toBe(64);
    const message = b64d(CHALLENGE.replace(/-/g, '+').replace(/_/g, '/'));
    expect(verify(identity.publicKey, message!, sig!)).toBe(true);
  });
});

describe('ensureSmarthubClient', () => {
  it('enrolls a fresh identity and stores the seed + client id', async () => {
    const { map, storage } = memoryStorage();
    const seen: Array<{ path: string; body: any }> = [];
    const enrollImpl = (path: string, init?: { method?: string; body?: object }) => {
      seen.push({ path, body: init?.body });
      const body = init?.body as { client_pubkey: string };
      const identity = newIdentity();
      return wireResponse(200, { ok: true, client_id: 'a'.repeat(64) });
    };
    const result = await ensureSmarthubClient(ACCOUNT, storage, SMARTHUB_CLIENT_NAME, enrollImpl as any);
    expect(result.ok).toBe(true);
    expect(seen[0].path).toBe('/sessions/clients');
    expect(seen[0].body.account_number).toBe(ACCOUNT);
    expect(seen[0].body.device_name).toBe(SMARTHUB_CLIENT_NAME);
    const stored = parseStoredClient(map.get(SMARTHUB_CLIENT_STORE) ?? null);
    expect(stored).not.toBeNull();
    expect(stored!.account).toBe(ACCOUNT);
    expect(stored!.clientId).toBe('a'.repeat(64));
  });

  it('reuses the stored identity for the same account', async () => {
    const { map, storage } = memoryStorage();
    const identity = identityFromSeed(SEED);
    map.set(
      SMARTHUB_CLIENT_STORE,
      JSON.stringify({ seedB64: b64e(identity.seed), account: ACCOUNT, clientId: identity.clientId }),
    );
    const seen: any[] = [];
    const enrollImpl = (path: string, init?: { body?: object }) => {
      seen.push(init?.body);
      return wireResponse(200, { ok: true, client_id: identity.clientId });
    };
    const result = await ensureSmarthubClient(ACCOUNT, storage, SMARTHUB_CLIENT_NAME, enrollImpl as any);
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.identity.clientId).toBe(identity.clientId);
    expect((seen[0] as any).client_pubkey).toBe(b64e(identity.publicKey));
  });
});

describe('claimSmarthubConnect', () => {
  it('rejects a malformed challenge without any network call', async () => {
    const { storage } = memoryStorage();
    const calls: string[] = [];
    const impl = (path: string) => {
      calls.push(path);
      return wireResponse(200, { ok: true });
    };
    const result = await claimSmarthubConnect(ACCOUNT, 'bad', storage, SMARTHUB_CLIENT_NAME, impl as any, impl as any);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toBe('invalid_challenge');
    expect(calls).toEqual([]);
  });

  it('happy path: enrolls, signs, claims — returns the masked account + devices', async () => {
    const { storage } = memoryStorage();
    const calls: Array<{ path: string; body: any }> = [];
    const enrollImpl = (path: string, init?: { body?: any }) => {
      calls.push({ path, body: init?.body });
      // the server derives client_id = SHA-256 hex of the raw pubkey bytes
      const pub = b64d(init?.body?.client_pubkey ?? '');
      return wireResponse(200, { ok: true, client_id: pub ? deviceIdFromPubkey(pub) : '' });
    };
    const claimImpl = (path: string, init?: { body?: object }) => {
      calls.push({ path, body: init?.body });
      return wireResponse(200, {
        ok: true,
        account: { masked: '•••• •••• •••• 3456' },
        devices: [{ id: 'd1', name: 'Pixel 5', sources: ['relay'] }],
      });
    };
    const result = await claimSmarthubConnect(ACCOUNT, CHALLENGE, storage, SMARTHUB_CLIENT_NAME, claimImpl as any, enrollImpl as any);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.account.masked).toBe('•••• •••• •••• 3456');
      expect(result.devices).toHaveLength(1);
    }
    expect(calls[0].path).toBe('/sessions/clients');
    expect(calls[1].path).toBe(`/sessions/connect/${CHALLENGE}/claim`);
    const pub = b64d(calls[0].body.client_pubkey)!;
    expect(calls[1].body.client_id).toBe(deviceIdFromPubkey(pub));
    expect(typeof calls[1].body.signature).toBe('string');
    expect(b64d(calls[1].body.signature)!.length).toBe(64);
  });

  it('maps the claim errors (409 challenge_used, 401 invalid_signature, 429 rate_limited)', async () => {
    const { storage } = memoryStorage();
    const enrollImpl = () => wireResponse(200, { ok: true, client_id: 'a'.repeat(64) });
    const used = await claimSmarthubConnect(
      ACCOUNT,
      CHALLENGE,
      storage,
      SMARTHUB_CLIENT_NAME,
      (() => wireResponse(409, { ok: false, error: 'challenge_used' })) as any,
      enrollImpl as any,
    );
    expect(used.ok).toBe(false);
    if (!used.ok) expect(used.error).toBe('challenge_used');

    const bad = await claimSmarthubConnect(
      ACCOUNT,
      CHALLENGE,
      storage,
      SMARTHUB_CLIENT_NAME,
      (() => wireResponse(401, { ok: false, error: 'invalid_signature' })) as any,
      enrollImpl as any,
    );
    expect(bad.ok).toBe(false);
    if (!bad.ok) expect(bad.error).toBe('invalid_signature');

    const limited = await claimSmarthubConnect(
      ACCOUNT,
      CHALLENGE,
      storage,
      SMARTHUB_CLIENT_NAME,
      (() => wireResponse(429, { ok: false, error: 'rate_limited' })) as any,
      enrollImpl as any,
    );
    expect(limited.ok).toBe(false);
    if (!limited.ok) expect(limited.error).toBe('rate_limited');
  });
});
