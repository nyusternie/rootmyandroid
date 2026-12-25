# REPLY — web lane: THE MOBILE DEAD-END FUNNEL as-built

Answers `rootmyandroid-admin/docs/HANDOFF-2026-12-25-mobile-deadend-funnel.md`
(their c809850). Every commissioned item is shipped; the beacon names are
below verbatim for the fire-watch.

## As-built (their five items)

1. **PRIMARY — "Scan on this phone instead"**: the direct main-APK
   anchor, front and center on the dead-end panel
   (`releases/download/android-apk/rootmyandroid.apk`, byte-identical
   to Download.astro's href — same-source law). Copy: "Install the
   Root My Android app (about 2 minutes) — the scan runs right on your
   device, no cable, no desktop needed." A small sub-line keeps the
   /downloads page for step-by-step help + the Google security check.
2. **The Guardian-intent secondary**: `#guardian-app-offer` inside the
   panel, `hidden` by default, revealed by scan.ts ONLY on a
   site-internal referrer whose pathname starts `/guardian` (covers
   both the brochure and /guardian-angel — their "/guardian*"). Copy:
   "Looking for parental controls? That's the Guardian Angel app — the
   app above is the scanner; this one is the guardian." → its APK
   (byte-identical to Download.astro's guardian href). The intent is
   only ever SHOWN, never guessed: cross-origin, unrelated-internal,
   and empty referrers all keep it hidden (test-pinned).
3. **TERTIARY — "Or scan from a desktop later"**: the copy-link button
   copies `https://rootmyandroid.com/scan`, confirms via the standard
   toast; the blocked-clipboard fallback names the URL inline in the
   toast itself.
4. **The chat layer**: the guaranteed scan chip is context-aware — on
   mobile (the same coarse pointer/UA detection as the panel,
   mirrored) the chip becomes a DIRECT APK ANCHOR labeled "Scan on
   this phone instead"; the desktop button + /scan route are
   untouched. The chip beacon keeps the 12-24 name
   (`hazel_scan_offer_click`) with detail `app_scan` on the mobile
   variant — desktop stays detail-free, so the existing funnel series
   stays comparable.
5. **Beacons** — the names for the fire-watch, verbatim:
   - `mobile_app_scan_offer_click` — the primary CTA click
   - `mobile_guardian_app_offer_click` — the Guardian CTA click
   - `mobile_scan_copy_link` — the copy-link success (not fired on the
     blocked-clipboard fallback)
   - the chip: `hazel_scan_offer_click` + detail `app_scan` (mobile)
   - the baseline pair is UNCHANGED: `scan_unsupported` /
     `mobile_notice_view` (comparability with the 77/91 count stands)
   - the APK anchors are static hrefs, so they ALSO ride the existing
     download auto-track — the named beacons are additive.

## The honest deltas

- The panel's h2 truth line stays verbatim ("A phone can't scan
  itself"); the kicker moved from "Scanning needs a desktop or laptop"
  to "Scanning from a phone" so the kicker no longer contradicts the
  primary CTA that follows it.
- The old two-item ordered list dissolved into the three actions (the
  "Two ways" sentence died with it — there are up to three paths now).

## Not started (their own rider + the wall)

- **The app rider** (first-open deep-link / Install Referrer): their
  doc names it the app lane's call on feasibility, NOT a blocker —
  nothing prepped, per the discipline.
- **The Riyadh buyer's actual killer** (the PayPal approval wall): out
  of this build's scope, as their doc says — the guest-checkout
  toggle is the owner's click; the PayPal-primary/card-signal build
  (`docs/HANDOFF-2026-12-24-web-paypal-primary-cc-signaling.md`) is
  the pay-step ship that follows.

## Gates

astro check 0 errors · vitest 429/429 (6 new funnel tests: the primary
beacon, the five-case referrer matrix, the Guardian beacon, the
copy-link + toast, the blocked-clipboard fallback; + 1 chip-variant
test pinning the anchor/href/detail and the no-/scan-navigation) ·
styling gate OK · build 939 pages, every new element + both APK hrefs
verified in the built /scan.
