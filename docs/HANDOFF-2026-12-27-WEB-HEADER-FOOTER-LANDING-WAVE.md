# HANDOFF — 2026-12-27 (evening) — the web header/footer + landing wave, the kernels cards, the icons on the phone, and the /terminal front

**The owner's evening orders, executed end-to-end. All CI-green +
deployed + live-verified unless noted. The receipts are in the session
transcript; this doc is the compaction anchor.**

## 1. THE HEADER/FOOTER MAKEOVER (all live)

- **THE MEGAMENU** (owner order: "a header that drops down a full width
  panel… 3 screen formats… background pattern, similar to the FOOTER…
  media from media.rootmyandroid.com… slides down from behind the
  header"): the bar slims to brand + Explore + My Account + Scan NOW!;
  the full-width panel slides from behind the bar (zero-JS: the
  KAO-banner checkbox pattern — an sr-only checkbox inside the panel,
  the label toggles by id, `.site-mega:has(input:checked)`); three
  formats (mobile 1-col / tablet 2-col 560px+ / desktop 3-col 1024px+
  with the media-hosted robot card
  media.rootmyandroid.com/img/brand/hero-superman.webp); the footer's
  own circuit-roots tile at 9% + the primary glow. **THE ROOT-CAUSE
  INCIDENT: the first ship was broken ("partial text, doesn't open") —
  my `.site-header .container` bar rule ALSO matched the PANEL's inner
  container (height:4rem + the bar bg = the 64px sliver). Fixed with
  `.site-header > .container`. THE TRANSITION LAW: Tailwind v4's
  translate utilities animate the `translate` PROPERTY —
  `transition-[translate,visibility]`, never `transform`.**
- **The Explore button** (owner pick from the alternatives list): the
  folded-map stroke icon + "Explore" (navExplore ×7: de Entdecken, es
  Explorar, ar, ru Обзор, ko 탐색, zh 探索) — explicit `inline-flex
  items-center` (the .btn class is inline-block, NO flex — icons stack
  without it; the owner's "DO NOT STACK" order). The dead navMenu key
  removed ×7.
- **THE FOOTER WATERMARK = THE OFFICIAL FAVICON** (owner order):
  /icon.svg itself (the transparent Superman-cape render — NOT the
  retired diamond-SU line-art), 22rem (the previous size, after the
  10rem first cut), opacity 0.1 (BLEND — the owner's watermark order).
  **SUPERSEDED 2026-12-29: /icon.svg's embedded 128×128 PNG carries the
  baked #0E0F13 tile (it read as a black box in light mode) — the footer
  watermark now uses /brand-mark.png, the transparent RGBA cutout, and
  the footer was redesigned in the Cyberpunk 2077 style; see
  docs/HANDOFF-2026-12-29-WEB-CYBERPUNK-FOOTER.md.**
- **/about is LIVE** (new zero-JS EN-only page): the Exodus Privacy
  AGPL attribution moved off the footer-bottom onto it (owner order
  item 2); the footer Legal column gains the About link (footerAbout
  ×7). The page's five space-swallow junctions were caught by CI's
  styling gate — my LOCAL gate run was piped through `tail` and ate
  both the violations and the exit code: **VIOLATIONS (s): GATES RUN
  BARE, NEVER PIPED.**
- **FEATURED SOCIALS**: X + Discord ride .footer-social (1rem
  semibold, brighter ink, 16px glyphs).
- **THE 3-MODE THEME** (owner order: "Light/Dark/System" text on the
  footer toggle): the head script now stores the PREF
  (light|dark|system; system = matchMedia-resolved, re-resolves on OS
  change); html[data-theme-pref] drives the label (the
  [data-theme-icon] precedent); the footer ThemeToggle carries the
  mode text ×7 (themeLight/themeDark/themeSystem); the header one
  stays icon-only. The HEADER LangSwitcher is FLAG-ONLY (compact
  prop); the footer one keeps the full text.
- **My Account + Scan NOW! icons** (the footerIcons glyphs,
  inline-flex rows); the theme toggle moved RIGHT of the divider,
  still LEFT of the language flag (one divider span wraps the pair).

## 2. THE MAIN LANDING PAGE (owner: "most of what I just requested also
## applies to the MAIN LANDING PAGE — start there")

- **H1: "Why Root Your Android? The Benefits!"** (accent on "The
  Benefits!") ×7 locales; **primary CTA: "Scan Your Device — FREE!"**;
  **"Why Root? — Learn the Benefits!" → /why** (de-capped from BENEFITS
  per the follow-up order).
- **DOWNLOADS GALLERY replaces Meet Rootz** (owner pick + the data:
  the 2026-12-24 baseline — /downloads 864 pv/14d = the #2 page vs
  /rootz's 24 pv, 36:1). heroMeetRootz → heroDownloads ×7.
- **THE NEW HERO ART** (`/img/hero-scan.webp`): the SU superhero
  holding a glowing Android phone with a green scan beam — the
  guru-hero canon family (style/palette/rim-lighting), rendered on the
  MEDIA team's dedicated NanoGPT account ($0.0358), 880×880 webp q84,
  OCR text-free beyond the chest SU. **THE MEDIA-DEPLOY INCIDENT: my
  first deploys ran TOKENLESS — the env file's lines carry `export `
  prefixes, my `grep '^CLOUDFLARE…='` matched nothing, and wrangler
  fell back to the WORKSTATION'S OWN OAuth (the HöS account) — a junk
  worker named rootmyandroid-media was created there and deleted; the
  real deploy then went out clean. THE INVOCATION LAW:**
  `sed -n "s/^export //;s/\"//g;p" envfile | grep …` — verify the
  account line in the deploy output. **The first hero URL
  (/img/hero-landing.webp) caught a junk response edge-cached
  (immutable, cf HIT) — published under the fresh URL hero-scan.webp;
  the old URL needs a zone purge (the token in rootmyandroid.env
  failed purge auth; PRODUCTION.md's "the token has it" is STALE for
  that env) — follow-up.**

## 3. /why (the interim polish, ahead of the owner's planned overhaul)

The three hero strings as ordered (H1, "Scan Your Device — FREE!",
"Why Root? — Learn the BENEFITS!" → /why — the self-link noted to the
owner; the overhaul moves it wherever they want).

## 4. THE /KERNELS PAGE — the admin handoff EXECUTED
## (HANDOFF-2026-12-27-web-kernels-cards.md, their repo baead64)

Both device cards at v26.12.27: redfin refreshed + **the NEW
crosshatch (Pixel 3) card** (the 4.9-line orphan angle, upstream EOL
Jan 2023). All four hashes verified byte-exact against the live
release assets BEFORE shipping (boot images fetched + sha'd:
2d2e2501… / 37fd0085…; module zips 21bf5197… / cf15a787…). The
complete-package story (the kernel + the branded boot-animation
module, the /data/rma/bootanimation.zip fail-open contract); per-device
trial commands; beacons exactly per the handoff (redfin-v26.12.27,
crosshatch-v26.12.27, *-module-v26.12.27); /downloads gained the
crosshatch row free (it maps the index). The audit triad ran: text
dump (both versions + 4 shas + zero stale mentions), release links
200, the styling gate (junctions).

## 5. THE ICON WAVES v1+v2 ON THE PIXEL 5 (owner: "push the latest
## updates to Pixel 5" ×2)

The APK factory (build_only dispatch on master) ×2: the v1 build
(d51fe1e1…) then the v2 (a751911f…, after the icon lane's 2deb698
content_radius re-cut). On-device pixel verification each time:
v1 = solid adaptive bg (0 ghost px — the doubled-robot bug dead) +
containment; **v2 = the robot +16.5% wider (97→113px), body ink
+41% (900→1272px), margins 21/38px, still 0 ghost px** — the owner's
verdict: "FLAWLESS!"

## 6. THE /terminal FRONT (OPEN — the owner's next "MUST GET INTO
## THIS ASAP")

The data: 342 pv / 183 uv / **324 s dwell** (#3 traffic, #1
engagement). The surface: the browser E2E relay client
(relay-client.ts + the key-mode dialing ceremony). Known gaps: the
device_id is manual (no device-list endpoint — an API-lane ask), the
Rootz-plan 402 gate. Three lanes offered to the owner: (a) the device
list (kill the copy-paste), (b) the first-time-visitor path, (c)
their own call — **the direction is PENDING.**

## 7. The chronic support.test.ts flake (recorded, REAL fix still queued)

Red on CI twice today + local full-suite reds under box load (the
Hazel guided-install + dead-air family — the create-never-observed
class; file-alone passes 42/42; the concurrent icon lane reproduced
the same). Recovery each time = rerun-failed (sanctioned interim).
The queued real fix = the support.test.ts window-hardening follow-up.
ALSO: a vitest `nohup` run DIED with the tool-timeout process group —
use `setsid nohup` + short polls; and a rerun was concurrency-CANCELLED
by the icon lane's master push (web.yml cancel-in-progress — a
same-lane push cancels the running rerun; the newer run carries both
commits).

## 8. The queue

- **/terminal** (the owner's direction pending)
- **/why overhaul** (the owner's planned pass)
- The hero-landing.webp zone purge (the stale-URL cache entry; needs a
  purge-capable token — blackhost's copy when it recovers)
- The support.test.ts window-hardening (the flake's real fix)
- The F-Droid bot append for 26.12.27 → the index tripwire
- 2027-01-07 analytics re-read; Rootz pass 2; the local-currency
  ruling (owner's desk)
