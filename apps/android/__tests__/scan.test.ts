// apps/android/__tests__/scan.test.ts — fixture + synthetic tests for the
// scan rules engine (scan.ts, ported from apps/web/src/lib/scan-report.ts).
// The redfin fixture was captured from the live device over USB adb
// (2026-11-13) — CI has no USB device, so fixtures carry the device truth.
import { analyzeScan, bootloaderLabel, bootloaderTone, integrityTone, parseGetprop, rootReadiness, scanReadFailure } from '../scan';
import type { RawScanFacts } from '../scan';
import fixture from './fixtures/scan/redfin-2026-11-13.json';

const rawFixture = fixture.raw as RawScanFacts;

test('redfin 2026-11-13 fixture: rooted device, unlocked bootloader', () => {
  // Patch-age math is time-dependent — inject the capture date.
  const r = analyzeScan(rawFixture, { now: new Date('2026-11-13T00:00:00Z') });
  expect(r.model).toBe('Pixel 5 (redfin)');
  expect(r.manufacturer).toBe('Google');
  expect(r.brand).toBe('google');
  expect(r.codename).toBe('redfin');
  expect(r.hardware).toBe('redfin');
  expect(r.abi).toBe('arm64-v8a');
  expect(r.buildTags).toBe('release-keys');
  expect(r.fingerprint).toBe(
    'google/redfin/redfin:14/UP1A.231105.001.B2/11260668:user/release-keys',
  );
  expect(r.android).toBe('14 (SDK 34)');
  expect(r.build).toBe('UP1A.231105.001.B2');
  expect(r.securityPatch).toBe('2023-11-05');
  expect(r.patchAgeDays).toBeGreaterThan(1000);
  expect(r.bootloader).toBe('unlocked');
  expect(r.bootloaderEvidence).toContain('ro.boot.flash.locked=0');
  expect(r.bootloaderEvidence).toContain('ro.boot.vbmeta.device_state=unlocked');
  expect(r.verifiedBootState).toBe('orange');
  expect(r.oemUnlockAllowed).toBe(true);
  expect(r.rooted).toBe(true);
  expect(r.rootedEvidence).toEqual(
    expect.arrayContaining([
      'su binary on PATH: /product/bin/su (heuristic root indicator)',
      'Root app installed: com.topjohnwu.magisk (heuristic)',
    ]),
  );
  expect(r.integrity).toBe('Failing (unlocked bootloader)');
  expect(integrityTone(r.integrity)).toBe('warn');
  expect(bootloaderLabel(r.bootloader)).toBe('Unlocked');
  expect(bootloaderTone(r.bootloader)).toBe('warn');
  expect(Object.keys(r.props)).toHaveLength(758);
  expect(r.props['ro.product.model']).toBe('Pixel 5');
});

test('absent keys render unknown — never assumptions', () => {
  const r = analyzeScan({ getprop: {}, suPath: null, rootPackages: [] });
  expect(r.model).toBe('unknown (unknown)');
  expect(r.manufacturer).toBe('unknown');
  expect(r.fingerprint).toBe('unknown');
  expect(r.securityPatch).toBeNull();
  expect(r.patchAgeDays).toBeNull();
  expect(r.bootloader).toBe('unknown');
  expect(r.bootloaderEvidence).toEqual([]);
  expect(r.verifiedBootState).toBe('unknown');
  expect(r.oemUnlockAllowed).toBeNull();
  expect(r.rooted).toBe(false);
  expect(r.rootedEvidence).toEqual([]);
  expect(r.integrity).toBe('Unknown');
  expect(integrityTone(r.integrity)).toBeUndefined();
  expect(bootloaderLabel(r.bootloader)).toBe('Unknown');
  expect(bootloaderTone(r.bootloader)).toBeUndefined();
  expect(r.props).toEqual({});
});

test('conflicting unlock indicators fall back to unknown, keeping evidence', () => {
  const r = analyzeScan({
    getprop: { 'ro.boot.flash.locked': '1', 'ro.boot.vbmeta.device_state': 'unlocked' },
    suPath: null,
    rootPackages: [],
  });
  expect(r.bootloader).toBe('unknown');
  expect(r.bootloaderEvidence).toContain(
    'CONFLICT: ro.boot.flash.locked vs ro.boot.vbmeta.device_state',
  );
});

test('locked device: bootloader locked, integrity not claimed', () => {
  const r = analyzeScan({
    getprop: {
      'ro.boot.flash.locked': '1',
      'ro.boot.vbmeta.device_state': 'locked',
      'ro.boot.verifiedbootstate': 'green',
      'sys.oem_unlock_allowed': '0',
    },
    suPath: null,
    rootPackages: [],
  });
  expect(r.bootloader).toBe('locked');
  expect(bootloaderLabel(r.bootloader)).toBe('Locked');
  expect(bootloaderTone(r.bootloader)).toBe('good');
  expect(r.verifiedBootState).toBe('green');
  expect(r.oemUnlockAllowed).toBe(false);
  expect(r.rooted).toBe(false);
  expect(r.integrity).toBe('Unknown');
});

test('parseGetprop: format, CR tolerance, empty values, skipped garbage', () => {
  const m = parseGetprop('[ro.product.model]: [Pixel 5]\r\n[empty]: []\ngarbage line\n');
  expect(m['ro.product.model']).toBe('Pixel 5');
  expect(m['empty']).toBe('');
  expect(Object.keys(m)).toHaveLength(2);
});

// The failed-read honesty contract (admin handoff
// HANDOFF-2026-12-20-fdroid-scan-bug.md, ask 2): a null/blank getpropText
// is an exec failure on our side — NEVER a table of "unknown" rows.
test('scanReadFailure: a failed read is a bug state, not absent properties', () => {
  // The native reason rides the message so support reads the diagnosis
  // straight off the user's screen.
  expect(scanReadFailure({ getpropText: null, getpropError: 'exec failed: IOException' })).toBe(
    'The scan could not read your device properties (exec failed: IOException) — this is a bug on our side, not an unsupported device. Please tell support, and include this message.',
  );
  // Old-module shape (pre-fix builds never send getpropError): still the
  // failure state — a real getprop dump is never blank.
  expect(scanReadFailure({ getpropText: null })).toBe(
    'The scan could not read your device properties — this is a bug on our side, not an unsupported device. Please tell support, and include this message.',
  );
  expect(scanReadFailure({ getpropText: '', getpropError: 'empty output' })).toContain('(empty output)');
  expect(scanReadFailure({ getpropText: '   ' })).toMatch(/could not read your device properties/);
  // A successful read passes through untouched.
  expect(scanReadFailure({ getpropText: '[ro.product.model]: [Pixel 5]' })).toBeNull();
});

// The certificate verdict (owner order 2026-12-31: the definitive READY TO
// ROOT! badge): the web rootReadiness() twin — an unknown bootloader NEVER
// gets a root promise.
test('rootReadiness: the certificate verdict (web rootReadiness twin)', () => {
  // Unrooted + unlocked bootloader = the definitive READY TO ROOT (the
  // Pixel 3 blueline state measured 2026-12-31: rooted No, unlocked).
  expect(rootReadiness({ rooted: false, bootloader: 'unlocked', oemUnlockAllowed: true })).toBe('ready');
  // Already rooted wins regardless of bootloader state.
  expect(rootReadiness({ rooted: true, bootloader: 'unlocked', oemUnlockAllowed: null })).toBe('rooted');
  expect(rootReadiness({ rooted: true, bootloader: 'locked', oemUnlockAllowed: false })).toBe('rooted');
  // Locked bootloader: unlockable / toggle off / toggle unknown — never a
  // promise without the unlock.
  expect(rootReadiness({ rooted: false, bootloader: 'locked', oemUnlockAllowed: true })).toBe('ready_after_unlock');
  expect(rootReadiness({ rooted: false, bootloader: 'locked', oemUnlockAllowed: false })).toBe('toggle_off');
  expect(rootReadiness({ rooted: false, bootloader: 'locked', oemUnlockAllowed: null })).toBe('toggle_unknown');
  // Unknown bootloader NEVER gets a root promise.
  expect(rootReadiness({ rooted: false, bootloader: 'unknown', oemUnlockAllowed: true })).toBe('unverified');
});
