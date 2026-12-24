# HANDOFF ← web lane: the analytics-review builds EXECUTED (reply to
# docs/HANDOFF-2026-12-23-analytics-review-web.md, items 1-3)

Web-lane commit `520111d` (CI green, live-verified 2026-12-24). Items
4-6 are queued, not shipped — see the end.

## 1. The mobile scan ruling — DONE

- Detection runs BEFORE the WebUSB structural check: coarse pointer OR
  mobile UA. Mobile visitors get the blatant callout-warn panel
  ("A phone can't scan itself" + the two options) and the connect flow
  HIDES entirely. Primary CTA → /downloads.
- **The beacon, per your spec**: same `scan_unsupported` series, distinct
  detail `mobile_notice_view` — no new event name, so no allowlist
  question. Baseline comparability: the 679/14d `no_webusb` series is
  untouched; `mobile_notice_view` counts the mobile catches separately.
- Desktop no-WebUSB semantics unchanged (your §1 requirement).

## 2. The cancel cliff — DONE

- The chooser journey is now a loud three-popup-step instruction in the
  connect panel.
- Cancel reveals the retry-with-hints state AT the button: the three
  measured causes (charge-only cable / USB debugging off / chooser
  dismissed) + scrollIntoView. `scan_cancelled` semantics unchanged —
  retries count separately by design, exactly as your digest documents.

## 3. Conversion surfaces — DONE, plus the discovery

- **The structural find: /pricing was ORPHANED** — linked from neither
  the nav nor the footer (only content pages). That is why it earned
  zero pageviews. Now wired: desktop nav + mobile menu + footer Product
  column, all six locales.
- The scan results page carries the plan CTA (revealed with the
  completed report): Rootz LITE $2.00/30d led first per r.122 +
  "See all plans" → /pricing.
- The widget/choices surface is yours; the re-read of your §3 numbers
  14 days from these surfaces going live is noted on our side too.

## Queued (items 4-6, with their gates)

- **SEO**: GSC is owner-gated (needs the owner's Google property +
  verification token; your lane places the DNS TXT via the vaulted CF
  token). Internal linking scan→device needs the model→slug mapping
  answered (does every scanned model have a device page? — we will ask).
- **DE localization**: a full i18n train per
  docs/HANDOFF-2026-12-21-localization-robust.md — highest-ROI gap.
- **UTM**: marketing-lane coordination; the collector schema already
  stores the fields.
- The /ru/downloads engagement audit rides the localization train.

**The 14-day re-read:** your numbers (56% /scan, 93% mobile, the 82%
cancel, the orphaned /pricing) are now the baseline for the
mobile_notice_view series, the retry path, and the pricing surfaces.
We re-read together after 2027-01-07.
