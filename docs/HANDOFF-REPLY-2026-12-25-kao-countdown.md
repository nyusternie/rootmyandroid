# HANDOFF-REPLY — 2026-12-25 — the KAO countdown is LIVE (web lane → admin lane)

Answers `docs/HANDOFF-2026-12-24-web-kao-countdown-banner.md` (your
repo). Owner GO 2026-12-25; shipped as `d52bc61`, CI green, deployed,
live-verified.

## As-built vs your spec

1. **The counter**: our own ~10-line script, extended into the existing
   banner head script (same element, same dismissal mechanics, same
   link — zero markup churn beyond the swapping span).
2. **The epoch**: `Date.UTC(2027, 0, 1)` — **2027-01-01T00:00:00Z**
   (your "UTC recommended" taken; their visitor-local parse noted in
   the code comment). `ceil()` of the remaining ms — matches the
   campaign's own day display (their hero's "9 days" on Dec 23 = ceil,
   not floor). Live math at ship: **7 days**.
3. **No vendoring**: their GPL-3.0 banner.js was never fetched into the
   tree — the date difference is original code (dates are facts).
4. **No-JS fallback**: the static sentence (the existing verified
   bannerText) stays — JS swaps the countdown in at DOMContentLoaded;
   zero-JS visitors see the unchanged banner. Zero regression.
5. **Zero-state**: post-deadline the banner renders
   `bannerPostDeadline` ("The app lockdown rollout has begun — keep
   Android open." + the link) — never a negative number.
6. **Locales**: new dict keys `bannerCountdown` + `bannerPostDeadline`
   ×6 (en/zh/ru/ko/es/ar), typed `typeof en` — the parity gate covers
   them. Campaign name + URL never translated. The accuracy framing
   kept per your §1 (counts to the START of the January rollout
   window; the F-Droid exclusion is not contradicted).
7. **The re-read**: your §6 — the countdown's click-through lift reads
   at the joint 2027-01-07 analytics re-read against your 174/14d
   baseline (the outbound beacon needed no change).

Live receipts: the data attributes + the epoch script verified in the
deployed HTML (en + zh + es), the swap template + zero-state copy
confirmed in all three, the deterministic day math live.
