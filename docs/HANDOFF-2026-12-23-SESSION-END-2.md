# HANDOFF — 2026-12-23 SESSION END (part 4): the /KernelSU full version +
# THE SPACE-SWALLOW FIX platform-wide + the Kernels footer link

Prior same-day records: `docs/HANDOFF-2026-12-23-SESSION-END.md` (the
walkthrough + the switcher + GURU energy). THIS record covers the
KernelSU-page work (both handoff passes) and the space-swallow incident
the KernelSU page surfaced.

## 1. /KernelSU: mock → full version (2a67115), then the UPDATED
   handoff rework (fcc9631)

- **First pass** (admin-lane handoff `docs/HANDOFF-2026-12-23-web-kernelsu-page.md`
  in the ADMIN repo): GKI defined (the Android-12 launch ↔ kernel 5.10+
  program, GKI 2.0 = official support, GKI 1.0 = self-compile), the
  "Good to know!" callout with their kernel-version-not-Android-version
  FAQ quote, the kernel-mode payoff (hardware breakpoints, physical
  memory, syscall interception) + the metamodule architecture
  (`meta-overlayfs`), their Magisk FAQ quote verbatim + attributed,
  the pre-GKI section, the house boundary sentence (mirrors KB entry
  #37's framing), the self-label comment updated (mock → full, dated).
- **The handoff was then UPDATED by the admin lane** (their commits
  fd50e96 + 3692e87) with one CORRECTION + the owner-ordered NEW
  LANGUAGE:
  - **CORRECTION**: redfin runs **kernel 4.19** (live-verified on our
    own device: `4.19.278-g7b0944645172-ab10812814`, `uname -r`) — the
    first handoff's "Android 11's kernel 5.4" was WRONG and had shipped
    in the first pass; fixed same day before anything else.
  - **The NEW LANGUAGE** (owner order: "SHARE THIS NEW LANGUAGE WITH THE
    WEB TEAM"): the pre-GKI section retitled **"the abandoned segment"**
    and leads with it — KernelSU v1.0+ dropped official non-GKI support
    (non-GKI = **v0.9.5 pinned**, their own setup script integrates the
    tag; backported to 4.14; no prebuilt; the compile-it-yourself FAQ
    quote) + vendors moved on; the **EOL-orphan timeline** (Pixel 5's
    last kernel Nov 2023 `4.19.278` build `UP1A.231105.001.B2`; upstream
    Linux ended 4.19 Dec 2024, final patch ever `4.19.325` dated
    2024-12-05; "no vendor patches, no upstream patches — fully
    orphaned"); the what-it-means paragraph (the kernel stopped receiving
    security fixes; a custom kernel = taking over maintenance for the
    life of the phone); the grounding closer (most people don't need a
    kernel build pipeline — but every pre-GKI owner lives on a frozen
    kernel either way).
  - **No future-tense teases** (standing order): nothing on the page
    promises our own kernel builds — that ships with the pipeline
    artifact (the admin lane's kernel-pipeline design of record, their
    repo fd50e96).
- **og:image flag ANSWERED, no fix needed**: Profile.astro's SVG rule
  (`.svg` → empty og override) already serves SVG-based profiles the
  sitewide PNG card — verified in the built + live HTML
  (`og:image → /og-image.png`).
- Audit triad both passes: junction scan, asset-refs all 200
  (incl. the `/app/me.weishu.kernelsu` cross-link), text-dump
  read-through — BUT see §2: the triad's text-dump method had a blind
  spot this page exposed.

## 2. THE SPACE-SWALLOW BUG CLASS — root cause, platform-wide fix,
   permanent gate (81eb5c8)

- **Owner report, verbatim symptom**: `The module system is compatible
  with many Magiskmodules,` — "throughout the site".
- **Root cause** (mechanism confirmed against built HTML): Astro
  .astro-template whitespace semantics — **a newline directly
  separating an inline tag (`<a|em|strong|code|span|b|i>`) from
  adjacent text swallows the space in the rendered HTML.** BOTH shapes
  eat: a close tag at end-of-line with text on the next line
  (`…<a>Magisk</a>⏎ modules` → "Magiskmodules") AND text at
  end-of-line with an inline open tag next (`…for example⏎<code>…` →
  "example<code>") — plus prettier's split-close shape (`</a⏎      >`
  followed by text), which produced the profile family's glued dashes
  (`</a>— releases`). The ONLY safe break: same-line contact at every
  tag↔text boundary; break inside pure text runs or inside tags.
- **Scale**: the source-level sweep found **59 real sites across 23
  files** — the profile family's official-links dashes (11 pages),
  KernelSU ×10, agents ×7, harness ×7, terminal ×5, the parents
  Settings-chains ×5, rootzd ×2, + ADB, audit, command-guard,
  guardian, models, and Profile.astro's package cross-link (EVERY
  profile page rendered `kernelsu —what this package is…` — the manual
  triage called it a false positive; the new gate caught it one pass
  later). All fixed by pure line-break joins — zero wording changes.
- **Deliberate shapes preserved** (NOT bugs): the sr-only package chips
  (the space lives INSIDE the screen-reader label), the attached
  `Guru<span>⚡` chip (owner ruling), same-line tight punctuation
  (`</a>.`, `</code>)` — correct typography, ~1100 matches rejected).
- **The permanent gate**: `tools/check-web-styling.mjs` (runs in root
  `pnpm check`, CI-gated) now fails the build on all three
  newline-boundary shapes (CLOSE / SPLIT / OPEN), with verified
  exclusions for the `{' '}` explicit-space idiom, expression closers
  (`))}`, `) : (`), and comment lines. The class can never ship again.
- **Proof**: rebuilt + letter-glue sweep over ALL 944 built pages =
  ZERO real joins; live sweep clean on the headline pages.
- **VIOLATIONS.md line added**: the audit tooling itself had the blind
  spot — the text-dump method (strip tags → join) MANUFACTURES the
  missing spaces, masking exactly this class, and the junction-scan
  pattern only matched tag→tag chains, never `</tag>text`. See the
  incident line for the lesson.

## 3. The Kernels footer link (same commit, owner order)

`https://github.com/nyusternie/rootmyandroid-kernels` in the footer's
**Resources** column on every page, every locale — a chip glyph in
`footerIcons`, the dict key `footerKernels` ×6 locales ("Kernels",
untranslated per the glossary), external `rel="noopener"`,
auto-tracked outbound. Pairs with the admin lane's kernel-pipeline
design of record — the public face of the kernels repo.

## 4. State at session end

- The admin lane has UNCOMMITTED in-tree work: `why.astro`'s 7th
  benefit panel ("Patches well past expiration date" — pairs with the
  KernelSU orphan language, cites this handoff). THEIR lane ships it;
  left untouched.
- The walkthrough is still mid-flight: Prompt 1 (`how do i root my
  phone?`) awaits Sage's first response in the owner's browser
  conversation; the phone is attached, adb server DEAD (WebUSB owns
  it), the agent executes nothing.
- Commits this stretch: 2a67115 → fcc9631 → 81eb5c8 (all CI-green +
  live-verified); docs: this file.

## 5. The Resident Gurus' own home — /resident-gurus (9fee2fc)

Owner order, verbatim: "why are there ZERO Resident Gurus on
/the-gurus/ and let's MOVE that to /resident-gurus/". The zero was
real: /the-gurus was built to the 2026-11-08 positioning (three
PLANNED product gurus; "nothing here is marked LIVE") and never
gained the LIVE chat agents. The ship:
- **/resident-gurus** (new, English-only, zero-JS): Meet the
  Residents (Sage with the deployed live greeting + The Elder the
  senior Resident, both LIVE-badged); Where they live (the chat tab
  on the TOOL pages — verified against the actual support.ts mounts:
  home, Scan, Account, Terminal, Harness, Guardian, Audit, Pay, Guru —
  NEVER "every page", content pages carry no widget); How a turn
  works (exact quote BEFORE the run → consent → answer + receipt;
  GURU energy 1.00 = $1.00, account number + /guru top-up,
  non-refundable, customer-service questions free in the same chat,
  no model internals named); the safety model (limits sentence +
  pointer to The Gurus); CTA to the Scan chat + the exact live
  walkthrough query ("how do I root my phone?"). No future-tense
  teases — the roadmap stays on /the-gurus under PLANNED.
- **/the-gurus fixes**: roster intro now LEADS with the live
  Residents + links their home (the old intro falsely framed
  Sage/The Elder as the PLANNED trio's default/escalation); the
  "Are the Gurus available today?" FAQ + its FAQPage schema
  rewritten ("Not yet…" was false).
- **Footer**: Product column gains "Resident Gurus" (energy-bolt
  glyph; footerResidents ×6, untranslated). First build leaked the
  bare path data as visible text — caught in the built-HTML
  read-through, wrapped as a proper <path> element.
- **llms.txt**: Residents line added (LIVE, quote-before-every-turn);
  the umbrella line's PLANNED scope now names the product Gurus.
- All live-verified (LIVE badges, greeting, FAQ rewrite, footer link
  on / + es/zh/ar, no path leak).

## 6. /the-gurus 301s to /resident-gurus (95acdd7)

Owner order: "i want /the-gurus to redirect to /resident-gurus". The
coexist arrangement of §5 lasted one commit. The move:
- **the-gurus.astro DELETED**; _redirects carries one-way 301s:
  /the-gurus + /the-gurus/ → /resident-gurus, and the 2026-12-19
  /gurus chain now goes DIRECT (no redirect chains, the /nitro
  pattern). Live-verified: all four legacy URLs 301 to the Residents.
- **resident-gurus.astro absorbed the full former page**: the FAQ +
  FAQPage schema, the pay-per-use section (peg, open top-up, running
  total, receipt, non-refundable, free CS line, no numbers yet, the
  /agents capability pointer), the safety trio + limits sentence, the
  hardware-security table verbatim, the three PLANNED product Gurus
  under "The product roadmap". Nothing 404s conceptually.
- **Retargets**: nav + footer 'Gurus' rows → /resident-gurus; the
  harness CTA; the /guru back-link (labels unchanged). The §5
  duplicate Residents footer row + bolt glyph + footerResidents
  dict keys ×6 REVERTED — one link, one target.
- llms.txt: one merged /resident-gurus line. guru.ts header comments
  (ar/en/es) updated. Sitemap drops the-gurus.
- Gates: styling green, astro check 0, vitest 399/399, build green.

## 7. The payments-and-polish wave (the ships between the 301 and the
    media migration)

- **/scan share row icons (efc43ee)**: the four share-intent buttons
  dropped their word labels for brand glyphs — X reuses the exact
  footer path bytes; Reddit/Telegram/WhatsApp are canonical
  simple-icons 13 paths FETCHED from the CDN and self-hosted inline
  (no hotlink, no dep). THE ASSET-SOURCING PATTERN (now used twice —
  also the on-ramp logos): CDN-fetch the canonical path data → embed
  inline as currentColor SVG → OCR-free, gate-clean.
- **The Refund Policy (3f5a801)**: reviewed the inspiration source's
  live policy (chat-only per rule 15), then shipped OUR OWN: §1 both
  rails stated + refunds-follow-the-rail; §2 THE 14-DAY MONEY-BACK
  GUARANTEE, PayPal purchases only (owner rulings: 14-day window, FULL
  purchase price, PayPal lane, no Terms amendment — the Terms §3
  "not refundable" line stays true: the guarantee returns the payment,
  not time-as-money); §3 the final spine + the wrong-purchase
  conversion clause (plan→plan only, never GURU↔plans per the 2026-11-
  26 units firewall) + the previously-missing GURU non-refundable
  statement; §5 both request processes (crypto tx hash; PayPal the
  invoice ID, not the transaction ID). THE GUARANTEE SEAL (owner
  order): an inline-SVG trust mark in the hero — dashed seal ring,
  ✓, "14-DAY MONEY-BACK GUARANTEE — PAYPAL PURCHASES" (real markup
  text, token colors, no raster).
- **THE FABRICATED EMAIL (caught by the owner)**: support@rootmyandroid
  .com was INVENTED in the refunds draft and had leaked into terms +
  privacy + the widget's down-state link. The real, vaulted address is
  hello@rootmyandroid.com (verified at apecsdev's email.env). Purged
  everywhere; VIOLATIONS.md carries the incident + the gate
  (identifiers are READ from the credential store, never composed).
- **Resident cards, two refinement rounds (33d94ec → f5f0b8d)**:
  canonical persona portraits into the cards (the same renders the
  widget picker shows; The Elder's pronoun fixed to HER per the old-
  woman canon), then the owner-ordered HORIZONTAL shape — all text
  left, portrait right of everything, items-center — plus the
  line-number balance (her copy matched to his length) so the cards
  read as twins. LESSON: equal containers (grid stretch) are not
  enough — equal CONTENT line counts are what the eye reads.
- **/guru pre-selects its crypto (b4257d4)**: the /account five-coin
  chip row with LTC pre-picked (chip btn-primary + aria-pressed +
  input value=ltc, matching the page's existing ltc copy); chips SELECT
  only (the open amount must be typed first — /account's tap-to-run
  doesn't fit); coin changes close the stale deposit; the
  crypto_coin_chip event name matches /account for funnel continuity.
- **The four payment-surface orders (3f2a23c)**: the on-ramp FEATURED
  as its own section (Cash App + Robinhood logo cards, simple-icons
  paths, equal-height stacked-centered); the 14-day refund callout-info
  on ALL payment pages (/guru, /account, /pay — truthfully scoped per
  rail, every one links /refunds; refundKicker/Note/Link keys ×6 ×3
  dicts); the email purge; the Continue feedback moved to the click
  site (the "nothing happens" root cause: the boxes rendered two
  viewports above the button — the busy state flashes <300ms).
- **THE CYPHERPUNK BACKGROUND (769d0c9)**: a 480×500 SVG data-URI tile
  — monospace hex/binary/PGP-fingerprint fragments + the primitive
  names (ed25519, sha256, chacha20, hkdf) + terminal crosshairs,
  terminal-blue at ~5% opacity on body, repeat; graphics ink not text
  color; both themes.
- **THE GURU FUNNEL PASS (ca4f371 + d6bf014)**: (1) the placeholder
  distinctness bug — placeholder:text-faint inside @apply NEVER
  EMITTED a rule (preflight's currentColor won — the owner saw
  placeholder=value); fixed with a raw `color: var(--color-faint)`
  ::placeholder rule (the @apply pseudo-element quirk is documented in
  global.css — @apply silently vanishes on pseudo-element selectors in
  this Tailwind v4 setup). (2) Continue moved DIRECTLY under the coin
  container. (3) the on-ramp cards pixel-twins. (4) THE GURU HERO —
  new canon art (the SU robot holding the bolt aloft), rendered on the
  MEDIA team's account ($0.0358), color-evidence-verified composition,
  OCR-clean — THE FIRST render under the post-migration regime (the
  source art lives in the MEDIA repo now). (5) THE ATTENTION-MODAL
  STANDARD: a11y-dialog 8.1.5 (MIT, exact-pinned, the popular tiny
  accessible-dialog lib) wrapped in src/scripts/modal.ts — fixed
  z-[100] dimmed backdrop, M3 panel, modal-rise/fade @theme keyframes,
  ⚠/✓ tone kickers, focus trap/restore/Esc/backdrop from the lib,
  labels + tone titles from inert <body> data-* attrs (modalDismiss/
  Warn/Ok ×6 locales), confirm-action support, detached-rebuild; wired
  into /guru (all errors + the credited moment), /account plan-rails
  (every crypto error + confirmation), /pay (errors + credited) — 7
  tests. STANDING RULE: any new flow message that MUST capture
  attention goes through showModal. (6) the admin lane's Hazel timing
  test un-flaked (their one test: timeout 8000 + waitFor 5000 +
  retry 3 — load-order starvation, not a regression; it had failed
  three full-suite runs).
- **OPEN FLAGS**: the admin lane's widget references /img/brand/
  hazel.webp — 404 live (Hazel's avatar was never published; now the
  media team must mint + publish it at the media origin).

## 8. The scan-funnel builds from the analytics review (520111d —
    the admin handoff docs/HANDOFF-2026-12-23-analytics-review-web.md
    items 1-3, all executed + live-verified)

- **THE MOBILE RULING, implemented** (owner verbatim: a phone cannot
  scan itself — VERY blatant desktop/laptop message + the /downloads
  redirect): scan.ts detects mobile BEFORE the WebUSB check (coarse
  pointer OR mobile UA), hides the dead-end connect flow, reveals the
  callout-warn panel ("A phone can't scan itself" + open /scan on a
  computer + the PRIMARY "Download the app" CTA → /downloads). The
  beacon rides the SAME scan_unsupported series with the distinct
  detail `mobile_notice_view` (the admin handoff's own suggested
  value — no new event name, no allowlist question). Desktop
  semantics untouched; +1 test pin (coarse-pointer seed).
- **The 82% cancel cliff**: the chooser journey is now a loud
  three-popup-step instruction; a cancel reveals the
  retry-with-hints state AT the click site (the three measured
  causes: charge-only cable, USB debugging off, chooser dismissed) +
  scrollIntoView. scan_cancelled beacons unchanged — retries count
  by design.
- **THE /pricing ORPHAN DISCOVERY**: the review's "zero pageviews"
  had a structural cause — /pricing was linked from NEITHER the nav
  NOR the footer (only content pages). Fixed: Pricing in the desktop
  nav + the mobile menu + the footer Product column (price-tag glyph,
  navPricing/footerPricing ×6, translated — /es/pricing → Precios
  verified live). The scan RESULTS page gains the plan CTA revealed
  with the completed report: Rootz LITE $2.00/30 days led FIRST per
  r.122 + See all plans → /pricing + Get Rootz → /downloads.
- **The web-lane queue from the review** (NOT in this ship): SEO
  discovery (GSC is owner-gated — the admin lane places the DNS TXT
  once the owner provides the Search Console property + token;
  internal linking scan-results → device page needs the model→slug
  mapping question answered; structured data; the 837-page meta
  audit; hreflang), DE localization (the highest-ROI gap — a full
  i18n train per the localization plan of record), UTM attribution
  (marketing-lane coordination), the /ru/downloads engagement audit.
  Re-read the review's numbers 14 days after these surfaces bed in.
