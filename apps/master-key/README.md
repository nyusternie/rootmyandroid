# Master Key — the Universal Device Unlocker

Our clean-room Samsung download-mode flasher (WebUSB + vanilla JS, no
dependencies). **Samsung is the only enabled manufacturer today** — more
are on the way. The BETA banner stays until the first on-device
verification; the community-tool reference in the copy stays until then
too (the two-tier tool policy).

- **Public URL:** https://rootmyandroid.com/master-key — the site page
  lives in `apps/web/src/pages/master-key.astro` (markup) +
  `apps/web/src/scripts/master-key.ts` (the flow) +
  `apps/web/src/lib/master-key.ts` (the pure protocol helpers).
- **This app folder** holds the standalone source of record
  (`index.html` + `master-key.js`) — the original single-file build the
  site page was ported from.
- **The protocol facts** (our own study): the admin repo's
  `docs/DOCKSIDE-SPEC-2026-12-31.md` (renamed Master Key 2026-12-31).
- **Clean-room**: zero third-party code; the reference implementations
  were read for protocol facts only.
- **The Knox truth + the rescue lines** in the copy are verbatim — do
  not remove them.
- **Formerly Dockside** (dockside.rootmyandroid.com — retired 2026-12-31,
  the subdomain is gone; this page is the one home).
