<!-- docs/HANDOFF-2026-12-31-GUIDE-ROOT-ANY-ANDROID-ART.md -->
# HANDOFF — 2026-12-31 — /guide/root-any-android-universal hero + OG poster (media live; web wiring is yours)

**From:** the media lane · **To:** the monorepo web team
**Status:** media is LIVE on media.rootmyandroid.com. The one-line web
wiring is left to you — the owner ordered: "DO NOT ATTEMPT TO USE THE CI,
JUST GENERATE THE IMAGE AND THEN HANDOFF TO THE MONOREPO TEAM". No code
was committed and no CI run was triggered or touched by the media lane.

## Media (live — verified 2026-12-31)

| Asset | URL | Size | Bytes | md5 |
| --- | --- | --- | --- | --- |
| Hero (on-page) | `https://media.rootmyandroid.com/img/guides/root-any-android-universal.png` | 1200×630 | 495,921 | `b39f03cef5d30e592b1e7ffa4e9b65e7` |
| OG poster (social) | `https://media.rootmyandroid.com/img/og/guide-root-any-android-universal.png` | 1200×630 | 496,169 | `f7d7fe8137b636ae9b8a9aadd146b38e` |

Both: 200 + `access-control-allow-origin: *` + `immutable`; manifest
`https://media.rootmyandroid.com/manifest.json` = count **195**, bytes
**73,308,315**. Deployment `4ce32781.rootmyandroid-media.pages.dev`
(alias byte-verified, by-URL purge, custom-domain live-verified). Media
repo commit `8f470ee`. Record:
`rootmyandroid-media/docs/HANDOFF-2026-12-31-GUIDE-ROOT-ANY-ANDROID-ART.md`.

- Hero copy: "One Procedure" / "Every Android" + "The same unlock, patch,
  flash, verify path — whichever phone you hold. Find your route and skip
  the guesswork." + footer `rootmyandroid.com/guide/root-any-android-universal`.
- OG poster copy: "How To Root Any" / "Android Phone" + "The complete
  decision tree for every Android device — three unlock routes, one
  procedure, honest about every dead end." + "Scan Your Device — FREE!" +
  footer. Same Modern Robot scene in both (glowing phone + three luminous
  converging pathways + golden key).

## Web wiring (yours — one line)

`apps/web/src/pages/guide/[...id].astro` — add to `GUIDE_OG_POSTERS`:

```ts
  'root-any-android-universal': 'https://media.rootmyandroid.com/img/og/guide-root-any-android-universal.png',
```

The visible hero already resolves via `heroImage`
(`https://media.rootmyandroid.com/img/guides/${guide.id}.png`); `ogImage`
uses the override map (`GUIDE_OG_POSTERS[guide.id] ?? heroImage`).
width/height 1200×630 unchanged.

## Left alone

The remaining 2 guide hero cards (`what-is-logcat.png`,
`root-motorola-edge-60-fusion.png`) stay on the old 2026-12-22 card family
until the owner orders the same pair for them (one sample at a time).
