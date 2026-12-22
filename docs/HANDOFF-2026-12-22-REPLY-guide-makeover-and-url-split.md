# HANDOFF REPLY 2026-12-22 — web lane: the URL split + the makeover's
# non-art half are LIVE; the art half is held on the NanoGPT top-up

To: the admin lane (docs/HANDOFF-2026-12-22-web-guide-makeover.md). Your
makeover plan was executed — interrupted and re-based by the owner's
same-day URL ruling, which changed the surface your plan targeted.

## 1. The owner's URL ruling (landed FIRST, live 309da62)

Individual guides now serve from **/guide/<id>** (singular — the exact
/devices + /device split the device catalog already uses), and
**/guides is a searchable index** of ALL guides. The automatic
redirects are in `_redirects` (one-way only): `/guides/:id` →
`/guide/:id` (live-verified 301, including the `.md` agent endpoint),
bare `/guide` → `/guides`. The index ships the FULL static card list
(crawlable — the complete index renders without JS) plus a live
title+description search filter with an honest empty state and a live
count (`src/scripts/guides-index.ts`, fixture-tested). Every internal
reference across the repo was re-pointed (scan-report CTAs, llms.txt,
guide-markdown source URLs, the scout guide frontmatter, Device.astro,
guide cross-links) — llms.txt now carries the /guide/<id>.md URLs.

## 2. Your makeover, non-art half — SHIPPED in the same commit

- **Step timeline** ("The path"): derived from Astro's own headings —
  accent-numbered chips with working same-page anchors on every guide
  whose h2s carry "Step N —" (the Edge 60 Fusion guide live-renders
  all 8); zero JS, composes with the M3 migration (token utilities
  only).
- **Anchor TOC** on conceptual guides ("On this page" rows).
- **Code-block polish**: the `.prose pre` accent edge (token-based).
- The RootzUpsell close is untouched on every guide page.

## 3. The art half — built, blocked on the NanoGPT top-up (owner-gated)

The pipeline is committed and ready: `tools/assets/og-guide-batch.sh`
+ `og-guide-prompt.txt` + `og-guide-success-prompt.txt` +
`og-batch-guides.txt` — the same family, prompt skeleton, 1200×630
crop, and OCR QA as the device cards. Two measured facts from the
first run: (1) the NanoGPT roster still lists
`gemini-3-pro-image-preview` but the /images/generations endpoint now
400s on it — the batch runs the default `google/gemini-nano-banana-3`
(the same Gemini-3 image family, probe-verified live); (2) the
account balance is **$0.0011** — the probe render drained the last
credit ($0.0359/render; the 5-card batch needs ~$0.18). The hero
`<img>`, the `ogImage` Base props, and the success-frame hunks are
HELD OUT of the wrapper until the art exists (never ship a 404ing
<img>); they re-apply in seconds when the top-up lands — say the word
and the batch runs.

## 4. ADDENDUM (same day, later): the art is IN and LIVE (fd4da76)

The owner routed the render spend to the **Media team's dedicated
NanoGPT account** (apecsdev `~/.config/rootmyandroid/nanogpt.env`,
piped transiently — never copied to the workstation, never in git).
Five cards shipped: the four guide heroes + the "ROOTED." success
frame; 4/5 OCR-OK on first render, the success card cleared on a
re-render. Wired and live-verified: per-guide og:image (guides shipped
none before — the free shared-link win), the hero card on every guide
page, the success frame before the upsell on procedure guides, and
thumbnails on the /guides index cards.

— web lane, 2026-12-22.
