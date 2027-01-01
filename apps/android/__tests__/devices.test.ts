// apps/android/__tests__/devices.test.ts — the DEVICES screen's pure core:
// the audit / guardian / relay wire parsers and the merged selectable list.
import { describe, expect, it } from 'vitest';
import { mergeSyncedDevices, parseAuditRows, parsePairedRows } from '../devices';

describe('parseAuditRows', () => {
  it('parses the audit list wire and keeps the latest row per device', () => {
    const rows = parseAuditRows({
      ok: true,
      audits: [
        {
          device_id: 'dev-a',
          device_name: 'Google Pixel 5',
          updated_at: '2027-01-01T10:00:00Z',
          snapshot: { os: 'Android 14 (SDK 34)', counts: { installed_total: 120, user_apps: 40, participating: 80, excluded: 40 } },
        },
        {
          device_id: 'dev-a',
          device_name: 'Google Pixel 5',
          updated_at: '2027-01-02T10:00:00Z',
          snapshot: { os: 'Android 14 (SDK 34)', counts: { installed_total: 121, user_apps: 41, participating: 81, excluded: 40 } },
        },
        { device_id: 'dev-b', device_name: 'Pixel 7', updated_at: '2026-12-30T08:00:00Z', snapshot: {} },
        { device_id: '', device_name: 'bad' },
      ],
    });
    expect(rows).toHaveLength(2);
    const a = rows.find((r) => r.deviceId === 'dev-a')!;
    expect(a.updatedAt).toBe('2027-01-02T10:00:00Z');
    expect(a.appsTotal).toBe(121);
    expect(a.appsUser).toBe(41);
    expect(a.backupParticipating).toBe(81);
    expect(a.os).toBe('Android 14 (SDK 34)');
    const b = rows.find((r) => r.deviceId === 'dev-b')!;
    expect(b.name).toBe('Pixel 7');
    expect(b.os).toBeNull();
    expect(b.appsTotal).toBeNull();
  });

  it('returns an empty list for non-conforming payloads', () => {
    expect(parseAuditRows(null)).toEqual([]);
    expect(parseAuditRows({ audits: 'nope' })).toEqual([]);
  });
});

describe('parsePairedRows', () => {
  it('parses guardian/relay device rows and dedupes by id', () => {
    const rows = parsePairedRows({
      ok: true,
      devices: [
        { device_id: 'dev-b', device_name: 'Pixel 7', created_at: '2026-12-30T00:00:00Z' },
        { device_id: 'dev-b', device_name: 'Pixel 7', created_at: '2026-12-31T00:00:00Z' },
        { device_id: 'dev-c' },
        { device_name: 'no id' },
      ],
    });
    expect(rows.map((r) => r.deviceId)).toEqual(['dev-b', 'dev-c']);
    expect(rows[1].deviceName).toBe('dev-c');
  });
});

describe('mergeSyncedDevices', () => {
  it('puts this device first and merges sources per device id', () => {
    const audits = parseAuditRows({
      audits: [
        { device_id: 'this-1', device_name: 'Google Pixel 5', updated_at: '2027-01-01T10:00:00Z', snapshot: { os: 'Android 14 (SDK 34)', counts: { installed_total: 120, user_apps: 40, participating: 80, excluded: 40 } } },
        { device_id: 'other-1', device_name: 'Pixel 7', updated_at: '2026-12-30T10:00:00Z', snapshot: { os: 'Android 17', counts: { installed_total: 90, user_apps: 30, participating: 60, excluded: 30 } } },
      ],
    });
    const guardian = parsePairedRows({ devices: [{ device_id: 'other-2', device_name: 'Kid phone', created_at: '2026-12-29T00:00:00Z' }] });
    const relay = parsePairedRows({ devices: [{ device_id: 'other-1', device_name: 'Pixel 7', created_at: '2026-12-28T00:00:00Z' }] });
    const merged = mergeSyncedDevices({
      thisDevice: { id: 'this-1', name: 'Google Pixel 5' },
      audits,
      guardian,
      relay,
    });
    expect(merged.map((d) => d.id)).toEqual(['this-1', 'other-1', 'other-2']);
    expect(merged[0].isThis).toBe(true);
    expect(merged[0].appsTotal).toBe(120);
    expect(merged[1].sources).toEqual(['audit', 'relay']);
    expect(merged[1].lastSeen).toBe('2026-12-30T10:00:00Z');
    expect(merged[2].sources).toEqual(['guardian']);
    expect(merged[2].lastSeen).toBe('2026-12-29T00:00:00Z');
  });

  it('works with no account data (this device only)', () => {
    const merged = mergeSyncedDevices({ thisDevice: { id: 'this-1', name: 'Phone' }, audits: [], guardian: [], relay: [] });
    expect(merged).toHaveLength(1);
    expect(merged[0].isThis).toBe(true);
    expect(merged[0].name).toBe('Phone');
  });
});
