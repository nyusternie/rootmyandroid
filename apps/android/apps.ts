// apps/android/apps.ts — pure App Manager logic: wire types from
// AppsModule.kt + parsing/join/search/summary helpers for the rootzd
// size lane. No React, no NativeModules: every function is
// fixture-testable in jest (CI has no physical device).
//
// Confirming fixture: __tests__/fixtures/apps/rootzd-apps-redfin-2026-11-28.json
// — the `rootzd apps --json` contract shape with byte values mirrored
// from the du walk captured on redfin the same day
// (apps/rootzd/tests/fixtures/du-user0-redfin-20261128.txt; du reports
// KiB, rootzd emits bytes — fixture values are KiB × 1024).

/** One installed package, as emitted by AppsModule.listApps (Kotlin). */
export interface AppEntry {
  package: string;
  label: string;
  own_app: boolean;
  system_app: boolean;
  updated_system_app: boolean;
  enabled: boolean;
  version_name: string;
  version_code: number;
  first_install_ms: number;
  last_update_ms: number;
  apk_size_bytes: number;
  installer: string;
}

/** Per-package data sizes from `rootzd apps --json` (bytes). */
export type RootzdSizes = { [pkg: string]: number };

/** One package's detail sizes from `rootzd apps --pkg <p> --json`
 * (bytes; null = directory absent — a normal state for cache dirs). */
export interface RootzdDetail {
  package: string;
  data_bytes: number | null;
  cache_bytes: number | null;
  code_cache_bytes: number | null;
}

/** Declared-permission detail from AppsModule.getAppDetail (Kotlin). */
export interface AppDetail {
  package: string;
  version_name: string;
  version_code: number;
  target_sdk: number;
  declared_permissions: string[];
}

/**
 * Parse `rootzd apps --json` stdout into the sizes map. Any deviation
 * from the contract (non-JSON, non-object, missing "sizes", non-numeric
 * or negative entries) → null; the UI treats null as "sizes unavailable"
 * and never invents numbers.
 */
export function parseRootzdAppsJson(text: string): RootzdSizes | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
  const sizes = (parsed as { sizes?: unknown }).sizes;
  if (typeof sizes !== 'object' || sizes === null || Array.isArray(sizes)) return null;
  const out: RootzdSizes = {};
  for (const [pkg, bytes] of Object.entries(sizes)) {
    if (typeof bytes === 'number' && Number.isFinite(bytes) && bytes >= 0) {
      out[pkg] = bytes;
    }
  }
  // Zero surviving entries = nothing was really measured (a live rootzd
  // walk always has data dirs) — report unavailable, not "root OK".
  return Object.keys(out).length > 0 ? out : null;
}

/** Parse `rootzd apps --pkg <p> --json` stdout; null on any deviation. */
export function parseRootzdDetailJson(text: string): RootzdDetail | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null) return null;
  const d = parsed as { package?: unknown; data_bytes?: unknown; cache_bytes?: unknown; code_cache_bytes?: unknown };
  if (typeof d.package !== 'string') return null;
  const num = (v: unknown): number | null =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null;
  return {
    package: d.package,
    data_bytes: num(d.data_bytes),
    cache_bytes: num(d.cache_bytes),
    code_cache_bytes: num(d.code_cache_bytes),
  };
}

/**
 * Can the holder uninstall this package from the local UI? The SYSTEM
 * uninstall intent dialog is the confirmation (owner ruling 2026-11-28)
 * — this app never runs `pm uninstall` itself (DESTRUCTIVE in the
 * CommandGuard; and on updated system apps the system dialog performs
 * the "uninstall updates" revert, which it explains itself). Own app
 * and pure system apps are never offered.
 */
export function canUninstall(a: AppEntry): boolean {
  if (a.own_app) return false;
  return !a.system_app || a.updated_system_app;
}

/** Case-insensitive search over label and package name; empty/blank
 * query returns the list unchanged. */
export function filterApps(apps: AppEntry[], query: string): AppEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return apps;
  return apps.filter(
    (a) => a.label.toLowerCase().includes(q) || a.package.toLowerCase().includes(q),
  );
}

/** Label-ordered copy (package name as the tiebreak) — stable and
 * deterministic for the render. */
export function sortAppsByLabel(apps: AppEntry[]): AppEntry[] {
  return [...apps].sort((a, b) => {
    const la = a.label.toLowerCase();
    const lb = b.label.toLowerCase();
    if (la !== lb) return la < lb ? -1 : 1;
    return a.package < b.package ? -1 : a.package > b.package ? 1 : 0;
  });
}

export interface AppSummary {
  total: number;
  user: number;
  system: number;
  updatedSystem: number;
}

/** Inventory counts for the summary chips. */
export function summarizeApps(apps: AppEntry[]): AppSummary {
  let user = 0;
  let system = 0;
  let updatedSystem = 0;
  for (const a of apps) {
    if (a.updated_system_app) {
      updatedSystem++;
      system++;
    } else if (a.system_app) {
      system++;
    } else {
      user++;
    }
  }
  return { total: apps.length, user, system, updatedSystem };
}

/** Data-dir size for one app from the rootzd map; null = not measured
 * (no root, or the package has no data dir on this profile). */
export function dataBytesOf(a: AppEntry, sizes: RootzdSizes | null): number | null {
  if (!sizes) return null;
  const v = sizes[a.package];
  return typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null;
}
