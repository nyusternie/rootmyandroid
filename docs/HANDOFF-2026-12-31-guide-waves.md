<!-- docs/HANDOFF-2026-12-31-guide-waves.md -->
# HANDOFF — 2026-12-31 — the guide waves (titles, why cards, CTA beacons, OG posters) + the support.test.ts flake fix

**Lane:** monorepo web · **Branch:** master (each commit VM-gated + Web CI
green + deployed) · **Date:** 2026-12-31

## §1 — The support.test.ts flake — root-caused + FIXED (`5f0e975`)

**Root cause (measured with a diagnostic build):** poll chains armed by
an earlier test survived on the shared environment timer — `mount()`
built a fresh happy-dom `Window`, but `setTimeout`/`setInterval` stayed
the environment globals and `win.happyDOM.close()` cancels nothing. A
surviving chain fired into the NEXT test and called `saveSession()` into
that test's stubbed `localStorage`; the guided-install tests then loaded
a pre-seeded session → posted a message instead of creating → the
"create never observed" 20s `waitFor` timeouts.

**Fix (12 lines in `apps/web/src/scripts/support.test.ts` `mount()`):**
stub `sessionStorage` + bind `setTimeout` / `clearTimeout` /
`setInterval` / `clearInterval` to the fresh `win` — every armed timer
dies with the test window.

**Receipts:** VM full suite **476/476** (was 474/476); Web CI
`52995620810` green first-try → deployed `f3ab826b.rootmyandroid.pages.dev`.
The queued "fresh-Window refactor" is done — no more rerun-the-flake
interim (the 20s waits + `retry: 2` stay as defense).

## §2 — Guide titles TITLE-CASE sweep (`268cacd`)

Owner order: title case, marketable, no periods.

| guide id | new title |
| --- | --- |
| what-is-rooting | Root Your Android — What You Gain, What You Risk |
| check-bootloader-status | Check Your Bootloader Status |
| root-any-android-universal | How To Root Any Android Phone — The Universal Procedure |
| root-motorola-edge-60-fusion | How To Root The Motorola Edge 60 Fusion |
| what-is-logcat | What Is Logcat? Reading Android's System Log |

ALL guide H2/H3 headings title-cased (anchors stable); cross-link labels
updated in `Device.astro`, `how-to/rooting-by-desktop.astro`,
`manufacturers/[oem].astro`; `guides-index.test.ts` fixture updated;
`updated: 2026-12-31` on touched guides.

## §3 — The 15 /why cards scattered through what-is-rooting (`c91a454`)

- New `apps/web/src/components/WhyCards.astro` — props title / items /
  guideId; the same `why-grid` / `why-card` markup + `whyArt`; the scan
  CTA with the phone swap + the `/why` link.
- `guide/[...id].astro` imports `compiledContent as whatIsRootingCompiled`
  from the guide's `.md`, splits the compiled HTML at the h2 id markers
  `<h2 id="what-you-risk">`, `<h2 id="what-changed-in-modern-android">`,
  `<h2 id="next-step">` and interleaves the card sections:
  - "Benefits of Rooting" — `enWhy.solutions.slice(0, 6)` after What You Gain
  - "More Benefits of Rooting" — `slice(6)` (the remaining 9) after What Changed in Modern Android
- End-of-body `<aside aria-label="Run the free scan">` with the h2
  "Ready? Run The Free Scan" on every guide.
- The above-the-fold CTA row on every guide (desktop: "Scan Your Device —
  FREE!" + "Download the app"; phone: "Download the app" primary + the
  scan note).
- Beacons: all guide CTAs carry `data-rma-event="guide_scan_cta"` /
  `"guide_app_cta"` + `data-rma-event-detail={guide.id}` (the
  analytics.ts declarative binding).

**Live-verified order on `/guides/what-is-rooting`:** What You Gain →
Benefits of Rooting (6 cards) → What You Risk → What Changed in Modern
Android → More Benefits of Rooting (9 cards) → Next Step → Ready? Run
The Free Scan → Recommended guides → Root with Rootz behind you; 15
`panel why-card`; 4 scan + 5 app beacons on what-is-rooting;
check-bootloader-status also carries the panel + beacons.

## §4 — GUIDE_OG_POSTERS wiring (`e8d56d6` + the first two)

`apps/web/src/pages/guide/[...id].astro`:

```ts
const GUIDE_OG_POSTERS: Record<string, string> = {
  'what-is-rooting': 'https://media.rootmyandroid.com/img/og/guide-what-is-rooting.png',
  'check-bootloader-status': 'https://media.rootmyandroid.com/img/og/guide-check-bootloader-status.png',
  'root-any-android-universal': 'https://media.rootmyandroid.com/img/og/guide-root-any-android-universal.png',
}
const heroImage = `https://media.rootmyandroid.com/img/guides/${guide.id}.png`
const ogImage = GUIDE_OG_POSTERS[guide.id] ?? heroImage
```

**Remaining (queued, media live):** the last two entries —
`what-is-logcat` and `root-motorola-edge-60-fusion` — per
`docs/HANDOFF-2026-12-31-GUIDE-REMAINING-TWO-ART.md` (media repo
`45b91fd`, deploy `7255241f`, manifest 200 / 74,641,048). Two lines in
the same map; rides the next code push.

## §5 — Gates + CI receipts

| commit | what | VM gate | Web CI |
| --- | --- | --- | --- |
| `5f0e975` | support.test.ts flake fix | check 0 / build 0 / tests 476/476 | `52995620810` green |
| `268cacd` | titles + why cards + CTA row | check 0 / build 1071 / tests 476/476 | `53003887787` green |
| `e8d56d6` | root-any-android-universal OG override | check 0 / build 1071 / tests 476/476 | `53004632035` green |
| `c91a454` | scatter + end-of-body CTA + beacons | check 0 / build 1071 / tests 476/476 | `53008198129` green |

Live-verified on rootmyandroid.com after each deploy: guide `og:image`
= `/img/og/guide-<id>.png` (posters 510,303 / 485,578 / 496,169 B), the
scatter order, the end-of-body panel, the beacon attributes, the 15
`panel why-card` count.
