/**
 * apps/android/terminal.ts — the Terminal screen's pure core (the web
 * /terminal twin: apps/web/src/scripts/terminal.ts). Parses the relay
 * device list, builds the picker rows, and maps the dialer's typed
 * outcomes / relay close codes to their honest i18n copy keys.
 *
 * PURE by design — NO react-native import (the telemetry.ts doctrine):
 * every branch is fixture-testable in jest.
 *
 * @format
 */

import type { DialError } from './relay-client';
import type { I18nKey } from './i18n';

export interface RelayDeviceRow {
  /** 64-hex lowercase device id (the wire device_id). */
  id: string;
  /** Display name; 'Rootz device' when the wire has none. */
  name: string;
}

export interface DeviceOption {
  id: string;
  label: string;
}

/** "1234 5678 9012 3456" — the api formatAccountNumber parity (digits
 *  grouped in 4s). */
export function formatAccountNumber(input: string): string {
  return input.replace(/[^0-9]/g, '').replace(/(.{4})(?=.)/g, '$1 ');
}

export function storedDigits(input: string): string {
  return input.replace(/[^0-9]/g, '');
}

/** "3f2a9c1e…" — the picker rows stay readable. */
export function shortId(id: string): string {
  return `${id.slice(0, 8)}…`;
}

/** Normalize the POST /v1/relay/devices/list rows: 64-hex ids only,
 *  lowercased, deduped, named 'Rootz device' when the wire is blank. */
export function parseRelayDevices(data: unknown): RelayDeviceRow[] {
  const raw = (data as { devices?: unknown } | null)?.devices;
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const out: RelayDeviceRow[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const row = item as { device_id?: unknown; device_name?: unknown };
    const id = String(row.device_id ?? '').toLowerCase();
    if (!/^[0-9a-f]{64}$/.test(id) || seen.has(id)) continue;
    seen.add(id);
    const name = typeof row.device_name === 'string' && row.device_name ? row.device_name : 'Rootz device';
    out.push({ id, name });
  }
  return out;
}

/** The picker rows (the web setDeviceOptions twin): `${name} — ${short}`
 *  labels; the preferred id (the last device used) wins when present,
 *  else the first row. Empty → one placeholder row (id ''). */
export function buildDeviceOptions(devices: RelayDeviceRow[], preferred?: string): DeviceOption[] {
  const options = devices.map((d) => ({ id: d.id, label: `${d.name} — ${shortId(d.id)}` }));
  if (!options.length) return [{ id: '', label: '' }];
  if (preferred && options.some((o) => o.id === preferred)) {
    return [options.find((o) => o.id === preferred)!, ...options.filter((o) => o.id !== preferred)];
  }
  return options;
}

/** The device-list failure status key (owner finding 2027-01-01, the
 *  Pixel 3 free account: POST /relay/devices/list answers 402
 *  plan_required — that is the Rootz-plan gate, never a transient
 *  "retry" line). */
export function listFailureKey(status: number): I18nKey {
  if (status === 404) return 'term_status_account_not_found';
  if (status === 402) return 'term_err_plan_required';
  if (status === 429) return 'term_status_rate_limited';
  return 'term_status_load_failed';
}

/** The honest ceremony-error copy (the dialer's typed outcomes — the
 *  device holder decides, the client never talks around them). */
export function dialErrorKey(error: DialError): I18nKey {
  switch (error) {
    case 'already_enrolled':
      return 'term_err_already_enrolled';
    case 'revoked':
      return 'term_err_revoked';
    case 'plan_required':
      return 'term_err_plan_required';
    case 'not_found':
      return 'term_err_not_found';
    case 'rate_limited':
      return 'term_err_rate_limited';
    case 'network':
      return 'term_err_network';
    case 'challenge_failed':
      return 'term_err_challenge_failed';
    case 'denied':
      return 'term_err_denied';
    case 'revoked_client':
      return 'term_err_revoked_client';
    case 'timeout':
      return 'term_err_timeout';
    case 'offline':
      return 'term_err_offline';
    case 'busy':
      return 'term_err_busy';
    case 'closed':
      return 'term_err_closed';
  }
}

/** The relay close-code table (the web close listener's `known` map). */
export function closeCodeKey(code: number): I18nKey {
  switch (code) {
    case 4401:
      return 'term_close_4401';
    case 4403:
      return 'term_close_4403';
    case 4404:
      return 'term_close_4404';
    case 4408:
      return 'term_close_4408';
    case 4409:
      return 'term_close_4409';
    case 4429:
      return 'term_close_4429';
    case 4000:
      return 'term_close_4000';
    case 1012:
      return 'term_close_1012';
    default:
      return 'term_close_generic';
  }
}
