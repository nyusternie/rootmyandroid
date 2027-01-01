/**
 * Pure-logic tests for apps.ts (App Manager): rootzd JSON contract
 * parsing, uninstall eligibility, search/sort/summary helpers. The
 * fixture mirrors the real `rootzd apps --json` shape with byte values
 * captured on redfin 2026-11-28 (du KiB × 1024 — see
 * apps/rootzd/tests/fixtures/du-user0-redfin-20261128.txt). JSON-import
 * pattern per scan.test.ts — the RN tsconfig has no Node globals.
 */
import fixtureJson from './fixtures/apps/rootzd-apps-redfin-2026-11-28.json';
import corpsesFixture from './fixtures/rootzd/corpses-redfin-20261129.json';
import fsReadFixture from './fixtures/rootzd/fs-read-redfin-20261129.json';

import {
  FAMILY_PACKAGES,
  NEVER_DISABLE_SYSTEM,
  canDisable,
  canForceStop,
  canUninstall,
  dataBytesOf,
  filterApps,
  isBlocked,
  isBlockedVpn,
  isFamily,
  parseRootzdAppsJson,
  parseRootzdCleanupListJson,
  parseRootzdCorpsesJson,
  parseFsListJson,
  parseFsReadJson,
  decodeBase64,
  looksBinary,
  parseRootzdCleanupResultJson,
  parseRootzdDetailJson,
  parseRootzdFirewallList,
  parseVpnStateJson,
  parseVpnStatsJson,
  vpnEffectiveFor,
  effectiveBlocked,
  isBlockedOnScope,
  parseTrackersJson,
  parseAccountState,
  installerIsPlay,
  parseLatestRelease,
  releaseNotesText,
  remoteVersionCodeFromTag,
  shouldPromptUpdate,
  billingChipState,
  formatGuruBalance,
  formatGuruUsd,
  formatPlanDays,
  planCoverageOf,
  parseReferralFields,
  parseReferralHistory,
  shareSheetMessage,
  maskAccountTail,
  parseGuruStatement,
  ledgerClassOf,
  formatGuruDelta,
  statementWhen,
  type GuruLedgerRow,
  parseRootzdClients,
  parseRootzdMarriage,
  parseRootzdSwitchOutcome,
  backupExpiryHoursLeft,
  matchTrackers,
  parseTrackerScanResult,
  sortAppsByLabel,
  summarizeApps,
  topCacheApps,
  totalCacheBytes,
  totalCorpseBytes,
  utf8Decode,
  type AppEntry,
} from '../apps';

const FIXTURE = JSON.stringify(fixtureJson);

/** A representative inventory row for eligibility/search/summary tests. */
function app(partial: Partial<AppEntry>): AppEntry {
  return {
    package: 'com.example.app',
    label: 'Example',
    own_app: false,
    system_app: false,
    updated_system_app: false,
    enabled: true,
    version_name: '1.2.3',
    version_code: 45,
    first_install_ms: 1_700_000_000_000,
    last_update_ms: 1_700_000_000_000,
    apk_size_bytes: 1234,
    installer: '',
    ...partial,
  };
}

// ---- parseRootzdAppsJson (the rootzd apps --json contract) ----

test('parses the redfin fixture into the sizes map', () => {
  const sizes = parseRootzdAppsJson(FIXTURE);
  expect(sizes).not.toBeNull();
  expect(sizes!['com.topjohnwu.magisk']).toBe(305 * 1024);
  expect(sizes!['com.rootmyandroid']).toBe(13093 * 1024);
  expect(sizes!['com.rootmyandroid.rootz']).toBe(392 * 1024);
  expect(sizes!['app.evonext.debug']).toBe(808260 * 1024);
  // Odd-but-real package names survive verbatim.
  expect(sizes!['android.auto_generated_rro_product__']).toBe(11 * 1024);
});

test('rejects non-contract payloads without inventing sizes', () => {
  expect(parseRootzdAppsJson('')).toBeNull();
  expect(parseRootzdAppsJson('not json')).toBeNull();
  expect(parseRootzdAppsJson('[]')).toBeNull();
  expect(parseRootzdAppsJson('{"nope": 1}')).toBeNull();
  expect(parseRootzdAppsJson('{"sizes": []}')).toBeNull();
  expect(parseRootzdAppsJson('{"sizes": {"a": "12"}}')).toBeNull(); // no valid entry → unavailable
});

test('drops malformed entries but keeps the valid ones', () => {
  // 1e999 is the honest non-finite probe: bare NaN is not valid JSON and
  // JSON.parse rejects it; 1e999 parses to Infinity and isFinite drops it.
  const sizes = parseRootzdAppsJson(
    '{"sizes": {"ok.app": 4096, "neg.app": -1, "inf.app": 1e999, "zero.app": 0}}',
  );
  expect(sizes).toEqual({ 'ok.app': 4096, 'zero.app': 0 });
});

// ---- parseRootzdDetailJson (the --pkg detail contract) ----

test('parses a detail payload with present and absent dirs', () => {
  const detail = parseRootzdDetailJson(
    '{"package":"com.example","data_bytes":312320,"cache_bytes":286720,"code_cache_bytes":4096}',
  );
  expect(detail).toEqual({
    package: 'com.example',
    data_bytes: 312320,
    cache_bytes: 286720,
    code_cache_bytes: 4096,
  });
  // Absent cache dir → null (the app never renders a guess).
  const noCache = parseRootzdDetailJson(
    '{"package":"com.example","data_bytes":312320,"cache_bytes":null,"code_cache_bytes":null}',
  );
  expect(noCache!.cache_bytes).toBeNull();
  expect(noCache!.code_cache_bytes).toBeNull();
});

test('rejects non-contract detail payloads', () => {
  expect(parseRootzdDetailJson('')).toBeNull();
  expect(parseRootzdDetailJson('"text"')).toBeNull();
  expect(parseRootzdDetailJson('{"data_bytes":1}')).toBeNull();
  expect(parseRootzdDetailJson('{"package":"p","data_bytes":-5}')).not.toBeNull();
  expect(parseRootzdDetailJson('{"package":"p","data_bytes":-5}')!.data_bytes).toBeNull();
});

// ---- canUninstall (owner ruling 2026-11-28: system intent only) ----

test('uninstall eligibility: user apps and updated system apps only', () => {
  expect(canUninstall(app({}))).toBe(true); // plain user app
  expect(canUninstall(app({ own_app: true }))).toBe(false); // this app
  expect(canUninstall(app({ system_app: true }))).toBe(false); // pure system
  expect(canUninstall(app({ system_app: true, updated_system_app: true }))).toBe(true); // update revert
});

// ---- filter / sort / summary ----

test('filter matches label and package, case-insensitively', () => {
  const list = [
    app({ package: 'com.example.alpha', label: 'Alpha' }),
    app({ package: 'org.beta.sample', label: 'Sample' }),
  ];
  expect(filterApps(list, 'alp')).toHaveLength(1);
  expect(filterApps(list, 'ORG.BETA')).toHaveLength(1);
  expect(filterApps(list, '   ')).toHaveLength(2);
  expect(filterApps(list, 'zzz')).toHaveLength(0);
});

test('sort is label-first, package tiebreak, and never mutates', () => {
  const list = [
    app({ package: 'b.b.b', label: 'Same' }),
    app({ package: 'a.a.a', label: 'Same' }),
    app({ package: 'z.z.z', label: 'Aaa' }),
  ];
  const sorted = sortAppsByLabel(list);
  expect(sorted.map((a) => a.package)).toEqual(['z.z.z', 'a.a.a', 'b.b.b']);
  expect(list.map((a) => a.package)).toEqual(['b.b.b', 'a.a.a', 'z.z.z']);
});

test('summary counts system/updated-system/user', () => {
  const summary = summarizeApps([
    app({ package: 'a', label: 'a' }),
    app({ package: 'b', label: 'b', system_app: true }),
    app({ package: 'c', label: 'c', system_app: true, updated_system_app: true }),
  ]);
  expect(summary).toEqual({ total: 3, user: 1, system: 2, updatedSystem: 1 });
});

// ---- NON-ROOT VPN tier (VpnFirewallModule contracts) ----

test('parseVpnStateJson parses the per-scope shape, dedupes and rejects honestly', () => {
  const ok = parseVpnStateJson(
    '{"any":["a.app"],"wifi":["b.app","b.app"],"cell":[],' +
      '"effective":["a.app","b.app"],"active_network":"wifi"}',
  )!;
  expect(ok.any).toEqual(['a.app']);
  expect(ok.wifi).toEqual(['b.app']);
  expect(ok.cell).toEqual([]);
  expect(ok.effective).toEqual(['a.app', 'b.app']);
  expect(ok.active_network).toBe('wifi');
  // Empty lists are REAL answers (nothing blocked on that scope; the
  // lists are independent).
  const empty = parseVpnStateJson(
    '{"any":[],"wifi":[],"cell":[],"effective":[],"active_network":"none"}',
  )!;
  expect(empty.effective).toEqual([]);
  // Contract deviations → null, never invented.
  expect(parseVpnStateJson('')).toBeNull();
  expect(parseVpnStateJson('oops')).toBeNull();
  expect(parseVpnStateJson('{"any":"nope"}')).toBeNull();
  // Non-string entries skipped, duplicates dropped (per list).
  expect(
    parseVpnStateJson('{"any":["a.app",7,null,"a.app",""],"wifi":[],"cell":[],"effective":[],"active_network":"none"}')!
      .any,
  ).toEqual(['a.app']);
  // An invalid active_network verdict is a contract deviation.
  expect(
    parseVpnStateJson('{"any":[],"wifi":[],"cell":[],"effective":[],"active_network":"5g"}'),
  ).toBeNull();
});

test('vpnEffectiveFor mirrors the service computation 1:1', () => {
  // any ∪ active scope; family filtering happened at the write path.
  expect(vpnEffectiveFor(['a.app'], ['b.app'], ['c.app'], 'wifi')).toEqual([
    'a.app',
    'b.app',
  ]);
  expect(vpnEffectiveFor(['a.app'], ['b.app'], ['c.app'], 'cell')).toEqual([
    'a.app',
    'c.app',
  ]);
  expect(vpnEffectiveFor(['a.app'], ['b.app'], ['c.app'], 'none')).toEqual(['a.app']);
  // A package on two scopes appears once.
  expect(vpnEffectiveFor(['a.app'], ['a.app'], [], 'wifi')).toEqual(['a.app']);
});

test('parseVpnStatsJson parses the module contract', () => {
  const s = parseVpnStatsJson(
    '{"running":true,"blocked_count":2,"dropped_packets":57,"dropped_bytes":8123,"error":null}',
  )!;
  expect(s).toEqual({
    running: true,
    blocked_count: 2,
    dropped_packets: 57,
    dropped_bytes: 8123,
    error: null,
  });
  const err = parseVpnStatsJson(
    '{"running":false,"blocked_count":0,"dropped_packets":0,"dropped_bytes":0,"error":"VPN permission was not granted"}',
  )!;
  expect(err.error).toBe('VPN permission was not granted');
  expect(err.running).toBe(false);
  // Deviations → null.
  expect(parseVpnStatsJson('{"running":"yes"}')).toBeNull();
  expect(parseVpnStatsJson('{"running":true}')).toBeNull();
  expect(parseVpnStatsJson('not json')).toBeNull();
});

test('isBlockedVpn reads the non-root list, null-safe', () => {
  expect(isBlockedVpn('a.app', ['a.app', 'b.app'])).toBe(true);
  expect(isBlockedVpn('c.app', ['a.app', 'b.app'])).toBe(false);
  expect(isBlockedVpn('a.app', null)).toBe(false);
  expect(isBlockedVpn('a.app', [])).toBe(false);
});

// ---- dataBytesOf (the root-join) ----

test('dataBytesOf joins the rootzd map honestly', () => {
  const sizes = parseRootzdAppsJson(FIXTURE)!;
  const magisk = app({ package: 'com.topjohnwu.magisk', label: 'Magisk' });
  const unknown = app({ package: 'com.not.present', label: 'Ghost' });
  expect(dataBytesOf(magisk, sizes)).toBe(312320);
  expect(dataBytesOf(unknown, sizes)).toBeNull();
  expect(dataBytesOf(magisk, null)).toBeNull();
});

// ---- Firewall + Package Control (owner order 2026-11-28) ----

// The live `rootzd firewall list --json` shape, as the daemon emits it
// (apps/rootzd/src/firewall.rs list()): package + uid + network scope +
// per-stack rule presence. These entry values are the redfin measurements
// (evonext uid 10263; magisk data dir uid 10258); the first two entries
// carry NO network field — the pre-2026-12-09 shape that must load as
// 'any' (backwards compatibility, serde default on the rootzd side).
const FW_JSON = JSON.stringify({
  blocked: [
    { package: 'app.evonext.debug', uid: 10263, rules_v4: true, rules_v6: true },
    { package: 'com.topjohnwu.magisk', uid: 10258, rules_v4: true, rules_v6: false },
    { package: 'com.spotify.music', uid: 10123, network: 'wifi', rules_v4: true, rules_v6: true },
  ],
});

test('parseRootzdFirewallList parses the live shape', () => {
  const fw = parseRootzdFirewallList(FW_JSON)!;
  expect(fw).toHaveLength(3);
  expect(fw[0]).toEqual({
    package: 'app.evonext.debug',
    uid: 10263,
    network: 'any',
    rules_v4: true,
    rules_v6: true,
  });
  // A scoped entry keeps its scope verbatim.
  expect(fw[2]).toEqual({
    package: 'com.spotify.music',
    uid: 10123,
    network: 'wifi',
    rules_v4: true,
    rules_v6: true,
  });
});

test('isBlockedOnScope: a wifi-only block is not a cellular block', () => {
  const fw = parseRootzdFirewallList(FW_JSON)!;
  expect(isBlockedOnScope('app.evonext.debug', fw, 'any')).toBe(true);
  expect(isBlockedOnScope('app.evonext.debug', fw, 'wifi')).toBe(false);
  expect(isBlockedOnScope('com.spotify.music', fw, 'wifi')).toBe(true);
  expect(isBlockedOnScope('com.spotify.music', fw, 'cell')).toBe(false);
  expect(isBlockedOnScope('com.spotify.music', fw, 'any')).toBe(false);
  expect(isBlockedOnScope('anything', null, 'any')).toBe(false);
});

test('effectiveBlocked: any-scope + active-network rules only', () => {
  const fw = parseRootzdFirewallList(FW_JSON)!;
  // On Wi-Fi: the any-scope entries + the wifi-scoped one.
  const onWifi = effectiveBlocked(fw, 'wifi').map((b) => b.package);
  expect(onWifi).toEqual(['app.evonext.debug', 'com.topjohnwu.magisk', 'com.spotify.music']);
  // On cellular: the any-scope entries only — the wifi rule does not apply.
  const onCell = effectiveBlocked(fw, 'cell').map((b) => b.package);
  expect(onCell).toEqual(['app.evonext.debug', 'com.topjohnwu.magisk']);
  // Other/none networks (ethernet etc.): any-scope rules only.
  const onNone = effectiveBlocked(fw, 'none').map((b) => b.package);
  expect(onNone).toEqual(['app.evonext.debug', 'com.topjohnwu.magisk']);
  expect(effectiveBlocked(null, 'wifi')).toEqual([]);
});

test('parseRootzdFirewallList: empty blocked list is a real answer, not an error', () => {
  expect(parseRootzdFirewallList(JSON.stringify({ blocked: [] }))).toEqual([]);
});

test('parseRootzdFirewallList: contract deviations → null, never invented rules', () => {
  expect(parseRootzdFirewallList('')).toBeNull();
  expect(parseRootzdFirewallList('not json')).toBeNull();
  expect(parseRootzdFirewallList(JSON.stringify({}))).toBeNull();
  expect(parseRootzdFirewallList(JSON.stringify({ blocked: 'nope' }))).toBeNull();
  // Malformed entries are skipped, valid ones survive.
  const mixed = parseRootzdFirewallList(
    JSON.stringify({
      blocked: [
        { package: 'ok.app', uid: 5, rules_v4: true, rules_v6: false },
        { package: 7, uid: 5, rules_v4: true, rules_v6: false },
        { package: 'bad.uid', uid: -3, rules_v4: true, rules_v6: false },
        { package: 'no.uid', rules_v4: true, rules_v6: false },
        null,
        'garbage',
      ],
    }),
  )!;
  expect(mixed).toHaveLength(1);
  expect(mixed[0].package).toBe('ok.app');
  expect(mixed[0].network).toBe('any');
  // An UNKNOWN scope label is a contract deviation — the entry is
  // skipped, never coerced to a guess.
  const badScope = parseRootzdFirewallList(
    JSON.stringify({
      blocked: [
        { package: 'weird.app', uid: 5, network: 'ethernet', rules_v4: true, rules_v6: true },
      ],
    }),
  )!;
  expect(badScope).toHaveLength(0);
});

test('isBlocked reads the live state, null-safe', () => {
  const fw = parseRootzdFirewallList(FW_JSON)!;
  expect(isBlocked('app.evonext.debug', fw)).toBe(true);
  expect(isBlocked('com.android.egg', fw)).toBe(false);
  expect(isBlocked('anything', null)).toBe(false);
});

test('canDisable: the boundary mirrors rootzd exactly', () => {
  const launcher = 'com.google.android.apps.nexuslauncher';
  // Family — disabling our own app strands the phone's re-enable surface.
  expect(canDisable(app({ package: 'com.rootmyandroid' }), launcher)).toBe(false);
  expect(canDisable(app({ package: 'com.rootmyandroid.rootz' }), launcher)).toBe(false);
  // Core system trio.
  expect(canDisable(app({ package: 'android' }), launcher)).toBe(false);
  expect(canDisable(app({ package: 'com.android.systemui' }), launcher)).toBe(false);
  expect(canDisable(app({ package: 'com.android.phone' }), launcher)).toBe(false);
  // The launcher itself (2026-10-19 incident rule).
  expect(canDisable(app({ package: launcher }), launcher)).toBe(false);
  // Already-disabled apps get the Enable button instead.
  expect(canDisable(app({ package: 'com.example.app', enabled: false }), launcher)).toBe(false);
  // Everything else: the holder's choice, reversible via enable.
  expect(canDisable(app({ package: 'com.android.egg' }), launcher)).toBe(true);
  expect(canDisable(app({ package: 'com.example.app' }), launcher)).toBe(true);
  // Launcher unresolved (extraordinary) — family/system still refuse.
  expect(canDisable(app({ package: 'com.android.egg' }), null)).toBe(true);
  expect(canDisable(app({ package: 'com.rootmyandroid' }), null)).toBe(false);
});

test('canForceStop: the boundary mirrors canDisable, minus the enabled check', () => {
  // Same refusal set as canDisable — family, system trio, launcher.
  expect(canForceStop(app({ package: 'com.rootmyandroid' }), null)).toBe(false);
  expect(canForceStop(app({ package: 'com.android.systemui' }), null)).toBe(false);
  expect(
    canForceStop(app({ package: 'com.google.android.apps.nexuslauncher' }), 'com.google.android.apps.nexuslauncher'),
  ).toBe(false);
  // ...but a DISABLED or already-stopped app can still be force-stopped
  // (idempotent on a non-running target).
  expect(canForceStop(app({ package: 'com.android.egg', enabled: false }), null)).toBe(true);
  expect(canForceStop(app({ package: 'com.topjohnwu.magisk' }), null)).toBe(true);
});

test('isFamily lists exactly the four Root My Android packages', () => {
  // The self-lockout invariant mirror — keep 1:1 with NEVER_BLOCK_PKGS /
  // NEVER_DISABLE_PKGS in apps/rootzd/src/firewall.rs + pkg.rs.
  expect(FAMILY_PACKAGES).toHaveLength(4);
  expect(isFamily('com.rootmyandroid')).toBe(true);
  expect(isFamily('com.rootmyandroid.preview')).toBe(true);
  expect(isFamily('com.rootmyandroid.guardian_angel')).toBe(true);
  expect(isFamily('com.rootmyandroid.rootz')).toBe(true);
  expect(isFamily('com.topjohnwu.magisk')).toBe(false);
  // The core system trio mirror (pkg.rs NEVER_DISABLE_SYSTEM).
  expect(NEVER_DISABLE_SYSTEM).toEqual([
    'android',
    'com.android.systemui',
    'com.android.phone',
  ]);
});

// ---- Disk Cleanup (rootzd cleanup list/clear contracts) ----

// The live shape captured on redfin 2026-11-29 — values mirror
// apps/rootzd/tests/fixtures/du-caches-redfin-20261129.txt (du KiB × 1024,
// cache + code_cache summed per package).
const CLEANUP_LIST = JSON.stringify({
  caches: {
    'com.rootmyandroid': (13433 + 4) * 1024,
    'com.google.android.apps.nexuslauncher': (4083 + 4) * 1024,
    'com.topjohnwu.magisk': (286 + 4) * 1024,
    'app.evonext.debug': 8 * 1024,
  },
});

test('parseRootzdCleanupListJson parses the live shape', () => {
  const list = parseRootzdCleanupListJson(CLEANUP_LIST);
  expect(list).not.toBeNull();
  expect(list!['com.rootmyandroid']).toBe((13433 + 4) * 1024);
  expect(list!['app.evonext.debug']).toBe(8 * 1024);
});

test('parseRootzdCleanupListJson: empty caches map is unavailable, never zero', () => {
  // A successful live walk always has cache dirs — zero surviving entries
  // means nothing was measured (same posture as parseRootzdAppsJson).
  expect(parseRootzdCleanupListJson('{"caches": {}}')).toBeNull();
});

test('parseRootzdCleanupListJson rejects contract deviations', () => {
  expect(parseRootzdCleanupListJson('not json')).toBeNull();
  expect(parseRootzdCleanupListJson('{"sizes": {"a.b": 1}}')).toBeNull(); // wrong key
  expect(parseRootzdCleanupListJson('{"caches": []}')).toBeNull();
  expect(parseRootzdCleanupListJson('{"caches": {"a.b": -5}}')).toBeNull(); // negative dropped
  // Valid entries survive beside malformed ones (never invented).
  const list = parseRootzdCleanupListJson('{"caches": {"a.b": 5, "c.d": "x", "e.f": 7}}');
  expect(list).toEqual({ 'a.b': 5, 'e.f': 7 });
});

test('parseRootzdCleanupResultJson parses, and the sum must equal freed', () => {
  expect(
    parseRootzdCleanupResultJson(
      '{"package":"app.evonext.debug","freed_bytes":4397056,"cache_bytes":4392960,"code_cache_bytes":4096}',
    ),
  ).toEqual({
    package: 'app.evonext.debug',
    freed_bytes: 4397056,
    cache_bytes: 4392960,
    code_cache_bytes: 4096,
  });
  // Broken arithmetic = broken contract — never a partial answer.
  expect(
    parseRootzdCleanupResultJson(
      '{"package":"a.b","freed_bytes":100,"cache_bytes":60,"code_cache_bytes":30}',
    ),
  ).toBeNull();
  expect(parseRootzdCleanupResultJson('garbage')).toBeNull();
  expect(parseRootzdCleanupResultJson('{"package":"a.b","freed_bytes":-1,"cache_bytes":-1,"code_cache_bytes":1}')).toBeNull();
});

test('totalCacheBytes sums the map honestly', () => {
  expect(totalCacheBytes(null)).toBe(0);
  expect(totalCacheBytes(parseRootzdCleanupListJson(CLEANUP_LIST))).toBe(
    (13433 + 4 + 4083 + 4 + 286 + 4 + 8) * 1024,
  );
});

test('topCacheApps orders, joins labels, slices, and survives missing rows', () => {
  const list = parseRootzdCleanupListJson(CLEANUP_LIST)!;
  const apps = [
    app({ package: 'com.rootmyandroid', label: 'Root My Android' }),
    app({ package: 'com.topjohnwu.magisk', label: 'Magisk' }),
  ];
  const top = topCacheApps(list, apps, 3);
  expect(top).toHaveLength(3);
  // Largest first — our own app topped the real capture that day.
  expect(top[0]).toEqual({
    package: 'com.rootmyandroid',
    label: 'Root My Android',
    bytes: (13433 + 4) * 1024,
  });
  // Missing inventory rows keep the package as the label, never dropped.
  expect(top[1]).toEqual({
    package: 'com.google.android.apps.nexuslauncher',
    label: 'com.google.android.apps.nexuslauncher',
    bytes: (4083 + 4) * 1024,
  });
  expect(top[2].package).toBe('com.topjohnwu.magisk');
  expect(top[2].label).toBe('Magisk');
  // Slice respects n; empty list → empty rows.
  expect(topCacheApps(list, apps, 1)).toHaveLength(1);
  expect(topCacheApps(null, apps, 5)).toEqual([]);
});

// ---- CorpseFinder (rootzd corpses contract, owner order 2026-11-29) ----

test('parseRootzdCorpsesJson parses the live redfin capture', () => {
  const corpses = parseRootzdCorpsesJson(JSON.stringify(corpsesFixture));
  expect(corpses).not.toBeNull();
  expect(corpses).toHaveLength(3);
  const total = totalCorpseBytes(corpses);
  expect(total).toBe(11264 + 11264 + 82044928);
  const scopes = corpses!.map((c) => c.scope).sort();
  expect(scopes).toEqual(['app', 'data', 'de']);
});

test('parseRootzdCorpsesJson: empty corpses array is a VALID zero', () => {
  // A clean phone has no leftovers — zero is a real answer (unlike the
  // cleanup caches map, where zero surviving entries = not measured).
  expect(parseRootzdCorpsesJson('{"corpses": []}')).toEqual([]);
});

test('parseRootzdCorpsesJson rejects contract deviations', () => {
  expect(parseRootzdCorpsesJson('not json')).toBeNull();
  expect(parseRootzdCorpsesJson('{"leftovers": []}')).toBeNull(); // wrong key
  expect(parseRootzdCorpsesJson('{"corpses": {}}')).toBeNull(); // not an array
});

test('parseRootzdCorpsesJson drops malformed rows and unknown scopes', () => {
  const text = JSON.stringify({
    corpses: [
      { package: 'a.b', path: '/x', bytes: 10, scope: 'data' },
      { package: '', path: '/x', bytes: 10, scope: 'data' }, // empty pkg
      { package: 'c.d', path: '/x', bytes: -1, scope: 'data' }, // negative
      { package: 'e.f', path: '/x', bytes: 5, scope: 'nope' }, // unknown scope
      { package: 'g.h', path: '', bytes: 5, scope: 'app' }, // empty path
      'junk', // not an object
    ],
  });
  expect(parseRootzdCorpsesJson(text)).toEqual([
    { package: 'a.b', path: '/x', bytes: 10, scope: 'data' },
  ]);
});

test('totalCorpseBytes sums and tolerates null', () => {
  expect(totalCorpseBytes(null)).toBe(0);
  expect(
    totalCorpseBytes([
      { package: 'a.b', path: '/x', bytes: 100, scope: 'data' },
      { package: 'c.d', path: '/y', bytes: 23, scope: 'obb' },
    ]),
  ).toBe(123);
});


// ---- File Explorer (fs list/read contracts + pure preview helpers) ----

test('parseFsListJson parses the rootzd schema and drops malformed rows', () => {
  const text = JSON.stringify({
    path: '/data',
    entries: [
      { name: 'app', path: '/data/app', dir: true, symlink: false, size: 4096,
        mtime_ms: 1700000000000, mode: 'rwxrwx--x', owner: '0', group: '0', symlink_target: null },
      { name: 'user', path: '/data/user', dir: true, symlink: true, size: 19,
        mtime_ms: null, mode: 'rwxrwxrwx', owner: '0', group: '0', symlink_target: '/data/user_de' },
      { name: '', path: '/data/x', dir: false, symlink: false, size: 1 }, // empty name dropped
      { name: 'weird', path: '/data/weird', dir: 'yes' }, // non-bool dir dropped
      'junk', // not an object
    ],
  });
  const parsed = parseFsListJson(text);
  expect(parsed).not.toBeNull();
  expect(parsed!.path).toBe('/data');
  expect(parsed!.entries).toHaveLength(2);
  expect(parsed!.entries[1].symlink).toBe(true);
  expect(parsed!.entries[1].symlink_target).toBe('/data/user_de');
  expect(parsed!.entries[1].mode).toBe('rwxrwxrwx');
  expect(parsed!.entries[1].mtime_ms).toBeNull();
});

test('parseFsListJson parses the SAF schema with null facts', () => {
  const text = JSON.stringify({
    path: '/Primary/Download',
    entries: [
      { name: 'a.txt', path: '/Primary/Download/a.txt', dir: false, symlink: false,
        size: 12, mtime_ms: 1690000000000, mode: null, owner: null, group: null, symlink_target: null },
    ],
  });
  const parsed = parseFsListJson(text);
  expect(parsed!.entries[0].mode).toBeNull();
  expect(parsed!.entries[0].owner).toBeNull();
});

test('parseFsListJson: empty directory is valid; contract deviations are null', () => {
  expect(parseFsListJson('{"path":"/x","entries":[]}')).toEqual({ path: '/x', entries: [] });
  expect(parseFsListJson('not json')).toBeNull();
  expect(parseFsListJson('{"entries":[]}')).toBeNull(); // missing path
  expect(parseFsListJson('{"path":"/x","entries":{}}')).toBeNull(); // entries not array
});

test('parseFsReadJson round-trips and rejects deviations', () => {
  const ok = JSON.stringify({ path: '/x/a.txt', size: 11, truncated: false, data_b64: 'aGVsbG8gd29ybGQ=' });
  const parsed = parseFsReadJson(ok);
  expect(parsed!.size).toBe(11);
  expect(parsed!.truncated).toBe(false);
  expect(parsed!.data_b64).toBe('aGVsbG8gd29ybGQ=');
  expect(parseFsReadJson('{"path":"/x"}')).toBeNull();
  expect(parseFsReadJson('not json')).toBeNull();
  const truncated = JSON.stringify({ path: '/x/big', size: 300000, truncated: true, data_b64: '' });
  expect(parseFsReadJson(truncated)!.truncated).toBe(true);
});

test('decodeBase64: strict alphabet, padding, rejects garbage', () => {
  expect(Array.from(decodeBase64('aGVsbG8=')!)).toEqual([104, 101, 108, 108, 111]);
  // 'hello world' bytes
  expect(Array.from(decodeBase64('aGVsbG8gd29ybGQ=')!)).toEqual([104, 101, 108, 108, 111, 32, 119, 111, 114, 108, 100]);
  expect(Array.from(decodeBase64('/w==')!)).toEqual([255]);
  expect(decodeBase64('a')).toBeNull(); // bad length
  expect(decodeBase64('ab=cd')).toBeNull(); // padding mid-string
  expect(decodeBase64('a=b=')).toBeNull(); // too much padding
  expect(decodeBase64('!!')).toBeNull(); // bad alphabet
});

test('decodeBase64 empty string is valid and empty', () => {
  const out = decodeBase64('');
  expect(out).not.toBeNull();
  expect(out!.length).toBe(0);
});

test('utf8Decode: ASCII, multibyte, invalid → U+FFFD', () => {
  expect(utf8Decode(new Uint8Array([104, 105]))).toBe('hi');
  // é = C3 A9, µ = C2 B5, € = E2 82 AC, emoji = F0 9F 92 A9
  expect(utf8Decode(new Uint8Array([0xc3, 0xa9, 0xc2, 0xb5, 0xe2, 0x82, 0xac, 0xf0, 0x9f, 0x92, 0xa9]))).toBe('éµ€💩');
  // invalid continuation + truncated sequence → replacement chars
  expect(utf8Decode(new Uint8Array([0xff, 0x80]))).toBe('\uFFFD\uFFFD');
  expect(utf8Decode(new Uint8Array([0xe2, 0x82]))).toBe('\uFFFD');
});

test('looksBinary: NUL in the first 512 bytes means binary', () => {
  expect(looksBinary(new Uint8Array([65, 0, 66]))).toBe(true);
  expect(looksBinary(new Uint8Array(new Array(600).fill(65)))).toBe(false);
  // The sniff window is the first 512 bytes (indices 0-511): a NUL at
  // index 511 is inside, a NUL at index 599 is outside.
  const edge = new Uint8Array(600); edge.fill(65); edge[511] = 0;
  expect(looksBinary(edge)).toBe(true);
  const outside = new Uint8Array(600); outside.fill(65); outside[599] = 0;
  expect(looksBinary(outside)).toBe(false);
});


test('parseFsReadJson parses the LIVE redfin capture (fs read fixture)', () => {
  // Captured on-device 2026-11-29: rootzd fs read of a 12-byte test file
  // (/data/local/tmp/fs-preview-test.txt, deleted right after capture).
  const parsed = parseFsReadJson(JSON.stringify(fsReadFixture));
  expect(parsed).not.toBeNull();
  expect(parsed!.size).toBe(12);
  expect(parsed!.truncated).toBe(false);
  // base64 payload decodes to the known bytes
  const bytes = decodeBase64(parsed!.data_b64);
  expect(Array.from(bytes!)).toEqual(Array.from('fs-live-test').map((c) => c.charCodeAt(0)));
  expect(looksBinary(bytes!)).toBe(false);
  expect(utf8Decode(bytes!)).toBe('fs-live-test');
});

// ---- Tracker scanner (Exodus mirror contracts + the match rule spec) ----

// A live-shaped slice of GET /v1/trackers (docs/HANDOFF-2026-12-10-
// trackers-api-reply.md): the envelope + entries incl. the two shapes
// that matter — a pipe-alternation prefix sig (Teemo's, verbatim from
// the DB) and an EMPTY signature (the DB carries 4 of those; Exodus's
// own len<=3 guard skips them).
const TRK_JSON = JSON.stringify({
  ok: true,
  version: 'a'.repeat(64),
  count: 3,
  source: 'Exodus Privacy',
  license: 'AGPL-3.0',
  attribution_url: 'https://exodus-privacy.eu.org/',
  trackers: [
    {
      id: 1,
      name: 'Teemo',
      categories: ['Analytics', 'Location'],
      code_signature: 'com.databerries.|com.geolocstation.',
      network_signature: 'databerries.com',
      website: 'https://databerries.com',
      creation_date: '2019-11-28',
    },
    {
      id: 2,
      name: 'Dempty',
      categories: [],
      code_signature: '',
      network_signature: '',
      website: '',
      creation_date: '2020-01-01',
    },
    {
      id: 3,
      name: 'Broken',
      categories: ['Ads'],
      code_signature: '[unclosed',
      network_signature: '',
      website: '',
      creation_date: '2020-02-02',
    },
  ],
});

test('parseTrackersJson parses the live envelope, skips nothing valid', () => {
  const db = parseTrackersJson(TRK_JSON)!;
  expect(db.version).toHaveLength(64);
  expect(db.count).toBe(3);
  expect(db.source).toBe('Exodus Privacy');
  expect(db.license).toBe('AGPL-3.0');
  expect(db.attribution_url).toBe('https://exodus-privacy.eu.org/');
  expect(db.trackers).toHaveLength(3);
  expect(db.trackers[0].categories).toEqual(['Analytics', 'Location']);
  // Contract deviations → null, never invented.
  expect(parseTrackersJson('')).toBeNull();
  expect(parseTrackersJson('oops')).toBeNull();
  expect(parseTrackersJson('{"ok":false}')).toBeNull();
  expect(parseTrackersJson('{"ok":true,"version":"v","count":1,"trackers":[]}')).toBeNull();
  // Invalid entries are skipped, valid ones survive.
  const mixed = parseTrackersJson(
    JSON.stringify({
      ok: true,
      version: 'b'.repeat(64),
      count: 1,
      trackers: [
        { id: 1, name: 'Ok Tracker', code_signature: 'com.ok.', network_signature: '', website: '', creation_date: '' },
        { id: 0, name: 'Bad id', code_signature: 'x', network_signature: '', website: '', creation_date: '' },
        { id: 2, name: '', code_signature: 'y', network_signature: '', website: '', creation_date: '' },
        'garbage',
      ],
    }),
  )!;
  expect(mixed.trackers).toHaveLength(1);
  expect(mixed.trackers[0].name).toBe('Ok Tracker');
});

test('matchTrackers: the exodus-core rule, 1:1 (design doc §1)', () => {
  const db = parseTrackersJson(TRK_JSON)!;
  // SLASH-form class names (the dexdump output form). The dot-form sig
  // matches BECAUSE the regex dot eats the separator — not by literal
  // prefix.
  const classes = [
    'com/databerries/GeofenceEvent',
    'com/example/MainActivity',
    'com/geolocstation/StationReport',
  ];
  const hits = matchTrackers(classes, db.trackers);
  // Teemo hits (once — first match wins per tracker); Dempty is skipped
  // by the len<=3 guard; Broken's sig is an invalid regex → skipped.
  expect(hits).toEqual([{ id: 1, name: 'Teemo' }]);
  // The pipe alternation matches either side.
  expect(
    matchTrackers(['com/geolocstation/Only'], db.trackers).map((h) => h.name),
  ).toEqual(['Teemo']);
  // A dot-form class name ALSO matches (both separators are literal
  // dots) — but production classes always arrive slash-form.
  expect(matchTrackers(['com.databerries.Dot'], db.trackers)).toHaveLength(1);
  // No classes → no hits; no trackers → no hits.
  expect(matchTrackers([], db.trackers)).toEqual([]);
  expect(matchTrackers(classes, [])).toEqual([]);
  // A non-matching class never hits.
  expect(matchTrackers(['com/example/Plain'], db.trackers)).toEqual([]);
});

test('matchTrackers: the len<=3 guard is what keeps short sigs quiet', () => {
  // A 2-char signature would substring-match EVERYTHING ('ex' is inside
  // any 'com/example/…' class) — Exodus's own guard skips it.
  const short = [{ ...parseTrackersJson(TRK_JSON)!.trackers[0], id: 9, name: 'Two', code_signature: 'ex' }];
  expect(matchTrackers(['com/example/MainActivity'], short)).toEqual([]);
  // 4 chars passes the guard and matches as a regex.
  const four = [{ ...short[0], name: 'Four', code_signature: 'com.' }];
  expect(matchTrackers(['com/example/MainActivity'], four)).toEqual([{ id: 9, name: 'Four' }]);
});

test('parseTrackerScanResult parses the native contract, rejects honestly', () => {
  const ok = parseTrackerScanResult(
    JSON.stringify({
      ok: true,
      scanned: 2,
      results: [
        {
          package: 'a.app',
          label: 'A App',
          own_app: false,
          hits: [{ id: 1, name: 'Teemo' }],
        },
        { package: 'b.app', label: 'B App', own_app: true, error: true, hits: [] },
      ],
      errors: ['b.app'],
    }),
  )!;
  expect(ok.scanned).toBe(2);
  expect(ok.results).toHaveLength(2);
  expect(ok.results[0].hits).toEqual([{ id: 1, name: 'Teemo' }]);
  expect(ok.results[1].error).toBe(true);
  expect(ok.errors).toEqual(['b.app']);
  // A zero-scan with zero results is a REAL answer (no user apps).
  expect(parseTrackerScanResult('{"ok":true,"scanned":0,"results":[],"errors":[]}')).toEqual({
    scanned: 0,
    results: [],
    errors: [],
  });
  // But results claimed with zero entries is a deviation.
  expect(parseTrackerScanResult('{"ok":true,"scanned":3,"results":[],"errors":[]}')).toBeNull();
  // Contract deviations → null; invalid entries skipped.
  expect(parseTrackerScanResult('')).toBeNull();
  expect(parseTrackerScanResult(null)).toBeNull();
  expect(parseTrackerScanResult('oops')).toBeNull();
  expect(parseTrackerScanResult('{"ok":false}')).toBeNull();
  const mixed = parseTrackerScanResult(
    JSON.stringify({
      ok: true,
      scanned: 1,
      results: [
        { package: 'ok.app', label: 'Ok', own_app: false, hits: [{ id: 2, name: 'X' }] },
        { package: '', label: 'No pkg', own_app: false, hits: [] },
        { package: 'no.label', own_app: false, hits: [] },
        { package: 'bad.hit', label: 'Bad Hit', own_app: false, hits: [{ id: 0, name: 'X' }] },
        'garbage',
      ],
      errors: [7, 'e.app'],
    }),
  )!;
  expect(mixed.results).toHaveLength(2);
  // The valid app keeps its hit; bad.hit's INVALID HIT (id 0) is dropped
  // while the structurally-valid app row survives with empty hits.
  expect(mixed.results[0].hits).toEqual([{ id: 2, name: 'X' }]);
  expect(mixed.results[1].package).toBe('bad.hit');
  expect(mixed.results[1].hits).toEqual([]);
  expect(mixed.errors).toEqual(['e.app']);
});

// ---------------------------------------------------------------------------
// Account state + GURU balance formatting (billing wired to the API
// 2026-12-15; wire contract: GET /v1/accounts/<number> returns
// guru_balance as a String integer in µGURU).
// ---------------------------------------------------------------------------

test('parseAccountState accepts the live wire shape', () => {
  const st = parseAccountState({
    ok: true,
    account_number: '1234 5678 9012 3456',
    credit_days: 30,
    credit_days_guardian_lite: 0,
    credit_days_guardian_pro: 30,
    credit_days_rootz_lite: 0,
    credit_days_rootz_pro: 365,
    guru_balance: '12400000',
    referral_code: 'ABC234',
    created_at: '2026-12-15T00:00:00Z',
  })!;
  expect(st.accountNumber).toBe('1234567890123456');
  expect(st.creditDays).toBe(30);
  expect(st.guardianProDays).toBe(30);
  expect(st.rootzProDays).toBe(365);
  expect(st.guardianLiteDays).toBe(0);
  expect(st.rootzLiteDays).toBe(0);
  expect(st.guruBalanceMicro).toBe('12400000');
  expect(st.referralCode).toBe('ABC234');
});

test('parseAccountState per-plan fields are lenient (absent → 0, never a fake)', () => {
  // The owner's live account shape 2026-12-20: legacy aggregate 0 on a
  // single-plan account — the trap that hardcoded the app's Balance row.
  const st = parseAccountState({
    ok: true,
    account_number: '2610495395410159',
    credit_days: 0,
    credit_days_rootz_pro: 365,
    guru_balance: '1337000',
  })!;
  expect(st.creditDays).toBe(0);
  expect(st.rootzProDays).toBe(365);
  expect(st.guardianLiteDays).toBe(0); // absent on the wire → 0
  const bad = parseAccountState({
    ok: true,
    account_number: '2610495395410159',
    credit_days: 0,
    credit_days_rootz_pro: 'not-a-number',
    guru_balance: '0',
  })!;
  expect(bad.rootzProDays).toBe(0); // malformed → 0, never NaN
});

test('formatGuruUsd mirrors the GURU digits exactly (µGURU = µUSD at the fixed peg)', () => {
  expect(formatGuruUsd('1.336501')).toBe('$1.336501'); // the live post-turn balance, exact
  expect(formatGuruUsd('12.400000')).toBe('$12.400000');
  expect(formatGuruUsd('0.000000')).toBe('$0.000000');
  expect(formatGuruUsd('not-a-number')).toBe('$0.000000'); // never a fake
  expect(formatGuruUsd('1.3365')).toBe('$0.000000'); // wrong precision → reject, never guess
});

test('formatPlanDays renders one line per active plan, catalog order', () => {
  const multi = formatPlanDays({
    guardianLiteDays: 30,
    guardianProDays: 365,
    rootzLiteDays: 0,
    rootzProDays: 365,
  });
  expect(multi).toEqual([
    { label: 'Guardian Angel LITE', value: '30 days' },
    { label: 'Guardian Angel PRO', value: '365 days' },
    { label: 'Rootz PRO', value: '365 days' },
  ]);
  const single = formatPlanDays({
    guardianLiteDays: 0,
    guardianProDays: 0,
    rootzLiteDays: 0,
    rootzProDays: 365,
  });
  expect(single).toEqual([{ label: 'Rootz PRO', value: '365 days' }]); // the owner-confirmed web rendering
  expect(
    formatPlanDays({ guardianLiteDays: 0, guardianProDays: 0, rootzLiteDays: 0, rootzProDays: 0 }),
  ).toEqual([]); // no active plan → honest empty, never a fake
});

test('parseAccountState referralCode is fail-closed (owner order 2026-12-20)', () => {
  // Absent (REFERRAL_SALT unset → null on the wire), JSON null, and
  // malformed/lowercase all yield null — never an invented code.
  const absent = parseAccountState({ ok: true, account_number: '1234567890123456', credit_days: 0, guru_balance: '0' })!;
  expect(absent.referralCode).toBeNull();
  const jsonNull = parseAccountState({ ok: true, account_number: '1234567890123456', credit_days: 0, guru_balance: '0', referral_code: null })!;
  expect(jsonNull.referralCode).toBeNull();
  const malformed = parseAccountState({ ok: true, account_number: '1234567890123456', credit_days: 0, guru_balance: '0', referral_code: 'abc234' })!;
  expect(malformed.referralCode).toBeNull();
});

test('shareSheetMessage carries the referral link (owner order 2026-12-20)', () => {
  const bare = 'I scanned my Android with Root My Android — free, right in the browser, no root needed. https://rootmyandroid.com @RootMyAndroid_';
  expect(shareSheetMessage(null)).toBe(bare); // no account/no code: the 12-17 original, byte-identical
  expect(shareSheetMessage(undefined)).toBe(bare);
  expect(shareSheetMessage('ABC234')).toBe('I scanned my Android with Root My Android — free, right in the browser, no root needed. https://rootmyandroid.com/r/ABC234 @RootMyAndroid_');
  expect(shareSheetMessage('abc234')).toBe(bare); // malformed degrades to the bare URL — never a broken link
  expect(shareSheetMessage('')).toBe(bare);
  expect(shareSheetMessage('TOOLONG7')).toBe(bare);
});

// ---------------------------------------------------------------------------
// The relay-lane account panel (owner order 2026-12-20) — the Device-hub
// surface that makes the rootzd marriage visible + drivable.
// ---------------------------------------------------------------------------

test('maskAccountTail masks all but the last group', () => {
  expect(maskAccountTail('2610495395410159')).toBe('•••• •••• •••• 0159');
  expect(maskAccountTail('123456789012345')).toBe(''); // 15 digits — never a partial mask
  expect(maskAccountTail('')).toBe('');
});

test('parseRootzdClients reads the ceremony summary — policy, known, pending, fail-closed', () => {
  // The daemon's exact wire (pending_summary): OK head carries the count
  // + the prompt policy; rows are known/pending with the notice id.
  const list = [
    'OK 2 known, prompt every connect',
    'known ab12cd34 — Laptop browser (web) since 1766491234',
    'no clients waiting for approval',
  ].join('\n');
  expect(parseRootzdClients(list)).toEqual({
    ok: true,
    everyPrompt: true,
    known: [{ id: 'ab12cd34', name: 'Laptop browser', type: 'web', since: 1766491234 }],
    pending: [],
  });

  const pending = [
    'OK 1 known, prompt new clients',
    'known ab12cd34 — K (web) since 42',
    '1 client(s) waiting:',
    'pending ef567890 — Stranger (web) 42s left',
  ].join('\n');
  const parsed = parseRootzdClients(pending);
  expect(parsed.ok).toBe(true);
  expect(parsed.everyPrompt).toBe(false);
  expect(parsed.known).toEqual([{ id: 'ab12cd34', name: 'K', type: 'web', since: 42 }]);
  expect(parsed.pending).toEqual([{ id: 'ef567890', name: 'Stranger', type: 'web', leftSec: 42 }]);

  // Fail-closed: any non-OK first line is the honest unavailable state —
  // never a guessed list (the daemon's ERR reaches the user verbatim).
  const bad = parseRootzdClients('ERR daemon not reachable');
  expect(bad.ok).toBe(false);
  expect(bad.known).toEqual([]);
  expect(bad.pending).toEqual([]);
  expect(bad.raw).toBe('ERR daemon not reachable');

  // Forward-compat: unknown trailing lines are ignored, never fatal.
  const future = parseRootzdClients('OK 0 known, prompt new clients\nsome future field\n');
  expect(future.ok).toBe(true);
  expect(future.known).toEqual([]);
  expect(future.pending).toEqual([]);
});

test('parseRootzdMarriage reads the marker + device_id, fail-closed', () => {
  const id = 'aa95e62b5fcf916a42d225db58e0d76259428edab110094f0b75dd29d610f4ce';
  expect(parseRootzdMarriage(`2610495395410159\n${id}\n`)).toEqual({ account: '2610495395410159', deviceId: id });
  // paired marker missing (fresh install) — only the id came back
  expect(parseRootzdMarriage(`${id}\n`)).toEqual({ account: null, deviceId: id });
  // nothing readable
  expect(parseRootzdMarriage('')).toEqual({ account: null, deviceId: null });
  // garbage never invents a marriage
  expect(parseRootzdMarriage('not a marriage\n1234\n')).toEqual({ account: null, deviceId: null });
});

test('parseRootzdSwitchOutcome speaks the rootzd CLI contract honestly', () => {
  expect(parseRootzdSwitchOutcome('OK switched to ••••• ••••• ••••• 0159 — device 4a53… → aa95…, old identity archived; daemon restarting')).toEqual({
    ok: true,
    message: 'switched to ••••• ••••• ••••• 0159 — device 4a53… → aa95…, old identity archived; daemon restarting',
  });
  expect(parseRootzdSwitchOutcome('ERR that account has no plan time — the relay lane is plan-gated (add plan time to it, then switch again) (HTTP 402) — nothing changed on the device')).toEqual({
    ok: false,
    message: 'that account has no plan time — the relay lane is plan-gated (add plan time to it, then switch again) (HTTP 402) — nothing changed on the device',
  });
  expect(parseRootzdSwitchOutcome('ERR already paired to this account — nothing to switch')).toEqual({
    ok: false, message: 'already paired to this account — nothing to switch' });
  // unknown output — surfaced verbatim, never guessed
  expect(parseRootzdSwitchOutcome('   ')).toEqual({ ok: false, message: 'no answer from rootzd' });
  expect(parseRootzdSwitchOutcome('rootzd: weird')).toEqual({ ok: false, message: 'rootzd: weird' });
});

test('parseAccountState rejects malformed payloads', () => {
  expect(parseAccountState(null)).toBeNull();
  expect(parseAccountState({})).toBeNull(); // no ok
  expect(parseAccountState({ ok: true, account_number: '123', credit_days: 0, guru_balance: '0' })).toBeNull();
  expect(parseAccountState({ ok: true, account_number: '1234567890123456', credit_days: -1, guru_balance: '0' })).toBeNull();
  expect(parseAccountState({ ok: true, account_number: '1234567890123456', credit_days: 0, guru_balance: '12.4' })).toBeNull();
  expect(parseAccountState({ ok: false, account_number: '1234567890123456', credit_days: 0, guru_balance: '0' })).toBeNull();
});

test('billingChipState kills the dead dash (owner order 2026-12-27)', () => {
  // loaded → the 6-decimal split (main + sup), never a dash
  expect(billingChipState('1.336501', true)).toEqual({ kind: 'balance', main: '1.33', sup: '6501' });
  expect(billingChipState('0.000000', true)).toEqual({ kind: 'balance', main: '0.00', sup: '0000' });
  // no account on the phone → the setup label state (tap opens the account modal)
  expect(billingChipState(null, false)).toEqual({ kind: 'setup' });
  // account present, balance not yet resolved (in flight or the one-shot failed) → pending, not a dead dash
  expect(billingChipState(null, true)).toEqual({ kind: 'pending' });
});

test('formatGuruBalance renders µGURU as padded 6-decimal GURU', () => {
  expect(formatGuruBalance('12400000')).toBe('12.400000'); // the old mock, now real
  expect(formatGuruBalance('5000000')).toBe('5.000000'); // $5 pack
  expect(formatGuruBalance('0')).toBe('0.000000');
  expect(formatGuruBalance('525')).toBe('0.000525'); // the cheap Sage turn, exact
  expect(formatGuruBalance('1234567')).toBe('1.234567');
  expect(formatGuruBalance('214748364700')).toBe('214748.364700'); // beyond GraphQLInt, string math holds
  expect(formatGuruBalance('garbage')).toBe('0.000000');
});

test('parseReferralFields: the r.38/r.79 referral wire — code + µGURU earned', () => {
  expect(parseReferralFields({ ok: true, referral_code: 'ABC234', referral_earned: '500000' })).toEqual({ code: 'ABC234', earned: '0.500000' });
  expect(parseReferralFields({ ok: true, referral_code: 'abc234', referral_earned: '0' })).toBeNull(); // canonical wire form is UPPERCASE — strict, no silent transforms
  // fail-closed: no code (salt unset) → no card, never an invented code
  expect(parseReferralFields({ ok: true, referral_code: null, referral_earned: '0' })).toBeNull();
  expect(parseReferralFields({ ok: true })).toBeNull();
  expect(parseReferralFields({ ok: false, referral_code: 'ABC234' })).toBeNull();
  expect(parseReferralFields(null)).toBeNull();
  expect(parseReferralFields({ ok: true, referral_code: 'TOOLONG99', referral_earned: '1' })).toBeNull();
  expect(parseReferralFields({ ok: true, referral_code: 'AB23', referral_earned: '1' })).toBeNull();
  expect(parseReferralFields({ ok: true, referral_code: 'ABC234', referral_earned: 'junk' })).toEqual({ code: 'ABC234', earned: '0.000000' });
});

test('parseReferralHistory: the per-friend wire (GET /v1/referrals/{n}) — masked rows, r.79 milestone semantics', () => {
  const body = {
    ok: true,
    referrals: [
      {
        masked_account: '•••• 1234',
        bound_at: '2026-12-22T01:23:45Z',
        milestones: [
          { key: 'scan', at: '2026-12-22T02:00:00Z', credited_micro_guru: '500000' },
          { key: 'monthly', at: null, credited_micro_guru: null },
          { key: 'guardian_pro', at: '2026-12-24T02:00:00Z', credited_micro_guru: null },
          { key: 'stellar_launch', at: '2026-12-25T02:00:00Z', credited_micro_guru: '1' },
        ],
      },
      { masked_account: '•••• 9876', bound_at: '2026-12-21T01:23:45Z', milestones: [] },
    ],
  };
  expect(parseReferralHistory(body)).toEqual([
    {
      maskedAccount: '•••• 1234',
      boundAt: '2026-12-22',
      milestones: [
        { key: 'scan', at: '2026-12-22', creditedMicro: '500000' },
        { key: 'monthly', at: null, creditedMicro: null },
        { key: 'guardian_pro', at: '2026-12-24', creditedMicro: null },
        { key: 'stellar_launch', at: '2026-12-25', creditedMicro: '1' },
      ],
    },
    { maskedAccount: '•••• 9876', boundAt: '2026-12-21', milestones: [] },
  ]);
  expect(parseReferralHistory({ ok: true, referrals: [] })).toEqual([]);
  // non-conforming shapes → null (the honest pending line, never rows)
  expect(parseReferralHistory(null)).toBeNull();
  expect(parseReferralHistory({})).toBeNull();
  expect(parseReferralHistory({ ok: false, referrals: [] })).toBeNull();
  expect(parseReferralHistory({ ok: true })).toBeNull();
  expect(parseReferralHistory({ ok: true, referrals: 'nope' })).toBeNull();
  // malformed rows/milestones are skipped, never guessed into shape
  const parsed = parseReferralHistory({
    ok: true,
    referrals: [null, { masked_account: 5 }, { masked_account: '•••• 0000', milestones: [null, { key: '' }, { key: 'scan', at: '', credited_micro_guru: '' }] }],
  });
  expect(parsed).toEqual([
    { maskedAccount: '—', boundAt: '—', milestones: [] },
    { maskedAccount: '•••• 0000', boundAt: '—', milestones: [{ key: 'scan', at: null, creditedMicro: null }] },
  ]);
});

test('backupExpiryHoursLeft: the r.78 LITE 72h countdown clock', () => {
  const now = Date.parse('2026-12-19T12:00:00Z');
  expect(backupExpiryHoursLeft('2026-12-20T18:00:00Z', now)).toBe(30); // 30h out
  expect(backupExpiryHoursLeft('2026-12-22T11:59:00Z', now)).toBe(72); // 71h59m rounds up
  expect(backupExpiryHoursLeft('2026-12-19T00:00:00Z', now)).toBe(0); // expired, not yet pruned
  // permanent (PRO) rows: null — no countdown line at all
  expect(backupExpiryHoursLeft(null, now)).toBeNull();
  expect(backupExpiryHoursLeft(undefined, now)).toBeNull();
  expect(backupExpiryHoursLeft('', now)).toBeNull();
  expect(backupExpiryHoursLeft('not-a-date', now)).toBeNull();
});


// ==== In-app update lane (owner order 2026-12-20 late, consent-first) ====

test('remoteVersionCodeFromTag: rule-10 date convention, fail-closed', () => {
  expect(remoteVersionCodeFromTag('v26.12.21')).toBe(20261221);
  expect(remoteVersionCodeFromTag('v26.12.3')).toBe(20261203);
  expect(remoteVersionCodeFromTag('v26.1.5')).toBe(20260105);
  // anything not a vYY.M.D tag → null, never a prompt
  expect(remoteVersionCodeFromTag('26.12.21')).toBeNull();
  expect(remoteVersionCodeFromTag('v26.12')).toBeNull();
  expect(remoteVersionCodeFromTag('v26.12.21.5')).toBeNull();
  expect(remoteVersionCodeFromTag('')).toBeNull();
});

test('parseLatestRelease: flavor-matched asset pick, fail-closed on drift', () => {
  const latest = {
    tag_name: 'v26.12.22',
    body: "build boilerplate.\n\n## What's new in 26.12.22\n\nThe update sheet ships.",
    assets: [
      {
        name: 'app-fdroid-release.apk',
        browser_download_url: 'https://example/f.apk',
        size: 14316138,
      },
      {
        name: 'app-appstore-release.apk',
        browser_download_url: 'https://example/a.apk',
        size: 14316182,
      },
    ],
  };
  expect(parseLatestRelease(latest, 'fdroid')).toEqual({
    tag: 'v26.12.22',
    versionCode: 20261222,
    notes: "The update sheet ships.",
    apkUrl: 'https://example/f.apk',
    apkBytes: 14316138,
  });
  expect(parseLatestRelease(latest, 'appstore')?.apkUrl).toBe('https://example/a.apk');
  // missing flavor asset → null (never download the wrong binary)
  const fdroidOnly = { ...latest, assets: latest.assets.slice(0, 1) };
  expect(parseLatestRelease(fdroidOnly, 'appstore')).toBeNull();
  // shape drift → null
  expect(parseLatestRelease(null, 'appstore')).toBeNull();
  expect(parseLatestRelease({ tag_name: 'not-a-tag' }, 'appstore')).toBeNull();
  expect(parseLatestRelease({ tag_name: 'v26.12.22' }, 'appstore')).toBeNull(); // no assets
});

test("releaseNotesText: the Whats-new section, markdown stripped", () => {
  const body = "Release build of the Android edition, built from abc123.\n\n## What's new in 26.12.22\n\nThe update sheet ships. **Bold** and `code` are stripped.\n\n### Details\n- row one";
  expect(releaseNotesText(body)).toBe("The update sheet ships. Bold and code are stripped.\n\nDetails\n- row one");
  expect(releaseNotesText('no section here')).toBeNull();
  expect(releaseNotesText("## What's new\n\n")).toBeNull(); // empty section → null
});

test('shouldPromptUpdate: strictly newer AND not the skipped version', () => {
  expect(shouldPromptUpdate(20261222, 20261221, null)).toBe(true);
  expect(shouldPromptUpdate(20261222, 20261221, 20261222)).toBe(false); // user skipped it
  expect(shouldPromptUpdate(20261221, 20261221, null)).toBe(false); // same build
  expect(shouldPromptUpdate(20261220, 20261221, null)).toBe(false); // older
  expect(shouldPromptUpdate(null, 20261221, null)).toBe(false); // unparsable remote
});

test('installerIsPlay: only the Play store suppresses the prompt', () => {
  expect(installerIsPlay('com.android.vending')).toBe(true);
  expect(installerIsPlay('com.fdroid.fdroid')).toBe(false);
  expect(installerIsPlay(null)).toBe(false);
});

// ---------------------------------------------------------------------------
// The GURU History parsers (owner orders 2026-12-28: the header GURU chip
// opens the usage/billing history — POST /v1/guru balance + 20-row ledger).
// ---------------------------------------------------------------------------

test('parseGuruStatement: the wire shape, µGURU strings kept verbatim', () => {
  const body = {
    ok: true,
    account_number: '1234 5678 9012 3456',
    guru_balance: '1336501',
    recent: [
      {
        delta: '-330000',
        balance_after: '1336501',
        kind: 'agent_turn',
        service: 'elder',
        reference: 'ai:req_abc',
        created_at: '2026-12-28T00:13:17.000Z',
      },
      {
        delta: '2500000',
        balance_after: '1666501',
        kind: 'purchase',
        service: null,
        reference: 'pay_123',
        created_at: '2026-12-27T18:00:00.000Z',
      },
      { delta: '150000', balance_after: '4166501', kind: 'referral', service: 'referral:first_scan', reference: '9999...', created_at: '2026-12-20T10:00:00.000Z' },
    ],
  };
  const parsed = parseGuruStatement(body);
  expect(parsed?.balanceMicro).toBe('1336501');
  expect(parsed?.rows).toHaveLength(3);
  expect(parsed?.rows[0]).toEqual({
    deltaMicro: '-330000',
    balanceAfterMicro: '1336501',
    kind: 'agent_turn',
    agent: 'elder',
    createdAtIso: '2026-12-28T00:13:17.000Z',
  });
  expect(parsed?.rows[1].kind).toBe('purchase');
  expect(parsed?.rows[1].agent).toBeNull();
  expect(parsed?.rows[2].kind).toBe('referral');
});

test('parseGuruStatement: non-conforming shapes are null, malformed rows skipped', () => {
  expect(parseGuruStatement(null)).toBeNull();
  expect(parseGuruStatement({})).toBeNull(); // no ok
  expect(parseGuruStatement({ ok: false, guru_balance: '1' })).toBeNull();
  expect(parseGuruStatement({ ok: true, guru_balance: '1.5' })).toBeNull(); // not integer µGURU
  const parsed = parseGuruStatement({
    ok: true,
    guru_balance: '0',
    recent: [
      { delta: 'oops', balance_after: '1', kind: 'purchase', created_at: '' }, // skipped
      { delta: '100', balance_after: '100', kind: 'unknown_kind', created_at: 'x' }, // kept as unknown
      'garbage', // skipped
    ],
  });
  expect(parsed?.rows).toHaveLength(1);
  expect(parsed?.rows[0].kind).toBe('unknown');
  expect(parsed?.rows[0].agent).toBeNull();
  // The turn agent slug only rides agent_turn rows.
  expect(parseGuruStatement({ ok: true, guru_balance: '0', recent: [{ delta: '1', balance_after: '1', kind: 'purchase', service: 'sage' }] })?.rows[0].agent).toBeNull();
});

test('ledgerClassOf: kind + agent slug drive the display class', () => {
  const row = (kind: string, service: string | null) =>
    ({ deltaMicro: '1', balanceAfterMicro: '1', kind, agent: kind === 'agent_turn' && (service === 'sage' || service === 'elder') ? (service as 'sage' | 'elder') : null, createdAtIso: '' } as GuruLedgerRow);
  expect(ledgerClassOf(row('purchase', null))).toBe('topup');
  expect(ledgerClassOf(row('agent_turn', 'sage'))).toBe('turn_sage');
  expect(ledgerClassOf(row('agent_turn', 'elder'))).toBe('turn_elder');
  expect(ledgerClassOf(row('agent_turn', null))).toBe('other');
  expect(ledgerClassOf(row('referral', null))).toBe('referral');
  expect(ledgerClassOf(row('redeem', null))).toBe('voucher');
  expect(ledgerClassOf(row('weird', null))).toBe('other');
});

test('formatGuruDelta: signed 6-decimal display, point inserted, never Number()', () => {
  expect(formatGuruDelta('-330000')).toBe('−0.330000');
  expect(formatGuruDelta('2500000')).toBe('+2.500000');
  expect(formatGuruDelta('0')).toBe('+0.000000');
  expect(formatGuruDelta('-1')).toBe('−0.000001');
  expect(formatGuruDelta('abc')).toBe('+0.000000');
  expect(formatGuruDelta('')).toBe('+0.000000');
});

test('statementWhen: locale-neutral local stamp; malformed → empty', () => {
  const when = statementWhen('2026-12-28T00:13:17.000Z');
  expect(/^[0-9]{4}-[0-9]{2}-[0-9]{2} [0-9]{2}:[0-9]{2}$/.test(when)).toBe(true);
  expect(statementWhen('not a date')).toBe('');
});

test('planCoverageOf: current + covered tiers (PRO covers LITE)', () => {
  expect(planCoverageOf({ rootzLiteDays: 0, rootzProDays: 0, guardianLiteDays: 0, guardianProDays: 0 })).toEqual({});
  expect(planCoverageOf({ rootzLiteDays: 30, rootzProDays: 0, guardianLiteDays: 0, guardianProDays: 0 })).toEqual({
    'rootz-lite': 'current',
  });
  expect(planCoverageOf({ rootzLiteDays: 0, rootzProDays: 365, guardianLiteDays: 0, guardianProDays: 0 })).toEqual({
    'rootz-pro': 'current',
    'rootz-lite': 'covered',
  });
  expect(
    planCoverageOf({ rootzLiteDays: 30, rootzProDays: 365, guardianLiteDays: 30, guardianProDays: 365 }),
  ).toEqual({
    'rootz-pro': 'current',
    'rootz-lite': 'current',
    'guardian-pro': 'current',
    'guardian-lite': 'current',
  });
  expect(planCoverageOf({ rootzLiteDays: 0, rootzProDays: 0, guardianLiteDays: 0, guardianProDays: 365 })).toEqual({
    'guardian-pro': 'current',
    'guardian-lite': 'covered',
  });
});
