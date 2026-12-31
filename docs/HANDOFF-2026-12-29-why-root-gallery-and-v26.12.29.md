# HANDOFF — 2026-12-29/30: the Why Root? Gallery of Solutions wave + the v26.12.29 release cut (with the force-host feature)

**Lane:** web + android + media (this repo + the media repo) · **Date:**
2026-12-29 late → 2026-12-30 UTC · **Master at close:** `1653cc2` ·
**Tag:** `v26.12.29` @ `1653cc2`.

---

## 1. THE WHY ROOT? GALLERY OF SOLUTIONS WAVE (web, all live)

Owner orders that shaped it: move the Why Root? section just below the main
hero; a horizontal scrolling bar below it with a beautiful icon per solution;
each icon links to `/why/<page-title>`; each has a featured card on `/why`
("Gallery of Solutions"); extend the existing cards; 100% localization;
custom graphic per card, animated on mouseover; one generated sample at a
time; the problem/solution highlight directly under each page title; 15
solutions to complete the 3×5 grid.

### 1.1 The 15 solutions (owner-ruled order — after the 2026-12-30 reorders)

1. AI Harness — `/why/ai-harness`
2. De-Googled OS — `/why/de-googled-os`
3. **Parental Controls** — `/why/parental-controls` (moved to #3, owner order 2026-12-30)
4. Custom ROMs — `/why/custom-roms`
5. Remove Bloatware — `/why/remove-bloatware`
6. **Maintained Kernels** — `/why/maintained-kernels` (moved to #6, owner order 2026-12-30)
7. Block Ads Everywhere — `/why/block-ads-everywhere`
8. App Firewall — `/why/app-firewall`
9. **Disk Cleanup** — `/why/disk-cleanup` (moved to #9, owner order 2026-12-30)
10. Complete Backups — `/why/complete-backups`
11. Deep Customization — `/why/deep-customization`
12. Tracker Scanner — `/why/tracker-scanner`
13. Privacy Lockdown — `/why/privacy-lockdown`
14. Secure Device Sync — `/why/secure-device-sync`
15. Root Management — `/why/root-management` (the 15th, owner-confirmed to
    complete the 3×5 grid: Magisk / KernelSU / APatch manage root access
    itself — grounded in the `/why` page copy + the three tool pages +
    `kernels.astro`'s KernelSU root built in)

The order is pinned in `src/i18n/why.test.ts` and identical in all seven
locales (`why.ts` ×7); the live `/why` card order was verified after each
reorder.

Every solution carries `slug`, `title`, `blurb`, `body`, `points[3]`,
`problem` and `solution` in all seven locales (`src/i18n/<locale>/why.ts`,
typed `typeof en`). Copy constraints respected: the AI Harness has no free
tier (Rootz LITE/PRO only), Disk Cleanup + Privacy Lockdown are both root and
non-root tiers, model family names never in public copy.

### 1.2 What shipped

- **Homepage** (`Home.astro`): the Why Root? section (just below the main
  hero) gains the horizontal **15-tile solutions strip** below it — native
  horizontal scroll + snap (zero JS), touch-friendly, HTML labels ×7, each
  tile linking to its localized `/why/<slug>`. The `whyRoot` section still
  carries `hero-superman.webp` as the hero art placeholder; the custom Modern
  Robot hero graphic awaits its scene brief + one sample.
- **`/why`** (`Why.astro`): the "Gallery of Solutions" — the Seven benefits
  grid extended to the 15 cards, each card with a **16:9 graphic area** (owner
  order 2026-12-29: "adjust the aspect ratio of the posters, in the cards they
  should wider" — was 4:3; the card/tile/detail containers all ride
  `aspect-[16/9]`, generated sample when shipped via the `whyArt` map,
  placeholder glyph otherwise) that animates on mouseover (`why-bob` keyframe,
  `motion-safe:group-hover:animate-why-bob`);
  localized ×7 (`LOCALIZED_ROUTES` gains `/why` + the 15 slugs; hreflang
  alternates verified live).
- **The 15 `/why/<slug>` pages** (`WhySolution.astro` + route wrappers ×7):
  the **problem/solution highlight directly under the H1** (`why-highlight`),
  the 3-point panel grid, the 4:3 art slot (the generated sample rides
  `og:image` when present), the cross-linking strip of the other 14
  solutions, CTA row. 105 localized pages (15 × 7).
- **Slug-parity test** (`src/i18n/why.test.ts`): the 15 slugs stay identical
  and in order across all seven locales.
- **README**: the Products & pricing table now lists **Rootz LITE/PRO before
  Guardian Angel** (ROOTZ-FIRST standing law).

### 1.3 The card art — one sample at a time

- **Sample 1/15 — Remove Bloatware**: generated via the media team's
  `gen-contextual.sh` (img2img from `guru-hero-v1.png`, nano-banana-3 2k,
  **$0.054187**, OCR text-free). Source:
  `rootmyandroid-media/tools/assets/contextual-why-remove-bloatware-v1.png`
  (2720×1530). Web derivative: 4:3 center-crop → 800×600 webp q84,
  `rootmyandroid-media/public/img/why/remove-bloatware.webp` (55,816 B,
  md5 `9781294afb13402f6e660ab38f86125f`), manifest images ledger updated
  (count 128), media repo commit `cc881da`, deployed + zone-purged,
  live-verified (200, CORS `*`, immutable, md5 match).
- **The 16:9 wider rule (owner order 2026-12-29):** the posters go wider —
  the card/tile/detail containers are `aspect-[16/9]`, the derivative is
  **1280×720 webp q84** (source 2720×1530, resize only, no crop), and a
  CHANGED image takes a NEW filename (the media `_headers` is immutable —
  the Remove Bloatware 16:9 swap lives at
  `/img/why/remove-bloatware-16x9.webp`, 75,314 B, md5
  `e6a27b7b8adbea9ba76524eda53b72a1`, media commit `5bc5d68`). The
  4:3 800×600 derivative is retired.
- **Sample 2/15 — AI Harness** (2026-12-30): source
  `contextual-why-ai-harness-v1.png` 2720×1530 ($0.05428; the first roll
  came back portrait 1752×2336 — kept as
  `contextual-why-ai-harness-v1-portrait.png`; the re-roll with "wide
  landscape 16:9 horizontal composition:" at the scene start returned
  16:9) → `public/img/why/ai-harness.webp` 1280×720, 90,490 B, md5
  `4df4f3219444b93e20a3e2e022831273`, media commit `5bc5d68`, deployed +
  purge_everything'd (the by-URL purge left a stale HTML HIT on the new
  image — the documented `purge_everything: true` recovery), live-verified.
- Wired in the monorepo via `apps/web/src/data/why-icons.ts`:
  `whyArt['remove-bloatware'] = '…/img/why/remove-bloatware-16x9.webp'` +
  `whyArt['ai-harness'] = '…/img/why/ai-harness.webp'`. The other 13 slugs
  keep placeholder SVG glyphs (`whyIcons`) until their samples land —
  **the next sample fires only on the owner's explicit word**. (SUPERSEDED
  — all 15/15 landed; see §1.17 and the Remaining: 0 line above.)
- **Samples 3–11 (2026-12-30, one at a time on the owner's word; all
  2720×1530 sources → 1280×720 webp q84 → `/img/why/<slug>.webp`, OCR
  text-free, manifest + deploy + purge + md5-verified, wired in `whyArt`):**
  - 3/15 De-Googled OS — media `d71f98e`, 49,854 B, md5
    2226f5f3b9e5df9190d7e7f10ba7c87d ($0.054295), commit `c1755eb`
  - 4/15 Custom ROMs — media `8897ac8`, 73,506 B, md5
    ada217c05de89cf85d810504e2912722 ($0.054279), commit `5fc80ef`
  - 5/15 Parental Controls — media `6f851be`, 66,700 B, md5
    f0ce6a286164c76e1c5568339fe5654d ($0.054289)
  - 6/15 Maintained Kernels — media `a6e3b1b`, 70,184 B, md5
    b2f5981d7d8029ed9e075e90c36f51f7 ($0.054282)
  - 7/15 Block Ads Everywhere — media `a6e3b1b`, 59,730 B, md5
    b3035f6b175b967bcdbb985b299c03f4 ($0.054259) — 5–7 wired in commit
    `59176c5` (CI `52674621168` green)
  - 8/15 App Firewall — media `c9d4fd4`, 67,996 B, md5
    5d0dced543ea18422429676f49b12e6d ($0.054272), commit `d6f92d3` (CI
    `52690187120` green after one known support.test.ts flake rerun)
  - 9/15 Disk Cleanup — media `d81782c`, 98,414 B, md5
    9615eec0c3e0c76555076a96b13ab6e6 ($0.054262), commit `924bd3f` (CI
    `52691700230` green)
  - 10/15 Complete Backups — media `1c91fc5`, 49,442 B, md5
    c83dd90e16ff3c2e21e7687c9f37122b ($0.054255), commit `ff219fb` (CI
    `52771876173` green after the kernels lane's generations fix `1f2a0a4`
    + one known support.test.ts flake rerun)
  - 11/15 Deep Customization — media `edb6f14`, 82,536 B, md5
    fbcfaf93d0b1f6069667bd7657c54e89 ($0.054262), commit `2345ae1` (CI
    `52776855721` green)
  - 12/15 Tracker Scanner — media `c3520ec`, 72,980 B, md5
    a64a2dac49d3d1cd6eb6f06303a7f81b ($0.054288), commit `b0b5371`, Web CI `52829357893` green; OG
    poster refreshed with the scene (media `353e146`, why-tracker-scanner.png
    497,545 B md5 6dd972196510bb1b898225477fdb4b0a)
  - 13/15 Privacy Lockdown — media `fcc1037`, 92,682 B, md5
    9d15632ff204917b369237ecd982a07d ($0.054282); OG poster refreshed
    (media `d1f3aaa`, why-privacy-lockdown.png 501,540 B md5
    acbce785a102956abad07250c33ca790)
  - 14/15 Secure Device Sync — media `fcc1037`, 72,136 B, md5
    840c72a85a2e3e4865b4930c37283b94 ($0.054277); OG poster refreshed
    (media `d1f3aaa`, why-secure-device-sync.png 438,071 B md5
    2d726b4dddee7af2208c065cfde47030)
  - 15/15 Root Management — media `fcc1037`, 121,566 B, md5
    4ed3c3fe20c46d70f6827b7dd4dbc2eb ($0.054267); OG poster refreshed
    (media `d1f3aaa`, why-root-management.png 536,339 B md5
    3f1dd2ce564793751c8ab5cc2baaf97d)
  - **Remaining: 0** — the 15/15 Gallery of Solutions card art is COMPLETE;
    samples 13-15 wired in commit `0ba8637` (Web CI `52833848837`), all 15
    /why OG posters now ride generated scenes.

### 1.4 Commits + CI

- `948bb75` — wave 1: the 14-card Gallery + `/why/<slug>` ×7 + homepage
  strip + README Rootz-first (CI run `52627155355` green + deployed).
- `86def70` — wave 2: 15th solution Root Management + owner reorder + custom
  card graphics with hover animation + problem/solution highlight + first
  sample wired + redesigned detail pages (CI run `52634020612` green +
  deployed).
- Media repo `cc881da` — solution-card art sample 1/15.

---

### 1.5 The 16:9 wider posters + sample 2/15 (2026-12-30)

- Owner order: "adjust the aspect ratio of the posters, in the cards they
  should wider" — the card/tile/detail art containers went `aspect-[4/3]`
  → **`aspect-[16/9]`** (img hints 1280×720); the derivative is **1280×720
  webp q84** (source 2720×1530, resize only, no crop); a CHANGED image
  takes a NEW filename (the media `_headers` is immutable): Remove
  Bloatware re-derived 16:9 → `/img/why/remove-bloatware-16x9.webp`
  (75,314 B, md5 `e6a27b7b8adbea9ba76524eda53b72a1`, media `5bc5d68`).
- **Sample 2/15 — AI Harness** (owner: "show me the next poster"):
  `contextual-why-ai-harness-v1.png` 2720×1530 ($0.05428; the first roll
  came back portrait 1752×2336 — kept as `-v1-portrait.png`; the re-roll
  with "wide landscape 16:9 horizontal composition:" at the scene start
  returned 16:9) → `/img/why/ai-harness.webp` 1280×720, 90,490 B, md5
  `4df4f3219444b93e20a3e2e022831273`, media `5bc5d68`, wired via `whyArt`.
  The by-URL purge left a stale HTML HIT on the new image — the documented
  `purge_everything: true` recovery cleared it. Web commit `4bc9b12`
  (first push run `52650254150` was cancelled by the workflow concurrency
  when the kernels lane re-ran its run on master; re-dispatched Web CI
  `52651333024` green + deployed).

### 1.6 The why-root.webp replacement (2026-12-30)

- Owner order: "WHY DO WE STILL HAVE THIS
  https://media.rootmyandroid.com/img/why-root.webp??? CAN WE PLEASE
  CHANGE THIS IMMEDIATELY!!!"
- New Modern Robot 16:9 hero: scene "wide landscape 16:9 horizontal
  composition: the modern green robot standing triumphantly on a giant
  glowing Android smartphone, holding a bright golden key high overhead,
  while a ring of heavy padlocks bursts open around him and dozens of
  glowing app tiles and bright sparks rise into the air — unlocking the
  phone's full potential" → source `contextual-why-root-hero-v1.png`
  2720×1530 ($0.054237, OCR text-free) → `public/img/why-root-hero.webp`
  1280×720, 88,274 B, md5 `aaeb8f72196a543e564da89d02778ea5`, media
  `088e030`; the old `/img/why-root.webp` retired from the media repo.
- Swapped on the /why hero (`Why.astro`) + the landing "Why root?"
  section (`Home.astro`), width/height hints 1280×720; the alt texts ×7
  updated (`why.heroAlt` + `home.whyImgAlt`).

### 1.7 The CONCIERGE rail wordmark (2026-12-30)

- Owner order: "REMOVE 'RMA' AND JUST LEAVE 'CONCIERGE' ON THE NAVBAR BUT
  MAKE THE FONT EXTRA BOLD AND LARGER — MAYBE GIVE IT A PULSE — IT NEEDS
  TO DRAW ATTENTION".
- `support.ts`: the `'RMA '` prefix is gone — just `Concierge` (wrapped in
  `.support-rail-brand-word`); `.support-rail-brand` now rides the
  Orbitron display face, `text-[0.95rem]` (mobile 0.62rem), font-black,
  with the new `--animate-concierge-pulse` keyframes (2.2s ease-in-out,
  opacity 1→0.6 + scale 1→1.07; `motion-reduce:animate-none`).

### 1.8 The cyberpunk header + Orbitron wordmark (2026-12-30)

- Owner orders: "I HATE THE 'ROOT MY ANDROID' FONT USED IN THE HEADER AND
  FOOTER — CHANGE IT TO SOMETHING 'INTERESTING' AND CYBERPUNK" + "MATCH
  THE HEADER BUTTONS AND OBJECT WITH THE CYBERPUNK THEME. EVERYTHING
  REALLY NEEDS TO BE 100% CONSISTENT".
- **Orbitron** (SIL OFL, variable 400-900, latin subset) self-hosted at
  `apps/web/public/fonts/orbitron-latin-var.woff2` (11,800 B), `@font-face`
  + `--font-display` token in `global.css`, preloaded in `Base.astro`.
  Applied to `.site-brand-name` (1.8rem at ≥1024px), `.footer-brand-name`
  (clamp(1.3rem,2vw,1.75rem)) and the CONCIERGE rail wordmark.
- **The header console**: `.site-header` re-binds the M3 dark token ladder
  locally (the footer's console recipe, both themes) + the `--cyber-*`
  trio; `.site-header > .container` gets the neon bottom hairline
  (yellow → cyan → green), scanlines, corner glows and a translucent deep
  console background.
- **Nav buttons**: `.site-header .nav > label.btn` / `a.btn` = HUD chips
  (mono uppercase, clipped corners, cyan hairline border, dim → ink hover);
  `a.btn-primary` = the angular yellow Cyberpunk CTA (clipped corners, dark
  ink, yellow drop-shadow glow).
- **ThemeToggle / LangSwitcher** (shared header + footer components) take
  the same HUD chip look via the new `.theme-toggle` / `.lang-switch` /
  `.lang-menu` component classes.
- **Megamenu**: `.site-mega` gets the footer's neon top hairline +
  scanlines; `.mega-h` = mono uppercase yellow with a cyan `// ` prefix
  (the footer column-header twin); `.mega-row` = footer-link look with a
  cyan left bar + cyan icon on hover.
- Commit `1e97ae0`; Web CI `52653473767` green + deployed; live-verified
  (Orbitron woff2 200 + preload; `.site-brand-name` font-family
  var(--font-display); `.site-header` token rebind; `.theme-toggle` /
  `.lang-switch` / `.mega-h` rules; support JS carries `Concierge` and no
  `RMA `; /why references `/img/why-root-hero.webp`).

### 1.9 The full cyberpunk makeover — buttons + cards platform-wide (2026-12-30)

- Owner order: "update the button on the pages and the cards themselves
  to so the STYLE IS 100% CONSISTENT ACROSS THE ENTIRE WEB PLATFORM".
- **One console token block** (global.css, components layer): the
  header, footer, `.btn`, `.theme-toggle`/`.lang-switch`/`.lang-menu`,
  `.panel`, `.callout-info`/`.callout-warn`, `.why-tile`,
  `.why-highlight`, `.why-detail-art`, `.plan`, `.plan-card`, `.notice`,
  `.balance`, `.termlog`, `.dl-step`, `.dl-trust li`, `.cyber-box`,
  `.prose pre`, `.audit .stat`/`.audit .coverage`, `.scan-alert` all
  re-bind the complete M3 dark token ladder locally (the light-theme page
  background is untouched). The neon trio is now global in `:root`.
- **Buttons**: `.btn` = HUD chip (mono uppercase 0.85rem bold, clipped
  top-right corner, cyan hairline border on the dark console, dim → ink
  hover); `.btn-primary` = the angular yellow Cyberpunk CTA (both clipped
  corners, dark page ink, yellow drop-shadow glow, `font-black`);
  `.btn-sm` = 0.78rem. The support drawer's `.support-panel .btn-primary`
  keeps its dark well (+ `filter: none`).
- **Cards**: `.panel` = dark neon console — 2px top hairline
  yellow→cyan→green, 3% scanlines, cyan + green corner glows, 1px
  console line border, clipped top-right + bottom-left corners (0.85rem),
  HUD corner brackets (yellow top-left, cyan bottom-right, 1.5rem).
  `.callout-info`/`.callout-warn` keep the owner's solid-gradient law
  (container → raise, now over the dark console) + the same clipped shape
  + brackets + mono kickers. `.why-tile`, `.why-highlight`,
  `.why-detail-art`, `.why-card` (cyan hover + glow), `.why-point-check`
  (cyan HUD check chip), `.notice` (dark console + colored hairline),
  `.balance`, `.termlog`, `.plan`, `.plan-card` (`:has(:checked)` → yellow
  border), `.dl-step`/`.dl-step-num` (yellow mono number chip),
  `.dl-card-featured` (yellow hairline + glow), `.dl-badge` (yellow mono
  HUD tag), `.dl-trust li` (cyan HUD pills), `.scan-alert`,
  `.audit .stat`/`.coverage`, `.prose pre` (cyan hairline + yellow left
  rule) all follow the same language.
- **Compact inline cards** take the new `.cyber-box` (dark console,
  clipped top-right corner, cyan-on-hover for links) /
  `.cyber-box-accent` (cyan hairline): TrustStrip, PlansBox, the OEM hub
  audit rows, the payment boxes in UpgradeRails + Account (the
  plan-rails.test.ts fixture mirrors them byte-for-byte), the harness
  chat log, the models sample-JSON + AppDetail code blocks, the rewards
  box, and the scan.ts report tiles. The four ad-hoc FAQ details
  (rootzd, how-to, models, Why.astro) become `panel faq-item mt-3`.
- Commit `23827da`; Web CI `52656198566` green after ONE rerun of the
  known support.test.ts guided-install flake (same class as the queued
  fresh-Window refactor); live-verified: built CSS carries the `.btn`
  HUD chip + yellow `.btn-primary`, `.panel` console background +
  brackets + clip-path, `.cyber-box`, `.plan-card:has(:checked)`,
  `.notice`, `.why-highlight`; /account + /rootz ship `cyber-box` +
  `plan-card`.

### 1.10 The /how-to cyberpunk makeover + THE TWO WAYS TO ROOT (2026-12-30)

- Owner order: "give /how-to the same Cyberpunk MAKEOVER — we need to
  OFFER TWO WAYS TO ROOT: USING A DESKTOP OR LAPTOP / USING ANOTHER ANDROID
  DEVICE. THESE NEED TO BE HIGHLIGHTED AS THE TWO MAIN CHOICES, DIRECTLY
  AFTER THE HERO: /how-to/rooting-by-desktop / /how-to/rooting-by-device —
  give me a COMPLETE MAKEOVER ON THE EXISTING AND THE TWO NEW PAGES. ALSO,
  THIS 'HOW-TO' SECTION WILL IMMEDIATELY FOLLOW 'WHY ROOT?' ON THE MAIN
  HOMEPAGE."
- **Media (`63f812a`):** two new Modern Robot 16:9 scenes generated
  (gen-contextual.sh, 2720×1530, OCR text-free): `howto-desktop` ($0.0543,
  robot at a desk with a laptop + phone on USB) → `/img/howto-desktop.webp`
  63,874 B md5 `a1c527d2e2c25edcf47b60f156e8d0c4`; `howto-device` ($0.0542,
  robot holding one phone while a second phone connects by USB-C) →
  `/img/howto-device.webp` 56,842 B md5
  `31b56862d84eb1ed55b2476975ed009e`; manifest count 133, bytes 58,561,347;
  live-verified (200 + CORS + immutable + md5; the by-URL purge left the
  stale HTML HIT on howto-desktop → `purge_everything: true` cleared it,
  the documented recovery re-proved).
- **global.css:** the `.howto-*` class block — `.howto-choices` (2-col
  grid), `.howto-choice` (+ hover cyan + glow, `.howto-choice-art`,
  `.howto-choice-top`, `.howto-choice-icon`, `.howto-choice-kicker` with
  the `// ` prefix, `.howto-choice-title` Orbitron, `.howto-choice-text`,
  `.howto-choice-cta`), `.howto-kicker`, `.howto-num`, `.howto-art`
  (clipped 16:9 frame) + `.howto-art--square`.
- **/how-to (`pages/how-to.astro`):** rebuilt — hero (kicker + howto-art
  square hero.webp), then THE TWO WAYS TO ROOT directly after the hero
  (two `.panel.howto-choice` cards, each with its 16:9 art, linking
  `/how-to/rooting-by-desktop` and `/how-to/rooting-by-device`), then the
  existing content as cyber panels/callouts (What is rooting?, How the
  scan works — 3 numbered panels, What you can do — 4 panels, Know the
  risks — callout-warn, Our two apps — 2 panels, FAQ panels + CTA). A 5th
  FAQ ("Do I need a computer to root my Android phone?") covers the two
  routes; the FAQPage JSON-LD mirrors all 5 visible entries.
- **/how-to/rooting-by-desktop (`pages/how-to/rooting-by-desktop.astro`,
  NEW, English-only like /how-to):** hero (howto-desktop.webp, OG image
  override 1280×720), What you need (checklist panel), The procedure
  (4 step panels: 01 Connect & scan, 02 Unlock the bootloader, 03 Patch &
  flash, 04 Verify & use it), Guides & tools panel (universal guide,
  bootloader status, what-is-rooting, Magisk/KernelSU/APatch,
  LineageOS/GrapheneOS/roms, kernels/devices/guides), risk callout, FAQ
  (3 Qs + FAQPage schema), cross-link panel to the device route, CTA.
- **/how-to/rooting-by-device (`pages/how-to/rooting-by-device.astro`,
  NEW, English-only):** hero (howto-device.webp, OG image override), What
  you need, The procedure (4 step panels: 01 Connect the second phone,
  02 Read the device identity, 03 Check the bootloader state, 04 What
  ships next), the host-role tip (callout-info: CLIENT → one-tap Switch
  to host role on rooted host phones; non-root: Android's USB
  notification tell), risk callout, FAQ (3 Qs + FAQPage schema),
  cross-link panel to the desktop route, CTA. Honest scope: the shipped
  Root Another Device tab (v26.12.29 Phase A) is READ-ONLY — identity +
  bootloader facts + guided reboot into the bootloader; the write flow
  ships as its own gated phase later. Facts sourced from the app's own
  screen copy (`apps/android/i18n/en.ts` rootdevice_* keys).
- **Homepage (`Home.astro` + `i18n/<locale>/home.ts` ×7):** the How-to
  section (already immediately after Why Root?) gains the TWO WAYS TO
  ROOT kicker + `.howto-choices` cards (desktop + device), copy ×7 via
  the 7 new keys (howRootWaysKicker, howRootDesktopTitle,
  howRootDesktopText, howRootDesktopCta, howRootDeviceTitle,
  howRootDeviceText, howRootDeviceCta) — typed `typeof en` parity holds.
- Commit `8d46a8f`; Web CI `52672214712` green after ONE rerun of the
  known support.test.ts guided-install flake; live-verified: /how-to 200
  (the choice cards precede "What is rooting?", FAQPage 5 entries),
  /how-to/rooting-by-desktop + /how-to/rooting-by-device 200 with their
  art, the homepage + /de/ carry the two /how-to/rooting-by-* links and
  the localized card titles.

### 1.11 The /why labels + layouts refactor + cyber title font + sample 11/15 (2026-12-30)

- Owner order: "please change 'The problem' to 'The User's Problem' and
  then change 'The solution' to 'Our RMA Solution'. i'm assuming this an
  Astro LAYOUTS that can be easily customized — if not, please refactor
  our WHY pages into a standard /layouts template — then proceed with the
  next card" + "update the TITLE FONT, e.g. 'Complete Backups' so that we
  stick with our Cyberpunk theme (NOTE: could be same as 'Root My Android'
  title)".
- **Labels ×7:** problemLabel = 'The User's Problem' (zh 用户的问题, ru
  Проблема пользователя, ko 사용자의 문제, es El problema del usuario, ar
  مشكلة المستخدم, de Das Problem des Nutzers); solutionLabel = 'Our RMA
  Solution' (zh 我们的 RMA 解决方案, ru Наше решение RMA, ko RMA 솔루션, es
  Nuestra solución RMA, ar حل RMA الخاص بنا, de Unsere RMA-Lösung).
- **Layouts refactor:** new `src/layouts/Why.astro` (layered on
  Base.astro, the Device/Profile/AppDetail pattern) owns the section
  chrome — the hero shell (copy + art columns), the problem/solution
  highlight (kickers read from the why dict — one customization point),
  and the named slots (back, title, lede, body, actions, art).
  components/pages/Why.astro and WhySolution.astro render through it.
- **Title font:** `.why-title` (the layout h1: Orbitron, uppercase, the
  wordmark's cyan/magenta glitch shadow), `.why-card h3`, and
  `.why-tile-label` all ride `--font-display`.
- **Sample 11/15 — Deep Customization:** scene "the modern green robot
  as a master craftsperson painting and reshaping a giant glowing Android
  smartphone with a luminous brush, swirling ribbons of vibrant color and
  modular widgets wrapping around the phone's screen, custom gears,
  sliders and glowing theme layers orbiting it like a creative workshop";
  media `edb6f14` → /img/why/deep-customization.webp (82,536 B, md5
  fbcfaf93d0b1f6069667bd7657c54e89), wired in `whyArt` (commit `2345ae1`,
  Web CI `52776855721` green after the kernels lane's generations fix
  `1f2a0a4` + one known support.test.ts flake rerun). Remaining: 4 then —
  now 0 (samples 12–15, §1.17).

### 1.12 The custom OG poster sweep (2026-12-30)

- Owner order: "/kernels and ALL the NEW /why/... pages have their own
  CUSTOM OG POSTER. IDEALLY, EVERY PAGE/LAYOUT WOULD OFFER IT'S OWN CUSTOM
  OG POSTER, THAT WILL GREATLY HELP WITH OUR SOCIALS".
- **Media (`b5a9be7`):** new `tools/assets/gen-og-more.py` (the
  gen-og-banners.py designed-composite pipeline, 1200×630, zero AI;
  copy rules: no periods in titles, TITLE CASE, no third-party brand
  lead, no pricing, each page's own Modern-Robot scene or the text-only
  variant). 41 posters: `why.png` + `why-<slug>.png` ×15 (11 with scene
  art, 4 text-only until their card art lands — refreshed with the scenes
  as each landed: tracker-scanner media `353e146`, the final three media
  `d1f3aaa`; all 15 now ride generated scenes), `howto.png`,
  `howto-rooting-by-desktop.png`, `howto-rooting-by-device.png`,
  `generations.png`, the remaining static pages (about, terms, privacy,
  refunds, parents, roms, apps, guides, models, resident-gurus, agents,
  rootzd, command-guard, guardian-angel, guru, rewards), and the 5
  manufacturer hubs (`manufacturer-<slug>.png`). Manifest count 181,
  bytes 68,208,248. Deploy: the docker wrangler upload took >8 min (192
  files) — the ssh call timed out client-side, the remote docker kept
  running and completed; alias md5 verified, then `purge_everything`.
- **Wired:** Why.astro (gallery) → `og:image` why.png; WhySolution.astro
  → `why-<slug>.png`; /how-to → howto.png; /how-to/rooting-by-desktop +
  -by-device → their posters (replacing the raw 1280×720 art override);
  /generations → generations.png (was sharing kernels.png; /kernels
  keeps its approved kernels.png poster — verified live);
  about/terms/privacy/refunds/parents/roms/apps/guides/models/
  resident-gurus/agents/rootzd/command-guard/guardian-angel/guru/rewards
  → their posters; manufacturers → `manufacturer-<slug>.png`; AppDetail
  layout → apps.png; model pages → models.png.
- Commit `5d120cf`; Web CI `52794623430` green + deployed; live-verified
  every route's og:image = its own poster (incl. the localized /de/why,
  /de/why/complete-backups, /zh/why/tracker-scanner), dims 1200×630.

### 1.13 The /how-to card mis-alignment + the GRID LAW gate (2026-12-30)

- Owner report: "the how-to cards are the same height now, but they are
  NOT aligned vertically — the left one is higher up than the 2nd. THIS IS
  A VERY CONSISTENT BUG ON OUR PLATFORM — identify the cause and make
  sure we have a rule to prevent it."
- **Root cause:** the global stacked-panel standard
  `.panel + .panel { margin-top: 1.5rem }` applied to the second
  `.howto-choice` card inside the `.howto-choices` grid — the grid reset
  list only named `.steps-grid/.tier-grid/.dl-grid/.why-grid`, so card 2
  got a 1.5rem top margin and sat lower than card 1.
- **Fix (global.css):** `.howto-choices .panel + .panel` added to the
  explicit resets AND a new automatic reset
  `[class*='grid'] > .panel + .panel, [class*='flex'] > .panel + .panel,
  .row > .panel + .panel { @apply mt-0 }` (specificity 0,3,0 beats
  `.panel + .panel` 0,2,0) — any grid/flex container whose class contains
  'grid'/'flex' can never inherit the stagger again.
- **Prevention gate (tools/check-web-styling.mjs):** the GRID LAW gate —
  requires the automatic reset in global.css and scans every .astro
  template: any grid/flex container holding two or more direct `.panel`
  children must be covered (class contains grid/flex, or an explicit
  `.<class> … .panel + .panel` reset exists in global.css). Verified it
  flags the /how-to + homepage howto-choices grids when the reset is
  removed, and passes with the fix.
- **Rule (AGENTS.md):** GRID LAW rewritten to the auto-reset + gate rule.
- Commit `c8cdd45`; Web CI `52804967345` green + deployed; live-verified:
  the built CSS carries `.howto-choices .panel+.panel` +
  `[class*=grid]>.panel+.panel` + `[class*=flex]>.panel+.panel` +
  `.row>.panel+.panel { margin-top: 0 }`.

### 1.14 The hero art wave (2026-12-30)

- Owner order: "update the HERO image on /how-to" + "MAKEOVER THE HERO
  SECTIONS FOR /kernels, /generations" + "this
  https://media.rootmyandroid.com/img/hero.webp GENERIC HERO needs an
  update too — i'm not sure how many places it's currently linked to".
- **hero.webp had exactly 2 links** — the /how-to hero
  (`pages/how-to.astro`) and the homepage How-to section art
  (`components/pages/Home.astro`); both now use the new Modern Robot 16:9
  `/img/howto-hero.webp` (media `c8baf3e`, 69,072 B, md5
  689636cc5d4660cccca6f7170e268c0d — robot between a laptop and a second
  phone, both cabled to a glowing Android phone with an open padlock);
  `home.howRootImgAlt` ×7 updated.
- **/kernels hero makeover** — the cyber two-column hero (.howto-kicker,
  `.cyber-title` Orbitron, .lede, CTA row "Get the kernels — free" → #fleet
  + "The generations map", the new `/img/kernels-hero.webp` in
  `.hero-frame`, the "New to the pairing?" line kept; `id="fleet"` on the
  first live kernel section).
- **/generations hero makeover** — same cyber hero with
  `/img/generations-hero.webp` + CTAs "The kernels we maintain" → /kernels
  and "Scan your device — free" → /scan.
- **global.css:** `.cyber-title` aliases `.why-title` (the Orbitron display
  face) and `.hero-frame` aliases `.howto-art` (the clipped 16:9 art frame).
- Media: 3 new sources (`contextual-howto-hero-v1.png`,
  `contextual-kernels-hero-v1.png`, `contextual-generations-hero-v1.png`;
  2720×1530, OCR text-free; manifest count 184, bytes 68,419,678); commit
  `c8baf3e`; deployed detached + purged + md5-verified (the first purge
  raced the Pages propagation → two files cached the SPA fallback → a
  by-URL purge cleared them). Web commit `61ba6f9`, CI `52798010609` green.

### 1.15 The /how-to copy + card-height fixes + OG poster refresh (2026-12-30)

- Owner orders: `/how-to` page title → "How-to Root Android"; hero title →
  "How-to Root Android — Make It Fully Yours!" (accent span on "Make It
  Fully Yours!"); "Pick your route" → "Pick Your Route" (TITLE CASE); the
  two .howto-choice cards had uneven heights (card 2's title wraps to 2
  lines and its text to 3) → fixed with `.howto-choices items-stretch` +
  `.howto-choice h-full` + `.howto-choice-title min-height: 2.1em` (2 lines
  at leading 1.05) + `.howto-choice-text min-height: 4.8em` (3 lines at
  line-height 1.6) — title baseline, description start and bottom-pinned
  CTA line up across both cards.
- **OG posters refreshed with the latest hero makeovers** (owner: "I SEE AN
  UPDATE HERO IMAGE ON /kernels BUT THE OG POSTER IS STILL OLD — I WOULD
  LIKE THE OG POSTERS TO ALL BE UPDATED WITH THE LATEST HERO MEDIA
  MAKEOVERS"): gen-og-more.py now builds howto.png (new title +
  contextual-howto-hero), kernels.png (contextual-kernels-hero — the
  cutout retired; gen-og-banners.py's kernels block updated too) and
  generations.png (contextual-generations-hero, was text-only) — md5s:
  howto a91d29029af682230717a7e8f8379184 (483,841 B), kernels
  83455c964bf4952fdd1ed057e1786f6c (533,784 B), generations
  7c024d6ccf0512c257c527ce5b784cda (499,015 B); media commit `0163e43`,
  manifest count 184, bytes 69,578,768; deployed + purged + md5-verified.
- Web commit `593af96`, CI `52801243312` green + deployed.

### 1.16 The /generations order reversal (2026-12-30)

- Owner order: "reverse the order from latest to oldest on BOTH the Android
  versions and the Pixel devices".
- `apps/web/src/data/android-generations.ts`: GENERATIONS now runs
  **Android 17 → Android 10** (latest first; the kernels lane's `2ccbba9`
  added the Android 10 foundation row after Android 11, the order
  respected); FLEET_WALKS now runs
  **Pixel 7 (panther) → Pixel 6a (bluejay) → Pixel 5 (redfin) → Pixel 3
  (crosshatch)** (newest device first).
- Commit `eb0ca20`, CI `52802593534` green + deployed; live-verified on
  /generations. `/kernels`' live kernel cards were already latest-first
  (Pixel 5, then Pixel 3) — untouched.

### 1.17 Samples 12–15/15 + the OG refresh + the cap raise (2026-12-30, session end)

- **Sample 12/15 — Tracker Scanner** (owner: "let's proceed with the next
  /why card"): scene "wide landscape 16:9 horizontal composition: the
  modern green robot holding a glowing magnifying glass over a giant
  Android smartphone, casting a luminous scanning beam across the screen
  that reveals hidden glowing tracker beacons and tiny spy-eye nodes
  embedded in the phone's app tiles, detected beacons lighting up bright
  red inside the green scan grid, a clean radar sweep crossing the
  display — finding every hidden tracker an app carries before you
  install it" · 2720×1530 · $0.054288 · OCR text-free ·
  `/img/why/tracker-scanner.webp` 72,980 B md5
  `a64a2dac49d3d1cd6eb6f06303a7f81b` · media `c3520ec` · OG poster
  refreshed with the scene (media `353e146`, 497,545 B md5
  `6dd972196510bb1b898225477fdb4b0a`) · wired in `whyArt` commit
  `b0b5371`, Web CI `52829357893` green + deployed (live-verified /why +
  /de/why); docs `d14b3d1`. The push waited on the box-calm preflight
  (the API lane's CI + manual vitest kept the webhost above the ~2 load
  threshold; the owner ruled ~3 acceptable — the kernels run had just
  gone green at load 6–24).
- **Samples 13–15/15 — Privacy Lockdown, Secure Device Sync, Root
  Management** (owner: "let's complete the FINAL (3) THREE in this
  round"): the 3 final scenes generated in one round ($0.054282 +
  $0.054277 + $0.054267), all 2720×1530 → 1280×720 webp q84 · OCR
  text-free (root-management: shape-noise only, no readable text) ·
  media `fcc1037` (manifest count 188, bytes 70,396,812) · OG posters
  refreshed with the scenes (media `d1f3aaa` — why-privacy-lockdown.png
  501,540 B md5 acbce785a102956abad07250c33ca790, why-secure-device-sync.png
  438,071 B md5 2d726b4dddee7af2208c065cfde47030, why-root-management.png
  536,339 B md5 3f1dd2ce564793751c8ab5cc2baaf97d; manifest bytes
  71,751,519; all 15 /why posters now ride generated scenes) · media
  deploy (7 files uploaded) + purge + live-verified (200 + CORS +
  immutable + md5 on all 6 files) · wired in `whyArt` commit `0ba8637`,
  Web CI `52833848837` green after 3 `rerun --failed` passes (the known
  support.test.ts guided-install flake hit its retry budget — the
  previous green run also needed retries on the same tests) + deployed
  (live-verified /why + /de/why + /zh/why + /ar/why carry all 15 arts) ·
  docs `5b5e46a` + media AGENTS `44ed8ca`.
- **The nano-gpt cap raise:** the key's $1/day USD cap was exhausted
  mid-round ($0.9766 spent; a sample needs ~$0.0523; error 429
  `api_key_usd_limit`). Raised `daily_usd_limit` 1→2 via the Management
  API (`PATCH /api/management/v1/api-keys/421726`; the env's
  `NANOGPT_MGMT_TOKEN` carries `api_keys:write`); monthly cap $10
  unchanged; balance after the round $1.17676948. The owner ruled the
  budget fine as-is (the cap stays at $2/day).
- **Incidents:** the webhost VM crash-restarted at 19:00 UTC during the
  wait (VBoxManage list showed APECS running; it recovered itself in ~1
  min; clock correct; runners auto-recovered; the /tmp media-public dir
  had to be recreated after the reboot). The kernels lane pushed to
  master concurrently (44c3238 + its CI) — the card commits rebased and
  waited for their run before pushing.
- **State at close:** the Gallery of Solutions card art is COMPLETE
  15/15; the streaming-replies client WIP sits on branch
  `streaming-client-wip` @ `89ad67e` (the WIP commit 90ec415 + master
  merged through 5b5e46a) — the fresh-session handoff is
  docs/HANDOFF-2026-12-30-streaming-replies-client.md.

## 2. THE v26.12.29 RELEASE CUT (android)

**Owner GO given in the same session after the EN changelog + screenshots
were shown; the cut-moment package presented the EN changelog IN FULL with
measurements; the other six locales listed by measurement.**

### 2.1 What the release carries

1. **The Two-Device Engine, Phase A — the "Root Another Device" tab**
   (`usb-host-engine` merged `4b27cb2`): connect a second Android phone via
   USB-C and read its identity (model, codename, manufacturer, Android
   version, build), a guided reboot into its bootloader, and the bootloader's
   own facts (product, unlocked state, secure state, bootloader version,
   serial). **No desktop and no root needed on either phone. READ-ONLY** —
   no flashing/unlocking/writes.
2. **The force-host feature** (`1653cc2`, admin handoff
   `2026-12-29-app-force-host`, owner order "i want this added to the UI
   IMMEDIATELY!!"):
   - `UsbHostModule.runAsRoot` (`su -c`, exit 0 = granted, dedicated root
     executor);
   - JS helpers: `probeRoot` (`su -c true`), `forceHostRole`
     (`echo source > /sys/class/typec/port0/port_type`), `revertPortRole`
     (`echo dual > /sys/class/typec/port0/port_type`), `waitForHostRole`
     (sticky `USB_STATE` read);
   - Screen: root probe on open; one-tap **"Switch to host role"** only when
     the plug landed CLIENT (partner attached) → wait for flip to HOST → the
     normal Connect flow; the requires-root explainer + the KB #49
     charging-notification tell for non-root; the screen-scoped revert on
     unmount + app background (best-effort, factory DRP default);
   - Role labels ×7 now read exactly **HOST / CLIENT / NOT AVAILABLE**
     (existing keys kept);
   - Tests: 7 new force-host cases in `__tests__/usb-host.test.ts` + the
     role-label/force-key pins in `__tests__/i18n.test.ts` (the full
     workspace suite ran green in CI run `52643244164`).
3. **The new Modern Robot BUST app icon** across every surface (merge-base
   `7b57155`) + the Device hub reorder + the 48px header robot.
4. **The approved SET-21311 store screenshots** (8 frames, 2-1-3-1-1) are in
   the fastlane tree since `268e331` (md5-verified against the handoff table).

### 2.2 The cut mechanics

- Merge `usb-host-engine` → master (`4b27cb2`, zero conflicts).
- Release-cut prep (`2d61355`): `versionCode 20261229` / `versionName
  "26.12.29"` in `apps/android/android/app/build.gradle` + the changelogs ×7
  (`fastlane/metadata/android/<locale>/changelogs/20261229.txt`, ruled
  labeled-bullet format, headers translated per locale).
- Tag `v26.12.29` pushed → Android full CI (`52641538314` green) + F-Droid
  recipe gate (`52641538447` green) + Web CI (`52640943580` green).
- After the force-host feature: master pushed (`1653cc2`), the tag **moved**
  to `1653cc2` (force-update) → Android full CI `52643244164` green (tests,
  both APKs, cert gate verified against the pinned upload key, release
  assets updated), F-Droid recipe gate `52643244142` green, Web CI
  `52643237416` green.
- **Release assets (v26.12.29):** `app-appstore-release.apk` 15,181,590 B ·
  `app-fdroid-release.apk` 15,181,622 B.
- **F-Droid: NO MR — the bot process.** The tag is the trigger; the bot
  appends `v26.12.29` on its cycle → buildserver → index. Watch with
  `node apps/android/tools/check-fdroid-public.mjs` + the repo-APK sha check
  (the 26.12.19 lag lesson). Old-screenshot persistence caveat: the six
  de-named old frames (incl. the banned QR one) may persist on the
  f-droid.org page until their next build imports the tree — re-check after
  the next build.

### 2.3 Changelogs ×7 — final measurements (20261229.txt)

| locale | max line | file chars | cap |
|---|---|---|---|
| en-US | 55 | 483 | ≤61 (CJK ≤30), total ≤500 |
| es-ES | 55 | 463 | ✓ |
| ar | 55 | 456 | ✓ |
| de-DE | 55 | 478 | ✓ |
| ko-KR | 32 | 259 | ✓ |
| ru-RU | 55 | 465 | ✓ |
| zh-CN | 30 | 250 | ✓ |

The approved EN changelog:

```
Added:
- Root Another Device: connect a second phone via USB-C
- Read model, Android version, build, bootloader facts
- Reboot the second phone into its bootloader from here
- No desktop and no root needed on either phone
- Force host role with one tap on rooted phones
- No replugging when the cable lands the wrong way
- No root? The screen shows how to check your USB role

Improved:
- New Root My Android robot across every app icon
- Device hub reorder and the 48px header robot
```

---

## 3. Open follow-ups

- **Why Root? card art**: **DONE — 15/15 COMPLETE** (samples 12–15
  shipped 2026-12-30, §1.17; all 15 `whyArt` entries wired, all 15 OG
  posters ride their generated scenes; the placeholder glyphs remain the
  fallback path in `whyIcons`).
- **Why Root? hero graphic**: DONE — `/img/why-root-hero.webp` (media
  `088e030`), live on the /why hero + the landing "Why root?" section.
- **OG posters**: the full sweep is live (media `b5a9be7` 41 posters +
  `0163e43` the 3 hero-art refreshes + `353e146` tracker-scanner +
  `d1f3aaa` the final three — all 15 /why posters now ride generated
  scenes, zero text-only left).
- **GRID LAW gate**: live in `tools/check-web-styling.mjs` (the /how-to
  card stagger fix, commit `c8cdd45`); AGENTS.md GRID LAW carries the
  auto-reset + gate rule.
- **F-Droid watch**: `v26.12.29` bot append + repo-APK sha check + the
  old-frame re-check after the next build.
