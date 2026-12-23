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
