/**
 * apps/android/devices.ts — the DEVICES screen's pure core (owner order
 * 2027-01-01: "change DEVICE to DEVICES / this screen will now allow you
 * to select ANY device that is synced to your account").
 *
 * Merges every device synced to the account into one selectable list:
 *   • this device (AuditModule.getDeviceId / getDeviceName — the local,
 *     live row),
 *   • the audit-sync rows (POST /v1/device/audit/list — latest snapshot
 *     per device: os, counts),
 *   • the Guardian-paired devices (POST /v1/guardian/devices/list),
 *   • the Rootz relay devices (POST /v1/relay/devices/list).
 *
 * PURE by design — NO react-native import (the telemetry.ts doctrine):
 * every branch is fixture-testable in jest.
 *
 * @format
 */

export type SyncedDeviceSource = 'audit' | 'guardian' | 'relay';

export interface SyncedDevice {
  id: string;
  name: string;
  isThis: boolean;
  sources: SyncedDeviceSource[];
  lastSeen: string | null;
  os: string | null;
  appsTotal: number | null;
  appsUser: number | null;
  backupParticipating: number | null;
  backupExcluded: number | null;
}

export interface AuditDeviceRow {
  deviceId: string;
  deviceName: string;
  updatedAt: string | null;
  os: string | null;
  appsTotal: number | null;
  appsUser: number | null;
  backupParticipating: number | null;
  backupExcluded: number | null;
}

export interface PairedDeviceRow {
  deviceId: string;
  deviceName: string;
  createdAt: string | null;
}

function numOrNull(v: unknown): number | null {
  return typeof v === 'number' && Number.isFinite(v) ? v : null;
}

function strOrNull(v: unknown): string | null {
  return typeof v === 'string' && v !== '' ? v : null;
}

/** Parse POST /v1/device/audit/list — one row per (device, audit_type);
 *  the latest row per device_id wins (updated_at desc, then input order).
 *  Non-conforming rows are skipped (never invented). */
export function parseAuditRows(data: unknown): AuditDeviceRow[] {
  const raw = (data as { audits?: unknown } | null)?.audits;
  if (!Array.isArray(raw)) return [];
  const byId = new Map<string, AuditDeviceRow>();
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const row = item as {
      device_id?: unknown;
      device_name?: unknown;
      updated_at?: unknown;
      collected_at?: unknown;
      snapshot?: unknown;
    };
    const id = String(row.device_id ?? '').trim();
    if (!id) continue;
    const snapshot =
      row.snapshot && typeof row.snapshot === 'object'
        ? (row.snapshot as { os?: unknown; counts?: unknown })
        : null;
    const counts =
      snapshot && snapshot.counts && typeof snapshot.counts === 'object'
        ? (snapshot.counts as Record<string, unknown>)
        : null;
    const next: AuditDeviceRow = {
      deviceId: id,
      deviceName: strOrNull(row.device_name) ?? id.slice(0, 8),
      updatedAt: strOrNull(row.updated_at) ?? strOrNull(row.collected_at),
      os: strOrNull(snapshot?.os),
      appsTotal: counts ? numOrNull(counts.installed_total) : null,
      appsUser: counts ? numOrNull(counts.user_apps) : null,
      backupParticipating: counts ? numOrNull(counts.participating) : null,
      backupExcluded: counts ? numOrNull(counts.excluded) : null,
    };
    const prev = byId.get(id);
    if (!prev || String(next.updatedAt ?? '').localeCompare(String(prev.updatedAt ?? '')) > 0) {
      byId.set(id, next);
    }
  }
  return [...byId.values()];
}

/** Parse POST /v1/guardian/devices/list and POST /v1/relay/devices/list
 *  (same row shape: device_id, device_name, created_at). */
export function parsePairedRows(data: unknown): PairedDeviceRow[] {
  const raw = (data as { devices?: unknown } | null)?.devices;
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: PairedDeviceRow[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const row = item as { device_id?: unknown; device_name?: unknown; created_at?: unknown };
    const id = String(row.device_id ?? '').trim();
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push({
      deviceId: id,
      deviceName: strOrNull(row.device_name) ?? id.slice(0, 8),
      createdAt: strOrNull(row.created_at),
    });
  }
  return out;
}

/** Merge every source into the selectable device list. This device is
 *  always first; the rest sort newest-seen first (rows without a date
 *  keep their source order after the dated ones). */
export function mergeSyncedDevices(input: {
  thisDevice: { id: string; name: string } | null;
  audits: AuditDeviceRow[];
  guardian: PairedDeviceRow[];
  relay: PairedDeviceRow[];
}): SyncedDevice[] {
  const byId = new Map<string, SyncedDevice>();
  const upsert = (id: string, patch: (d: SyncedDevice) => void, base: Partial<SyncedDevice>) => {
    let cur = byId.get(id);
    if (!cur) {
      cur = {
        id,
        name: base.name ?? id.slice(0, 8),
        isThis: false,
        sources: [],
        lastSeen: null,
        os: null,
        appsTotal: null,
        appsUser: null,
        backupParticipating: null,
        backupExcluded: null,
      };
      byId.set(id, cur);
    }
    patch(cur);
  };

  if (input.thisDevice && input.thisDevice.id) {
    const thisId = input.thisDevice.id;
    upsert(
      thisId,
      (d) => {
        d.isThis = true;
        if (input.thisDevice!.name) d.name = input.thisDevice!.name;
      },
      { name: input.thisDevice.name },
    );
  }
  for (const a of input.audits) {
    upsert(
      a.deviceId,
      (d) => {
        if (!d.sources.includes('audit')) d.sources.push('audit');
        if (!d.isThis || !d.name) d.name = a.deviceName || d.name;
        if (a.updatedAt && (!d.lastSeen || a.updatedAt > d.lastSeen)) d.lastSeen = a.updatedAt;
        if (a.os) d.os = a.os;
        if (a.appsTotal != null) d.appsTotal = a.appsTotal;
        if (a.appsUser != null) d.appsUser = a.appsUser;
        if (a.backupParticipating != null) d.backupParticipating = a.backupParticipating;
        if (a.backupExcluded != null) d.backupExcluded = a.backupExcluded;
      },
      { name: a.deviceName },
    );
  }
  for (const [source, rows] of [
    ['guardian', input.guardian],
    ['relay', input.relay],
  ] as const) {
    for (const r of rows) {
      upsert(
        r.deviceId,
        (d) => {
          if (!d.sources.includes(source)) d.sources.push(source);
          if (!d.isThis && !d.name) d.name = r.deviceName;
          if (r.createdAt && (!d.lastSeen || r.createdAt > d.lastSeen)) d.lastSeen = r.createdAt;
        },
        { name: r.deviceName },
      );
    }
  }

  const all = [...byId.values()];
  const thisRow = all.filter((d) => d.isThis);
  const rest = all
    .filter((d) => !d.isThis)
    .sort((a, b) => {
      if (a.lastSeen && b.lastSeen) return b.lastSeen.localeCompare(a.lastSeen);
      if (a.lastSeen) return -1;
      if (b.lastSeen) return 1;
      return 0;
    });
  return [...thisRow, ...rest];
}
