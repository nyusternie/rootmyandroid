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

/** One blocked package from `rootzd firewall list --json` (rootzd's
 * own state file — the live rule presence is verified per stack). */
export interface FirewallBlocked {
  package: string;
  uid: number;
  rules_v4: boolean;
  rules_v6: boolean;
}

/** The Root My Android package family — the self-lockout invariant.
 * BOTH the firewall and package control refuse it, at rootzd AND in this
 * UI (defense in depth): the family carries the app UI, the API lane,
 * backups, the heartbeat and the Rootz relay daemon. Mirrors
 * NEVER_BLOCK_PKGS / NEVER_DISABLE_PKGS in apps/rootzd (1:1 — keep in
 * sync across all mirrors). */
export const FAMILY_PACKAGES: string[] = [
  'com.rootmyandroid',
  'com.rootmyandroid.preview',
  'com.rootmyandroid.guardian_angel',
  'com.rootmyandroid.rootz',
];

/** The core system trio rootzd never disables (framework/SystemUI/
 * telephony). Mirrors NEVER_DISABLE_SYSTEM in apps/rootzd/src/pkg.rs. */
export const NEVER_DISABLE_SYSTEM: string[] = [
  'android',
  'com.android.systemui',
  'com.android.phone',
];

export function isFamily(pkg: string): boolean {
  return FAMILY_PACKAGES.includes(pkg);
}

/**
 * Parse `rootzd firewall list --json` stdout into the blocked list.
 * Same posture as parseRootzdAppsJson: any contract deviation → null
 * (the UI then says "unavailable", never invents rules); malformed
 * entries are skipped; zero valid entries is a real (empty) list — an
 * unblocked phone — not an error.
 */
export function parseRootzdFirewallList(text: string): FirewallBlocked[] | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
  const blocked = (parsed as { blocked?: unknown }).blocked;
  if (!Array.isArray(blocked)) return null;
  const out: FirewallBlocked[] = [];
  for (const e of blocked) {
    if (typeof e !== 'object' || e === null) continue;
    const b = e as { package?: unknown; uid?: unknown; rules_v4?: unknown; rules_v6?: unknown };
    if (
      typeof b.package === 'string' &&
      b.package.length > 0 &&
      typeof b.uid === 'number' &&
      Number.isFinite(b.uid) &&
      b.uid >= 0 &&
      typeof b.rules_v4 === 'boolean' &&
      typeof b.rules_v6 === 'boolean'
    ) {
      out.push({
        package: b.package,
        uid: b.uid,
        rules_v4: b.rules_v4,
        rules_v6: b.rules_v6,
      });
    }
  }
  return out;
}

/**
 * Can the holder disable this package from the local UI (root tier,
 * `rootzd pkg disable`)? NEVER for the family, the currently resolved
 * default launcher (the 2026-10-19 launcher incident rule), the core
 * system trio — and only for packages that are currently ENABLED
 * (an already-disabled package gets the Enable button instead).
 * `pm disable-user` is DANGEROUS in the CommandGuard: it runs only
 * through the dedicated rootzd operation, with the holder's tap.
 */
export function canDisable(a: AppEntry, launcherPkg: string | null): boolean {
  if (isFamily(a.package)) return false;
  if (NEVER_DISABLE_SYSTEM.includes(a.package)) return false;
  if (launcherPkg !== null && a.package === launcherPkg) return false;
  return a.enabled;
}

/**
 * Can the holder force-stop this package from the local UI (root tier,
 * `rootzd pkg stop` — `am force-stop`)? Same boundary set as canDisable
 * (family / core system trio / current launcher — force-stopping any of
 * those is a self-DoS or a visible brick), but WITHOUT the enabled
 * check: a disabled or already-stopped app can always be force-stopped
 * again — the op is idempotent and harmless on a non-running target.
 */
export function canForceStop(a: AppEntry, launcherPkg: string | null): boolean {
  if (isFamily(a.package)) return false;
  if (NEVER_DISABLE_SYSTEM.includes(a.package)) return false;
  if (launcherPkg !== null && a.package === launcherPkg) return false;
  return true;
}

/** Is this package blocked from the network (rootzd firewall state)? */
export function isBlocked(pkg: string, fw: FirewallBlocked[] | null): boolean {
  return fw !== null && fw.some((b) => b.package === pkg);
}

/** Live counters for the NON-ROOT VPN tier (VpnFirewallModule.stats()). */
export interface VpnStats {
  running: boolean;
  blocked_count: number;
  dropped_packets: number;
  dropped_bytes: number;
  error: string | null;
}

/**
 * Parse VpnFirewallModule.getBlocked() — the app-private persisted list
 * of VPN-blocked packages: '{"blocked": ["pkg", …]}'. Same posture as
 * the rootzd parsers: contract deviation → null (never invented);
 * non-string entries skipped; an empty array is a REAL answer (nothing
 * blocked — the VPN is stopped).
 */
export function parseVpnBlockedJson(text: string): string[] | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
  const blocked = (parsed as { blocked?: unknown }).blocked;
  if (!Array.isArray(blocked)) return null;
  const out: string[] = [];
  for (const e of blocked) {
    if (typeof e === 'string' && e.length > 0 && !out.includes(e)) out.push(e);
  }
  return out;
}

/** Parse VpnFirewallModule.stats() — null on any contract deviation. */
export function parseVpnStatsJson(text: string): VpnStats | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null) return null;
  const s = parsed as {
    running?: unknown;
    blocked_count?: unknown;
    dropped_packets?: unknown;
    dropped_bytes?: unknown;
    error?: unknown;
  };
  const num = (v: unknown): number | null =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null;
  if (typeof s.running !== 'boolean') return null;
  const packets = num(s.dropped_packets);
  const bytes = num(s.dropped_bytes);
  const count = num(s.blocked_count);
  if (packets === null || bytes === null || count === null) return null;
  return {
    running: s.running,
    blocked_count: count,
    dropped_packets: packets,
    dropped_bytes: bytes,
    error: typeof s.error === 'string' ? s.error : null,
  };
}

/** Is this package blocked in the NON-ROOT VPN tier? */
export function isBlockedVpn(pkg: string, list: string[] | null): boolean {
  return list !== null && list.includes(pkg);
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

/** Per-package reclaimable cache bytes (cache + code_cache) from
 * `rootzd cleanup list --json` — the Disk Cleanup analysis map. */
export type CleanupSizes = { [pkg: string]: number };

/** One package's clear result from `rootzd cleanup clear <p>` — exact
 * bytes actually deleted (freed) plus the per-directory breakdown.
 * `cache_bytes` / `code_cache_bytes` sum to `freed_bytes`. */
export interface CleanupResult {
  package: string;
  freed_bytes: number;
  cache_bytes: number;
  code_cache_bytes: number;
}

/**
 * Parse `rootzd cleanup list --json` stdout into the per-package cache
 * map. Same honest-null posture as parseRootzdAppsJson: contract
 * deviation → null; a successful live walk always has cache dirs (the
 * platform creates them at install), so zero surviving entries means
 * nothing was really measured, not "every cache on the phone is empty".
 */
export function parseRootzdCleanupListJson(text: string): CleanupSizes | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
  const caches = (parsed as { caches?: unknown }).caches;
  if (typeof caches !== 'object' || caches === null || Array.isArray(caches)) return null;
  const out: CleanupSizes = {};
  for (const [pkg, bytes] of Object.entries(caches)) {
    if (typeof bytes === 'number' && Number.isFinite(bytes) && bytes >= 0) {
      out[pkg] = bytes;
    }
  }
  return Object.keys(out).length > 0 ? out : null;
}

/** Parse `rootzd cleanup clear <p>` stdout; null on any deviation. */
export function parseRootzdCleanupResultJson(text: string): CleanupResult | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null) return null;
  const r = parsed as {
    package?: unknown;
    freed_bytes?: unknown;
    cache_bytes?: unknown;
    code_cache_bytes?: unknown;
  };
  if (typeof r.package !== 'string' || r.package.length === 0) return null;
  const num = (v: unknown): number | null =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : null;
  const freed = num(r.freed_bytes);
  const cache = num(r.cache_bytes);
  const codeCache = num(r.code_cache_bytes);
  if (freed === null || cache === null || codeCache === null) return null;
  if (cache + codeCache !== freed) return null; // the sum IS the freed total
  return {
    package: r.package,
    freed_bytes: freed,
    cache_bytes: cache,
    code_cache_bytes: codeCache,
  };
}

/** Total reclaimable cache across all apps (bytes). */
export function totalCacheBytes(list: CleanupSizes | null): number {
  if (!list) return 0;
  let total = 0;
  for (const bytes of Object.values(list)) {
    if (typeof bytes === 'number' && Number.isFinite(bytes) && bytes >= 0) total += bytes;
  }
  return total;
}

/** One leftover directory of an uninstalled app, from
 * `rootzd corpses --json` (CorpseFinder, owner order 2026-11-29).
 * `scope` is where the dir lives: data (private app data), de
 * (device-encrypted), app (APK staging), extdata/obb (external). */
export interface CorpseEntry {
  package: string;
  path: string;
  bytes: number;
  scope: string;
}

/**
 * Parse `rootzd corpses --json` stdout. Honest-null on any contract
 * deviation — but an EMPTY corpses array is a valid, meaningful
 * answer (a clean phone has no leftovers), so it parses to [] rather
 * than null. Unavailable = the module call itself failed (rootzd
 * missing / no root) — that surface belongs to the caller, not the
 * parser. Scope labels are validated against the known set; a row
 * with an unknown scope is dropped rather than guessed.
 */
export function parseRootzdCorpsesJson(text: string): CorpseEntry[] | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
  const corpses = (parsed as { corpses?: unknown }).corpses;
  if (!Array.isArray(corpses)) return null;
  const KNOWN_SCOPES = ['data', 'de', 'app', 'extdata', 'obb'];
  const out: CorpseEntry[] = [];
  for (const row of corpses) {
    if (typeof row !== 'object' || row === null) continue;
    const r = row as {
      package?: unknown;
      path?: unknown;
      bytes?: unknown;
      scope?: unknown;
    };
    if (typeof r.package !== 'string' || r.package.length === 0) continue;
    if (typeof r.path !== 'string' || r.path.length === 0) continue;
    if (typeof r.bytes !== 'number' || !Number.isFinite(r.bytes) || r.bytes < 0) continue;
    if (typeof r.scope !== 'string' || !KNOWN_SCOPES.includes(r.scope)) continue;
    out.push({ package: r.package, path: r.path, bytes: r.bytes, scope: r.scope });
  }
  return out;
}

/** Total bytes across all corpses (bytes). */
export function totalCorpseBytes(corpses: CorpseEntry[] | null): number {
  if (!corpses) return 0;
  let total = 0;
  for (const c of corpses) {
    if (typeof c.bytes === 'number' && Number.isFinite(c.bytes) && c.bytes >= 0) total += c.bytes;
  }
  return total;
}

/** The biggest cache hogs, joined with inventory labels, largest first.
 * Packages without an inventory entry keep the raw package name as the
 * label (never dropped — the bytes are real even if the row is gone). */
export function topCacheApps(
  list: CleanupSizes | null,
  apps: AppEntry[] | null,
  n: number,
): Array<{ package: string; label: string; bytes: number }> {
  if (!list) return [];
  const labelOf = (pkg: string): string => {
    const a = apps?.find((x) => x.package === pkg);
    return a ? a.label : pkg;
  };
  return Object.entries(list)
    .filter(([, bytes]) => typeof bytes === 'number' && Number.isFinite(bytes) && bytes >= 0)
    .map(([pkg, bytes]) => ({ package: pkg, label: labelOf(pkg), bytes }))
    .sort((x, y) =>
      y.bytes !== x.bytes ? y.bytes - x.bytes : x.label.toLowerCase() < y.label.toLowerCase() ? -1 : 1,
    )
    .slice(0, n);
}
