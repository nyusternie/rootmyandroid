# HANDOFF → MEDIA TEAM: the ALL-MEDIA migration to media.rootmyandroid.com
# (owner order 2026-12-23, licensing-driven)

Owner order, verbatim: "for better LICENSING purposes, i would like to
eventually have ALL of our MEDIA elements served from
https://media.rootmyandroid.com, so that NOTHING IS IN THIS REPO, WHICH
IS CC-??? — LET ME KNOW IF WE CAN COORDINATE WITH THE MEDIA TEAM TO MAKE
THAT HAPPEN."

**Answer: yes.** The model is already proven by the promo films: bytes in
YOUR private repo, served from your Cloudflare Pages project, this repo
carries only stable URLs (your docs/EMBED.md is the contract). This
handoff extends that pattern from 3 videos to the site's entire media
surface (~73 MB).

## 1. WHY (the licensing driver)

This repo is PUBLIC and its LICENSE file is a split grant: MIT for code,
**CC BY-NC-ND 4.0** for every image/brand asset. The owner wants the CC
surface OUT of the public code repo entirely — after the move, this repo
is pure MIT code (+ the app lanes' in-APK assets, which cannot leave the
repo — see §5), and every site media byte lives in the private media repo
where licensing is controlled per-asset at the origin.

## 2. THE INVENTORY (verified 2026-12-23; ~73 MB total)

| Source (this repo) | Size | Contents |
| --- | --- | --- |
| `apps/web/public/img/devices/` | 43 MB | the device-catalog photos |
| `apps/web/public/img/guides/` | 4.4 MB | the per-guide 1200×630 og cards |
| `apps/web/public/img/brand/` | 2.8 MB | the robot canon (hero-su, guardian-angel, colonel-su, sage, the-elder, guardian-card-*, og-variants, guru-hero…) |
| `apps/web/public/img/topics/` | 164 KB | profile-page art (Commons-licensed + CC0 — their per-file attribution requirements travel with the move) |
| `apps/web/public/img/*` (loose) | ~150 KB | hero.webp, step-*.webp, badge-*.webp, colonel-su-terminal.webp, why-root.webp, download-hero-su.webp, guardian-angel-phone.webp… |
| `apps/web/public/og-image.png` | ~120 KB | the sitewide OG card |
| `apps/web/tools/assets/` | 22 MB / 47 files | the SOURCE arts + prompt txts (committed here so derivatives/reruns are free — they move to your repo; the brand skill's asset table updates to point at you) |

**Stays in this repo** (functional site chrome + store requirements —
flagged for the owner's ruling, see §5): `public/icon.svg`,
`public/apple-touch-icon.png`, the favicon PNGs, and the fastlane/
app-store listing art (F-Droid + Play read those FROM the app repo).

## 3. THE ASK (your lane)

1. **Ingest** the assets above into the media repo. **Path scheme: mirror
   ours 1:1** (`/img/brand/…`, `/img/devices/…`, `/img/guides/…`,
   `/img/topics/…`, `/og-image.png`…) so the site-side swap is a pure
   host change and no path churn.
2. **Publish** via your existing Pages project; extend
   `manifest.json` with an `images` section (the same ledger discipline
   the films carry).
3. **Headers**: your current `access-control-allow-origin: *` +
   `immutable` caching already covers images — but note the recorded
   `_headers` immutable-cache purge trap from the promo work: an image
   REPLACEMENT requires a cache purge, byte-identical rerolls excepted.
4. **The Commons-licensed topic art**: keep the per-file attribution
   records (they ride the ingest; the site's profile pages credit them
   in copy — the license obligations live with the files).

## 4. THE SWITCHOVER (our lane, one commit after you confirm)

- Every `src`/`href`/og:image in apps/web → absolute
  `https://media.rootmyandroid.com/...` URLs (og:image is already
  absolute-URL territory for crawlers; `<img>` needs no CORS).
- The bytes + `tools/assets` sources deleted from this repo;
  `LICENSE` rewritten code-only (the CC clause retires) — owner-ruled.
- The brand-image skill's asset-spec table + the guides OG pipeline
  (`tools/assets/og-guide-batch.sh` outputs) repoint at your repo.
- Our audit tooling (asset-refs 200 checks, live hash-compare) extends
  to the media URLs.

## 5. THE RULINGS — ANSWERED BY THE OWNER (2026-12-23, same session)

1. **The app lanes' in-APK assets** (apps/android, apps/rootz drawables)
   — owner: "YES! these stay as-is." They ship inside the APKs and stay
   in the repo.
2. **fastlane/store listing art** — owner: "YES! of course!" F-Droid and
   Play read it from THIS repo; it stays.
3. **favicons/icon.svg/apple-touch-icon** — owner: "YES! agreed!" —
   functional site chrome stays in-repo.
4. **The LICENSE after the move** — owner: "after the move, the LICENSE
   should be CC-0." The post-migration license for this repo is
   **CC0 1.0** (the public-domain dedication) — covering the code and
   everything that remains after the media surface moves out. (CC0 is
   GPL-compatible, so the F-Droid lane is unaffected.) The rewrite
   ships WITH the switchover commit, not before — until the media bytes
   are gone from this repo, the current split LICENSE (MIT + CC
   BY-NC-ND media) stays in force.

## 6. SEQUENCING

Your ingest + publish → you confirm the URLs answer 200 (the manifest
ledger) → our one-commit swap → live verification → the LICENSE rewrite.
No rush lane: this is "eventually" by the owner's own words — the
promo-film pattern means zero user-visible change when it lands.

## 7. SWITCHOVER EXECUTED (this repo, 315a64e — CI green + live-verified)

The media team confirmed the ingest live (their repo 4e837a1, deploy
be37edbf, 110/110 URLs 200, manifest ledger extended). Our side landed
the move in one commit:
- 41 source files repointed to absolute media URLs (every /img/* path
  + og-image.png; the widget's Guru avatars + the pricing badges + the
  guides OG templates included).
- public/img (110 files, 53MB) + og-image.png + tools/assets (55 files,
  22MB) DELETED from the tree — public/ is down to the favicon chrome
  + _headers/_redirects/robots.
- LICENSE → CC0 1.0 Universal (canonical text from creativecommons.org)
  with the preface: repo contents public-domain; site media licensed at
  the media origin; trademarks of Rooted Software LLC not covered.
- Ruled STAYS verified untouched: icon.svg + apple-touch-icon.png, the
  in-APK app assets, the fastlane store art.
- Dist sweep: zero local media refs across all 944 built pages; 2,707
  absolute media URLs; og:image absolute; live probes 200.
- NOTE for the record: the deleted bytes remain in GIT HISTORY (the
  old licenses govern historical blobs — standard practice; a history
  rewrite was NOT performed and would be an owner-ruled, destructive
  operation).
