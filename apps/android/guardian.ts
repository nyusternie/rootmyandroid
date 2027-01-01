/**
 * apps/android/guardian.ts — the Guardian Angel console screen's pure
 * core (the web /guardian twin: apps/web/src/scripts/guardian.ts).
 * Parses the guardian device list, the shared app inventory
 * (audit_type guardian-apps), the monitoring-consent responses and the
 * media/camera-roll index rows; formats sizes/dates/kinds; and carries
 * the /v1/guardian/* wire calls (the same bodies as apps/web/src/lib/api.js).
 *
 * PURE by design — NO react-native import (the telemetry.ts doctrine):
 * every branch is fixture-testable in jest.
 *
 * Wire contracts (rootmyandroid-api/src/index.js:578-1210, route table
 * 3904-3910):
 *   • POST /v1/guardian/devices/list { account_number } →
 *       { ok, devices: [{ device_id, device_name, created_at }] }
 *   • POST /v1/guardian/consent { account_number, device_id, scope,
 *       action } → { ok, consents: [{ scope, granted_at, revoked_at }] }
 *       — the rail has NO read-only route; state renders from action
 *       responses.
 *   • POST /v1/guardian/media/list { account_number, device_id } →
 *       { ok, media: [...] } — PRO-gated SERVER-side: a Lite account
 *       answers 402 plan_required and the client renders the locked
 *       upgrade state from that answer — never a client-side tier guess.
 *   • POST /v1/guardian/media/fetch { account_number, id } → raw bytes
 *       (deliberately NOT the JSON request helper).
 *   • POST /v1/device/audit/list { account_number, audit_type } →
 *       { ok, audits: [{ device_id, snapshot }] } (audit_type
 *       'guardian-apps' = the app list the Guardian Angel app shares).
 *
 * @format
 */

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

export function listGuardianDevices(accountNumber: string): Promise<ApiResult> {
  return request('/guardian/devices/list', {
    method: 'POST',
    body: { account_number: accountNumber },
  });
}

export function guardianConsent(
  accountNumber: string,
  deviceId: string,
  scope: string,
  action: 'grant' | 'revoke',
): Promise<ApiResult> {
  return request('/guardian/consent', {
    method: 'POST',
    body: { account_number: accountNumber, device_id: deviceId, scope, action },
  });
}

export function listGuardianMedia(accountNumber: string, deviceId: string): Promise<ApiResult> {
  return request('/guardian/media/list', {
    method: 'POST',
    body: { account_number: accountNumber, device_id: deviceId },
  });
}

/** Raw-bytes fetch (the response body is the image/video blob with the
 *  row's content-type) — the caller reads res.blob() and owns the view. */
export async function fetchGuardianMedia(accountNumber: string, id: number): Promise<Response> {
  return fetch(`${API_BASE}/guardian/media/fetch`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ account_number: accountNumber, id }),
  });
}

export function listDeviceAudits(accountNumber: string, auditType?: string): Promise<ApiResult> {
  return request('/device/audit/list', {
    method: 'POST',
    body: { account_number: accountNumber, audit_type: auditType },
  });
}

// ---- Types (the web guardian.ts twins) -----------------------------------

export interface GuardianDevice {
  deviceId: string;
  deviceName: string | null;
  createdAt: string;
}

export interface InstalledApp {
  package: string;
  label: string;
  version: string;
  system: boolean;
}

/** The installed-app snapshot the app uploads (audit_type guardian-apps). */
export interface AppsSnapshot {
  count?: number;
  collectedAt?: string;
  apps?: InstalledApp[];
}

/** One media/camera-roll index row (POST /v1/guardian/media/list). The
 *  slot names the collector: 'media' (shared media) or 'camera' (the
 *  camera roll). */
export interface MediaRow {
  id: number;
  slot: string;
  contentType: string;
  sizeBytes: number;
  label: string | null;
  capturedAt: string | null;
  createdAt: string | null;
}

/** One consent row from a grant/revoke response. */
export interface ConsentRow {
  scope: string;
  grantedAt: string | null;
  revokedAt: string | null;
}

/** The four r.26 monitoring scopes — mirrors the api's CONSENT_SCOPES
 *  (src/lib/guardian.js); a drift here sends invalid_scope 400s. */
export const CONSENT_SCOPES = ['messages', 'calls', 'media', 'camera'];

/** Rows per page in the Installed-apps panel (owner order 2026-11-26). */
export const APPS_PER_PAGE = 20;

// ---- Pure parsers + formatters --------------------------------------------

/** Normalize the guardian device list: non-empty ids, deduped, in wire
 *  order. */
export function parseGuardianDevices(data: unknown): GuardianDevice[] {
  const raw = (data as { devices?: unknown } | null)?.devices;
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: GuardianDevice[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const row = item as { device_id?: unknown; device_name?: unknown; created_at?: unknown };
    const id = String(row.device_id ?? '');
    if (!id || seen.has(id)) continue;
    seen.add(id);
    out.push({
      deviceId: id,
      deviceName: typeof row.device_name === 'string' && row.device_name ? row.device_name : null,
      createdAt: typeof row.created_at === 'string' ? row.created_at : '',
    });
  }
  return out;
}

/** The selected device's app inventory from POST /v1/device/audit/list
 *  (audit_type guardian-apps): the row whose device_id matches, its
 *  snapshot.apps normalized. null when no matching row exists. */
export function parseGuardianApps(
  data: unknown,
  deviceId: string,
): { apps: InstalledApp[]; collectedAt: string } | null {
  const audits = (data as { audits?: unknown } | null)?.audits;
  if (!Array.isArray(audits)) return null;
  const row = audits.find(
    (a) => a && typeof a === 'object' && (a as { device_id?: unknown }).device_id === deviceId,
  ) as { snapshot?: unknown } | undefined;
  if (!row) return null;
  const snapshot = (row.snapshot ?? {}) as { apps?: unknown; collected_at?: unknown };
  const rawApps = Array.isArray(snapshot.apps) ? snapshot.apps : [];
  const apps: InstalledApp[] = [];
  for (const item of rawApps) {
    if (!item || typeof item !== 'object') continue;
    const a = item as { package?: unknown; label?: unknown; version?: unknown; system?: unknown };
    apps.push({
      package: typeof a.package === 'string' ? a.package : '',
      label: typeof a.label === 'string' ? a.label : '',
      version: typeof a.version === 'string' ? a.version : '',
      system: a.system === true,
    });
  }
  return {
    apps,
    collectedAt: typeof snapshot.collected_at === 'string' ? snapshot.collected_at : '',
  };
}

/** The apps the panel is showing right now: the "Show all apps" toggle
 *  first (system packages are ~95% of a stock list and drown the view),
 *  then the text filter. Paging happens in the screen. */
export function visibleApps(apps: InstalledApp[], needle: string, showSystem: boolean): InstalledApp[] {
  const n = needle.trim().toLowerCase();
  return apps.filter((app) => {
    if (!showSystem && app.system) return false;
    if (!n) return true;
    return app.label.toLowerCase().includes(n) || app.package.toLowerCase().includes(n);
  });
}

export function pageCount(matchedCount: number): number {
  return Math.max(1, Math.ceil(matchedCount / APPS_PER_PAGE));
}

/** "1.2 MB" / "340 KB" — the camera-roll rows read as photos, not as
 *  numbers, but the size is the one honest signal a thumbnail-less list
 *  can give about what the blob holds. */
export function formatBytes(bytes: number | undefined): string {
  const n = Number(bytes ?? 0);
  if (!n) return '—';
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

/** "image/jpeg" → "photo" · "video/mp4" → "video" (row affordances stay
 *  human words; the raw type rides beside them for the technical reader). */
export function mediaKind(contentType: string | undefined): 'photo' | 'video' | 'file' {
  if (contentType?.startsWith('image/')) return 'photo';
  if (contentType?.startsWith('video/')) return 'video';
  return 'file';
}

/** ISO timestamp → the device-locale date (the page never shows a raw ISO
 *  string). */
export function formatDate(iso: string | undefined): string {
  if (!iso) return '—';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString();
}

/** Normalize the media index rows: positive integer ids only. */
export function parseMediaRows(data: unknown): MediaRow[] {
  const raw = (data as { media?: unknown } | null)?.media;
  if (!Array.isArray(raw)) return [];
  const out: MediaRow[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const r = item as {
      id?: unknown;
      slot?: unknown;
      content_type?: unknown;
      size_bytes?: unknown;
      label?: unknown;
      captured_at?: unknown;
      created_at?: unknown;
    };
    const id = Number(r.id ?? 0);
    if (!Number.isInteger(id) || id <= 0) continue;
    out.push({
      id,
      slot: typeof r.slot === 'string' ? r.slot : '',
      contentType: typeof r.content_type === 'string' ? r.content_type : '',
      sizeBytes: typeof r.size_bytes === 'number' ? r.size_bytes : 0,
      label: typeof r.label === 'string' && r.label.trim() ? r.label.trim() : null,
      capturedAt: typeof r.captured_at === 'string' ? r.captured_at : null,
      createdAt: typeof r.created_at === 'string' ? r.created_at : null,
    });
  }
  return out;
}

/** The consent rows from a grant/revoke response's `consents` list. */
export function parseConsents(data: unknown): ConsentRow[] {
  const raw = (data as { consents?: unknown } | null)?.consents;
  if (!Array.isArray(raw)) return [];
  const out: ConsentRow[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const c = item as { scope?: unknown; granted_at?: unknown; revoked_at?: unknown };
    if (typeof c.scope !== 'string') continue;
    out.push({
      scope: c.scope,
      grantedAt: typeof c.granted_at === 'string' ? c.granted_at : null,
      revokedAt: typeof c.revoked_at === 'string' ? c.revoked_at : null,
    });
  }
  return out;
}

/** A scope's state line from the consents list: a scope with granted_at
 *  and no revoked_at is live; revoked_at set means refused; absent from
 *  the list means the phone never acked it. */
export function consentStateKey(
  row: ConsentRow | undefined,
): 'guard_consent_state_granted' | 'guard_consent_state_revoked' | 'guard_consent_state_unacked' {
  if (row?.revokedAt) return 'guard_consent_state_revoked';
  if (row?.grantedAt) return 'guard_consent_state_granted';
  return 'guard_consent_state_unacked';
}

/** "3f2a9c1e-…" → "3f2a9c1e…" (UUIDs are long; the picker stays readable). */
export function shortId(id: string): string {
  return `${id.slice(0, 8)}…`;
}
