/**
 * Pure-logic tests for apps.ts (App Manager): rootzd JSON contract
 * parsing, uninstall eligibility, search/sort/summary helpers. The
 * fixture mirrors the real `rootzd apps --json` shape with byte values
 * captured on redfin 2026-11-28 (du KiB × 1024 — see
 * apps/rootzd/tests/fixtures/du-user0-redfin-20261128.txt). JSON-import
 * pattern per scan.test.ts — the RN tsconfig has no Node globals.
 */
import fixtureJson from './fixtures/apps/rootzd-apps-redfin-2026-11-28.json';

import {
  canUninstall,
  dataBytesOf,
  filterApps,
  parseRootzdAppsJson,
  parseRootzdDetailJson,
  sortAppsByLabel,
  summarizeApps,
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

// ---- dataBytesOf (the root-join) ----

test('dataBytesOf joins the rootzd map honestly', () => {
  const sizes = parseRootzdAppsJson(FIXTURE)!;
  const magisk = app({ package: 'com.topjohnwu.magisk', label: 'Magisk' });
  const unknown = app({ package: 'com.not.present', label: 'Ghost' });
  expect(dataBytesOf(magisk, sizes)).toBe(312320);
  expect(dataBytesOf(unknown, sizes)).toBeNull();
  expect(dataBytesOf(magisk, null)).toBeNull();
});
