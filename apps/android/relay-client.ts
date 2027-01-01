/**
 * apps/android/relay-client.ts — secure-sync CLIENT identity + enrollment
 * + the key-mode connect handshake (owner orders 2026-12-22: an
 * account-number holder must not access the account's devices; every
 * client gets an Ed25519 keypair and every connect is node-authenticated
 * + approved ON-DEVICE by the device holder). A 1:1 port of the web
 * client (apps/web/src/lib/relay-client.ts) with an ASYNC storage
 * interface (the app's AuditModule prefs are promise-based).
 *
 * Server contract (READ from the sibling repos, rule 9 — cited, not
 * assumed):
 *  - Enrollment POST /v1/relay/clients {account_number, client_pubkey,
 *    client_name, client_type} — client_pubkey = standard base64 of the
 *    RAW 32-byte Ed25519 key (rootmyandroid-api src/lib/relay.js:104
 *    normalizeDevicePubkey); client_id = SHA-256 hex of the raw key bytes
 *    (relay.js:113 — the device_id math). Re-enroll same key + same
 *    account = idempotent 200; same key + DIFFERENT account = 409 (a key
 *    never moves accounts); revoked key = 403 forever; cap 10 with
 *    oldest-eviction (evicted_client_name in the response).
 *  - Challenge POST /v1/relay/client-challenge {account_number,
 *    client_id} → {challenge (base64url of 32 random bytes), expires_at,
 *    ttl_seconds} — single-use.
 *  - Key-mode connect: wss://relay.rootmyandroid.com/connect?device=<id>
 *    (NO account param — rootmyandroid-relay src/index.js:65) and the
 *    socket's FIRST MESSAGE is {"type":"client_auth","client_id",
 *    "challenge","signature"} — the signature is Ed25519 over the
 *    DECODED 32-byte challenge, standard base64 (relay.js:402
 *    verifyDeviceSignature: verify-before-consume). The node then holds
 *    the bridge PENDING and asks the phone: approved →
 *    {"type":"client_authed","client_id"} + bridged (frames stay E2E);
 *    denied → close 4403 + 60 s cooldown; unattended → close 4408 after
 *    60 s (fail-closed). Legacy account-param connect stays live until
 *    the owner flips CLIENT_KEY_ENFORCEMENT — this module never uses it.
 *
 * One app keypair, shared by the Terminal and the Guardian console's
 * account flows. The seed is stored per-account in the AuditModule
 * prefs: switching the account generates a FRESH identity (a key never
 * moves accounts, and a revoked key must never be reused) — the old
 * client row stays on the old account for the owner's kill switch there.
 *
 * PURE by design — NO react-native import (the telemetry.ts doctrine):
 * every branch is fixture-testable in jest.
 *
 * @format
 */

import { generateKeyPairFromSeed, sign } from '@stablelib/ed25519';
import { randomBytes } from '@stablelib/random';
import { b64d, b64e, deviceIdFromPubkey } from './e2e';

// The same base the whole app talks to (shared.tsx API_BASE; duplicated
// here to keep this module react-native-free for jest — concierge.ts
// precedent).
const API_BASE = 'https://rootmyandroid.com/v1';

// ---- Wire envelope (the concierge.ts request port) ----------------------

export interface ApiResult {
  ok: boolean;
  status: number;
  data: any;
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

/** POST /v1/relay/clients — secure-sync CLIENT enrollment (the account
 *  number's LAST life as a sync credential: the client enrolls its
 *  Ed25519 public key ONCE and authenticates by key afterwards). */
export function enrollRelayClient(
  accountNumber: string,
  clientPubkey: string,
  clientName: string,
  clientType: string,
): Promise<ApiResult> {
  return request('/relay/clients', {
    method: 'POST',
    body: {
      account_number: accountNumber,
      client_pubkey: clientPubkey,
      client_name: clientName,
      client_type: clientType,
    },
  });
}

/** POST /v1/relay/client-challenge — the single-use connect challenge an
 *  enrolled client signs with its Ed25519 key at the relay node's
 *  key-mode /connect handshake. */
export function requestClientChallenge(accountNumber: string, clientId: string): Promise<ApiResult> {
  return request('/relay/client-challenge', {
    method: 'POST',
    body: { account_number: accountNumber, client_id: clientId },
  });
}

/** POST /v1/relay/devices/list — the relay devices paired to an account
 *  (device_id, device_name, created_at). POST so the account number
 *  travels in the body, never the URL. */
export function listRelayDevices(accountNumber: string): Promise<ApiResult> {
  return request('/relay/devices/list', {
    method: 'POST',
    body: { account_number: accountNumber },
  });
}

// ---- Storage (async — the app's AuditModule prefs are promise-based) ----

export interface RelayStorage {
  get(key: string): Promise<string | null>;
  set(key: string, value: string): Promise<void>;
}

// Storage keys. rma.relay.client is the secure-sync client record (NOT the
// account number — the account-entry ruling is untouched: the number
// itself still comes from the account store, and it is only ever USED here
// as the one-time enrollment credential).
export const RELAY_CLIENT_STORE = 'rma.relay.client';
// The client-declared display rows (the api stores them verbatim;
// client_type is a label, never an authorization input).
export const RELAY_CLIENT_NAME = 'Android terminal';
export const RELAY_CLIENT_TYPE = 'android';

export interface RelayClientIdentity {
  seed: Uint8Array;
  /** The 64-byte expanded secret key (seed ‖ pubkey) — stablelib's
   *  sign() input; derived, never persisted (the seed regenerates it). */
  secretKey: Uint8Array;
  publicKey: Uint8Array;
  /** SHA-256 hex of the public key — the wire client_id. */
  clientId: string;
}

export interface StoredRelayClient {
  /** Standard base64 of the 32-byte seed. */
  seedB64: string;
  /** Raw digits of the account this client is enrolled under. */
  account: string;
  clientId: string;
}

export type EnrollOutcome =
  | { ok: true; clientId: string; evictedClientName: string | null }
  | {
      ok: false;
      error: 'plan_required' | 'already_enrolled' | 'revoked' | 'not_found' | 'rate_limited' | 'network';
    };

export type ChallengeOutcome =
  | { ok: true; challenge: string }
  | { ok: false; error: 'revoked' | 'not_found' | 'rate_limited' | 'network' };

/** Deterministic identity from a 32-byte seed (stablelib Ed25519 — the
 *  same RFC 8032 math the worker verifies with crypto.subtle). */
export function identityFromSeed(seed: Uint8Array): RelayClientIdentity {
  const kp = generateKeyPairFromSeed(seed);
  return { seed, secretKey: kp.secretKey, publicKey: kp.publicKey, clientId: deviceIdFromPubkey(kp.publicKey) };
}

/** A fresh random identity (the enrollment default; also the recovery
 *  path for account switches and revoked keys). */
export function newIdentity(): RelayClientIdentity {
  return identityFromSeed(randomBytes(32));
}

/** Parse a stored client record; null when absent or malformed. */
export function parseStoredClient(raw: string | null): StoredRelayClient | null {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<StoredRelayClient>;
    const seedB64 = typeof parsed.seedB64 === 'string' ? parsed.seedB64 : '';
    const account = typeof parsed.account === 'string' ? parsed.account.replace(/[^0-9]/g, '') : '';
    const clientId = typeof parsed.clientId === 'string' ? parsed.clientId : '';
    const seed = b64d(seedB64);
    if (!seed || seed.length !== 32 || account.length !== 16 || !/^[0-9a-f]{64}$/.test(clientId)) {
      return null;
    }
    return { seedB64, account, clientId };
  } catch {
    return null;
  }
}

/** Sync wrapper (tests + the in-memory storage double). */
export function loadStoredClient(get: (key: string) => string | null): StoredRelayClient | null {
  return parseStoredClient(get(RELAY_CLIENT_STORE));
}

export function saveStoredClient(set: (key: string, value: string) => void, stored: StoredRelayClient): void {
  set(RELAY_CLIENT_STORE, JSON.stringify(stored));
}

function identityOfStored(stored: StoredRelayClient): RelayClientIdentity | null {
  const seed = b64d(stored.seedB64);
  if (!seed || seed.length !== 32) return null;
  const identity = identityFromSeed(seed);
  return identity.clientId === stored.clientId ? identity : null;
}

/** The account-number's LAST life as a sync credential: enroll this
 *  client's public key against the account (api.js wire). Idempotent on
 *  the same key + same account; the outcome table mirrors the route. */
export async function enrollClient(
  account: string,
  identity: RelayClientIdentity,
  enrollImpl: typeof enrollRelayClient = enrollRelayClient,
): Promise<EnrollOutcome> {
  const digits = account.replace(/[^0-9]/g, '');
  try {
    const res = await enrollImpl(digits, b64e(identity.publicKey), RELAY_CLIENT_NAME, RELAY_CLIENT_TYPE);
    if (res.ok && res.data && typeof res.data.client_id === 'string') {
      return {
        ok: true,
        clientId: res.data.client_id,
        evictedClientName: typeof res.data.evicted_client_name === 'string' ? res.data.evicted_client_name : null,
      };
    }
    const error = (res.data && res.data.error) || '';
    if (res.status === 402 || error === 'plan_required') return { ok: false, error: 'plan_required' };
    if (res.status === 409 || error === 'client_already_enrolled') return { ok: false, error: 'already_enrolled' };
    if (res.status === 403 || error === 'client_revoked') return { ok: false, error: 'revoked' };
    if (res.status === 404 || error === 'account_not_found') return { ok: false, error: 'not_found' };
    if (res.status === 429 || error === 'rate_limited') return { ok: false, error: 'rate_limited' };
    return { ok: false, error: 'network' };
  } catch {
    return { ok: false, error: 'network' };
  }
}

/** Single-use connect challenge for an enrolled client. */
export async function fetchChallenge(
  account: string,
  clientId: string,
  challengeImpl: typeof requestClientChallenge = requestClientChallenge,
): Promise<ChallengeOutcome> {
  const digits = account.replace(/[^0-9]/g, '');
  try {
    const res = await challengeImpl(digits, clientId);
    if (res.ok && res.data && typeof res.data.challenge === 'string') {
      return { ok: true, challenge: res.data.challenge };
    }
    const error = (res.data && res.data.error) || '';
    if (res.status === 403 || error === 'client_revoked') return { ok: false, error: 'revoked' };
    if (res.status === 404 || error === 'client_not_found') return { ok: false, error: 'not_found' };
    if (res.status === 429 || error === 'rate_limited') return { ok: false, error: 'rate_limited' };
    return { ok: false, error: 'network' };
  } catch {
    return { ok: false, error: 'network' };
  }
}

/** The key-mode /connect FIRST MESSAGE: Ed25519 over the DECODED
 *  challenge bytes, signature as standard base64 — the exact convention
 *  the relay node verifies (verifyDeviceSignature: decode, 32-byte
 *  message, 64-byte signature). */
export function buildClientAuth(identity: RelayClientIdentity, challenge: string): string {
  const message = b64d(challenge.replace(/-/g, '+').replace(/_/g, '/'));
  if (!message || message.length !== 32) throw new Error('invalid challenge');
  const signature = sign(identity.secretKey, message);
  return JSON.stringify({
    type: 'client_auth',
    client_id: identity.clientId,
    challenge,
    signature: b64e(signature),
  });
}

/** True when a relay control frame confirms the ceremony completed —
 *  parsed BEFORE the E2E frame handling (client_authed is the only
 *  relay-generated control frame a client socket ever receives). */
export function isClientAuthed(text: string, clientId: string): boolean {
  if (!text.startsWith('{"type":"client_authed"')) return false;
  try {
    const parsed = JSON.parse(text) as { type?: string; client_id?: string };
    return parsed.type === 'client_authed' && parsed.client_id === clientId;
  } catch {
    return false;
  }
}

/** Resolve the client's record for THIS account: reuse the stored
 *  identity when it belongs to the account, otherwise mint a fresh one
 *  (account switch / revoked key / first use) and enroll it. The decision
 *  table:
 *   - no stored record, or stored.account ≠ account → fresh identity
 *   - enrollment 409 (the key exists under ANOTHER account) → fresh
 *   - enrollment 403 (this key was revoked — kill switch is PERMANENT
 *     per key) → fresh identity + retry ONCE (the designed recovery)
 *   - same key + same account → idempotent success. */
export async function ensureClient(
  account: string,
  storage: RelayStorage,
  enrollImpl: typeof enrollRelayClient = enrollRelayClient,
): Promise<
  | { ok: true; identity: RelayClientIdentity; evictedClientName: string | null; fresh: boolean }
  | { ok: false; error: Extract<EnrollOutcome, { ok: false }>['error'] }
> {
  const digits = account.replace(/[^0-9]/g, '');
  const stored = parseStoredClient(await storage.get(RELAY_CLIENT_STORE));

  const attempt = async (identity: RelayClientIdentity, fresh: boolean) => {
    const outcome = await enrollClient(digits, identity, enrollImpl);
    if (outcome.ok) {
      await storage.set(
        RELAY_CLIENT_STORE,
        JSON.stringify({ seedB64: b64e(identity.seed), account: digits, clientId: outcome.clientId }),
      );
      return { ok: true as const, identity, evictedClientName: outcome.evictedClientName, fresh };
    }
    return outcome;
  };

  if (stored && stored.account === digits) {
    const identity = identityOfStored(stored);
    if (identity) {
      const outcome = await attempt(identity, false);
      if (outcome.ok) return outcome;
      // A key that moved accounts (409) or was revoked (403) can never be
      // reused — fall through to a fresh identity + one retry.
      if (outcome.error !== 'already_enrolled' && outcome.error !== 'revoked') {
        return { ok: false, error: outcome.error };
      }
    }
  }
  return attempt(newIdentity(), true);
}

// --- the key-mode dialer (the Terminal's connect path) ----------------------
//
// Enroll-or-reuse → single-use challenge → /connect?device=<id> (NO account
// param) → the client_auth first message → the ON-DEVICE APPROVAL CEREMONY.
// The relay node holds the bridge PENDING until the phone approves; the
// device holder decides (deny = 4403 + 60 s cooldown; unattended = 4408
// fail-closed at 60 s). Only after {"type":"client_authed"} does the E2E
// protocol ride the socket as before — the frames themselves are unchanged.

const RELAY_CONNECT_WSS = 'wss://relay.rootmyandroid.com/connect';

export type DialStage = 'enrolling' | 'challenge' | 'connecting' | 'awaiting_approval' | 'authed';

export type DialError =
  | Extract<EnrollOutcome, { ok: false }>['error']
  | Extract<ChallengeOutcome, { ok: false }>['error']
  | 'challenge_failed'
  | 'denied'
  | 'revoked_client'
  | 'timeout'
  | 'offline'
  | 'busy'
  | 'closed';

export interface DialOptions {
  /** 64-hex device id. */
  device: string;
  /** The account digits from the store (the account-entry ruling). */
  account: string;
  storage: RelayStorage;
  onStage?: (stage: DialStage, detail?: string) => void;
  /** Safety net over the node's own 60 s fail-close. Default 70 s. */
  ceremonyTimeoutMs?: number;
}

export type DialResult =
  | { ok: true; socket: WebSocket; identity: RelayClientIdentity }
  | { ok: false; error: DialError; detail?: string };

/** Map a ceremony-phase close (code + reason) to the honest dial error.
 *  The node's fail() reasons: auth_required/invalid_client/invalid_signature
 *  /invalid_challenge → 4401; client_denied → 4403; client_revoked → 4403;
 *  device_offline → 4404; approval_timeout → 4408. */
function dialCloseError(code: number, reason: string): DialError | null {
  if (code === 4401) return 'challenge_failed';
  if (code === 4403) return reason === 'client_revoked' ? 'revoked_client' : 'denied';
  if (code === 4404) return 'offline';
  if (code === 4408) return 'timeout';
  if (code === 4409) return 'busy';
  if (code === 4429) return 'rate_limited';
  if (code === 1006) return 'closed'; // pre-open HTTP refusal (opaque in browsers)
  return null;
}

export async function dialKeyMode(opts: DialOptions): Promise<DialResult> {
  const { device, account, storage, onStage, ceremonyTimeoutMs = 70_000 } = opts;

  onStage?.('enrolling');
  const enrolled = await ensureClient(account, storage);
  if (!enrolled.ok) return { ok: false, error: enrolled.error };
  if (enrolled.evictedClientName) {
    onStage?.('enrolling', `oldest client evicted: ${enrolled.evictedClientName}`);
  }
  onStage?.('challenge');

  const challenge = await fetchChallenge(account, enrolled.identity.clientId);
  if (!challenge.ok) {
    // A revoked stored key at challenge time (the owner's kill switch landed
    // between enrollment and now) recovers ONCE through a fresh identity —
    // the device holder still gates the new client at the ceremony.
    if (challenge.error === 'revoked') {
      await storage.set(RELAY_CLIENT_STORE, '');
      const retry = await ensureClient(account, storage);
      if (!retry.ok) return { ok: false, error: retry.error };
      const retryChallenge = await fetchChallenge(account, retry.identity.clientId);
      if (!retryChallenge.ok) return { ok: false, error: retryChallenge.error };
      return dialSocket(device, retry.identity, retryChallenge.challenge, onStage, ceremonyTimeoutMs);
    }
    return { ok: false, error: challenge.error };
  }
  return dialSocket(device, enrolled.identity, challenge.challenge, onStage, ceremonyTimeoutMs);
}

function dialSocket(
  device: string,
  identity: RelayClientIdentity,
  challenge: string,
  onStage?: (stage: DialStage, detail?: string) => void,
  ceremonyTimeoutMs = 70_000,
): Promise<DialResult> {
  return new Promise((resolve) => {
    onStage?.('connecting');
    let socket: WebSocket;
    try {
      socket = new WebSocket(`${RELAY_CONNECT_WSS}?device=${encodeURIComponent(device)}`);
    } catch {
      resolve({ ok: false, error: 'network' });
      return;
    }
    let settled = false;
    let safety: ReturnType<typeof setTimeout> | null = null;
    const finish = (result: DialResult): void => {
      if (settled) return;
      settled = true;
      if (safety) clearTimeout(safety);
      if (!result.ok) {
        try {
          socket.close();
        } catch {
          /* already closing */
        }
      }
      resolve(result);
    };
    socket.addEventListener('open', () => {
      try {
        socket.send(buildClientAuth(identity, challenge));
      } catch {
        finish({ ok: false, error: 'network' });
        return;
      }
      // The bridge is now PENDING on the phone's decision — the trust
      // centerpiece (owner: "most important… GUARANTEE USER TRUST").
      onStage?.('awaiting_approval');
    });
    socket.addEventListener('message', (event) => {
      if (typeof event.data !== 'string') return;
      if (isClientAuthed(event.data, identity.clientId)) {
        onStage?.('authed');
        finish({ ok: true, socket, identity });
      }
    });
    socket.addEventListener('close', (event) => {
      finish({ ok: false, error: dialCloseError(event.code ?? 0, event.reason ?? '') ?? 'closed' });
    });
    socket.addEventListener('error', () => {
      /* the paired close event carries the details */
    });
    safety = setTimeout(() => {
      finish({ ok: false, error: 'timeout' });
    }, ceremonyTimeoutMs);
  });
}
