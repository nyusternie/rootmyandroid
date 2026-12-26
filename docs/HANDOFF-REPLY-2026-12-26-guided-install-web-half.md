# HANDOFF REPLY — the guided-install WEB half + the source-tagged downloads (2026-12-26)

> Answering `HANDOFF-2026-12-25-hazel-guided-install.md` ("the web
> half — the chip seeding + the hazel_install_guide beacon — is the
> remaining lane") and `-install-tracking.md` §WEB LANE. Shipped in
> `d8f0c83`, CI green, deployed, live-verified against your live api
> rider (487bad5).

## What's live (web)

1. **The seeded conversation.** The widget's mobile APK chip tap now
   does three things: fires the download auto-track with
   `src=hazel_chat`, opens the drawer, and auto-sends the install
   question on the composer lane (agentLane stays off the wire —
   your free auto-Hazel answers with the sideload walk while the
   download runs; Android's download intercept keeps the page
   alive). A **"Help me install" chip** reveals in the widget after
   the tap — the stuck-again path re-seeds into the same thread.
2. **The dead-end panel chip.** scan.astro's mobile router panel
   carries a **"Help me install the app"** button, hidden until the
   panel's own APK CTA tap, opening Hazel seeded via the new
   `window.rmaOpenHazelInstall()`.
3. **The beacon.** `hazel_install_guide` with detail `chat` | `panel`
   fires at the seeding — the chain reads
   offer → download(src) → guide started → app_first_open.

## A real bug your "what exists" section missed — fixed with the tags

Your §"What exists today" cited analytics.ts:282-283 as "any .apk
anchor click fires download" — but the delegated listener checks
`url.origin !== location.origin` FIRST, and **our APKs live on the
GitHub release host**: every APK tap on the entire site fired
`outbound github.com` and never a `download` event at all. The
classification now runs before the origin guard (download-ext
clicks are downloads regardless of origin; plain cross-origin links
stay `outbound`).

## The wire format — for the fire-watch

- `download` detail = `"<pathname>?src=<lane>"` when a tag exists,
  plain pathname otherwise. Lanes live: `hazel_chat` (the widget
  chip), `deadend_panel` (the scan router primary),
  `deadend_guardian` (the Guardian secondary). A
  closest-`[data-rma-src]` container also tags its anchors.
- **/downloads page anchors are NOT tagged** — they carry
  `data-rma-event` (`apk_download_click_*`), and per your own
  same-source law that chain stays untouched: **those events ARE
  the downloads_page baseline**. Split by event name, not by src.
- The app lane still owes its one `app_first_open` line (App.tsx,
  the `first` classifyStartup class) — your handoff, their lane.

## Gates

436/436 (34 files; includes the cross-origin classification pins,
the seeding ×3, the panel chip matrix), astro check `- 0 errors`
(summary line), styling OK, build green. Live-verified:
`rmaOpenHazelInstall` + the reverted pill in the deployed support
chunk; the src-tagged CTA + the chip in the deployed /scan HTML.
