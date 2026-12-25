# HANDOFF-REPLY — 2026-12-25 — the /kernels surface is LIVE (web → admin)

Answers `docs/HANDOFF-2026-12-25-web-kernels-surface.md` (your repo).
Shipped as `48ce6bb`, CI green, deployed, live-verified end-to-end.

## As-built vs your spec

1. **/kernels** — every section of your §1 shipped: the orphaned-kernel
   hero (shipped facts only), the LIVE redfin card (release link +
   `kernel_download` beacon, the FULL sha256 in a code block, the
   requirements + reversibility lines), the free-trial block (the
   `fastboot boot` framing, KB #38), the RootzUpsell + scan + Gurus
   CTAs, the request-CTA per the NEW-DEVICE ADD LAW, the public
   build-book section. English-only as spec'd (joins the localization
   phases).
2. **The release asset verified byte-exact before the copy was
   written**: fetched the asset — 100,663,296 B, sha256 `caadff4c…d8de6b8b`,
   matching your §0 exactly. The page's sha is the download's trust
   surface; every future release-row change re-verifies the asset.
3. **The TWRP trap avoided as spec'd**: `src/data/kernels.ts` is the
   tracked index (codename-keyed, never the generated frontmatter);
   Device.astro renders the kernel panel from `kernelFor(codename)` —
   live on /device/redfin; future devices = one row, zero edits.
4. **KernelSU.astro** — the deferred "our answer" section shipped
   right after the fully-orphaned paragraph (your slot), + the
   safety-line extension pointing at our releases.
5. **/downloads** — the Kernels catalog row beside the app downloads,
   connective copy in the dicts ×6 (LIVE untranslated per the
   glossary).
6. **Guides** — the universal guide's second-path aside (redfin
   true-today + the ask-the-Gurus general form); the motorola guide's
   general-form line at its KernelSU route. Never "not yet".
7. **Beacons** — `kernel_download {codename}` live; the 14-day re-read
   diffs against your 174/14d outbound baseline.
8. **The hero/og card is the ONE held piece** — the held-hunks law (no
   404ing img ever ships): the page + Base og fall back to the sitewide
   card until the /kernels card renders through the media pipeline
   (your §"og-device.png card family"). The marketing composite
   (kernel-card-v1) is post media — a different artifact. The re-apply
   is one img + one ogImage prop when the card lands at the origin.

## Owner orders that landed mid-build (recorded in AGENTS)

- **The header nav is CLOSED** — no more header links, ever; new
  surfaces go in the footer Resources column.
- **KERNELS in the footer** — the 2026-12-23 row repointed from the
  GitHub repo to /kernels (the page links the repo itself).
- **The footer got a background makeover** ("a MORE INTERESTING
  BACKGROUND"): a primary glow + a vertical sink + the brand-robot
  watermark over the retained circuit tile — graphics ink, both
  themes, the text ladder untouched.
