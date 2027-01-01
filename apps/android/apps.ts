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

/** Per-network rule scope (owner-approved v1 design 2026-12-09,
 * docs/HANDOFF-2026-12-09-per-network-firewall-design.md — Wi-Fi /
 * Cellular / All; SSID profiles are v2). `any` is the default and the
 * pre-2026-12-09 behavior — old state files carry no network field. */
export type FirewallScope = 'any' | 'wifi' | 'cell';

/** The three scopes in UI order (All networks / Wi-Fi / Cellular). */
export const FIREWALL_SCOPES: FirewallScope[] = ['any', 'wifi', 'cell'];

/** Scope validation — anything else is a contract deviation, never
 * interpolated into a su command. */
export function isFirewallScope(s: string): s is FirewallScope {
  return s === 'any' || s === 'wifi' || s === 'cell';
}

/** One blocked package from `rootzd firewall list --json` (rootzd's
 * own state file — the live rule presence is verified per stack). */
export interface FirewallBlocked {
  package: string;
  uid: number;
  network: FirewallScope;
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
    const b = e as {
      package?: unknown;
      uid?: unknown;
      network?: unknown;
      rules_v4?: unknown;
      rules_v6?: unknown;
    };
    // network: rootzd v26.12.9+ always emits it; old daemons omit the
    // field → 'any' (the only scope that existed). Unknown labels are
    // skipped, same posture as every other field.
    const network: FirewallScope | null =
      b.network === undefined
        ? 'any'
        : isFirewallScope(String(b.network))
          ? (b.network as FirewallScope)
          : null;
    if (
      network !== null &&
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
        network,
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

/** Is this package blocked ON THIS SCOPE (rootzd keeps one entry per
 * package, one scope each — a wifi-scoped block does not show as a
 * cellular block and vice versa)? */
export function isBlockedOnScope(
  pkg: string,
  fw: FirewallBlocked[] | null,
  scope: FirewallScope,
): boolean {
  return fw !== null && fw.some((b) => b.package === pkg && b.network === scope);
}

/** The effective per-scope list for the ACTIVE network — root tier
 * mirror of the VPN tier's BlockedTrafficVpnService.effectiveBlocked
 * (1:1, keep in sync): entries whose scope is `any` (every network)
 * plus entries scoped to the network that is currently active.
 * `active` is the ConnectivityManager verdict: 'wifi' | 'cell' | 'none'
 * (ethernet/other networks count as 'none' — only `any` rules apply). */
export function effectiveBlocked(
  fw: FirewallBlocked[] | null,
  active: 'wifi' | 'cell' | 'none',
): FirewallBlocked[] {
  if (fw === null) return [];
  return fw.filter(
    (b) => b.network === 'any' || (active !== 'none' && b.network === active),
  );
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
 * Per-network VPN blocklists (the whole picture the module returns):
 * the three scope lists (any/wifi/cell), the EFFECTIVE set for the
 * active network (what is blocked right now — mirrors the service's
 * own computation), and the active-network verdict itself.
 */
export interface VpnState {
  any: string[];
  wifi: string[];
  cell: string[];
  effective: string[];
  active_network: 'wifi' | 'cell' | 'none';
}

/**
 * Parse VpnFirewallModule.getBlocked() — the app-private persisted
 * per-scope blocklists:
 * '{"any": […], "wifi": […], "cell": […], "effective": […],
 *   "active_network": "wifi|cell|none"}'.
 * Same posture as the rootzd parsers: contract deviation → null (never
 * invented); non-string entries skipped; empty arrays are REAL answers
 * (nothing blocked on that scope — the lists are independent).
 * `active_network` is validated ('none' covers ethernet/other
 * transports — only any-scope rules apply there).
 */
export function parseVpnStateJson(text: string): VpnState | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
  const o = parsed as Record<string, unknown>;
  const readList = (v: unknown): string[] | null => {
    if (!Array.isArray(v)) return null;
    const out: string[] = [];
    for (const e of v) {
      if (typeof e === 'string' && e.length > 0 && !out.includes(e)) out.push(e);
    }
    return out;
  };
  const anyList = readList(o.any);
  const wifiList = readList(o.wifi);
  const cellList = readList(o.cell);
  const effective = readList(o.effective);
  if (anyList === null || wifiList === null || cellList === null || effective === null) {
    return null;
  }
  const active = o.active_network;
  if (active !== 'wifi' && active !== 'cell' && active !== 'none') return null;
  return {
    any: anyList,
    wifi: wifiList,
    cell: cellList,
    effective,
    active_network: active,
  };
}

/**
 * The VPN tier's effective-set computation as a PURE function (mirrors
 * BlockedTrafficVpnService.effectiveBlocked 1:1 — keep in sync; the
 * service computes in Kotlin, this is the jest-tested contract):
 * any ∪ (the active network's list). Family already filtered at every
 * write path, so no re-filter here (same posture as the service).
 */
export function vpnEffectiveFor(
  any: string[],
  wifi: string[],
  cell: string[],
  active: 'wifi' | 'cell' | 'none',
): string[] {
  const out = [...any];
  const scoped = active === 'wifi' ? wifi : active === 'cell' ? cell : [];
  for (const p of scoped) {
    if (!out.includes(p)) out.push(p);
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

// ---- File Explorer (rootzd fs contracts + pure preview helpers) ----
// Owner order 2026-11-29, reference github.com/d4rken-org/butler (ideas
// only — GPL code never copied). READ-ONLY v1: list + capped text
// preview; the SAF lane (non-root) emits the SAME schema with null
// mode/owner/group, so one parser serves both lanes.

/** One listed filesystem entry (rootzd `fs list`; SAF emits the same
 * shape with null mode/owner/group — DocumentsContract does not expose
 * them, and we never invent values). */
export interface FsEntry {
  name: string;
  path: string;
  dir: boolean;
  symlink: boolean;
  size: number;
  mtime_ms: number | null;
  mode: string | null;
  owner: string | null;
  group: string | null;
  symlink_target: string | null;
}

/**
 * Parse `rootzd fs list --json` (and the SAF lane's identical schema).
 * Honest-null on contract deviation; malformed ROWS are dropped, never
 * guessed (same posture as the corpses parser — an empty entries array
 * is a valid empty directory).
 */
export function parseFsListJson(text: string): { path: string; entries: FsEntry[] } | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null;
  const obj = parsed as { path?: unknown; entries?: unknown; error?: unknown };
  if (typeof obj.path !== 'string' || obj.path.length === 0) return null;
  if (!Array.isArray(obj.entries)) return null;
  const out: FsEntry[] = [];
  for (const row of obj.entries) {
    if (typeof row !== 'object' || row === null) continue;
    const r = row as {
      name?: unknown;
      path?: unknown;
      dir?: unknown;
      symlink?: unknown;
      size?: unknown;
      mtime_ms?: unknown;
      mode?: unknown;
      owner?: unknown;
      group?: unknown;
      symlink_target?: unknown;
    };
    if (typeof r.name !== 'string' || r.name.length === 0) continue;
    if (typeof r.path !== 'string' || r.path.length === 0) continue;
    if (typeof r.dir !== 'boolean') continue;
    if (typeof r.size !== 'number' || !Number.isFinite(r.size) || r.size < 0) continue;
    const symlink = typeof r.symlink === 'boolean' ? r.symlink : false;
    const mtime = typeof r.mtime_ms === 'number' && Number.isFinite(r.mtime_ms) ? r.mtime_ms : null;
    const mode = typeof r.mode === 'string' ? r.mode : null;
    const owner = typeof r.owner === 'string' ? r.owner : null;
    const group = typeof r.group === 'string' ? r.group : null;
    const target = typeof r.symlink_target === 'string' ? r.symlink_target : null;
    out.push({
      name: r.name,
      path: r.path,
      dir: r.dir,
      symlink,
      size: r.size,
      mtime_ms: mtime,
      mode,
      owner,
      group,
      symlink_target: target,
    });
  }
  return { path: obj.path, entries: out };
}

/** One capped read (`fs read`): the first bytes of a file, base64. */
export interface FsRead {
  path: string;
  size: number;
  truncated: boolean;
  data_b64: string;
}

/** Parse `rootzd fs read --json` (and the SAF lane's identical schema). */
export function parseFsReadJson(text: string): FsRead | null {
  let parsed: unknown;
  try {
    parsed = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof parsed !== 'object' || parsed === null) return null;
  const r = parsed as { path?: unknown; size?: unknown; truncated?: unknown; data_b64?: unknown };
  if (typeof r.path !== 'string' || r.path.length === 0) return null;
  if (typeof r.size !== 'number' || !Number.isFinite(r.size) || r.size < 0) return null;
  if (typeof r.truncated !== 'boolean') return null;
  if (typeof r.data_b64 !== 'string') return null;
  return { path: r.path, size: r.size, truncated: r.truncated, data_b64: r.data_b64 };
}

/**
 * Strict standard-alphabet base64 decode (pure — Hermes has no
 * guaranteed atob/TextDecoder, so nothing about the runtime is guessed:
 * both helpers are fixture-tested here). Padding required, whitespace
 * rejected (our emitters are machine-generated). null on any deviation.
 */
export function decodeBase64(text: string): Uint8Array | null {
  if (text.length % 4 !== 0) return null;
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const lookup = new Map<string, number>();
  for (let i = 0; i < alphabet.length; i++) lookup.set(alphabet[i], i);
  const out: number[] = [];
  let buffer = 0;
  let bits = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (c === '=') {
      // Only legal as trailing padding: at the end, 1 or 2 chars.
      const remaining = text.length - i;
      if (remaining > 2) return null;
      break;
    }
    const v = lookup.get(c);
    if (v === undefined) return null;
    buffer = (buffer << 6) | v;
    bits += 6;
    if (bits >= 8) {
      bits -= 8;
      out.push((buffer >> bits) & 0xff);
    }
  }
  return new Uint8Array(out);
}

/**
 * UTF-8 decode with U+FFFD replacement (pure). Invalid sequences become
 * the replacement character — the preview never pretends binary data is
 * text; the caller checks looksBinary first.
 */
export function utf8Decode(bytes: Uint8Array): string {
  let out = '';
  let i = 0;
  const append = (cp: number) => {
    if (cp <= 0xffff) {
      out += String.fromCharCode(cp);
    } else {
      // surrogate pair
      const v = cp - 0x10000;
      out += String.fromCharCode(0xd800 + (v >> 10), 0xdc00 + (v & 0x3ff));
    }
  };
  while (i < bytes.length) {
    const b = bytes[i];
    if (b < 0x80) {
      out += String.fromCharCode(b);
      i++;
      continue;
    }
    let len = 0;
    let cp = 0;
    if (b >= 0xc2 && b <= 0xdf) {
      len = 1;
      cp = b & 0x1f;
    } else if (b >= 0xe0 && b <= 0xef) {
      len = 2;
      cp = b & 0x0f;
    } else if (b >= 0xf0 && b <= 0xf4) {
      len = 3;
      cp = b & 0x07;
    } else {
      out += '\uFFFD';
      i++;
      continue;
    }
    // Truncated sequence at end-of-input: ONE replacement character for
    // the whole maximal subpart (WHATWG UTF-8), consuming the rest.
    if (i + len > bytes.length - 1) {
      out += '\uFFFD';
      i = bytes.length;
      continue;
    }
    let ok = true;
    for (let j = 1; j <= len; j++) {
      const nb = bytes[i + j];
      if (nb === undefined || (nb & 0xc0) !== 0x80) {
        ok = false;
        break;
      }
      cp = (cp << 6) | (nb & 0x3f);
    }
    if (!ok) {
      out += '\uFFFD';
      i++;
      continue;
    }
    append(cp);
    i += len + 1;
  }
  return out;
}

/** Binary sniff for previews: a NUL byte in the first 512 bytes means
 * "not text" (deterministic; the preview states it, never guesses). */
export function looksBinary(bytes: Uint8Array): boolean {
  const n = Math.min(512, bytes.length);
  for (let i = 0; i < n; i++) {
    if (bytes[i] === 0) return true;
  }
  return false;
}

/* ── Component-level package control (components manager) ──────────────
 * Owner rulings 2026-12-04: component toggles ride the relay lane via
 * the guard (pm enable = CAUTION, pm disable = DANGEROUS — already in
 * all three guard mirrors), and the critical-package warning list for
 * v1 is the LAUNCHER + SYSTEMUI. Measured on redfin (Android 14,
 * 2026-12-04): component enabled-state is signature|privileged — the
 * SHELL tier gets a hard SecurityException, only ROOT (uid 0) can
 * toggle, so the toggle rides rootzd's dedicated component ops; the
 * shell denial signature is kept for the non-root UI copy. Family and
 * the framework/telephony core stay refused outright (the 2026-10-19
 * launcher-incident class); SystemUI moves from the app-level
 * NEVER_DISABLE_SYSTEM refusal to the component-level WARN list per
 * the ruling (its pieces can destabilize the UI — the warning names
 * the consequence). */

/** Packages whose COMPONENTS are never toggleable (defense in depth —
 * rootzd's component ops refuse the same set). SystemUI is NOT here:
 * the owner's warning list rules it toggleable-with-warning. */
export const COMPONENT_NEVER_DISABLE: string[] = [
  ...FAMILY_PACKAGES,
  'android',
  'com.android.phone',
];

/** COMPONENT_ENABLED_STATE_* from PackageManager, as the app reads them
 * via getComponentEnabledSetting. Title Case display labels. */
export const COMPONENT_STATE_LABELS: Record<number, string> = {
  0: 'Default',
  1: 'Enabled',
  2: 'Disabled',
  3: 'Disabled (User)',
  4: 'Disabled Until Used',
};

export function compStateLabel(state: number): string {
  return COMPONENT_STATE_LABELS[state] ?? 'Unknown';
}

/** The critical warning list (owner ruling 2026-12-04): the current
 * default launcher + SystemUI components toggle with an explicit
 * consequence warning, never silently. */
export function isCriticalComponentPkg(pkg: string, launcherPkg: string | null): boolean {
  return pkg === 'com.android.systemui' || (launcherPkg != null && pkg === launcherPkg);
}

/** Decision for a component toggle: 'refused' (family / framework /
 * telephony), 'warn' (launcher / SystemUI — the consequence copy names
 * what breaks), or 'ok'. rootzd's component ops enforce 'refused' on
 * the daemon side too (1:1 with this table — keep the mirrors in
 * sync). */
export function compActionFor(pkg: string, launcherPkg: string | null): {
  status: 'refused' | 'warn' | 'ok';
  reason: string;
} {
  if (isFamily(pkg)) {
    return {
      status: 'refused',
      reason: 'The Root My Android app family is never toggleable — these pieces carry the app UI, the relay and the heartbeat.',
    };
  }
  if (pkg === 'android') {
    return { status: 'refused', reason: 'Framework components are never toggleable — disabling them can make the phone unbootable.' };
  }
  if (pkg === 'com.android.phone') {
    return { status: 'refused', reason: 'Telephony components are never toggleable — disabling them can break calls and texting.' };
  }
  if (pkg === 'com.android.systemui') {
    return {
      status: 'warn',
      reason: 'SystemUI components run the status bar, notifications and the lock screen — the phone can become hard to use until re-enabled.',
    };
  }
  if (launcherPkg != null && pkg === launcherPkg) {
    return {
      status: 'warn',
      reason: 'The current launcher — its components draw your home screen. Disabling the wrong one leaves you without a home screen until it is re-enabled.',
    };
  }
  return { status: 'ok', reason: '' };
}

/** Component short name: `com.pkg/.Receiver` for in-package classes
 * (the pm shorthand, measured resolving on redfin), the full class
 * name otherwise. */
export function compShort(pkg: string, fullName: string): string {
  if (fullName.startsWith(`${pkg}.`)) return `.${fullName.slice(pkg.length + 1)}`;
  return fullName;
}

/** The toggle command rootzd runs (measured 2026-12-04, uid 0):
 * `pm disable com.pkg/.Receiver` → `Component {pkg/full} new state:
 * disabled`. The guard classifies these verbs for the relay lane
 * (pm enable = CAUTION, pm disable = DANGEROUS). */
export function disableCompCmd(pkg: string, fullName: string): string {
  return `pm disable ${pkg}/${compShort(pkg, fullName)}`;
}

export function enableCompCmd(pkg: string, fullName: string): string {
  return `pm enable ${pkg}/${compShort(pkg, fullName)}`;
}

/** Parse the pm receipt: `Component {com.pkg/com.pkg.Receiver} new
 * state: disabled|enabled` → { ok, state }; anything else → null
 * (never guess — the UI shows the raw line). */
export function parseCompReceipt(out: string): { state: 'disabled' | 'enabled' } | null {
  const m = /Component \{[^}]+\} new state: (disabled|enabled)/.exec(out);
  return m ? { state: m[1] as 'disabled' | 'enabled' } : null;
}

/** The measured non-root failure: Android 14 refuses component state
 * changes from the shell tier outright. */
export const SHELL_COMPONENT_DENIAL =
  'SecurityException: Shell cannot change component state';

export function isShellComponentDenial(out: string): boolean {
  return out.includes(SHELL_COMPONENT_DENIAL);
}

// ---- Tracker scanner (Exodus Privacy mirror; the matching rule is
// VERIFIED against the matcher source — docs/HANDOFF-2026-12-10-tracker-
// scanner-design.md §1: exodus-core static_analysis.py compiles
// code_signature as a REGEX and runs an unanchored search over each
// DEFINED class name in slash form; signatures of length <= 3 are
// skipped by their own guard; network_signature is never used in static
// detection). The production matcher is Kotlin (TrackersScannerModule.kt
// — it owns the parsed dex class sets); this TS twin is the executable
// spec it mirrors 1:1, pinned by jest fixtures. ----

/** One tracker entry from `GET /v1/trackers` (the api lane's mirror of
 * the Exodus DB — the bulk payload, so `description`/`documentation`
 * are detail-endpoint-only fields). */
export interface TrackerEntry {
  id: number;
  name: string;
  categories: string[];
  /** The match rule as a REGEX (dot-form prefixes, pipe alternations —
   * the live DB contains only `.` and `|` metacharacters, measured
   * 2026-12-10). */
  code_signature: string;
  network_signature: string;
  website: string;
  creation_date: string;
}

/** The `/v1/trackers` envelope (docs/HANDOFF-2026-12-10-trackers-api-
 * reply.md — version is the sha256 of the exact source payload bytes). */
export interface TrackerDb {
  version: string;
  count: number;
  source: string;
  license: string;
  attribution_url: string;
  trackers: TrackerEntry[];
}

/** One detected tracker (the scan result per app). */
export interface TrackerHit {
  id: number;
  name: string;
}

/** Parse the mirror's bulk payload. Contract deviations → null, invalid
 * entries skipped, never invented (the established parser posture). */
export function parseTrackersJson(text: string): TrackerDb | null {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof raw !== 'object' || raw === null) return null;
  const b = raw as Record<string, unknown>;
  if (
    b.ok !== true ||
    typeof b.version !== 'string' ||
    b.version.length === 0 ||
    typeof b.count !== 'number' ||
    !Array.isArray(b.trackers)
  ) {
    return null;
  }
  const trackers: TrackerEntry[] = [];
  for (const e of b.trackers) {
    if (typeof e !== 'object' || e === null) continue;
    const t = e as Record<string, unknown>;
    const id = Number(t.id);
    if (!Number.isInteger(id) || id <= 0) continue;
    if (typeof t.name !== 'string' || t.name.length === 0) continue;
    const categories = Array.isArray(t.categories)
      ? t.categories.filter((c): c is string => typeof c === 'string')
      : [];
    if (
      typeof t.code_signature !== 'string' ||
      typeof t.network_signature !== 'string' ||
      typeof t.website !== 'string' ||
      typeof t.creation_date !== 'string'
    ) {
      continue;
    }
    trackers.push({
      id,
      name: t.name,
      categories,
      code_signature: t.code_signature,
      network_signature: t.network_signature,
      website: t.website,
      creation_date: t.creation_date,
    });
  }
  if (trackers.length === 0) return null;
  return {
    version: b.version,
    count: b.count,
    source: typeof b.source === 'string' ? b.source : '',
    license: typeof b.license === 'string' ? b.license : '',
    attribution_url: typeof b.attribution_url === 'string' ? b.attribution_url : '',
    trackers,
  };
}

/** The match rule, 1:1 with exodus-core's detect_trackers_in_list
 * (static_analysis.py): for every tracker whose code_signature is
 * longer than 3 chars, compile it as a REGEX and run an unanchored
 * search over every class name — first match wins. Class names arrive
 * in SLASH form (`com/databerries/Foo` — the dexdump output form);
 * the DB's dot-form signatures match because the regex dot eats the
 * separator. Compile failures skip that tracker (never crash the
 * scan); this is the executable spec the Kotlin matcher mirrors. */
export function matchTrackers(
  classes: Iterable<string>,
  trackers: TrackerEntry[],
): TrackerHit[] {
  const hits: TrackerHit[] = [];
  const classList = typeof classes === 'string' ? [] : Array.from(classes);
  for (const t of trackers) {
    if (t.code_signature.length <= 3) continue; // their own guard
    let re: RegExp;
    try {
      re = new RegExp(t.code_signature);
    } catch {
      continue; // invalid regex → skip, never throw
    }
    for (const clazz of classList) {
      if (re.test(clazz)) {
        hits.push({ id: t.id, name: t.name });
        break; // first match per tracker, like their return-on-first
      }
    }
  }
  return hits;
}

/** One scanned app from the native TrackersScannerModule (Kotlin builds
 * it; this parser validates the round trip — the established
 * native-string-contract posture). */
export interface TrackerScanApp {
  package: string;
  label: string;
  own_app: boolean;
  error: boolean;
  hits: TrackerHit[];
}

/** The scanTrackers result contract. */
export interface TrackerScan {
  scanned: number;
  results: TrackerScanApp[];
  errors: string[];
}

/** Parse the native module's scan result. Deviations → null; invalid
 * entries skipped, never invented. */
export function parseTrackerScanResult(text: string | null | undefined): TrackerScan | null {
  if (typeof text !== 'string' || text.length === 0) return null;
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return null;
  }
  if (typeof raw !== 'object' || raw === null) return null;
  const b = raw as Record<string, unknown>;
  if (b.ok !== true || typeof b.scanned !== 'number' || !Array.isArray(b.results)) return null;
  const results: TrackerScanApp[] = [];
  const errors: string[] = [];
  const rawErrors = Array.isArray(b.errors) ? b.errors : [];
  for (const pkg of rawErrors) {
    if (typeof pkg === 'string' && pkg.length > 0) errors.push(pkg);
  }
  for (const e of b.results) {
    if (typeof e !== 'object' || e === null) continue;
    const r = e as Record<string, unknown>;
    if (typeof r.package !== 'string' || r.package.length === 0) continue;
    if (typeof r.label !== 'string' || r.label.length === 0) continue;
    if (typeof r.own_app !== 'boolean') continue;
    if (!Array.isArray(r.hits)) continue;
    const hits: TrackerHit[] = [];
    for (const h of r.hits) {
      if (typeof h !== 'object' || h === null) continue;
      const hh = h as Record<string, unknown>;
      if (typeof hh.id !== 'number' || !Number.isInteger(hh.id) || hh.id <= 0) continue;
      if (typeof hh.name !== 'string' || hh.name.length === 0) continue;
      hits.push({ id: hh.id, name: hh.name });
    }
    results.push({
      package: r.package,
      label: r.label,
      own_app: r.own_app,
      error: r.error === true,
      hits,
    });
  }
  if (results.length === 0 && b.scanned !== 0) return null;
  return { scanned: b.scanned, results, errors };
}

// Account state from GET /v1/accounts/<number> (wire contract verified
// against rootmyandroid-api handleGetAccount: { ok, account_number,
// credit_days, guru_balance: String(<integer µGURU>), created_at }; the
// formatted account_number carries spaces — digits only here).
// referralCode joined 2026-12-20 (owner order: wire the referral code
// into the ShareSheet share text) — same strict shape as
// parseReferralFields; null when absent/malformed, never invented.
export interface AccountState {
  accountNumber: string;
  creditDays: number;
  guardianLiteDays: number;
  guardianProDays: number;
  rootzLiteDays: number;
  rootzProDays: number;
  guruBalanceMicro: string;
  referralCode: string | null;
}

export function parseAccountState(body: unknown): AccountState | null {
  if (typeof body !== 'object' || body === null) return null;
  const b = body as Record<string, unknown>;
  if (b.ok !== true) return null;
  const num =
    typeof b.account_number === 'string' ? b.account_number.replace(/\s+/g, '') : '';
  if (!/^\d{16}$/.test(num)) return null;
  const days =
    typeof b.credit_days === 'number' ? b.credit_days : Number(b.credit_days);
  if (!Number.isFinite(days) || days < 0) return null;
  // Per-plan day counters (r.41 catalog: four independent columns; the
  // legacy credit_days aggregate reads 0 on single-plan accounts — the
  // same dead-field trap the web fixed 2026-12-20). Lenient parse:
  // absent/malformed → 0, never a fake number.
  const planDaysOf = (v: unknown): number => {
    const n = typeof v === 'number' ? v : Number(v);
    return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0;
  };
  const micro = typeof b.guru_balance === 'string' ? b.guru_balance.trim() : '';
  if (!/^\d+$/.test(micro)) return null;
  const refCode = typeof b.referral_code === 'string' ? b.referral_code.trim() : '';
  const referralCode = /^[0-9A-Z]{6}$/.test(refCode) ? refCode : null;
  return {
    accountNumber: num,
    creditDays: days,
    guardianLiteDays: planDaysOf(b.credit_days_guardian_lite),
    guardianProDays: planDaysOf(b.credit_days_guardian_pro),
    rootzLiteDays: planDaysOf(b.credit_days_rootz_lite),
    rootzProDays: planDaysOf(b.credit_days_rootz_pro),
    guruBalanceMicro: micro,
    referralCode,
  };
}

/** Per-plan day lines for the Account screen (owner-confirmed web
 * rendering 2026-12-20: one line per active plan, "Rootz PRO — 365
 * days"). Active plans only, catalog order; [] when no plan is active —
 * the UI renders its honest empty state, never a fake. */
/** The plan-catalog ids the account already covers (owner order
 *  2027-01-01: "THERE SHOULD BE NO UPGRADE BUTTON ENABLED FOR PLANS THAT
 *  I ALREADY HAVE COVERED"). 'current' = the tier is active; 'covered' =
 *  the tier is included by an active higher tier ("Everything in LITE is
 *  included in PRO"). Empty when no plan is active. */
export type PlanCoverage = Record<string, 'current' | 'covered'>;

export function planCoverageOf(
  st: Pick<
    AccountState,
    'guardianLiteDays' | 'guardianProDays' | 'rootzLiteDays' | 'rootzProDays'
  >,
): PlanCoverage {
  const out: PlanCoverage = {};
  if (st.rootzProDays > 0) out['rootz-pro'] = 'current';
  if (st.rootzLiteDays > 0) out['rootz-lite'] = 'current';
  else if (st.rootzProDays > 0) out['rootz-lite'] = 'covered';
  if (st.guardianProDays > 0) out['guardian-pro'] = 'current';
  if (st.guardianLiteDays > 0) out['guardian-lite'] = 'current';
  else if (st.guardianProDays > 0) out['guardian-lite'] = 'covered';
  return out;
}

export function formatPlanDays(
  st: Pick<
    AccountState,
    'guardianLiteDays' | 'guardianProDays' | 'rootzLiteDays' | 'rootzProDays'
  >,
): { label: string; value: string }[] {
  const lines: { label: string; value: string }[] = [];
  if (st.guardianLiteDays > 0)
    lines.push({ label: 'Guardian Angel LITE', value: `${st.guardianLiteDays} days` });
  if (st.guardianProDays > 0)
    lines.push({ label: 'Guardian Angel PRO', value: `${st.guardianProDays} days` });
  if (st.rootzLiteDays > 0)
    lines.push({ label: 'Rootz LITE', value: `${st.rootzLiteDays} days` });
  if (st.rootzProDays > 0)
    lines.push({ label: 'Rootz PRO', value: `${st.rootzProDays} days` });
  return lines;
}

// Integer µGURU string → 6-decimal GURU display string, pure string math
// — never Number(): the µGURU integer is the ledger's own unit (AGENTS.md
// 2026-11-26 rulings) and reseller-scale balances exceed float precision.
// '12400000' → '12.400000'; '0' → '0.000000'; anything non-numeric → '0.000000'.
export function formatGuruBalance(micro: string): string {
  const digits = /^\d+$/.test(micro.trim()) ? micro.trim() : '0';
  const padded = digits.padStart(7, '0');
  return `${padded.slice(0, -6)}.${padded.slice(-6)}`;
}

/** The USD mirror of a GURU display string — the fixed 1 GURU = $1 peg
 * (owner ruling 2026-11-26) makes 1 µGURU exactly 1 µUSD, so the digits
 * are identical and the USD figure is EXACT, not approximate:
 * '1.336501' → '$1.336501'. Non-conforming input → '$0.000000' (never a
 * fake number). Pure — the app never talks to the API for arithmetic. */
export function formatGuruUsd(guru: string): string {
  const t = guru.trim();
  return /^\d+\.\d{6}$/.test(t) ? `$${t}` : '$0.000000';
}

/** The header GURU chip's display state — pure, jest-pinned (owner
 * order 2026-12-27: the dead-dash chip dies). balance = the formatted
 * 6-decimal string; hasAccount = an account number is stored on this
 * phone. Loaded → the 6-decimal split; no account → 'setup' (the chip
 * renders the dictionary's setup label — the tap opens the account
 * modal where create/enter lives); account present but balance not
 * resolved → 'pending' (the honest ellipsis — the AppState-foreground
 * refetch heals a failed one-shot fetch; NEVER a fake number). */
export type BillingChipState =
  | { kind: 'balance'; main: string; sup: string }
  | { kind: 'setup' }
  | { kind: 'pending' };

export function billingChipState(
  balance: string | null,
  hasAccount: boolean,
): BillingChipState {
  if (balance !== null) {
    return { kind: 'balance', main: balance.slice(0, -4), sup: balance.slice(-4) };
  }
  return hasAccount ? { kind: 'pending' } : { kind: 'setup' };
}

/** r.38/r.79 referral wire fields on the account response: referral_code
 * (null while REFERRAL_SALT is unset — fail-closed: no code, no card) and
 * referral_earned (µGURU string, formatted with the 6-decimal GURU
 * convention). Returns null when no usable code exists — never invents one. */
export function parseReferralFields(
  body: unknown,
): { code: string; earned: string } | null {
  if (typeof body !== 'object' || body === null) return null;
  const b = body as Record<string, unknown>;
  if (b.ok !== true) return null;
  const code = typeof b.referral_code === 'string' ? b.referral_code.trim() : '';
  if (code === '' || !/^[0-9A-Z]{6}$/.test(code)) return null;
  const earnedRaw = typeof b.referral_earned === 'string' ? b.referral_earned.trim() : '0';
  const earned = /^\d+$/.test(earnedRaw) ? formatGuruBalance(earnedRaw) : '0.000000';
  return { code, earned };
}

/** The per-friend referral history wire (GET /v1/referrals/{n} — the web
 * /rewards page's own route, api handoff 2026-12-22): masked referee rows
 * ONLY (the account number is the credential — the API never sends a
 * full number), the r.79 milestone slate per friend. The web's exact
 * null semantics: at=null → NOT reached; at set + credited null →
 * REACHED but uncredited ("credit pending"); credited set → the amount.
 * Non-conforming shapes → null (the screen shows the honest pending
 * line, never invented rows); malformed rows are skipped. Pure —
 * jest-pinned. */
export interface ReferralMilestone {
  key: string;
  at: string | null;
  creditedMicro: string | null;
}

export interface ReferralHistoryRow {
  maskedAccount: string;
  boundAt: string;
  milestones: ReferralMilestone[];
}

export function parseReferralHistory(body: unknown): ReferralHistoryRow[] | null {
  if (typeof body !== 'object' || body === null) return null;
  const b = body as Record<string, unknown>;
  if (b.ok !== true) return null;
  if (!Array.isArray(b.referrals)) return null;
  const out: ReferralHistoryRow[] = [];
  for (const raw of b.referrals) {
    if (typeof raw !== 'object' || raw === null) continue;
    const r = raw as Record<string, unknown>;
    const maskedAccount = typeof r.masked_account === 'string' ? r.masked_account : '—';
    const boundAt = typeof r.bound_at === 'string' ? r.bound_at.slice(0, 10) : '—';
    const milestones: ReferralMilestone[] = [];
    if (Array.isArray(r.milestones)) {
      for (const m of r.milestones) {
        if (typeof m !== 'object' || m === null) continue;
        const mm = m as Record<string, unknown>;
        const key = typeof mm.key === 'string' ? mm.key : '';
        if (key === '') continue;
        const at = typeof mm.at === 'string' && mm.at !== '' ? mm.at.slice(0, 10) : null;
        const creditedMicro =
          typeof mm.credited_micro_guru === 'string' && mm.credited_micro_guru !== ''
            ? mm.credited_micro_guru
            : null;
        milestones.push({ key, at, creditedMicro });
      }
    }
    out.push({ maskedAccount, boundAt, milestones });
  }
  return out;
}

/** ShareSheet share text (owner order 2026-12-20: wire the referral
 * codes into the sharing bottom sheet). With a validated code the single
 * URL becomes the sharer's /r/<code> deep link — every organic share
 * attributes the account; with no code (no account yet — the sheet
 * fires after a free scan, offline, salt unset) the message is the
 * 2026-12-17 flavor-neutral original, byte-identical. The X-mention
 * (owner-provided 2026-12-17) stays in both shapes. A malformed code
 * degrades to the bare-URL message — never a broken link, never an
 * invented code. Pure — jest-pinned. */
export function shareSheetMessage(code: string | null | undefined): string {
  const base = 'I scanned my Android with Root My Android — free, right in the browser, no root needed.';
  const url = typeof code === 'string' && /^[0-9A-Z]{6}$/.test(code) ? `https://rootmyandroid.com/r/${code}` : 'https://rootmyandroid.com';
  return `${base} ${url} @RootMyAndroid_`;
}

// ---------------------------------------------------------------------------
// The relay-lane account panel (owner order 2026-12-20): the Device-hub
// surface that makes the rootzd marriage VISIBLE and drivable — the silent
// stale-account incident class (HANDOFF-2026-12-20-api-relay-account-
// switch.md §1) dies here. Pure spec — jest-pinned.
// ---------------------------------------------------------------------------

/** Masked account display: first three groups dotted, last 4 visible —
 *  enough for the owner to disambiguate, never a full number on screen. */
export function maskAccountTail(digits: string): string {
  return /^\d{16}$/.test(digits) ? `•••• •••• •••• ${digits.slice(12)}` : '';
}

/** The secure-sync client ceremony (owner orders 2026-12-22): the
 * `rootzd clients list` summary — pending asks + approved (known)
 * clients + the prompt policy. First line is
 * `OK <n> known, prompt <new clients|every connect>`; rows are
 * `known <8hex> — <name> (<type>) since <unix>` and
 * `pending <8hex> — <name> (<type>) <n>s left`. Anything else on the
 * first line = the daemon answered honestly with a non-OK result — ok:false,
 * the screen shows the honest state, never a guessed list. Pure — jest-pinned. */
export interface RootzdClientRow {
  id: string;
  name: string;
  type: string;
}
export interface RootzdKnownClient extends RootzdClientRow {
  since: number;
}
export interface RootzdPendingClient extends RootzdClientRow {
  leftSec: number;
}
export interface RootzdClientsSummary {
  ok: boolean;
  everyPrompt: boolean;
  known: RootzdKnownClient[];
  pending: RootzdPendingClient[];
  raw?: string;
}

export function parseRootzdClients(raw: string): RootzdClientsSummary {
  const lines = raw.split('\n').map((l) => l.trim()).filter((l) => l !== '');
  const head = lines[0] ?? '';
  const headMatch = /^OK (\d+) known, prompt (new clients|every connect)$/.exec(head);
  if (!headMatch) {
    return { ok: false, everyPrompt: false, known: [], pending: [], raw: raw.trim() };
  }
  const everyPrompt = headMatch[2] === 'every connect';
  const known: RootzdKnownClient[] = [];
  const pending: RootzdPendingClient[] = [];
  for (const line of lines.slice(1)) {
    let m = /^known ([0-9a-f]{8}) — (.+) \((.+)\) since (\d+)$/.exec(line);
    if (m) {
      known.push({ id: m[1], name: m[2], type: m[3], since: Number(m[4]) });
      continue;
    }
    m = /^pending ([0-9a-f]{8}) — (.+) \((.+)\) (\d+)s left$/.exec(line);
    if (m) {
      pending.push({ id: m[1], name: m[2], type: m[3], leftSec: Number(m[4]) });
    }
    // Non-matching lines (the waiting-header, future fields) are ignored —
    // forward-compatible by design.
  }
  return { ok: true, everyPrompt, known, pending };
}

/** The rootzd marriage off `su -c "cat paired; cat device_id"` (the
 * 0600 marker + the 644 id — both in the state dir). Missing files
 *  yield null (cat errors go to stderr); garbage never invents a
 *  marriage. */
export interface RootzdMarriage {
  account: string | null;
  deviceId: string | null;
}

export function parseRootzdMarriage(raw: string): RootzdMarriage {
  const account = raw
    .split('\n')
    .map((l) => l.trim())
    .find((l) => /^\d{16}$/.test(l)) ?? null;
  const deviceId =
    raw
      .split('\n')
      .map((l) => l.trim())
      .find((l) => /^[0-9a-f]{64}$/.test(l)) ?? null;
  return { account, deviceId };
}

/** The `rootzd account <digits>` CLI outcome (account.rs): stdout starts
 *  with `OK ` (switch committed, daemon restarting) or `ERR ` (nothing
 *  changed on the device — the honest reason follows). Anything else is
 *  surfaced verbatim — never guessed. */
export function parseRootzdSwitchOutcome(raw: string): { ok: boolean; message: string } {
  const text = raw.trim();
  if (text.startsWith('OK ')) return { ok: true, message: text.slice(3) };
  if (text.startsWith('ERR ')) return { ok: false, message: text.slice(4) };
  return { ok: false, message: text || 'no answer from rootzd' };
}

/** r.78: hours until a LITE ephemeral backup dies (per-backup creation+72h
 * clock), rounded UP; null for permanent rows (expires_at null/absent) and
 * unparseable stamps. 0 = expired but not yet pruned. Pure — jest-pinned. */
export function backupExpiryHoursLeft(
  expiresAt: string | null | undefined,
  now: number = Date.now(),
): number | null {
  if (typeof expiresAt !== 'string' || expiresAt === '') return null;
  const t = Date.parse(expiresAt);
  if (!Number.isFinite(t)) return null;
  const hours = Math.ceil((t - now) / 3_600_000);
  return hours > 0 ? hours : 0;
}

/** ==== In-app update check (owner order 2026-12-20 late, consent-first:
 * a bottom sheet the user acts on — never a silent self-update; F-Droid's
 * Inclusion Policy, verified live 2026-12-20, names exactly this opt-in
 * consent form as the compliant pattern for update downloads). Pure logic
 * here; the download/install lane is the RootzInstaller flow pointed at
 * ourselves (UpdateModule.kt). Fail-closed: anything unparsable → null,
 * no prompt. */

/** Tag → versionCode via our date-based convention (rule 10):
 * 'v26.12.21' → 20261221, 'v26.1.5' → 20260105. Null on anything that is
 * not a vYY.M.D tag — never prompt off an unparsable release name. */
export function remoteVersionCodeFromTag(tag: string): number | null {
  const m = /^v(\d{2})\.(\d{1,2})\.(\d{1,2})$/.exec(tag);
  if (!m) return null;
  const code = Number(`20${m[1]}${m[2].padStart(2, '0')}${m[3].padStart(2, '0')}`);
  return Number.isSafeInteger(code) ? code : null;
}

/** The "What's new" section of a release body (the cut-time notes
 * format), stripped of markdown headers/bold/code spans; null when the
 * body carries no such section (older releases → version line only). */
export function releaseNotesText(body: string): string | null {
  const i = body.indexOf("## What's new");
  if (i < 0) return null;
  const section = body.slice(i).replace(/^#[^\n]*\n+/, '');
  const cleaned = section
    .replace(/^#{1,6}\s*/gm, '')
    .replace(/\*\*/g, '')
    .replace(/`/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
  return cleaned.length > 0 ? cleaned : null;
}

/** The GitHub releases/latest payload → the pieces the sheet needs, with
 * the FLAVOR-MATCHED APK asset picked (convergence note: this is data
 * matching, not a feature gate — both flavors get the identical update
 * feature; each downloads its own binary). Null on any shape drift. */
export function parseLatestRelease(
  json: unknown,
  flavor: 'fdroid' | 'appstore',
): {
  tag: string;
  versionCode: number;
  notes: string | null;
  apkUrl: string;
  apkBytes: number;
} | null {
  if (typeof json !== 'object' || json === null) return null;
  const rel = json as Record<string, unknown>;
  if (typeof rel.tag_name !== 'string') return null;
  const versionCode = remoteVersionCodeFromTag(rel.tag_name);
  if (versionCode === null) return null;
  const assetName = flavor === 'fdroid' ? 'app-fdroid-release.apk' : 'app-appstore-release.apk';
  const assets = Array.isArray(rel.assets) ? rel.assets : [];
  const asset = assets.find(
    (a): a is { name: string; browser_download_url: string; size: unknown } =>
      typeof a === 'object' &&
      a !== null &&
      (a as { name?: unknown }).name === assetName &&
      typeof (a as { browser_download_url?: unknown }).browser_download_url === 'string',
  );
  if (!asset) return null;
  return {
    tag: rel.tag_name,
    versionCode,
    notes: typeof rel.body === 'string' ? releaseNotesText(rel.body) : null,
    apkUrl: asset.browser_download_url,
    apkBytes: typeof asset.size === 'number' ? asset.size : 0,
  };
}

/** Prompt only when the remote build is strictly newer AND not the one
 * the user explicitly skipped ("Skip this version" — the owner's spec:
 * dismissal snoozes, skip is permanent for that version). */
export function shouldPromptUpdate(
  remote: number | null,
  local: number,
  skipped: number | null,
): boolean {
  return remote !== null && remote > local && remote !== skipped;
}

/** Play-installed builds never prompt (owner-approved design; Play
 * policy requires the store to own updates) — detected by INSTALL
 * SOURCE, not flavor: the same APK behaves per its installation
 * channel, which honors the convergence law. */
export function installerIsPlay(source: string | null): boolean {
  return source === 'com.android.vending';
}

// ---------------------------------------------------------------------------
// The GURU History (owner orders 2026-12-28: the header GURU chip opens a
// detailed usage/billing history screen (retitled 'GURU History' same day) — the platform's FIRST ledger
// surface). Wire: POST /v1/guru {account_number} → { ok, guru_balance
// (µGURU string), recent: up to 20 rows } (rootmyandroid-api
// src/lib/guru.js getGuruBalance — the api caps the ledger at 20 rows; the
// screen states that honestly). Ledger row kinds written in production
// today (schema.js guru_ledger + every INSERT site): 'purchase' (crypto
// top-up), 'agent_turn' (service = 'sage' | 'elder', reference = the AI
// request id), 'referral' (service = 'referral:<milestone>'), 'redeem'
// (voucher). The reference column is NEVER displayed — it carries payment
// ids and OTHER accounts' numbers, and the account number IS the
// credential (the /rewards masked-row law). Pure — jest-pinned.
// ---------------------------------------------------------------------------

/** One parsed ledger row — amounts stay integer µGURU strings (the ledger
 *  convention; display formatters insert the point, never Number()). */
export interface GuruLedgerRow {
  deltaMicro: string; // signed: negative = a charge, positive = a credit
  balanceAfterMicro: string;
  kind: 'purchase' | 'agent_turn' | 'redeem' | 'referral' | 'unknown';
  agent: 'sage' | 'elder' | null; // the turn's service slug, turns only
  createdAtIso: string;
}

export interface GuruStatement {
  balanceMicro: string;
  rows: GuruLedgerRow[];
}

/** Parse the /v1/guru statement wire. Non-conforming shapes → null (the
 *  screen shows its honest error, never a guessed statement); malformed
 *  ROWS are skipped individually (a bad row never poisons the rest —
 *  the same discipline as the thread registry). */
export function parseGuruStatement(body: unknown): GuruStatement | null {
  if (typeof body !== 'object' || body === null) return null;
  const b = body as Record<string, unknown>;
  if (b.ok !== true) return null;
  const balanceRaw = typeof b.guru_balance === 'string' ? b.guru_balance.trim() : '';
  if (!/^-?\d+$/.test(balanceRaw)) return null;
  const rows: GuruLedgerRow[] = [];
  if (Array.isArray(b.recent)) {
    for (const raw of b.recent) {
      if (typeof raw !== 'object' || raw === null) continue;
      const r = raw as Record<string, unknown>;
      const delta = typeof r.delta === 'string' ? r.delta.trim() : '';
      const after = typeof r.balance_after === 'string' ? r.balance_after.trim() : '';
      if (!/^-?\d+$/.test(delta) || !/^-?\d+$/.test(after)) continue;
      const kindRaw = typeof r.kind === 'string' ? r.kind : '';
      const kind =
        kindRaw === 'purchase' || kindRaw === 'agent_turn' || kindRaw === 'redeem' || kindRaw === 'referral'
          ? kindRaw
          : 'unknown';
      const service = typeof r.service === 'string' ? r.service : '';
      rows.push({
        deltaMicro: delta,
        balanceAfterMicro: after,
        kind,
        agent: kind === 'agent_turn' && (service === 'sage' || service === 'elder') ? service : null,
        createdAtIso: typeof r.created_at === 'string' ? r.created_at : '',
      });
    }
  }
  return { balanceMicro: balanceRaw, rows };
}

/** The display class for a ledger row — drives the localized label
 *  (kind first; the agent slug names the turn row; the referral
 *  milestone stays unrendered — masked, like every account number). */
export type LedgerClass = 'topup' | 'turn_sage' | 'turn_elder' | 'referral' | 'voucher' | 'other';

export function ledgerClassOf(row: GuruLedgerRow): LedgerClass {
  if (row.kind === 'purchase') return 'topup';
  if (row.kind === 'agent_turn') {
    if (row.agent === 'sage') return 'turn_sage';
    if (row.agent === 'elder') return 'turn_elder';
    return 'other';
  }
  if (row.kind === 'referral') return 'referral';
  if (row.kind === 'redeem') return 'voucher';
  return 'other';
}

/** Signed GURU display for a ledger delta — the 6-decimal ledger display
 *  with an explicit sign ('+' credit / '−' charge), the point inserted
 *  six from the right, never Number(). Non-conforming input → '+0.000000'
 *  (never a fake number). */
export function formatGuruDelta(micro: string): string {
  if (!/^-?\d+$/.test(micro.trim())) return '+0.000000';
  const m = micro.trim();
  const negative = m.startsWith('-');
  const digits = (negative ? m.slice(1) : m).padStart(7, '0');
  return `${negative ? '−' : '+'}${digits.slice(0, -6)}.${digits.slice(-6)}`;
}

/** Locale-neutral statement timestamp: '2026-12-28 00:13' (local time —
 *  the user's own activity clock). Malformed input → '' (the row renders
 *  without a stamp rather than an invented one). */
export function statementWhen(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const p = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
