<!-- docs/HANDOFF-2027-01-01-BADGE-INTEGRATION.md -->
# HANDOFF — 2027-01-01 — badge art COMPLETE 11/11 + the 14 → 11 catalog integration

**From:** the media lane (`rootmyandroid-media` commit `7325b47`, deploy
`8665f6e0`) · **To:** the web + android lane
**Status:** the badge art program is **COMPLETE — 11/11 catalog ids live**
at `https://media.rootmyandroid.com/img/badges/<id>.png` + the
`missing.png` fallback. The owner asked for this handoff to complete the
monorepo integration. **No client code change is needed for the art
itself** (the fixed URL pattern already loads every id); the open items
below are the 14 → 11 catalog cleanup in the client sources/tests + the
live verification.

## §1 — The catalog review (14 → 11, API `b9632a4`)

- **REMOVED** (no tracking rail, no art ever generated): `scholar`,
  `hands_free`, `path_finder`.
- `scanner` ladder revised **1 / 3 / second device / 10 / 15 scans**;
  `rooted` rung 5 = **"Rooted for 3 days"**.
- **The 11 code-owned ids** (`rootmyandroid-api/src/lib/badges.js` @
  `b9632a4`; clients render from `POST /v1/badges` and never hardcode
  objectives): `scanner`, `first_steps`, `rooted`, `guru_student`,
  `backup_believer`, `bridge`, `evangelist`, `collector`, `patron`,
  `under_hood`, `follow`.
- Record: `docs/HANDOFF-2027-01-01-v27.1.1-release-cut.md` §"The badge
  review".

## §2 — The 11 live badge PNGs (all live-verified 2027-01-01)

Base URL: `https://media.rootmyandroid.com/img/badges/` — every URL HTTP
200, `content-type: image/png`, `access-control-allow-origin: *`,
`cache-control: public, max-age=31536000, immutable`, live md5 == local.

| id | Badge | URL | bytes | md5 |
| --- | --- | --- | --- | --- |
| `rooted` | The Rooted | https://media.rootmyandroid.com/img/badges/rooted.png | 363,683 | `7312120e26198707e0b8175f106a7d38` |
| `scanner` | The Scanner | https://media.rootmyandroid.com/img/badges/scanner.png | 368,502 | `9d4046e4a8c0ecc7e41f1f4e53460dfb` |
| `follow` | The Follow (v2) | https://media.rootmyandroid.com/img/badges/follow.png | 367,746 | `999a53bff134464ca556562af3ce7565` |
| `first_steps` | First Steps | https://media.rootmyandroid.com/img/badges/first_steps.png | 352,472 | `16567a159415500efa4576b557ea7b5f` |
| `guru_student` | Guru Student | https://media.rootmyandroid.com/img/badges/guru_student.png | 372,847 | `68c5796f0bca2e5049db404159e57416` |
| `backup_believer` | Backup Believer | https://media.rootmyandroid.com/img/badges/backup_believer.png | 352,972 | `ad737cdbc796b26264b553bc180f1053` |
| `bridge` | The Bridge | https://media.rootmyandroid.com/img/badges/bridge.png | 360,440 | `9b9d7855e6a299a6a0596fcd1434f3f5` |
| `evangelist` | The Evangelist | https://media.rootmyandroid.com/img/badges/evangelist.png | 382,158 | `f1816d29aaf56038047e9b883413a5e5` |
| `collector` | Device Collector | https://media.rootmyandroid.com/img/badges/collector.png | 355,238 | `cf05c3b7ec4d7b332e5590742695d012` |
| `patron` | The Patron | https://media.rootmyandroid.com/img/badges/patron.png | 378,730 | `2bdfe312b85699d7666158e53529da7a` |
| `under_hood` | Under the Hood | https://media.rootmyandroid.com/img/badges/under_hood.png | 384,567 | `28619b96f9c50f71ef647223eb76f87f` |
| `missing` (fallback) | — | https://media.rootmyandroid.com/img/badges/missing.png | 130,402 | `31d1caa04eb5f370bb00553735a3ffdf` |

All 12 files are 512×512 RGBA, transparent corners, the same squircle
frame + dark double-frame medallion; one asset per badge, greyed state is
the programmatic filter (never a second asset). Media manifest: count
**216**, bytes **79,379,072**, md5
`22ba6849f29b0c8184dc36997fdc9090` (media repo `7325b47`, deploy
`8665f6e0`). Media record:
`rootmyandroid-media/docs/HANDOFF-2027-01-01-BADGE-ART-COMPLETE.md`.

## §3 — Already wired (v27.1.1, verified in the sources)

- **Remote art URL builder:** `apps/android/badges.ts`
  (`BADGE_MEDIA_BASE = 'https://media.rootmyandroid.com/img/badges'`,
  `badgeArtUrl(id) = ${BADGE_MEDIA_BASE}/${encodeURIComponent(id)}.png`)
  and the web twin in `apps/web/src/lib/badges.ts`.
- **Fallback:** local bundled `apps/web/public/img/badge-missing.png` +
  `apps/android/assets/badge-missing.png` — both md5
  `31d1caa04eb5f370bb00553735a3ffdf` == the media `missing.png` (verified
  2027-01-01).
- **UI (v27.1.1 release):** 96 dp / 96 px art slot, stars above art, the
  badge bottom sheet, the Follow gate, `orderBadges` pins The Rooted
  index 1 + The Follow index 2, RN 0.88 `filter: 'grayscale(1)
  opacity(0.45)'` for locked cards (web CSS filter), one-attempt
  `onerror` → fallback, no retry loop.
- **Zero client code change for the 7 new badges:** the clients already
  request `<id>.png` for every catalog id, so all 7 new PNGs load on
  next load with no code edit; the 3 removed ids simply never appear in
  the wire catalog.

## §4 — What the monorepo team needs to complete the integration

### 4.1 The 14 → 11 catalog cleanup (client sources + tests) — DONE on
the `badge-integration` branch (`8bcf21b`; see
docs/HANDOFF-2027-01-01-badge-integration-concierge.md §1)

The clients render from the wire (so the 3 removed badges drop out
automatically), but stale "14-badge" comments and 14-id test fixtures
still list the removed ids. Exact locations at monorepo master `1b6998c`:

- `apps/web/src/lib/badges.ts:2` — "the code-owned 14-badge catalog"
- `apps/web/src/lib/api.js:153` — "code-owned 14-badge catalog"
- `apps/web/src/styles/global.css:2638` — "The 14-badge grid"
- `apps/web/src/lib/badges.test.ts` — 14-id fixture lists including
  `scholar`, `hands_free`, `path_finder` at lines 124–126, 137–139,
  146–148, 181–183
- `apps/android/badges.ts:2` — "the code-owned 14-badge catalog"
- `apps/android/screens/RewardsScreen.tsx:5` — "14-badge grid"
- `apps/android/App.tsx:296` — "14-badge grid"
- `apps/android/__tests__/badges.test.ts` — 14-id fixture lists at lines
  130–132, 143–145, 152–154, 202–204
- `docs/HANDOFF-2026-12-31-BADGE-ART-HYBRID-REMOTE.md` — the remaining-10
  / 14-catalog lines (the media repo copy is synced to 11/11; sync this
  copy too)

Update the comments to "11-badge catalog" and the test fixtures to the
11 ids (`scanner`, `first_steps`, `rooted`, `guru_student`,
`backup_believer`, `bridge`, `evangelist`, `collector`, `patron`,
`under_hood`, `follow`) — the tests are pure parse/merge/order tests and
pass against any catalog; this is a fixture/comment sync, not a
behavior change. Run the normal gates (web astro check + tests + build;
android jest + tsc + eslint).

### 4.2 Live verification (web + Android)

1. **Web `/rewards`:** the grid renders **11 cards** from `POST /v1/badges`
   (no `scholar` / `hands_free` / `path_finder`), stars above art, the
   badge bottom sheet opens; every `<img class="badge-art">` loads
   `https://media.rootmyandroid.com/img/badges/<id>.png` (no `onerror`
   fallback swap for any of the 11); locked cards carry the grey filter;
   the fallback still swaps when a URL is forced to 404.
2. **Android Rewards screen:** same 11 cards; the 7 new PNGs render (the
   previously missing fallback is gone from `guru_student`,
   `backup_believer`, `bridge`, `evangelist`, `collector`, `patron`,
   `under_hood`); locked art greyed via the RN `filter` style; the
   Follow card keeps the v2 frame.
3. **Quick URL check** (any host):
   ```
   for id in rooted scanner follow first_steps guru_student backup_believer bridge evangelist collector patron under_hood missing; do
     curl -sI "https://media.rootmyandroid.com/img/badges/$id.png" | grep -iE "^HTTP|content-length|cache-control|access-control-allow-origin"
   done
   ```
   Expect 200, `image/png`, `content-length` == the table bytes, CORS `*`,
   `immutable`.

### 4.3 No CI for this handoff

This handoff is docs-only (CI-silent). The §4.1 code/test cleanup is the
monorepo team's normal gated lane (no media-lane push touches apps/).
