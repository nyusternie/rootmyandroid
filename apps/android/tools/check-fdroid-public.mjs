// apps/android/tools/check-fdroid-public.mjs
// Is com.rootmyandroid live on f-droid.org yet? The fdroiddata MR !58486
// merged 2026-12-03T20:45:16Z (verified via the GitLab API); the F-Droid
// build server must still build v26.11.30 from source and cycle it into
// the repo index before the package page appears. Both probes must say
// PUBLIC: the JSON API ({"error":"NOT_FOUND"} until indexed) and the
// human package page (404 until live). Owner order 2026-12-04: the
// v26.12.3 release tag waits until this prints PUBLIC.
//
// Usage: node apps/android/tools/check-fdroid-public.mjs
const PKG = 'com.rootmyandroid';
const base = `https://f-droid.org`;

const api = await fetch(`${base}/api/v1/packages/${PKG}`).then(
  (r) => r.status,
  () => 'fetch-error',
);
const page = await fetch(`${base}/en/packages/${PKG}/`).then(
  (r) => r.status,
  () => 'fetch-error',
);
const live = api === 200 && page === 200;
console.log(`API  : HTTP ${api}${api === 200 ? '' : '  (not indexed yet)'}`);
console.log(`Page : HTTP ${page}${page === 200 ? '' : '  (not live yet)'}`);
console.log(live ? 'PUBLIC — cut the v26.12.3 release' : 'PENDING — hold the release tag');
process.exit(live ? 0 : 1);
