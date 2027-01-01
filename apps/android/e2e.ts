/**
 * apps/android/e2e.ts — Rootz E2E session cryptography, client role
 * (apps/rootzd/docs/e2e-protocol.md v1 — the canonical spec; the daemon
 * implementation is apps/rootzd/src/e2e.rs). A 1:1 port of the web
 * client (apps/web/src/lib/e2e.ts) with self-contained base64 + UTF-8
 * codecs: RN ships no TextEncoder/TextDecoder/btoa globals (the
 * usb-host.ts precedent). Pure functions + explicit state objects, no
 * DOM/WebSocket access — the screen module is screens/TerminalScreen.tsx
 * + relay-client.ts. Parity with the daemon is pinned by the SAME
 * cross-implementation fixture (apps/web/src/lib/fixtures/e2e-vector.json,
 * mirrored at apps/rootzd/tests/fixtures/e2e-vector.json).
 *
 * @format
 */

import { ChaCha20Poly1305 } from '@stablelib/chacha20poly1305';
import { generateKeyPairFromSeed, sign, verify } from '@stablelib/ed25519';
import { HKDF } from '@stablelib/hkdf';
import { randomBytes as stableRandomBytes } from '@stablelib/random';
import { hash as sha256, SHA256 } from '@stablelib/sha256';
import { generateKeyPairFromSeed as x25519FromSeed, sharedKey } from '@stablelib/x25519';

// --- base64 (standard alphabet, padded — spec §2) -------------------------
// Self-contained (no atob/btoa assumptions — usb-host.ts precedent). The
// decoder accepts the unpadded base64url-alphabet challenge input the web
// atob() accepted (length % 4 !== 1; '=' only at the end).

const B64_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';

export function b64e(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    out += B64_ALPHABET[b0 >> 2];
    out += B64_ALPHABET[((b0 & 3) << 4) | (b1 >> 4)];
    out += i + 1 < bytes.length ? B64_ALPHABET[((b1 & 15) << 2) | (b2 >> 6)] : '=';
    out += i + 2 < bytes.length ? B64_ALPHABET[b2 & 63] : '=';
  }
  return out;
}

export function b64d(value: string): Uint8Array | null {
  if (typeof value !== 'string') return null;
  const clean = value.replace(/[\t\n\f\r ]/g, '');
  if (!/^[A-Za-z0-9+/]*={0,2}$/.test(clean)) return null;
  const pad = clean.endsWith('==') ? 2 : clean.endsWith('=') ? 1 : 0;
  const body = pad ? clean.slice(0, -pad) : clean;
  if (body.length % 4 === 1) return null;
  const out: number[] = [];
  for (let i = 0; i < body.length; i += 4) {
    const c0 = B64_ALPHABET.indexOf(body[i]);
    const c1 = i + 1 < body.length ? B64_ALPHABET.indexOf(body[i + 1]) : -1;
    if (c0 < 0 || c1 < 0) return null;
    out.push((c0 << 2) | (c1 >> 4));
    if (i + 2 < body.length) {
      const c2 = B64_ALPHABET.indexOf(body[i + 2]);
      if (c2 < 0) return null;
      out.push(((c1 & 15) << 4) | (c2 >> 2));
      if (i + 3 < body.length) {
        const c3 = B64_ALPHABET.indexOf(body[i + 3]);
        if (c3 < 0) return null;
        out.push(((c2 & 3) << 6) | c3);
      }
    }
  }
  return new Uint8Array(out);
}

// --- UTF-8 codec (RN ships no TextEncoder/TextDecoder globals) -----------

function fromCodePoint(cp: number): string {
  if (cp <= 0xffff) return String.fromCharCode(cp);
  const v = cp - 0x10000;
  return String.fromCharCode(0xd800 + (v >> 10), 0xdc00 + (v & 0x3ff));
}

/** UTF-8 encode (surrogate pairs → 4-byte sequences; lone surrogates →
 *  the replacement character, mirroring TextEncoder). */
export function utf8Encode(text: string): Uint8Array {
  const out: number[] = [];
  for (let i = 0; i < text.length; i++) {
    let cp = text.charCodeAt(i);
    if (cp >= 0xd800 && cp <= 0xdbff && i + 1 < text.length) {
      const lo = text.charCodeAt(i + 1);
      if (lo >= 0xdc00 && lo <= 0xdfff) {
        cp = 0x10000 + ((cp - 0xd800) << 10) + (lo - 0xdc00);
        i++;
      }
    }
    if (cp >= 0xd800 && cp <= 0xdfff) cp = 0xfffd;
    if (cp < 0x80) out.push(cp);
    else if (cp < 0x800) out.push(0xc0 | (cp >> 6), 0x80 | (cp & 0x3f));
    else if (cp < 0x10000) out.push(0xe0 | (cp >> 12), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
    else out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 0x3f), 0x80 | ((cp >> 6) & 0x3f), 0x80 | (cp & 0x3f));
  }
  return new Uint8Array(out);
}

/** Streaming UTF-8 decoder (the TextDecoder({ stream: true }) twin): a
 *  multibyte sequence split across chunks is held until the rest lands. */
export class Utf8Decoder {
  private pending: number[] = [];

  decode(bytes: Uint8Array, opts?: { stream?: boolean }): string {
    const data = this.pending.length ? this.pending.concat(Array.from(bytes)) : Array.from(bytes);
    this.pending = [];
    let out = '';
    let i = 0;
    while (i < data.length) {
      const b0 = data[i];
      if (b0 < 0x80) {
        out += String.fromCharCode(b0);
        i++;
        continue;
      }
      let need = 0;
      let cp = 0;
      if ((b0 & 0xe0) === 0xc0) {
        need = 2;
        cp = b0 & 0x1f;
      } else if ((b0 & 0xf0) === 0xe0) {
        need = 3;
        cp = b0 & 0x0f;
      } else if ((b0 & 0xf8) === 0xf0) {
        need = 4;
        cp = b0 & 0x07;
      } else {
        out += '\ufffd';
        i++;
        continue;
      }
      if (i + need > data.length) {
        if (opts?.stream) {
          this.pending = data.slice(i);
          break;
        }
        out += '\ufffd';
        i++;
        continue;
      }
      let ok = true;
      for (let k = 1; k < need; k++) {
        const b = data[i + k];
        if ((b & 0xc0) !== 0x80) {
          ok = false;
          break;
        }
        cp = (cp << 6) | (b & 0x3f);
      }
      if (!ok) {
        out += '\ufffd';
        i++;
        continue;
      }
      if (cp > 0x10ffff || (cp >= 0xd800 && cp <= 0xdfff)) {
        out += '\ufffd';
        i += need;
        continue;
      }
      out += fromCodePoint(cp);
      i += need;
    }
    return out;
  }
}

export function utf8Decode(bytes: Uint8Array): string {
  return new Utf8Decoder().decode(bytes);
}

export const PROTOCOL_INFO = utf8Encode('rootz-e2e-v1');

// --- random source ----------------------------------------------------------
// @stablelib/random's default source needs crypto.getRandomValues — RN ships
// no WebCrypto, so the app wires the native SecureRandom here (random.ts).
// Jest/Node keep stablelib's default. Every crypto call path goes through
// this wrapper (clientHello, sealInner, relay-client newIdentity).

export interface RandomSource {
  randomBytes(length: number): Uint8Array;
}

let randomSource: RandomSource | null = null;

export function setRandomSource(source: RandomSource | null): void {
  randomSource = source;
}

export function randomBytes(length: number): Uint8Array {
  return randomSource ? randomSource.randomBytes(length) : stableRandomBytes(length);
}

export function hex(bytes: Uint8Array): string {
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

// --- wire frames (spec §2/§3; field names are the contract — do not rename) --

export type Frame =
  | { kind: 'hello'; sid: Uint8Array; eph: Uint8Array }
  | { kind: 'welcome'; sid: Uint8Array; id: Uint8Array; eph: Uint8Array; sig: Uint8Array }
  | { kind: 'enc'; sid: Uint8Array; n: Uint8Array; d: Uint8Array }
  | { kind: 'error'; sid: Uint8Array | null; error: string }
  | { kind: 'other' };

export type Inner =
  | { kind: 'stdin'; d: Uint8Array }
  | { kind: 'stdout'; d: Uint8Array }
  | { kind: 'stderr'; d: Uint8Array }
  | { kind: 'exit'; code: number | null }
  | { kind: 'close' }
  | { kind: 'session_info'; name: string | null; tier: string; version: string }
  | { kind: 'approval_required'; id: string; risk: string; command: string; ttlSecs: number }
  /** Client → daemon only: an ignored inner frame that keeps the relay's
   *  Durable Object alive during long waits (the model cold load). */
  | { kind: 'keepalive' };

export function encodeFrame(frame: Frame): string {
  switch (frame.kind) {
    case 'hello':
      return JSON.stringify({ v: 1, type: 'hello', sid: b64e(frame.sid), eph: b64e(frame.eph) });
    case 'welcome':
      return JSON.stringify({
        v: 1,
        type: 'welcome',
        sid: b64e(frame.sid),
        id: b64e(frame.id),
        eph: b64e(frame.eph),
        sig: b64e(frame.sig),
      });
    case 'enc':
      return JSON.stringify({ v: 1, type: 'enc', sid: b64e(frame.sid), n: b64e(frame.n), d: b64e(frame.d) });
    case 'error':
      return JSON.stringify({ v: 1, type: 'error', sid: frame.sid ? b64e(frame.sid) : undefined, error: frame.error });
    case 'other':
      return '';
  }
}

export function parseFrame(text: string): Frame {
  let p: Record<string, unknown>;
  try {
    p = JSON.parse(text);
  } catch {
    return { kind: 'other' };
  }
  if (p.type === 'authed') return { kind: 'other' }; // daemon-side relay control
  if (p.v !== 1 || typeof p.type !== 'string') return { kind: 'other' };
  const sid = typeof p.sid === 'string' ? b64d(p.sid) : null;
  switch (p.type) {
    case 'hello': {
      const eph = typeof p.eph === 'string' ? b64d(p.eph) : null;
      return sid && sid.length === 16 && eph && eph.length === 32 ? { kind: 'hello', sid, eph } : { kind: 'other' };
    }
    case 'welcome': {
      const id = typeof p.id === 'string' ? b64d(p.id) : null;
      const eph = typeof p.eph === 'string' ? b64d(p.eph) : null;
      const sig = typeof p.sig === 'string' ? b64d(p.sig) : null;
      return sid && sid.length === 16 && id && id.length === 32 && eph && eph.length === 32 && sig && sig.length === 64
        ? { kind: 'welcome', sid, id, eph, sig }
        : { kind: 'other' };
    }
    case 'enc': {
      const n = typeof p.n === 'string' ? b64d(p.n) : null;
      const d = typeof p.d === 'string' ? b64d(p.d) : null;
      return sid && sid.length === 16 && n && n.length === 12 && d ? { kind: 'enc', sid, n, d } : { kind: 'other' };
    }
    case 'error':
      return { kind: 'error', sid: sid && sid.length === 16 ? sid : null, error: typeof p.error === 'string' ? p.error : '' };
    default:
      return { kind: 'other' };
  }
}

export function encodeInner(inner: Inner): Uint8Array {
  switch (inner.kind) {
    case 'stdin':
      return utf8Encode(JSON.stringify({ type: 'stdin', d: b64e(inner.d) }));
    case 'stdout':
      return utf8Encode(JSON.stringify({ type: 'stdout', d: b64e(inner.d) }));
    case 'stderr':
      return utf8Encode(JSON.stringify({ type: 'stderr', d: b64e(inner.d) }));
    case 'exit':
      return utf8Encode(JSON.stringify({ type: 'exit', code: inner.code }));
    case 'close':
      return utf8Encode(JSON.stringify({ type: 'close' }));
    case 'session_info':
      return utf8Encode(
        JSON.stringify({ type: 'session_info', name: inner.name, tier: inner.tier, version: inner.version }),
      );
    case 'keepalive':
      return utf8Encode(JSON.stringify({ type: 'keepalive' }));
    default:
      // approval_required is daemon → client only; the client never
      // encodes it (the exhaustive-switch check stays honest via this
      // fallthrough, which no reachable member hits).
      throw new Error(`encodeInner: unencodable inner kind: ${(inner as { kind: string }).kind}`);
  }
}

export function parseInner(plaintext: Uint8Array): Inner | null {
  let p: Record<string, unknown>;
  try {
    p = JSON.parse(utf8Decode(plaintext));
  } catch {
    return null;
  }
  if (typeof p.type !== 'string') return null;
  const d = typeof p.d === 'string' ? b64d(p.d) : null;
  switch (p.type) {
    case 'stdin':
      return d ? { kind: 'stdin', d } : null;
    case 'stdout':
      return d ? { kind: 'stdout', d } : null;
    case 'stderr':
      return d ? { kind: 'stderr', d } : null;
    case 'exit':
      return { kind: 'exit', code: typeof p.code === 'number' ? p.code : null };
    case 'close':
      return { kind: 'close' };
    case 'session_info':
      return {
        kind: 'session_info',
        name: typeof p.name === 'string' ? p.name : null,
        tier: typeof p.tier === 'string' ? p.tier : '',
        version: typeof p.version === 'string' ? p.version : '',
      };
    case 'approval_required':
      // Daemon → client only: a gated line is held PENDING for the
      // device holder's on-device decision; the remote client can never
      // decide — it renders the waiting state (v26.12.1, e2e-protocol §3.1).
      if (typeof p.id !== 'string' || typeof p.risk !== 'string' || typeof p.command !== 'string') return null;
      return {
        kind: 'approval_required',
        id: p.id,
        risk: p.risk,
        command: p.command,
        ttlSecs: typeof p.ttl_secs === 'number' ? p.ttl_secs : 0,
      };
    default:
      return null;
  }
}

// --- crypto core (spec §1/§2.2/§2.4) ------------------------------------------

export function deviceIdFromPubkey(pubkey: Uint8Array): string {
  return hex(sha256(pubkey));
}

/** The signed transcript: PROTOCOL_INFO || sid || client_eph || daemon_eph. */
export function transcript(sid: Uint8Array, clientEph: Uint8Array, daemonEph: Uint8Array): Uint8Array {
  const t = new Uint8Array(PROTOCOL_INFO.length + sid.length + clientEph.length + daemonEph.length);
  t.set(PROTOCOL_INFO, 0);
  t.set(sid, PROTOCOL_INFO.length);
  t.set(clientEph, PROTOCOL_INFO.length + sid.length);
  t.set(daemonEph, PROTOCOL_INFO.length + sid.length + clientEph.length);
  return t;
}

export function deriveKey(shared: Uint8Array, clientEph: Uint8Array, daemonEph: Uint8Array): Uint8Array {
  const salt = new Uint8Array(clientEph.length + daemonEph.length);
  salt.set(clientEph, 0);
  salt.set(daemonEph, clientEph.length);
  return new HKDF(SHA256, shared, salt, PROTOCOL_INFO).expand(32);
}

// --- client session state ------------------------------------------------------

export interface ClientSession {
  /** 16 random bytes — the client-chosen session id (spec §0). */
  sid: Uint8Array;
  /** X25519 ephemeral secret — held until the handshake completes. */
  ephSecret: Uint8Array;
  /** Session key — set once `processWelcome` verifies the daemon. */
  key: Uint8Array | null;
}

export function clientHello(): { session: ClientSession; frame: string } {
  const kp = x25519FromSeed(randomBytes(32));
  const session: ClientSession = { sid: randomBytes(16), ephSecret: kp.secretKey, key: null };
  return { session, frame: encodeFrame({ kind: 'hello', sid: session.sid, eph: kp.publicKey }) };
}

/**
 * Verify the daemon's welcome (spec §2.2): device-id binding + transcript
 * signature, then derive the session key. Throws on ANY mismatch.
 */
export function processWelcome(session: ClientSession, frame: Frame, expectedDeviceId: string): Uint8Array {
  if (frame.kind !== 'welcome') throw new Error('expected welcome frame');
  if (hex(frame.sid) !== hex(session.sid)) throw new Error('sid mismatch');
  if (deviceIdFromPubkey(frame.id) !== expectedDeviceId.toLowerCase()) {
    throw new Error('device id mismatch — this is not the device you dialed');
  }
  const clientEph = x25519FromSeed(session.ephSecret).publicKey;
  if (!verify(frame.id, transcript(session.sid, clientEph, frame.eph), frame.sig)) {
    throw new Error('bad transcript signature');
  }
  const shared = sharedKey(session.ephSecret, frame.eph);
  session.key = deriveKey(shared, clientEph, frame.eph);
  return session.key;
}

export function sealInner(session: ClientSession, inner: Inner): string {
  if (!session.key) throw new Error('handshake not complete');
  const cipher = new ChaCha20Poly1305(session.key);
  const nonce = randomBytes(12);
  return encodeFrame({ kind: 'enc', sid: session.sid, n: nonce, d: cipher.seal(nonce, encodeInner(inner)) });
}

/** null on authentication failure (spec §2.4: abort the session). */
export function openInner(session: ClientSession, frame: Frame): Inner | null {
  if (!session.key || frame.kind !== 'enc') return null;
  if (hex(frame.sid) !== hex(session.sid)) return null; // broadcast for another client — skip
  const plaintext = new ChaCha20Poly1305(session.key).open(frame.n, frame.d);
  return plaintext ? parseInner(plaintext) : null;
}

// --- daemon role (tests only; keeps the roundtrip in-repo) ---------------------

export function daemonHello(
  daemonSeed: Uint8Array,
  frame: Frame,
): { key: Uint8Array; welcome: string; daemonEphPub: Uint8Array } {
  if (frame.kind !== 'hello') throw new Error('expected hello frame');
  const idKp = generateKeyPairFromSeed(daemonSeed);
  const ephKp = x25519FromSeed(randomBytes(32));
  const sig = sign(idKp.secretKey, transcript(frame.sid, frame.eph, ephKp.publicKey));
  const shared = sharedKey(ephKp.secretKey, frame.eph);
  return {
    key: deriveKey(shared, frame.eph, ephKp.publicKey),
    welcome: encodeFrame({ kind: 'welcome', sid: frame.sid, id: idKp.publicKey, eph: ephKp.publicKey, sig }),
    daemonEphPub: ephKp.publicKey,
  };
}
