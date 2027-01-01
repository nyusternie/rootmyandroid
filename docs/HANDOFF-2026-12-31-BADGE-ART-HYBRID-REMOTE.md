<!-- docs/HANDOFF-2026-12-31-BADGE-ART-HYBRID-REMOTE.md -->
# HANDOFF — WEB + APP — badge art: HYBRID, remote URLs, missing-badge fallback, UI guidance — 2026-12-31

> **2027-01-01 — the badge review (owner, one-at-a-time):** the catalog went 14 → 11 badges — `scholar`, `hands_free`, `path_finder` REMOVED (no tracking rail, no art); `scanner` ladder revised 1 / 3 / second device / 10 / 15 scans; `rooted` rung 5 = "Rooted for 3 days". **Art state: 11/11 live — COMPLETE** (`rooted`, `scanner`, `follow` v2, `first_steps` + the 7 generated 2027-01-01: `guru_student`, `backup_believer`, `bridge`, `evangelist`, `collector`, `patron`, `under_hood`) + `missing.png`; **remaining 0**. **Integration handoff: `docs/HANDOFF-2027-01-01-BADGE-INTEGRATION.md`** (the 11-badge art table + the 14 → 11 client cleanup list). See `docs/HANDOFF-2027-01-01-v27.1.1-release-cut.md`.

**From:** the media lane (`rootmyandroid-media` commit with the published
first set) · **To:** the web + android lane
**Owner orders (2026-12-31, this session):**
- **HYBRID images** — "we will proceed with the HYBRID images". The
  delivered art is the hybrid look (AI raster scene inside the
  vector-drawn squircle frame), baked to a single PNG per badge. This
  supersedes the earlier RASTER pick for delivery.
- **Remote URLs** — "i want them loaded REMOTELY from
  media.rootmyandroid.com" / "we will use remote urls".
- **Missing-badge fallback** — "if there is a connection issue, then just
  fallback to a generic BADGE (MISSING) GRAPHIC".
- **Slot size** — "NO! THAT IS GOING TO CHANGE, I DO NOT LIKE HOW SMALL
  THEY ARE NOW". The current 49 dp mobile / 56 px web slot is too small.
- **UI update** — "THEY WILL UPDATE THEIR UI, BASED ON OUR
  GUIDANCE/RECOMMENDATIONS".
- **Mobile grey state** — the media lane supplies the recommendation
  below (owner: "you will have to figure that out").
- **No CI** for badges — this handoff is docs-only (CI-silent).

## §1 — Published remote assets (live-verified 2026-12-31)

Base URL: `https://media.rootmyandroid.com/img/badges/`

| id | URL | bytes | md5 | dims |
| --- | --- | --- | --- | --- |
| `rooted` | `https://media.rootmyandroid.com/img/badges/rooted.png` | 363,683 | `7312120e26198707e0b8175f106a7d38` | 512×512 RGBA |
| `scanner` | `https://media.rootmyandroid.com/img/badges/scanner.png` | 368,502 | `9d4046e4a8c0ecc7e41f1f4e53460dfb` | 512×512 RGBA |
| `follow` | `https://media.rootmyandroid.com/img/badges/follow.png` | 367,746 | `999a53bff134464ca556562af3ce7565` | 512×512 RGBA |
| `first_steps` | `https://media.rootmyandroid.com/img/badges/first_steps.png` | 352,472 | `16567a159415500efa4576b557ea7b5f` | 512×512 RGBA |
| `missing` (fallback) | `https://media.rootmyandroid.com/img/badges/missing.png` | 130,402 | `31d1caa04eb5f370bb00553735a3ffdf` | 512×512 RGBA |

Live checks: HTTP 200, `content-type: image/png`,
`access-control-allow-origin: *`, `cache-control: public,
max-age=31536000, immutable`. Manifest: count 202, bytes 75,361,266
(`rootmyandroid-media/public/manifest.json`).

**Asset spec:** baked hybrid PNG, 512×512 RGBA, transparent corners;
squircle medallion (`rect x=6 y=6 w=500 h=500 rx=112`), dark tile
`#0b1118`, rim gradient cyan `#7fe3f0` → slate `#33424d` → mint
`#96d5a6`, inner hairline white 12%, top-left sheen, bottom vignette.
One asset per badge; the greyed state is programmatic (never a second
asset); no text, no stars, no baked locked/unlocked variants.

**`rooted.png`, `scanner.png`, `follow.png` (v2) + `first_steps.png`
exist today** (the filename MUST be the exact catalog id + `.png` —
underscores preserved; the media lane first published `first-steps.png`
with a hyphen and the clients' `<id>.png` request hit the 2626-byte SPA
fallback → renamed + redeployed `b5703fa0`, media repo `56ecd48`; the
naming law applied to the remaining 7 on 2027-01-01 (`guru_student.png`,
`backup_believer.png`, `bridge.png`, `evangelist.png`, `collector.png`,
`patron.png`, `under_hood.png`); The Follow landed 2026-12-31 after the mobile REWARDS
update; the owner then flagged its border as different from the first
two → scanner-seeded v2 re-bake now carries the same dark double-frame
medallion; First Steps landed 2026-12-31; media records
`rootmyandroid-media/docs/HANDOFF-2026-12-31-BADGE-FOLLOW.md` +
`rootmyandroid-media/docs/HANDOFF-2026-12-31-BADGE-FIRST-STEPS.md`).
**2027-01-01: all 11 catalog ids are live** (the 7 remaining generated
+ published: `guru_student.png`, `backup_believer.png`, `bridge.png`,
`evangelist.png`, `collector.png`, `patron.png`, `under_hood.png` — md5s
in `docs/HANDOFF-2027-01-01-BADGE-INTEGRATION.md` §2; media manifest 216
/ 79,379,072, deploy `8665f6e0`). **Remaining 0** — the art program is
complete; the 3 removed ids never got art. No client code change was
needed (fixed URL pattern `https://media.rootmyandroid.com/img/badges/<id>.png`).

## §2 — What the web + android lane changes (the recommendations)

### 2.1 Remote loading + the missing-badge fallback

- **URL builder:** `https://media.rootmyandroid.com/img/badges/${id}.png`
  where `id` is the catalog `id` from `POST /v1/badges` (the 11 code-owned
  ids: `scanner`, `first_steps`, `rooted`, `guru_student`,
  `backup_believer`, `bridge`, `evangelist`, `collector`, `patron`,
  `under_hood`, `follow` — the catalog is owned by the api; the 3 removed
  ids never appear in the wire).
- **Web:** render an `<img>` in the card art slot:
  ```html
  <img class="badge-art" src="https://media.rootmyandroid.com/img/badges/${id}.png"
       alt="" loading="lazy" decoding="async" />
  ```
  Attach an error listener (or inline `onerror`) that swaps `src` to the
  **locally bundled** fallback (next bullet) once; `this.onerror=null`
  prevents a loop.
- **Android:** render an `<Image>` in the card art slot:
  ```tsx
  const BADGE_MEDIA_BASE = 'https://media.rootmyandroid.com/img/badges';
  <Image
    source={artFailed ? require('./assets/badge-missing.png') : { uri: `${BADGE_MEDIA_BASE}/${badge.id}.png` }}
    onError={() => setArtFailed(true)}
    style={[styles.badgeArt, !unlocked && { filter: 'grayscale(1) opacity(0.45)' }]}
  />
  ```
  Reset `artFailed` when `badge.id` changes.
- **The fallback MUST be a local bundled asset.** A remote fallback URL
  fails during the same connection issue that failed the badge fetch.
  The media lane provides the file: `missing.png` (512×512 RGBA,
  130,402 B, md5 `31d1caa04eb5f370bb00553735a3ffdf`; source
  `rootmyandroid-media/tools/assets/badges/missing.svg`). Copy it into
  the web public tree (e.g. `/img/badge-missing.png`) and the Android
  assets (e.g. `apps/android/assets/badge-missing.png`). It is the same
  graphic hosted at `https://media.rootmyandroid.com/img/badges/missing.png`
  — that URL is convenience only, never the fallback path.
- **Fallback triggers:** any image load error (offline, timeout, non-200,
  unknown id, 404). One error → the local missing graphic for that
  render; no retry loop. All 11 catalog ids are live (2027-01-01) — the
  fallback only fires on a real load error (offline / timeout / non-200).
- **Fixed slot:** the fallback renders at the same slot size as the real
  art → zero layout shift.

### 2.2 Slot size — the owner ruled the current size too small

- **Current:** Android `RewardsScreen.tsx` BadgeCard slot is `h-14 w-14`
  with `border border-consoleLine bg-consoleInset` — live measured on
  the Pixel 5 (440 dpi / 2.75×) at **134×135 physical px = ~49 dp**
  (NativeWind's rem is 14, so `h-14` = 3.5 × 14 = 49 dp, not 56). Web
  `.badge-art` is `h-14 w-14` = **56 px** (CSS rem 16; `global.css`).
- **Recommendation: 96×96** (web CSS px; Android 96 dp) — 1.5× the
  current web slot, ~2× the current mobile slot; the 512 px source
  covers 96 px at 5.3× (264 physical px at 2.75× density). The owner's
  floor is 64 px; 96 px is the target.
- **Android sizing note:** because NativeWind's rem is 14, use the
  arbitrary value `h-[96px] w-[96px]` (RN px = dp) — `h-24` would be
  6 × 14 = 84 dp. On web `h-24 w-24` = 96 px (CSS rem 16).
- **Layout:** the 2-col mobile card (~178 dp wide) cannot hold a 96 dp
  art slot side-by-side with the name/pips (96 + 8 gap leaves ~50 dp of
  text; "BACKUP BELIEVER" wraps hard). Recommended mobile card: the
  96×96 art centered at the top, then the name + star pips + ladder
  below (the Follow card's gate UI stays as-is). Web 3-col cards
  (≥900 px) can keep the 96 px art side-by-side with the name/pips.
- **Remove the boxed slot frame:** Android `border border-consoleLine
  bg-consoleInset`; web `.badge-art` border + tinted background +
  `border-radius: 0.2rem` + `badge-art-{tint}` colors. The hybrid PNG is
  a self-contained dark-tile squircle with transparent corners; render
  it directly on the card surface. The placeholder glyph/tint map
  (`BADGE_ART` glyph + tint) is no longer needed for the art path.
- **Keep:** the unlocked card border `cyberYellow`, the pop animation,
  the `+1 GURU` toast (once per badge per device), the star pips (UI),
  the ladder, the Follow gate UI, the referral panels, the beacons, and
  the card grid (2-col mobile / 3-col web). Web `.badge-card-unlocked`
  drop-shadow stays on the card; the art itself needs no glow.

### 2.3 Locked grey state — programmatic on the same asset

- **Web:** keep `filter: grayscale(1); opacity: 0.45;` on the badge art
  `<img>` (the existing `.badge-card-locked .badge-art` rule,
  `apps/web/src/styles/global.css`). Unlocked = no filter (full color).
- **Android:** the current `styles.lockedArt = { opacity: 0.45 }` only
  dims the colored glyph — it does not desaturate. RN 0.88 (the app has
  `newArchEnabled=true`, `android/gradle.properties:27`) supports the
  `filter` style prop on `Image` (`ImageStyle` extends `ViewStyle` —
  `node_modules/react-native/Libraries/StyleSheet/StyleSheetTypes.js:892`;
  `processFilter.js` handles `grayscale` + `opacity`). Apply:
  ```tsx
  // locked: programmatic grey on the same PNG — no second asset
  style={[styles.badgeArt, unlocked ? null : { filter: 'grayscale(1) opacity(0.45)' }]}
  // array form also accepted:
  // filter: [{ grayscale: 1 }, { opacity: 0.45 }]
  ```
  This is the mobile twin of the web's `grayscale(1) opacity(0.45)`
  filter. Verify on the Pixel 5 that the filter renders; if a build
  ignores `filter` on `Image`, wrap the `<Image>` in a `<View>` carrying
  the same `filter` style (same RN API).
- One asset per badge; never ship a separate grey file.

### 2.4 The catalog / data / gates stay as-is

- The clients keep rendering from `POST /v1/badges` (names, ladders,
  max_stars, server-derived progress); no hardcoded objectives.
- The Follow badge's 1-star gate and 503 coming-soon note stay.
- The media lane does not edit monorepo code — this doc is the guidance.

## §3 — Open items

- The uncommitted reorder WIP in `/tmp/rma-badges` (mtime 2026-12-31
  09:36–09:37: `orderBadges` Rooted index 1 + Follow index 2, `pl-3`
  indents) is not committed/built; the installed Pixel 5 build (450e763)
  shows Follow at index 4. The owner's order is the monorepo lane's.
- The art program is COMPLETE — 11/11 live (2027-01-01) at
  `https://media.rootmyandroid.com/img/badges/<id>.png` + `missing.png`
  (docs/HANDOFF-2027-01-01-BADGE-INTEGRATION.md §2).
- Media record: `rootmyandroid-media/docs/HANDOFF-2026-12-31-BADGE-ART-HYBRID-REMOTE.md`
  (published assets, hybrid recipe, deploy receipts).
