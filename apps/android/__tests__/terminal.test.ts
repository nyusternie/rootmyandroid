/**
 * apps/android/__tests__/terminal.test.ts — the Terminal screen's pure
 * core (apps/android/terminal.ts): the relay device-list normalization,
 * the picker rows, and the dialer/close-code copy keys.
 *
 * @format
 */

import {
  buildDeviceOptions,
  closeCodeKey,
  dialErrorKey,
  formatAccountNumber,
  listFailureKey,
  parseRelayDevices,
  shortId,
  storedDigits,
} from '../terminal';

const ID_A = 'a'.repeat(64);
const ID_B = 'b'.repeat(64);

describe('account formatting', () => {
  it('groups digits in 4s and strips non-digits', () => {
    expect(formatAccountNumber('1234567890123456')).toBe('1234 5678 9012 3456');
    expect(formatAccountNumber('1234 5678 9012 3456')).toBe('1234 5678 9012 3456');
    expect(storedDigits('1234 5678 9012 3456')).toBe('1234567890123456');
    expect(shortId(ID_A)).toBe('aaaaaaaa…');
  });
});

describe('parseRelayDevices', () => {
  it('normalizes valid rows: lowercase 64-hex ids, deduped, default name', () => {
    const rows = parseRelayDevices({
      ok: true,
      devices: [
        { device_id: ID_A.toUpperCase(), device_name: 'Pixel 5' },
        { device_id: ID_A, device_name: 'dupe' },
        { device_id: ID_B, device_name: '' },
        { device_id: 'not-hex', device_name: 'bad' },
        null,
        'junk',
      ],
    });
    expect(rows).toEqual([
      { id: ID_A, name: 'Pixel 5' },
      { id: ID_B, name: 'Rootz device' },
    ]);
  });

  it('non-conforming payloads yield an empty list (never invented rows)', () => {
    expect(parseRelayDevices(null)).toEqual([]);
    expect(parseRelayDevices({})).toEqual([]);
    expect(parseRelayDevices({ devices: 'nope' })).toEqual([]);
  });
});

describe('buildDeviceOptions', () => {
  const devices = [
    { id: ID_A, name: 'Pixel 5' },
    { id: ID_B, name: 'Pixel 7' },
  ];

  it('labels each row and puts the preferred device first', () => {
    const opts = buildDeviceOptions(devices, ID_B);
    expect(opts[0].id).toBe(ID_B);
    expect(opts[0].label).toBe('Pixel 7 — bbbbbbbb…');
    expect(opts[1].id).toBe(ID_A);
  });

  it('falls back to the first row when the preferred id is unknown', () => {
    const opts = buildDeviceOptions(devices, 'c'.repeat(64));
    expect(opts[0].id).toBe(ID_A);
  });

  it('empty devices yield one placeholder row (id "")', () => {
    expect(buildDeviceOptions([], undefined)).toEqual([{ id: '', label: '' }]);
  });
});

describe('dialErrorKey / closeCodeKey', () => {
  it('maps every dial outcome to its honest copy key', () => {
    expect(dialErrorKey('already_enrolled')).toBe('term_err_already_enrolled');
    expect(dialErrorKey('revoked')).toBe('term_err_revoked');
    expect(dialErrorKey('plan_required')).toBe('term_err_plan_required');
    expect(dialErrorKey('not_found')).toBe('term_err_not_found');
    expect(dialErrorKey('rate_limited')).toBe('term_err_rate_limited');
    expect(dialErrorKey('network')).toBe('term_err_network');
    expect(dialErrorKey('challenge_failed')).toBe('term_err_challenge_failed');
    expect(dialErrorKey('denied')).toBe('term_err_denied');
    expect(dialErrorKey('revoked_client')).toBe('term_err_revoked_client');
    expect(dialErrorKey('timeout')).toBe('term_err_timeout');
    expect(dialErrorKey('offline')).toBe('term_err_offline');
    expect(dialErrorKey('busy')).toBe('term_err_busy');
    expect(dialErrorKey('closed')).toBe('term_err_closed');
  });

  it('maps the device-list failures: 402 is the plan gate, not a retry', () => {
    expect(listFailureKey(404)).toBe('term_status_account_not_found');
    expect(listFailureKey(402)).toBe('term_err_plan_required');
    expect(listFailureKey(429)).toBe('term_status_rate_limited');
    expect(listFailureKey(500)).toBe('term_status_load_failed');
    expect(listFailureKey(0)).toBe('term_status_load_failed');
  });

  it('maps the relay close codes, unknown → the generic key', () => {
    expect(closeCodeKey(4401)).toBe('term_close_4401');
    expect(closeCodeKey(4403)).toBe('term_close_4403');
    expect(closeCodeKey(4404)).toBe('term_close_4404');
    expect(closeCodeKey(4408)).toBe('term_close_4408');
    expect(closeCodeKey(4409)).toBe('term_close_4409');
    expect(closeCodeKey(4429)).toBe('term_close_4429');
    expect(closeCodeKey(4000)).toBe('term_close_4000');
    expect(closeCodeKey(1012)).toBe('term_close_1012');
    expect(closeCodeKey(1000)).toBe('term_close_generic');
  });
});
