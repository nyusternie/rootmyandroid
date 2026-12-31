# HANDOFF — the /kernels UI rework + the bluejay card (2026-12-31)

**Lane:** web (monorepo). **Sources:** the admin repo's
`docs/HANDOFF-2026-12-31-web-kernels-ui.md` (the UI rework spec) +
`docs/HANDOFF-2026-12-31-web-bluejay-card.md` (the Pixel 6a row).
**Owner order:** "each kernel should have a dedicated page
/kernel/<short-informal-name>" · "keep just 2 columns of CARDS: Managed
Kernels and Experimental Kernels" · "clicking the CARD takes you to the
details page" · "cards should have MINIMAL verbiage, just the highlights"
· "each card carries a custom graphic banner/poster (re-used as the
banner on the details page)". One wave, one branch, one CI.

## §1 — What shipped

1. **`apps/web/src/data/kernels.ts`** — the schema additions:
   `banner: string` (the media-host poster URL per codename) and
   `highlights: string[]` (the 2-3 card chips). Plus the optional
   `bootImage?: string` + `bootImageName(k)` helper: the GKI-class
   releases (panther, bluejay) ship `boot-<codename>-<version>.img`
   while the pre-GKI rows carry the `boot-rootmyandroid-` infix — the
   lifted fastboot trial command now prints the real asset name
   (verified against the GitHub release assets; the live page previously
   printed `boot-rootmyandroid-panther-v26.12.31.img`, which does not
   exist on the release).
   The **bluejay row** (Pixel 6a, v26.12.31, sha256 `b8373041…`,
   64 MiB, experimental, no module zip, banner `img/kernel/bluejay.png`,
   highlights `['Kernel 6.18 GKI', 'Android 17 firmware', 'Root built in']`,
   `bootImage: 'boot-bluejay-v26.12.31.img'`) landed in the same wave.
   Rows: redfin, crosshatch (Managed) · panther, bluejay (Experimental).
2. **`apps/web/src/pages/kernel/[codename].astro`** — the per-kernel
   detail page (`getStaticPaths` over the live rows → a future row gets
   its page with zero layout edits). Hero = the banner poster + the
   status chip + device + codename + version + the blurb; then the
   lifted per-kernel sections verbatim (the experimental disclaimer
   callout, requirements, the trial callout with the corrected fastboot
   command, the boot-animation module story, sha256 + sizes, the
   download buttons keeping the `kernel_download` beacons + details, the
   plain-English note). `ogImage` = the banner poster. English-only
   (outside `LOCALIZED_ROUTES`).
3. **`apps/web/src/pages/kernels.astro`** — the index now renders the two
   headed card groups: **Managed Kernels** (live && !experimental) and
   **Experimental Kernels** (experimental). Cards = the banner image +
   device + codename + version + LIVE/EXPERIMENTAL chip + the highlight
   chips; the whole card links to `/kernel/<codename>`. The hero,
   RootzUpsell, the help panels, the request-device panel and the
   sources panel stay. The grid container carries `grid` (GRID LAW
   auto-reset).
4. **`apps/web/src/layouts/Device.astro`** — the kernel CTA links
   `/kernel/<codename>` (was `/kernels`).
5. **Media** — the four kernel posters are LIVE on media.rootmyandroid.com
   (`/img/kernel/{redfin,crosshatch,panther,bluejay}.png`, 1200×630,
   219,051 / 216,946 / 212,623 / 209,595 B; media repo commit `d5b332c`,
   deployment `020682e3`, manifest count 194 / 73,037,977 B; purged +
   live-verified 200 image/png + CORS + immutable).

## §2 — Gates (receipts)

- **VM gate (apecsdev runner checkout 5f0e975 + the changed files,
  checksum-verified):** `pnpm check` → `- 0 errors` (exit 0; pinned
  versions OK, check-web-styling OK, astro check 0 errors);
  `pnpm build` → `[build] Complete!` (exit 0; 1071 pages — the 4 new
  kernel pages included); `pnpm --filter rootmyandroid-web test:coverage`
  → 39 files / 476 tests passed (exit 0).
- **Built-output checks:** dist/kernel/{redfin,crosshatch,panther,bluejay}/index.html
  exist; og:image = the banner poster; the fastboot command reads
  `boot-panther-v26.12.31.img` / `boot-bluejay-v26.12.31.img` (GKI rows)
  and the `boot-rootmyandroid-` names (pre-GKI rows); /kernels carries
  the 4 cards + the two group headings; the sitemap carries the 4
  detail URLs; /device/panther/ links `/kernel/panther`.
- **Web CI (the one run at the release point):** see the session record
  in AGENTS.md for the run id + live verification.

## §3 — Riders

- **The next experimental kernel** (owner note: ONE more after bluejay):
  it lands as ONE `kernels.ts` row (`banner`, `highlights`, `bootImage`,
  `experimental: true`, `live: true`) + its media poster deployed at
  `img/kernel/<codename>.png` (verify `content-length` is not the
  2626-byte SPA fallback before wiring) — the card and the detail page
  render automatically, zero layout edits.
- The `/kernels` hero lede still names Pixel 5 / Pixel 3 as the live
  examples (the cards carry the full fleet).
