// apps/android/tools/check-fdroid-public.mjs
// Is com.rootmyandroid live on f-droid.org yet? The fdroiddata MR !58486
// merged 2026-12-03T20:45:16Z (verified via the GitLab API); the F-Droid
// build server must still build v26.11.30 from source and cycle it into
// the repo index before the package page appears. Both probes must say
// PUBLIC: the JSON API ({"error":"NOT_FOUND"} until indexed) and the
// human package page (404 until live). Owner order 2026-12-04: the
// v26.12.3 release tag waits until this prints PUBLIC.
//
// EARLY probes (owner order 2026-12-04, "add the probes"): the site
// pages lag the repo layer, so two repo-side signals fire first —
//   Repo APK  — https://f-droid.org/repo/<pkg>_<versionCode>.apk flips
//                404 -> 200 the moment the binary lands (binaries upload
//                together with the index; measured 2026-12-04).
//   entry.json — https://f-droid.org/repo/entry.json carries the index
//                deploy ledger: "timestamp" (ms epoch) of the CURRENT
//                deploy plus a rolling "diffs" map of the last ~10
//                deploys (maxAge 14 days). A "timestamp" newer than
//                the previous probe means a publish cycle JUST ran —
//                the tripwire that says "look again now". Cadence
//                measured 2026-12-04 from the ledger: 43–95h between
//                deploys, median ~57h.
// The early probes are informational on stdout; the exit code still
// keys on the SITE layer only (both site probes 200 = PUBLIC).
//
// Usage: node apps/android/tools/check-fdroid-public.mjs
const PKG = 'com.rootmyandroid';
const VERSION_CODE = '20261130'; // CurrentVersionCode in the fdroiddata recipe
const base = `https://f-droid.org`;
const MERGE_AT = Date.parse('2026-12-03T20:45:16Z'); // MR !58486 merged

const api = await fetch(`${base}/api/v1/packages/${PKG}`).then(
  (r) => r.status,
  () => 'fetch-error',
);
const page = await fetch(`${base}/en/packages/${PKG}/`).then(
  (r) => r.status,
  () => 'fetch-error',
);
const repoApk = await fetch(`${base}/repo/${PKG}_${VERSION_CODE}.apk`, {
  method: 'HEAD',
}).then(
  (r) => r.status,
  () => 'fetch-error',
);
const entry = await fetch(`${base}/repo/entry.json`)
  .then((r) => (r.ok ? r.json() : null))
  .catch(() => null);
let deployLine = 'Index : entry.json unreadable';
if (entry && Number.isFinite(entry.timestamp)) {
  const deployed = new Date(entry.timestamp);
  const ageH = ((Date.now() - entry.timestamp) / 3600000).toFixed(1);
  const postMerge = entry.timestamp >= MERGE_AT;
  const nDiffs = entry.diffs ? Object.keys(entry.diffs).length : 0;
  deployLine =
    `Index : deployed ${deployed.toISOString().replace('.000Z', 'Z')} ` +
    `(${ageH}h ago, ${nDiffs} deploys retained) ` +
    (postMerge ? '— deploy is POST-merge' : '— deploy predates the merge');
}

// Site layer = the release gate. Repo layer = early warning.
const live = api === 200 && page === 200;
const landing = repoApk === 200 && !live;
console.log(`API  : HTTP ${api}${api === 200 ? '' : '  (not indexed yet)'}`);
console.log(`Page : HTTP ${page}${page === 200 ? '' : '  (not live yet)'}`);
console.log(`Repo APK: HTTP ${repoApk}${repoApk === 200 ? '  (binary landed in the repo)' : '  (binary not in the repo yet)'}`);
console.log(deployLine);
if (live) console.log('PUBLIC — cut the v26.12.3 release');
else if (landing) console.log('LANDING — binary is in the repo, site pages catching up: re-run soon');
else console.log('PENDING — hold the release tag');
process.exit(live ? 0 : 1);
