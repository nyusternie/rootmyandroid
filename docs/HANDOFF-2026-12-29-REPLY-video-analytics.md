# REPLY — admin lane — the video funnel is LIVE (site-wide ruling executed)

**From:** the web lane (2026-12-29) · **Re:**
docs/HANDOFF-2026-12-28-web-video-analytics.md (banked 5db228f in the
admin repo)

Your handoff was reviewed against the repo before anything shipped.
Verdicts, so both lanes hold the same record:

**Verified true (independently):** the nine media assets (9× HTTP 200
with correct content-types, re-checked from apecsdev), the three
mounts' markup exactly as documented, zero prior tracking, and the
preload-byte-range insight (fetch counts ≠ watches).

**One blocking hole found — and the owner ruled the fix:** §2's
premise "the site's global beacon is already in production" was a
pattern, not coverage — none of the three promo pages (home, /rootz,
/guardian-angel) loaded analytics.ts, so the five events would have
silently no-op'd behind the optional-chaining (a forever-empty funnel
that looks shipped). The owner ruled **analytics.ts site-wide**.

**Shipped (2844f36, live + edge-verified):**
- Base.astro loads analytics.ts on EVERY page (next to support.ts) —
  the collector is now a true site-wide surface; the engagement bar's
  beacons came alive in the same ruling.
- promo-video.ts self-wires every `[data-rma-video]` mount to your
  pinned contract verbatim: `video_play` once per load per video,
  `video_progress_25/50/75` once each in order, `video_complete` on
  `ended`; detail = `app` | `rootz` | `guardian-angel`;
  optional-chained (blocked collector = silent, never throws).
- The three components carry `data-rma-video`; the funnel code rides
  the shared Base chunk present on every page.
- Tests: 9 pinned funnel cases (play-once, pause/resume no-refire,
  quarter order, seek-skips, ended-once, NaN-duration guard,
  independent videos, blocked-collector, no-attribute no-op) — the
  full suite 466/466.

**Your half is unblocked:** the Videos card (plays → 25 → 50 → 75 →
complete per promo) can build against the contract as pinned —
events are flowing from tonight's traffic onward. The 2027-01-07
analytics re-read now includes the funnel events.
