/**
 * apps/android/__tests__/privacy.test.ts — pure-core tests for the
 * Privacy Lockdown spec (apps/android/privacy.ts; owner rulings
 * 2026-12-18). The fixtures below are CAPTURED outputs from redfin
 * (Pixel 5, Android 14) 2026-12-18 — the rootzd privacy status line
 * at the verified baseline, and the field shapes from the design
 * brief §4. UI wiring (the screen, the ConfirmSheet flows) is gate-10
 * + on-device territory.
 */
import {
  AUTOMATION_IDS,
  DEFAULT_PROFILE,
  PRIVACY_TOGGLES,
  RELAY_CUT_WARNING,
  TOGGLE_IDS,
  killsRelay,
  parsePrivacyStatus,
  parseProfile,
  saverStateLabel,
  serializeProfile,
  stateLabel,
  validToggleId,
} from '../privacy';

// The real status line from `rootzd privacy status` at the verified
// redfin baseline (Wi-Fi/BT/NFC/data/location on, airplane off, saver
// off while charging, both sensor privacies off) — the field order is
// rootzd's json! macro order; the parser must accept it exactly.
const BASELINE_STATUS =
  '{"wifi":true,"bluetooth":true,"nfc":true,"data":true,"location":true,' +
  '"airplane":false,"saver":false,"saver_charging":true,' +
  '"camera_privacy":false,"mic_privacy":false}';

// A mid-test status with nulls (a read that failed — e.g. abx2xml
// unavailable): the parser must carry nulls through, never guess.
const NULLS_STATUS =
  '{"wifi":true,"bluetooth":null,"nfc":true,"data":null,"location":true,' +
  '"airplane":false,"saver":null,"saver_charging":null,' +
  '"camera_privacy":null,"mic_privacy":null}';

describe('parsePrivacyStatus (rootzd wire contract)', () => {
  it('parses the captured baseline line', () => {
    const s = parsePrivacyStatus(BASELINE_STATUS);
    expect(s).not.toBeNull();
    expect(s!.wifi).toBe(true);
    expect(s!.bluetooth).toBe(true);
    expect(s!.nfc).toBe(true);
    expect(s!.data).toBe(true);
    expect(s!.location).toBe(true);
    expect(s!.airplane).toBe(false);
    expect(s!.saver).toBe(false);
    expect(s!.saver_charging).toBe(true);
    expect(s!.camera_privacy).toBe(false);
    expect(s!.mic_privacy).toBe(false);
  });
  it('carries null reads through as unknown, never guessed', () => {
    const s = parsePrivacyStatus(NULLS_STATUS);
    expect(s).not.toBeNull();
    expect(s!.wifi).toBe(true);
    expect(s!.bluetooth).toBeNull();
    expect(s!.data).toBeNull();
    expect(s!.saver).toBeNull();
    expect(stateLabel(s!.bluetooth)).toBe('unknown');
  });
  it('rejects garbage, missing keys and non-objects', () => {
    expect(parsePrivacyStatus('')).toBeNull();
    expect(parsePrivacyStatus('not json')).toBeNull();
    expect(parsePrivacyStatus('42')).toBeNull();
    // Missing field → the whole line is untrusted.
    expect(parsePrivacyStatus('{"wifi":true}')).toBeNull();
    expect(
      parsePrivacyStatus(BASELINE_STATUS.replace('"mic_privacy":false', '"mic_privacy_x":false'))
    ).toBeNull();
  });
});

describe('toggle metadata + the camera/mic boundary', () => {
  it('camera and mic are manual standing toggles — excluded from automation', () => {
    const manual = PRIVACY_TOGGLES.filter((t) => !t.automation).map((t) => t.id);
    expect(manual).toEqual(['camera', 'mic']);
    expect(AUTOMATION_IDS).not.toContain('camera');
    expect(AUTOMATION_IDS).not.toContain('mic');
  });
  it('validToggleId accepts the wire ids and rejects anything else', () => {
    for (const id of TOGGLE_IDS) expect(validToggleId(id)).toBe(true);
    expect(validToggleId('rm')).toBe(false);
    expect(validToggleId('wifi; reboot')).toBe(false);
    expect(validToggleId('')).toBe(false);
  });
});

describe('profile roundtrip + validation', () => {
  it('roundtrips through serialize/parse', () => {
    const p = { version: 1 as const, ids: ['wifi', 'nfc', 'saver'], override: true };
    expect(parseProfile(serializeProfile(p))).toEqual(p);
  });
  it('the fresh-install default draft parses and roundtrips (saves cleanly)', () => {
    expect(parseProfile(serializeProfile(DEFAULT_PROFILE))).toEqual(DEFAULT_PROFILE);
    expect(DEFAULT_PROFILE.ids).toEqual([]);
    expect(DEFAULT_PROFILE.override).toBe(false);
  });
  it('rejects camera/mic in a profile, wrong versions, junk ids, dupes', () => {
    expect(parseProfile('{"version":1,"ids":["camera"],"override":false}')).toBeNull();
    expect(parseProfile('{"version":1,"ids":["mic"],"override":false}')).toBeNull();
    expect(parseProfile('{"version":2,"ids":["wifi"],"override":false}')).toBeNull();
    expect(parseProfile('{"version":1,"ids":["rm"],"override":false}')).toBeNull();
    expect(parseProfile('{"version":1,"ids":["wifi","wifi"],"override":false}')).toBeNull();
    expect(parseProfile(null)).toBeNull();
    expect(parseProfile('junk')).toBeNull();
  });
});

describe('killsRelay (the relay-cut matrix, brief §2.4)', () => {
  const p = (ids: string[], override = true) => ({ version: 1 as const, ids, override });
  it('airplane alone cuts the relay', () => {
    expect(killsRelay(p(['airplane']))).toBe(true);
  });
  it('wifi + data together cut the relay', () => {
    expect(killsRelay(p(['wifi', 'data']))).toBe(true);
  });
  it('wifi alone does not (mobile data stays up)', () => {
    expect(killsRelay(p(['wifi']))).toBe(false);
    expect(killsRelay(p(['wifi', 'bluetooth', 'nfc', 'location', 'saver']))).toBe(false);
  });
  it('the warning copy exists and names the recovery path', () => {
    expect(RELAY_CUT_WARNING).toMatch(/SSH on port 22/);
    expect(RELAY_CUT_WARNING).toMatch(/USB/);
  });
});

describe('saverStateLabel (honest charging display, owner ruling)', () => {
  const st = (saver: boolean | null, charging: boolean | null) =>
    parsePrivacyStatus(
      `{"wifi":true,"bluetooth":true,"nfc":true,"data":true,"location":true,` +
        `"airplane":false,"saver":${saver},"saver_charging":${charging},` +
        `"camera_privacy":false,"mic_privacy":false}`
    )!;
  it('on stays on regardless of charging', () => {
    expect(saverStateLabel(st(true, true))).toBe('on');
    expect(saverStateLabel(st(true, false))).toBe('on');
  });
  it('off while charging shows the honest not-engaged label', () => {
    expect(saverStateLabel(st(false, true))).toBe('not engaged \u2014 charging');
  });
  it('off on battery reads off; unknown stays unknown', () => {
    expect(saverStateLabel(st(false, false))).toBe('off');
    expect(saverStateLabel(st(null, null))).toBe('unknown');
  });
});
