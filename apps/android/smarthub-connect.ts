/**
 * apps/android/smarthub-connect.ts — the SmartHub session connect: the
 * scanner's SmartHub QR → the signed claim.
 *
 * Flow: the smarthub page shows a connect QR
 * (https://smarthub.rootmyandroid.com/connect?c=<challenge>). The app's
 * scanner decodes it, this module parses the challenge, ensures the app's
 * SmartHub client key (Ed25519 — enrolled once with the account number,
 * the relay-client pattern), signs the challenge, and POSTs the claim
 * (POST /v1/sessions/connect/<challenge>/claim). The smarthub page polls
 * and receives the session token — the app never sees a session token,
 * and the account number never authenticates SmartHub.
 *
 * PURE by design — NO react-native import (the telemetry.ts doctrine):
 * every branch is fixture-testable in jest.
 *
 * @format
 */

import { generateKeyPairFromSeed, sign } from '@stablelib/ed25519';
import { b64d, b64e, deviceIdFromPubkey, randomBytes } from './e2e';

// The same base the whole app talks to (shared.tsx API_BASE; duplicated
// here to keep this module react-native-free for jest — concierge.ts
// precedent).
const API_BASE = 'https://rootmyandroid.com/v1';

export const SMARTHUB_CLIENT_STORE = 'rma.smarthub.client';
export const SMARTHUB_CLIENT_NAME = 'Root My Android';

const SMARTHUB_HOSTS = new Set(['smarthub.rootmyandroid.com', 'hub.rootmyandroid.com']);
const CHALLENGE_RE = /^[A-Za-z0-9_-]{43}$/;

export interface SmarthubClientIdentity {
  seed: Uint8Array;
  /** The 64-byte expanded secret key (seed ‖ pubkey) — stablelib's
   *  sign() input; derived, never persisted. */
  secretKey: Uint8Array;
  publicKey: Uint8Array;
  /** SHA-256 hex of the public key — the wire client_id. */
  clientId: string;
}

export interface StoredSmarthubClient {
  /** Standard base64 of the 32-byte seed. */
  seedB64: string;
  /** Raw digits of the account this client is enrolled under. */
  account: string;
  clientId: string;
}

export interface SmarthubStorage {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
}

export interface ApiResult {
  ok: boolean;
  status: number;
  data: any;
}

/** Parse a SmartHub connect QR payload: the challenge id from
 *  https://smarthub.rootmyandroid.com/connect?c=<challenge> (or the hub
 *  alias). Returns null for any other QR. */
export function parseSmarthubConnectQr(value: string): { challengeId: string } | null {
  if (typeof value !== 'string') return null;
  let url: URL;
  try {
    url = new URL(value.trim());
  } catch {
    return null;
  }
  if (url.protocol !== 'https:') return null;
  if (!SMARTHUB_HOSTS.has(url.hostname.toLowerCase())) return null;
  if (url.pathname !== '/connect' && url.pathname !== '/connect/') return null;
  const c = url.searchParams.get('c') || '';
  if (!CHALLENGE_RE.test(c)) return null;
  return { challengeId: c };
}

/** Deterministic identity from a 32-byte seed (stablelib Ed25519 — the
 *  same RFC 8032 math the worker verifies with crypto.subtle). */
export function identityFromSeed(seed: Uint8Array): SmarthubClientIdentity {
  const kp = generateKeyPairFromSeed(seed);
  return {
    seed,
    secretKey: kp.secretKey,
    publicKey: kp.publicKey,
    clientId: deviceIdFromPubkey(kp.publicKey),
  };
}

export function newIdentity(): SmarthubClientIdentity {
  return identityFromSeed(randomBytes(32));
}

export function parseStoredClient(raw: string | null): StoredSmarthubClient | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredSmarthubClient>;
    const seedB64 = typeof parsed.seedB64 === 'string' ? parsed.seedB64 : '';
    const account = typeof parsed.account === 'string' ? parsed.account.replace(/[^0-9]/g, '') : '';
    const clientId = typeof parsed.clientId === 'string' ? parsed.clientId : '';
    if (!seedB64 || account.length !== 16 || !/^[0-9a-f]{64}$/.test(clientId)) return null;
    return { seedB64, account, clientId };
  } catch {
    return null;
  }
}

function identityOfStored(stored: StoredSmarthubClient): SmarthubClientIdentity | null {
  const seed = b64d(stored.seedB64);
  if (!seed || seed.length !== 32) return null;
  const identity = identityFromSeed(seed);
  return identity.clientId === stored.clientId ? identity : null;
}

/** Ed25519 over the DECODED 32-byte challenge, standard base64 — the
 *  relay's verifyClientSignature convention. */
export function signSmarthubChallenge(identity: SmarthubClientIdentity, challengeId: string): string {
  const message = b64d(challengeId.replace(/-/g, '+').replace(/_/g, '/'));
  if (!message || message.length !== 32) throw new Error('invalid challenge');
  return b64e(sign(identity.secretKey, message));
}

async function request(path: string, init?: { method?: string; body?: object }): Promise<ApiResult> {
  try {
    const res = await fetch(`${API_BASE}${path}`, {
      method: init?.method ?? 'GET',
      headers: init?.body !== undefined ? { 'content-type': 'application/json' } : {},
      body: init?.body !== undefined ? JSON.stringify(init.body) : undefined,
    });
    const data = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: null };
  }
}

export type EnrollOutcome =
  | { ok: true; clientId: string }
  | { ok: false; error: 'already_enrolled' | 'revoked' | 'not_found' | 'rate_limited' | 'network' };

export async function enrollSmarthubClient(
  account: string,
  identity: SmarthubClientIdentity,
  deviceName = SMARTHUB_CLIENT_NAME,
  enrollImpl: typeof request = request,
): Promise<EnrollOutcome> {
  const digits = account.replace(/[^0-9]/g, '');
  try {
    const res = await enrollImpl('/sessions/clients', {
      method: 'POST',
      body: {
        account_number: digits,
        client_pubkey: b64e(identity.publicKey),
        device_name: deviceName,
      },
    });
    if (res.ok && res.data && typeof res.data.client_id === 'string') {
      return { ok: true, clientId: res.data.client_id };
    }
    const error = (res.data && res.data.error) || '';
    if (res.status === 409 || error === 'already_enrolled') return { ok: false, error: 'already_enrolled' };
    if (res.status === 403 || error === 'client_revoked') return { ok: false, error: 'revoked' };
    if (res.status === 404 || error === 'account_not_found') return { ok: false, error: 'not_found' };
    if (res.status === 429 || error === 'rate_limited') return { ok: false, error: 'rate_limited' };
    return { ok: false, error: 'network' };
  } catch {
    return { ok: false, error: 'network' };
  }
}

/** Reuse the stored client identity for this account, else mint a fresh
 *  one and enroll it (the relay-client ensureClient decision table). */
export async function ensureSmarthubClient(
  account: string,
  storage: SmarthubStorage,
  deviceName = SMARTHUB_CLIENT_NAME,
  enrollImpl: typeof request = request,
): Promise<{ ok: true; identity: SmarthubClientIdentity } | { ok: false; error: string }> {
  const digits = account.replace(/[^0-9]/g, '');
  const stored = parseStoredClient(await storage.get(SMARTHUB_CLIENT_STORE));

  const attempt = async (identity: SmarthubClientIdentity) => {
    const outcome = await enrollSmarthubClient(digits, identity, deviceName, enrollImpl);
    if (outcome.ok) {
      await storage.set(
        SMARTHUB_CLIENT_STORE,
        JSON.stringify({ seedB64: b64e(identity.seed), account: digits, clientId: outcome.clientId }),
      );
      return { ok: true as const, identity };
    }
    return outcome;
  };

  if (stored && stored.account === digits) {
    const identity = identityOfStored(stored);
    if (identity) {
      const outcome = await attempt(identity);
      if (outcome.ok) return outcome;
      if (outcome.error !== 'already_enrolled' && outcome.error !== 'revoked') {
        return { ok: false, error: outcome.error };
      }
    }
  }
  return attempt(newIdentity());
}

export type ClaimOutcome =
  | { ok: true; account: { masked: string }; devices: Array<{ id: string; name: string; sources: string[] }> }
  | {
      ok: false;
      error:
        | 'invalid_challenge'
        | 'challenge_used'
        | 'challenge_expired'
        | 'invalid_signature'
        | 'client_not_found'
        | 'client_revoked'
        | 'rate_limited'
        | 'network';
    };

/** The scanner's SmartHub connect: ensure the client key, sign the
 *  challenge, POST the claim. The smarthub page polls and receives the
 *  session token — the app never sees it. */
export async function claimSmarthubConnect(
  account: string,
  challengeId: string,
  storage: SmarthubStorage,
  deviceName = SMARTHUB_CLIENT_NAME,
  claimImpl: typeof request = request,
  enrollImpl: typeof request = request,
): Promise<ClaimOutcome> {
  if (!CHALLENGE_RE.test(challengeId)) return { ok: false, error: 'invalid_challenge' };
  const ensured = await ensureSmarthubClient(account, storage, deviceName, enrollImpl);
  if (!ensured.ok) {
    const error = ensured.error;
    if (error === 'revoked') return { ok: false, error: 'client_revoked' };
    if (error === 'not_found') return { ok: false, error: 'client_not_found' };
    if (error === 'rate_limited') return { ok: false, error: 'rate_limited' };
    return { ok: false, error: 'network' };
  }
  let signature = '';
  try {
    signature = signSmarthubChallenge(ensured.identity, challengeId);
  } catch {
    return { ok: false, error: 'invalid_challenge' };
  }
  const res = await claimImpl(`/sessions/connect/${encodeURIComponent(challengeId)}/claim`, {
    method: 'POST',
    body: { client_id: ensured.identity.clientId, signature },
  });
  if (res.ok && res.data && res.data.ok) {
    const masked = typeof res.data.account?.masked === 'string' ? res.data.account.masked : '';
    const devices = Array.isArray(res.data.devices) ? res.data.devices : [];
    return { ok: true, account: { masked }, devices };
  }
  const error = (res.data && res.data.error) || '';
  if (res.status === 404 || error === 'invalid_challenge') return { ok: false, error: 'invalid_challenge' };
  if (res.status === 409 || error === 'challenge_used') return { ok: false, error: 'challenge_used' };
  if (error === 'challenge_expired') return { ok: false, error: 'challenge_expired' };
  if (res.status === 401 || error === 'invalid_signature') return { ok: false, error: 'invalid_signature' };
  if (error === 'client_not_found') return { ok: false, error: 'client_not_found' };
  if (error === 'client_revoked') return { ok: false, error: 'client_revoked' };
  if (res.status === 429 || error === 'rate_limited') return { ok: false, error: 'rate_limited' };
  return { ok: false, error: 'network' };
}
