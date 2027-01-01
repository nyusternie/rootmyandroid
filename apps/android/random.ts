/**
 * apps/android/random.ts — the app's secure random source for the
 * Terminal's crypto (e2e.ts / relay-client.ts). RN ships no WebCrypto (no
 * crypto.getRandomValues), so @stablelib/random's default source throws on
 * Hermes ("System random byte generator is not available") — the bytes
 * come from the native SecureRandom (AuditModule.secureRandom, a blocking
 * sync call returning standard base64). In jest/Node the WebCrypto
 * fallback serves.
 *
 * @format
 */

import { NativeModules } from 'react-native';
import { b64d, type RandomSource } from './e2e';

interface SecureRandomModule {
  secureRandom?: (count: number) => string;
}

export const appRandomSource: RandomSource & { isAvailable: boolean; isInstantiated: boolean } = {
  isAvailable: true,
  isInstantiated: true,
  randomBytes(length: number): Uint8Array {
    const mod = NativeModules.AuditModule as SecureRandomModule | undefined;
    if (typeof mod?.secureRandom === 'function') {
      try {
        const decoded = b64d(String(mod.secureRandom(length) ?? ''));
        if (decoded && decoded.length === length) return decoded;
      } catch {
        /* fall through to the WebCrypto path */
      }
    }
    const g = globalThis as { crypto?: { getRandomValues?: (a: Uint8Array) => Uint8Array } };
    if (typeof g.crypto?.getRandomValues === 'function') {
      const out = new Uint8Array(length);
      g.crypto.getRandomValues(out);
      return out;
    }
    throw new Error('secure random unavailable');
  },
};
