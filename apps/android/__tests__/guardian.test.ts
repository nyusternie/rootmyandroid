/**
 * apps/android/__tests__/guardian.test.ts — the Guardian Angel console's
 * pure core (apps/android/guardian.ts): the device-list normalization,
 * the shared app inventory (audit_type guardian-apps) parse + filter +
 * paging, the consent rows, the media index rows, and the formatters.
 *
 * @format
 */

import {
  APPS_PER_PAGE,
  CONSENT_SCOPES,
  consentStateKey,
  formatBytes,
  formatDate,
  mediaKind,
  pageCount,
  parseConsents,
  parseGuardianApps,
  parseGuardianDevices,
  parseMediaRows,
  shortId,
  visibleApps,
  type InstalledApp,
} from '../guardian';

describe('parseGuardianDevices', () => {
  it('keeps valid rows in order, deduped, with nullable names', () => {
    const list = parseGuardianDevices({
      ok: true,
      devices: [
        { device_id: 'd1', device_name: 'Kid phone', created_at: '2026-12-01T00:00:00Z' },
        { device_id: 'd1', device_name: 'dupe' },
        { device_id: 'd2', device_name: '', created_at: '2026-12-02T00:00:00Z' },
        { device_id: '', device_name: 'empty id' },
      ],
    });
    expect(list).toEqual([
      { deviceId: 'd1', deviceName: 'Kid phone', createdAt: '2026-12-01T00:00:00Z' },
      { deviceId: 'd2', deviceName: null, createdAt: '2026-12-02T00:00:00Z' },
    ]);
  });

  it('non-conforming payloads yield an empty list', () => {
    expect(parseGuardianDevices(null)).toEqual([]);
    expect(parseGuardianDevices({ devices: 'nope' })).toEqual([]);
  });
});

describe('parseGuardianApps', () => {
  const audits = {
    ok: true,
    audits: [
      {
        device_id: 'd1',
        snapshot: {
          collected_at: '2026-12-20T10:00:00Z',
          apps: [
            { package: 'com.example.app', label: 'Example', version: '1.0', system: false },
            { package: 'android', label: 'Android System', version: '14', system: true },
          ],
        },
      },
      { device_id: 'd2', snapshot: { apps: [] } },
    ],
  };

  it('reads the matching device snapshot', () => {
    const parsed = parseGuardianApps(audits, 'd1');
    expect(parsed?.collectedAt).toBe('2026-12-20T10:00:00Z');
    expect(parsed?.apps).toEqual([
      { package: 'com.example.app', label: 'Example', version: '1.0', system: false },
      { package: 'android', label: 'Android System', version: '14', system: true },
    ]);
  });

  it('no matching row → null (never invented rows)', () => {
    expect(parseGuardianApps(audits, 'missing')).toBeNull();
    expect(parseGuardianApps(null, 'd1')).toBeNull();
  });
});

describe('visibleApps + paging', () => {
  const apps: InstalledApp[] = [
    { package: 'com.a', label: 'Alpha', version: '1', system: false },
    { package: 'com.b', label: 'Beta', version: '1', system: true },
    { package: 'com.c', label: 'Gamma', version: '1', system: false },
  ];

  it('hides system apps by default, shows them when toggled', () => {
    expect(visibleApps(apps, '', false).map((a) => a.package)).toEqual(['com.a', 'com.c']);
    expect(visibleApps(apps, '', true).map((a) => a.package)).toEqual(['com.a', 'com.b', 'com.c']);
  });

  it('filters by label or package, case-insensitively', () => {
    expect(visibleApps(apps, 'GAM', true).map((a) => a.package)).toEqual(['com.c']);
    expect(visibleApps(apps, 'com.b', true).map((a) => a.package)).toEqual(['com.b']);
    expect(visibleApps(apps, 'zzz', true)).toEqual([]);
  });

  it('page count is at least 1 and ceil(n / 20)', () => {
    expect(pageCount(0)).toBe(1);
    expect(pageCount(1)).toBe(1);
    expect(pageCount(APPS_PER_PAGE)).toBe(1);
    expect(pageCount(APPS_PER_PAGE + 1)).toBe(2);
  });
});

describe('parseConsents + consentStateKey', () => {
  it('parses consent rows', () => {
    const rows = parseConsents({
      ok: true,
      consents: [
        { scope: 'messages', granted_at: '2026-12-01T00:00:00Z', revoked_at: null },
        { scope: 'calls', granted_at: '2026-12-01T00:00:00Z', revoked_at: '2026-12-02T00:00:00Z' },
      ],
    });
    expect(rows).toHaveLength(2);
    expect(consentStateKey(rows[0])).toBe('guard_consent_state_granted');
    expect(consentStateKey(rows[1])).toBe('guard_consent_state_revoked');
    expect(consentStateKey(undefined)).toBe('guard_consent_state_unacked');
  });

  it('the four scopes mirror the api CONSENT_SCOPES', () => {
    expect(CONSENT_SCOPES).toEqual(['messages', 'calls', 'media', 'camera']);
  });
});

describe('parseMediaRows + formatters', () => {
  it('normalizes the index rows, dropping invalid ids', () => {
    const rows = parseMediaRows({
      ok: true,
      media: [
        {
          id: 7,
          slot: 'camera',
          content_type: 'image/jpeg',
          size_bytes: 2048,
          label: '  Photo  ',
          captured_at: '2026-12-01T00:00:00Z',
          created_at: '2026-12-01T00:00:00Z',
        },
        { id: 0, slot: 'media' },
        { id: 'x', slot: 'media' },
      ],
    });
    expect(rows).toEqual([
      {
        id: 7,
        slot: 'camera',
        contentType: 'image/jpeg',
        sizeBytes: 2048,
        label: 'Photo',
        capturedAt: '2026-12-01T00:00:00Z',
        createdAt: '2026-12-01T00:00:00Z',
      },
    ]);
  });

  it('mediaKind + formatBytes + formatDate + shortId', () => {
    expect(mediaKind('image/jpeg')).toBe('photo');
    expect(mediaKind('video/mp4')).toBe('video');
    expect(mediaKind('application/pdf')).toBe('file');
    expect(mediaKind(undefined)).toBe('file');
    expect(formatBytes(0)).toBe('—');
    expect(formatBytes(500)).toBe('500 B');
    expect(formatBytes(2048)).toBe('2 KB');
    expect(formatBytes(1024 * 1024 * 1.5)).toBe('1.5 MB');
    expect(formatDate(undefined)).toBe('—');
    expect(formatDate('not-a-date')).toBe('—');
    expect(shortId('3f2a9c1e-0000-0000-0000-000000000000')).toBe('3f2a9c1e…');
  });
});
