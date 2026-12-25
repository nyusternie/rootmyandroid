# HANDOFF — 2026-12-25 SESSION END — read FIRST next session

The 12-25 session, consolidated (AGENTS PART 1 + PART 2 carry the
detail; this is the queue-forward record). Master: `13421dc` (docs) on
`48ce6bb` (code, CI green + deployed + live-verified).

## Shipped this session (all live-verified)

1. **The KAO countdown** (owner order 2026-12-24, GO 12-25): the
   banner is a countdown clock — our own ~10-line counter, UTC epoch
   2027-01-01T00:00:00Z, ceil() matching the campaign's own display,
   the static sentence as the no-JS fallback, the zero-state copy
   post-deadline, ×6 locales. Their GPL-3.0 banner.js never vendored.
   Baseline for the lift read: 174 keepandroidopen.org clicks/14d at
   the 2027-01-07 joint re-read.
2. **The Colonel Soo rename + Hazel's avatar absorbed** (the brand
   lane's handoff, docs/HANDOFF-2026-12-25-brand-rename-hazel-avatar.md
   — read §1 for the gone-old-paths warning): canon/glossary/site/media
   all live; the stale support.ts comment CLOSED (rode the countdown
   push).
3. **The /kernels surface** (admin handoff
   HANDOFF-2026-12-25-web-kernels-surface.md): the page, the tracked
   kernel index, the redfin device panel, the KernelSU answer + safety
   line, the why link, the downloads row ×6, both guide cross-links,
   the kernel_download beacon. The release sha verified byte-exact
   against the fetched asset BEFORE the copy was written — the page's
   hash is the download's trust surface; re-verify on every release-row
   change. Reply: docs/HANDOFF-REPLY-2026-12-25-kernels-surface.md.
4. **Two owner orders, standing law**: the HEADER nav is CLOSED (no
   new header links ever — recorded at the nav site in Base.astro);
   KERNELS in the footer (the row repointed to /kernels).
5. **The footer makeover**: glow + sink + brand-robot watermark over
   the retained circuit tile (graphics ink, both themes).
6. **llms.txt**: the "## Our kernels" section (test-pinned).

## Late additions (post-llms push, same day)

- **Owner Test Mode COMPLETED FULL-STACK** (PART 3 in AGENTS): the api
  lane's server half is live (tagged `source='owner_test'`, not dropped;
  admin queries already filter — zero dashboard changes); the
  universal-arm fix (the /resident-gurus report — zero-JS pages never
  armed the tab; the Base.astro head inline now ships on every page,
  the third rule-4 exception); the 938/938 sweep; /backup-audit
  converted to a _redirects 301 (page deleted, query preserved).
- **The dist-wide presence sweep is now a shipping gate** for any
  site-wide functional surface (VIOLATIONS (g)).

## The queue (next session)

- **The /kernels og/hero card** — the ONE held piece (the held-hunks
  law; no 404ing img ever ships). Render through the media pipeline
  (the og-device family, 1200×630) and re-apply: one hero <img> + the
  Base ogImage props. The marketing composite kernel-card-v1 is POST
  media, not site art.
- **The api lane's open rows** (their repo): the consent READ route
  (guardian panel initial state), the guardian Phase 2 read rails
  (messages any-Guardian, calls PRO), the GURU amount rail, the P0
  PayPal checkout autopsy (11 CREATED orders = the login wall).
  **CLOSED 2026-12-25 — the Owner Test Mode SERVER half is LIVE**
  (their e13c93c, 631 tests, live-verified against production D1:
  armed requests' funnel events land `source='owner_test'`, tagged not
  dropped; admin funnel queries already filter `source='server'` —
  zero dashboard changes; the exact-value-'1' matcher can never touch
  webhook/payment events). The tool is now full-stack: `?rma_test=1`
  arms the tab — web beacons drop + server events tag. The manifest
  queue's last item is the P1 relay strike-ban — AWAITING THE OWNER'S
  GO (their note).
- **Guardian Phase 2** (web) once their read rails confirm.
- **The admin lane's Phase 2s**: the scan→widget handshake + the
  mobile dead-end recovery (Hazel → the app's on-device scan; 77 of 91
  scan_unsupported were mobile).
- **F-Droid index watch**: 26.12.24 rides the next deploy — probe with
  `node apps/android/tools/check-fdroid-public.mjs` + the repo-APK
  404→200 tripwire (com.rootmyandroid_20261224.apk).
- **2027-01-07**: the joint analytics re-read (the KAO countdown lift
  vs the 174/14d baseline; the kernel_download events vs the outbound
  count; the funnel beacons in the released APK ~14-day check).
- **Standing smalls**: the queued web P1s (terminal surfacing: the
  scan-results CTA, guides code-block links — the header-closed order
  means the desktop-nav placement row is DEAD), the e2e timeout raise,
  the M3 visual pass readiness, GSC owner items, DE localization,
  DiSoRcc's hooks, the VM clock verify on the next runner touch.

## Lessons this session (already gated)

- The astro-check pre-push law WORKED: 4 errors caught locally (a
  missing KERNELS import + an invented `canonical` prop — Base derives
  it) — zero red pushes this session.
- The audit triad ran on the build: the junction chains found were all
  block-rendered nav siblings (correct semantics); /mcp +
  /v1/analytics in the asset audit are the Worker's own routes.
- The APECS VM crash-looped twice; restarted headless from the
  workstation (VBoxManage); the runner auto-recovered. Post-reboot
  clock flag: came up ~10h ahead — the 12-19 self-heal cron should
  correct it; VERIFY on the next runner touch.
