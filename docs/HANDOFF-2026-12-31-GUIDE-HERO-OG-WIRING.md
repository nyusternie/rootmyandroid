<!-- docs/HANDOFF-2026-12-31-GUIDE-HERO-OG-WIRING.md -->
# HANDOFF — 2026-12-31 — guide hero + OG poster wiring (media lane → monorepo web team)

**From:** the media lane · **To:** the monorepo web team
**Status:** media is LIVE; the web code is ALREADY PUSHED (commits
`0f6bad8` + `99b595a` on master). **The only remaining step is a green
Web CI run to deploy.** The media lane is handing the CI to you per the
owner order: "HANDOFF TO THE MONOREPO TEAM IMMEDIATELY ... TELL THEM
WHERE YOU PUT THE MEDIA, AND LET THEM HANDLE THE CI".

## Media (live on media.rootmyandroid.com — verified 2026-12-31)

| Guide | Asset | URL | Bytes | md5 |
| --- | --- | --- | --- | --- |
| what-is-rooting | Hero | `https://media.rootmyandroid.com/img/guides/what-is-rooting.png` | 496,768 | `1e9408b4063a3110e7107ea50a14d0f9` |
| what-is-rooting | OG poster | `https://media.rootmyandroid.com/img/og/guide-what-is-rooting.png` | 510,303 | `18b48c199e56df62f16ee928f9195be1` |
| check-bootloader-status | Hero | `https://media.rootmyandroid.com/img/guides/check-bootloader-status.png` | 482,492 | `65d6e574cefc08d7a4c2290c1f559052` |
| check-bootloader-status | OG poster | `https://media.rootmyandroid.com/img/og/guide-check-bootloader-status.png` | 485,578 | `953bdbe8748873c686caf7dd0dbc8b35` |

All four: 200 + `access-control-allow-origin: *` + `immutable`; manifest
`https://media.rootmyandroid.com/manifest.json` = count **190**, bytes
**72,179,762**. Deployments: `e7190753` (what-is-rooting) and `ae1c6a02`
(check-bootloader-status), both purged + live-verified. Media repo commits:
`f9b6e36` (what-is-rooting) and `1db4a71` (check-bootloader-status).
Records: `rootmyandroid-media/docs/HANDOFF-2026-12-31-GUIDE-WHAT-IS-ROOTING-ART.md`
and `.../HANDOFF-2026-12-31-GUIDE-CHECK-BOOTLOADER-ART.md`.

## Web code (already on master — no edit needed)

`apps/web/src/pages/guide/[...id].astro`:

- `0f6bad8` — `heroImage` (`/img/guides/<id>.png`) split from `ogImage`;
  `GUIDE_OG_POSTERS` map; `what-is-rooting` → `/img/og/guide-what-is-rooting.png`.
- `99b595a` — `check-bootloader-status` → `/img/og/guide-check-bootloader-status.png`.

The visible hero `<img>` uses `heroImage`; `Base.astro` og:image +
twitter:image use `ogImage` (the override map, falling back to the hero
card for the other 3 guides). width/height 1200×630 unchanged.

## The blocker (yours to handle)

Web CI run **`52987695832`** (commit `99b595a`) failed ONLY on the known
`src/scripts/support.test.ts` Hazel guided-install flake:
- 475/476 tests pass; `astro check` 0 errors; VM gate build 1067 pages
  Complete (checksum-verified file `5010bf93…` on apecsdev).
- Deploy to Cloudflare Pages was skipped because the test job failed.
- Recovery: `gh run rerun 52987695832 -R nyusternie/rootmyandroid --failed`
  on a calm `apecsdev` VM (load avg < ~2; the flake precedent is one
  rerun green — repo AGENTS.md "The support.test.ts flake"). The prior
  run `52982392041` is cancelled.

After deploy, verify the live HTML:
`https://rootmyandroid.com/guide/what-is-rooting/` and
`https://rootmyandroid.com/guide/check-bootloader-status/` — og:image =
the `/img/og/guide-<id>.png` poster, hero `<img src>` =
`/img/guides/<id>.png`.

## Out of scope / left alone

The other 3 guide hero cards (`what-is-logcat.png`,
`root-motorola-edge-60-fusion.png`, `root-any-android-universal.png`) are
still the old 2026-12-22 card family; they get the same pair only on the
owner's word (one sample at a time). The other lane's untracked files in
the media repo (`public/img/kernel/`, `tools/assets/gen-kernel-posters.py`)
were not touched or committed by the media lane.
