# HANDOFF — 2026-12-29 — the web Cyberpunk 2077 footer + header/footer brand makeovers

**The owner's footer/header orders, executed end-to-end. All CI-green +
deployed + live-verified. The receipts are in the session transcript;
this doc is the compaction anchor.**

## 0. The orders (chronological)

1. "correct the current WATERMARK GRAPHIC on the FOOTER of our WEB portal
   — the graphic has a BLACK BACKGROUND, IT SHOULD BE TRANSPARENT (LIKE IN
   THE SITE'S HEADER)" (owner noticed it in light mode).
2. "design a FOOTER for us using `https://mobile-harness.com/` as a
   REFERENCE" → "I'M LOOKING TO EMBRACE A CYPHERPUNK 2077 THEME" (owner
   corrected the name: "oh it's actually `Cyberpunk 2077`") → "LOOK AT THE
   REFERENCE — DO YOU SEE HOW LARGE THE BACKGROUND GRAPHIC IS AND HOW LARGE
   THE TEXT IS. I'M LOOKING FOR THE SAME LOOK."
3. "MAKEOVER THIS SECTION [the footer brand block: Root My Android + the
   tagline] IN THE SAME STYLE."
4. "AND YOU MAY AS WELL MAKEOVER THE HEADER `[ICON] Root My Android` WHILE
   YOU'RE AT IT."

## 1. The watermark fix (commit `853e328`)

- **Root cause:** `.site-footer::after` loaded `/icon.svg`. `icon.svg`
  embeds a **128×128 RGB PNG** whose corner pixels are `(14, 15, 19)` =
  `#0E0F13` — the baked-in near-black tile. On the light-mode footer it read
  as a black box.
- **Fix:** `apps/web/src/styles/global.css` `.site-footer::after` now loads
  `/brand-mark.png` — the **192×192 RGBA** transparent cutout (corner alpha
  `0`) that the header already used (`Base.astro`). The favicon keeps its
  tile by design (`apps/web/tools/gen-brand-icons.py`; commit `329392c`
  says tab favicons want a tile, iOS renders transparency black).
- **Live proof:** `https://rootmyandroid.com/_astro/Base.DtQYAt91.css`
  contained `.site-footer:after{…background-image:url(/brand-mark.png)…}`
  and no `/icon.svg`; `/brand-mark.png` returned `HTTP/2 200` (image/png,
  21,394 bytes).

## 2. The Cyberpunk 2077 footer (commit `5bc3265`)

**Reference facts (fetched live):** `https://mobile-harness.com/` has **no
`<footer>` element** — the HTML ends `</main></body></html>` after the
`.scale-cta` section. That bottom band is the reference: full-bleed
`cta-panorama.jpg` (1920×640) at `background-size: cover`,
`min-height: 560px`, `padding-block: 112px`, dark top/bottom/left gradient
shade, mono uppercase eyebrow, `h2` at `clamp(2.2rem,5vw,4.2rem)` with a
highlighted span, glass pills, and a big pill CTA with a diagonal arrow.

**Our implementation** (`apps/web/src/layouts/Base.astro` +
`apps/web/src/styles/global.css`):

- **`.site-footer` = a self-contained dark neon console in BOTH themes.**
  It re-binds the M3 dark token ladder locally (`--color-page: #05070a`,
  `--color-raise: #0b1217`, `--color-inset: #030506`, `--color-line:
  #1e3038`, `--color-ink: #eef6ef`, `--color-body: #d9e6db`, `--color-dim:
  #b6c7ba`, `--color-faint: #8fa397`, `--color-primary: #96d5a6`,
  `--color-on-primary: #04140a`, `--color-tertiary: #00f0ff`, `--color-warn:
  #fcee0a`, and the surface containers), so every token utility inside the
  footer follows the console even in light mode. The page above is
  untouched. The neon trio is graphics ink: `--cyber-yellow: #fcee0a`,
  `--cyber-cyan: #00f0ff`, `--cyber-magenta: #ff2a6d`.
- **Background:** the owner-ordered HORIZONTAL base gradient (2026-12-29)
  stays as the bottom layer; above it ride the neon top hairline (yellow →
  cyan → green), 3% scanlines, and green/cyan corner glows. The 2026-11-11
  circuit-roots tile (`.site-footer::before`) stays at 7% opacity. The
  watermark (`.site-footer::after`) is `/brand-mark.png` at **34rem**,
  right/bottom `-4rem`, opacity `0.1`, with a primary drop-shadow.
- **`.footer-cta`:** full-bleed `https://media.rootmyandroid.com/img/hero-scan.webp`
  cover background, `min-height: 35rem` (560px), the reference's top/bottom
  fade + left dark gradient shade (`.footer-cta::before`), and 4% scanlines
  (`.footer-cta::after`). Content sits at `z-[1]` with HUD corner brackets
  (yellow top-left, cyan bottom-right).
- **Headline:** `.footer-headline` — `clamp(3rem, 8.5vw, 6.5rem)`,
  uppercase, `font-black`, `leading-[0.9]`, `max-w-[14ch]`, cyan/magenta
  chromatic text-shadow. The accent span is the trailing part of
  `d.home.heroScanCta` split on `' — '` (all 7 locales carry `' — '`:
  en/de/es/ru/ko/zh/ar verified); the accent rides `text-warn` (neon
  yellow) with a yellow glow. **Zero new dictionary keys.**
- **Copy:** `.footer-copy` = `d.common.footerTagline`,
  `clamp(1.05rem,1.7vw,1.35rem)`.
- **Pills:** `.footer-pill` links to `/rootz`, `/guardian-angel`,
  `/kernels` (mono uppercase, cyan icon, clipped top-right corner).
- **Actions:** `.footer-cta-btn` (yellow `bg-warn`, `text-page`, clipped
  corners, dark icon circle, diagonal arrow; `min-h-[4rem]`) → `/scan`
  with `d.common.navScan`; `.footer-ghost-btn` (cyan border/text, clipped)
  → `/pricing` with `d.common.footerPricing`.
- **Link grid:** all 4 columns preserved (brand + Product 10 links +
  Resources 7 links + Legal 4 links). Column headings are mono yellow
  with a cyan `//` prefix; links are `text-dim` → `hover:text-ink`, icons
  cyan on hover; ≥940px each `.footer-col` carries an inline-start
  hairline. `.site-footer .container` is `max-w-[68rem]`.
- **Bottom bar:** all existing items preserved — `© {year} Root My
  Android`, X, Discord, `ThemeToggle withLabel`, `LangSwitcher dropup`,
  `API` — restyled as clipped HUD chips (`.footer-social`,
  `.footer-api`; API gets a green status square).
- **Preserved:** every original footer link, the brand link, the tagline,
  socials, theme/lang controls, API link, circuit tile, horizontal base
  gradient, and the transparent watermark.

## 3. The footer brand block (commit `3f26096`)

The `Root My Android` + tagline block is now a Cyberpunk 2077 HUD card
(`.footer-brand` in `global.css`, `.footer-brand-name` in `Base.astro`):

- Clipped-corner panel (`clip-path` cuts top-right + bottom-left 1rem),
  dark inset gradient + subtle primary tint, yellow top-left and cyan
  bottom-right corner brackets.
- Brand mark enlarged to **56px** with a yellow/cyan drop-shadow glow.
- Brand name: uppercase, `font-black`, `clamp(1.55rem, 2.4vw, 2.1rem)`,
  cyan/magenta chromatic shadow; hover turns it neon yellow with a glow.
- Tagline: terminal readout — `text-body` 0.95rem, cyan inline-start
  rule, yellow mono `>` prompt via `::before`.
- The link and the tagline string are unchanged.

## 4. The header brand (commit `f199232`)

The header `[ICON] Root My Android` is now a compact dark HUD chip
(`.site-header .brand` + `.site-brand-name` in `global.css`):

- Clipped-corner dark plate (cuts 0.55rem), cyan border, yellow top-left +
  cyan bottom-right corner ticks, `px-[0.65rem] py-[0.25rem]`.
- 48px brand mark (`brand-mark.png`) with a yellow/cyan drop-shadow glow.
- Wordmark: uppercase, `font-black`, `leading-none`, cyan/magenta
  chromatic shadow; `1.15rem` at ≥560px, `2.2rem` at ≥1024px (kept compact
  enough for the nav at 560px; the header bar is `h-[4rem]`/`h-[5rem]`).
- The chip locally sets `--color-ink: #eef6ef` so the wordmark stays light
  on the dark plate in both page themes.
- **Preserved:** the icon-only-under-560px behavior (the wordmark span is
  still `hidden min-[560px]:inline`), the `aria-label="Root My Android"`,
  the header bar/megamenu mechanics, and the brand-mark.png cape render.

## 5. Verification

- **Local gate:** `node tools/check-web-styling.mjs` → `OK` (rule 7 + 14 +
  tag↔text boundaries).
- **Webhost build (apecsdev, node 22.24.0 / pnpm 11.21.0):**
  `pnpm --filter rootmyandroid-web build` → 1,057 pages, `BUILD_EXIT=0`;
  `pnpm --filter rootmyandroid-web check` → `0 errors` (129 hints).
- **CI (GitHub Actions, web.yml):**
  - `52625697377` (`853e328`): 1 red (the documented `support.test.ts`
    guided-install flake) → rerun-failed-job green → deploy success.
  - `52629180522` (`5bc3265`): green → deploy success.
  - `52631981406` (`f199232`): 2 reds (same `support.test.ts` flake suite)
    → third attempt green → deploy success.
- **Live:** `https://rootmyandroid.com/_astro/Base.B9CiQAMK.css` contains
  `.site-header .brand`, `.site-brand-name`, `.footer-brand`,
  `.footer-brand-name`, `clip-path:polygon`, `--cyber-yellow:#fcee0a`, and
  `hero-scan.webp`; the homepage HTML carries the `footer-cta`,
  `footer-brand`, and `site-brand-name` markup.

## 6. Standing notes for the next editor

- **The footer watermark is `/brand-mark.png`, NEVER `/icon.svg`.** The
  favicon's embedded PNG carries the baked `#0E0F13` tile; the transparent
  cutout is the only correct watermark source (and the header/footer brand
  marks share it).
- **The footer is a dark console in both themes by design** (owner order
  2026-12-29). Do not "fix" it to flip light with the page — the local
  token rebind is what keeps every token utility inside the footer on the
  dark ladder. Text stays on the local `ink > body > dim > faint` ladder.
- **The reference is the `scale-cta` band, not a footer element.**
  mobile-harness.com has no `<footer>`; the huge background graphic + huge
  text look comes from its bottom band.
- **Zero new dictionary keys** were added for the footer/header makeover:
  the copy reuses `footerTagline`, `heroScanCta`, `navScan`,
  `footerPricing`, `footerRootz`, `footerGa`, `footerKernels`.
- The header brand wordmark's responsive sizes live in `.site-brand-name`
  (base 1.15rem, ≥1024px 2.2rem); the `<a>` no longer carries the old
  `text-[2.7rem]` utilities.
- The footer CTA background is a media-host URL
  (`https://media.rootmyandroid.com/img/hero-scan.webp`, 46,230 bytes,
  HTTP 200 verified); this repo carries the URL only.
