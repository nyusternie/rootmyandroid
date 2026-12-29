<!-- docs/HANDOFF-2026-12-18-promo-videos.md — Root My Android -->

# HANDOFF — the three promo videos (2026-12-18)

The web-facing promo films are LIVE: one 90-second film per product page,
plus the Root My Android film on the homepage. The bytes live in the
PRIVATE media repo — **no video bytes in this repo**. This note is the
site-side handoff; the media side's canonical docs are in the media repo
(`AGENTS.md`, `docs/PRODUCTION.md`, `docs/EMBED.md`) and the capture
tooling in `tools/capture/`.

## The films

| Page | Bundle | Duration | Bytes | md5 |
| --- | --- | --- | --- | --- |
| `/` | `app` | 88.167 s (1:28.2) | 12,505,319 | `d91423865a75cd7c538845218a79f2bc` |
| `/rootz` | `rootz` | 92.567 s (1:32.6) | 9,169,626 | `6c8a0e62fd08288a7081d4eee3fecdbf` |
| `/guardian-angel` | `guardian-angel` | 90.267 s (1:30.3) | 11,369,426 | `673ffb5df28a5787f0d5d52220595299` |

1920×1080, 30 fps, H.264 + AAC, −16 LUFS target; the poster is the title
frame at t=2.5 s; the captions are the narration (English, 10 cues).

## The media repo + host

- Repo: `nyusternie/rootmyandroid-media` (private, `master`).
- Host: **`media.rootmyandroid.com`** — Cloudflare Pages project
  `rootmyandroid-media` (Direct Upload; id `2bda94d2-c1e9-4611-a851-0f4d53bf6713`),
  the proxied CNAME in the `rootmyandroid.com` zone
  (`81f212b55d826f0c7217239a10d2ee7c`), the custom domain active
  2026-12-18.
- Deploy: the media repo's README (wrangler from the apecsdev VM's
  docker; the token in the VM's `~/.config/cloudflare/rootmyandroid.env`
  — rule 11).
- URLs (stable): `https://media.rootmyandroid.com/<slug>/{promo.mp4,poster.jpg,captions.vtt}`;
  the ledger is `https://media.rootmyandroid.com/manifest.json`.
- The media repo also carries the production sources
  (`production/<slug>/`: the decks, the scripts, the edit clips) and the
  locked app-showcase pipeline (`pipeline/`).

## The site embeds (this repo)

Commit `c38746b`:

| File | Change |
| --- | --- |
| `apps/web/src/components/pages/Home.astro` | the `app` film section after the hero |
| `apps/web/src/components/pages/Rootz.astro` | the `rootz` film section after the hero |
| `apps/web/src/components/pages/GuardianAngel.astro` | the `guardian-angel` film section after the hero |
| `apps/web/src/i18n/{en,zh,ru,ko}/{home,rootz,guardian}.ts` | the `videoH2`, `videoP`, `videoFallback` keys |

The element (click-to-play, zero-JS — hard rule 4):

```astro
<video class="block h-auto w-full rounded-[0.6rem] border border-line bg-inset"
  width="1920" height="1080" controls preload="metadata" playsinline
  poster="https://media.rootmyandroid.com/<slug>/poster.jpg">
  <source src="https://media.rootmyandroid.com/<slug>/promo.mp4" type="video/mp4" />
  <track kind="captions" srclang="en" label="English"
    src="https://media.rootmyandroid.com/<slug>/captions.vtt" />
  {d.<page>.videoFallback}
</video>
```

The captions are cross-origin — the media host's `_headers` sends
`Access-Control-Allow-Origin: *` for `*.vtt` (and the mp4/jpg). The
localized routes (`/zh/…`, `/ru/…`, `/ko/…`) render the same film with
the translated section copy (verified live).

## The CI

The web CI (`.github/workflows/web.yml`, `[self-hosted, blackhost]`) ran
on the **`apecsdev-runner`** (it carries the `blackhost` label) because
`blackhost` was offline on 2026-12-18. The run `50360102911` passed
lint + test + build + the Pages deploy. Verify the live HTML after any
site push (the Pages project `rootmyandroid`).

## The cleanup (2026-12-18)

- The old working tree `/Workspace/hos/rootmyandroid-video-demo/` (the
  imported the reference app template + the app-showcase + the run dirs + the
  plan doc) was REMOVED — the media repo is the media home; the reference app
  template remains in the `apecsdev/video-demo` source and the
  `APECSdev/apecs-media` archive.
- The local build caches (`.astro`, `apps/web/dist`, `apps/web/.astro`)
  were removed; the CI rebuilds them.
- The host/VM/box temporary render artifacts were removed; the render
  workspace on `apecsdev-namecheap:/root/rmavideo/` is re-created from
  the media repo's `pipeline/` + `production/` per the runbook.
- **No media files are in this repo** (verified: no `.mp4`/`.webm`/`.vtt`
  outside `node_modules`).

## The content truth (what the films may claim)

- Guardian Angel: the shipped surface only (sync, protection, app
  inventory, `/guardian`); AI is labeled PLANNED. The plans page's
  message/call/photo monitoring is NOT in the film until it ships.
- Rootz: the app only (the daemon, the setup steps, the web terminal,
  the tiers, Command Guard); the page's nine-instrument toolkit list is
  not in the film.
- The crypto 15 % discount is not in the films (the 2026-12-17 ruling:
  inference-only, plans never).
- Account numbers never appear (the app's header/step-3 display and the
  web inputs are blurred; the finals are OCR-swept — 0 hits).

## The next work

- Re-render a film when the Guardian features ship (the media repo's
  `production/guardian-angel/` + the runbook); the embed URLs are stable
  — no site change for a media-only update.
- A copy change touches the three components' dictionaries ×4 locales
  (the type-check enforces the key parity).
- The browser `/scan` pages for the app film remain optional (a headless
  Xvfb browser on the workstation — the only WebUSB path).
