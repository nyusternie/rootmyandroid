<!-- docs/HANDOFF-2026-12-31-GUIDE-REMAINING-TWO-ART.md -->
# HANDOFF — 2026-12-31 — the last two guide hero + OG poster pairs (media live; web wiring is the monorepo team's)

**From:** the media lane (`rootmyandroid-media` commit `45b91fd`) ·
**To:** the monorepo web team / owner
**Status:** WIRED 2027-01-01 — both entries landed in `ba4d05d` (Web CI
`53093593871` green + deployed; live-verified: both guides' og:image =
their Modern Robot OG posters). The media is LIVE on
media.rootmyandroid.com — **no CI was used or touched by the media
lane** (docs-only handoff).

## §1 — Owner order (verbatim, 2026-12-31)

> "The 2 remaining guides (what-is-logcat, root-motorola-edge-60-fusion)
> still use their hero card as og:image — no separate OG poster yet (the
> media handoff said those stay on the old card family until you order the
> pair). / can you take care of the TWO remaining media?"

## §2 — The two wiring entries (apps/web/src/pages/guide/[...id].astro)

Add to `GUIDE_OG_POSTERS` (the map already carries `what-is-rooting`,
`check-bootloader-status`, `root-any-android-universal`):

```ts
  'what-is-logcat': 'https://media.rootmyandroid.com/img/og/guide-what-is-logcat.png',
  'root-motorola-edge-60-fusion': 'https://media.rootmyandroid.com/img/og/guide-root-motorola-edge-60-fusion.png',
```

The visible hero stays `heroImage =
https://media.rootmyandroid.com/img/guides/${guide.id}.png` (both hero
files were REPLACED in place with the new Modern Robot composites — same
paths, no URL change). `ogImage = GUIDE_OG_POSTERS[guide.id] ?? heroImage`
picks up the two OG posters. width/height 1200×630 unchanged.

## §3 — Live media (verified 2026-12-31)

| Guide | Hero (replaced in place) | OG poster (new) |
| --- | --- | --- |
| `/guide/what-is-logcat` | `public/img/guides/what-is-logcat.png` — 1200×630, 490,782 B, md5 `edaec9b20efc7b4c8336ccad23c198eb` | `public/img/og/guide-what-is-logcat.png` — 1200×630, 497,523 B, md5 `0d7b3c6d8e1b61d1ff9c7f441a34d5ea` |
| `/guide/root-motorola-edge-60-fusion` | `public/img/guides/root-motorola-edge-60-fusion.png` — 1200×630, 492,729 B, md5 `b46bc0a634476003b5997bccd2812f54` | `public/img/og/guide-root-motorola-edge-60-fusion.png` — 1200×630, 499,205 B, md5 `9b24d277721d73cdb1c3b3d563c36730` |

- Live URLs: `https://media.rootmyandroid.com/img/guides/<id>.png` +
  `https://media.rootmyandroid.com/img/og/guide-<id>.png` — all four
  verified 200 + `access-control-allow-origin: *` +
  `cache-control: public, max-age=31536000, immutable`, live md5 == local.
- Manifest: count **200**, bytes **74,641,048** (live == local, md5
  `d4f62f29ce35528c1b7d471ea077b193`).
- Deploy: `7255241f.rootmyandroid-media.pages.dev` (5 files) + alias
  byte-verify before purge + by-URL `purge_cache` success.
- Same shared-scene pair pattern as the three shipped guides: one
  generated Modern Robot scene per guide feeds both composites (same
  general message + graphic representation, different copy).

## §4 — Records

- `rootmyandroid-media/docs/HANDOFF-2026-12-31-GUIDE-WHAT-IS-LOGCAT-ART.md`
- `rootmyandroid-media/docs/HANDOFF-2026-12-31-GUIDE-ROOT-MOTOROLA-EDGE-60-FUSION-ART.md`

With these two entries wired, **all five guides carry their own Modern
Robot hero + separate OG poster**. No media-lane code commit was made to
this repo; the media lane used no CI.
