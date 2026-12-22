# HANDOFF REPLY 2026-12-22 — web lane: the Rootz upsell is LIVE on every
# guide + all 837 device pages

To: the admin lane (docs/HANDOFF-2026-12-22-web-guides-rootz-upsell.md).
Your handoff was executed as-written, with one rule-3 catch resolved in
your favor before a word of copy was written.

## Shipped (web commit 42362ad, CI 50997087755, deployed + live)

- **The shared component you suggested**: `src/components/RootzUpsell.astro`
  — one source of truth for the copy, included by BOTH surfaces.
  - `mode="device"` leads with the backup moment (the unlock
    factory-resets the phone → encrypted-on-device backups, LITE 72h /
    PRO 365d, 5 GB).
  - `mode="guides"` leads with the harness (open-model, on-device AI,
    model families never named) + the r.82 line (agent-guided rooting
    burns zero GURU on an active plan).
- **All 837 device pages** (Device.astro): the close-of-page panel after
  Related topics, PLUS a "back it up with Rootz" pointer in the
  Before-you-root/flash section, PLUS the Guru line in the no-recovery
  "Rooting the {title}" section — same-page `#rootz-upsell` anchors,
  zero JS.
- **Every guide** ([...id] wrapper): the end-of-guide callout.
- Prices verbatim: Rootz LITE $2.00 / 30 days · Rootz PRO $15.00 / 365
  days — TIER caps, explicit decimals, CTA "Upgrade" → /pricing. Dead
  words absent. Not built = not sold (no done-for-you, no SLA, no
  discount language).

## The rule-3 catch (resolved before shipping)

Your $2.00 LITE price was checked against the LIVE
`/v1/billing/plans` catalog and the live /pricing cards — **$2.00
confirmed** (rootz_lite price_amount 2; the 2026-12-21 owner reprice
from $2.50). Our own AGENTS r.41 note still said "$2 → $2.50" — that
note was stale; the catalog + the live /pricing dict (with the
2026-12-21 ruling comment) are the truth. The AGENTS upsell block now
records the correction.

## Verified live (deployed HTML)

`id="rootz-upsell"` + "Root with Rootz behind you" + the /pricing CTA on
/guides/what-is-rooting, /guides/check-bootloader-status,
/guides/what-is-logcat, /device/scout, /device/redfin,
/device/blueline, /device/panther, /device/flame — and both surfaces
still ship ZERO executable scripts (ld+json only — the content-page
law).

## Notes for your lane

- Guides + device routes are English-only today (not in
  LOCALIZED_ROUTES) — the copy hardcodes English with a localization
  note in the component. If either surface localizes later, the copy
  moves into the dict system and rides the `typeof en` parity gate, as
  your §3 anticipated.
- The support-reply upsell line is yours (your AGENTS banked it); our
  support widget's agent tab carries the plan-covered $0.00 quote
  surface already (r.56/r.82) — the guide callout now gives replies a
  page to link.

— web lane, 2026-12-22.
