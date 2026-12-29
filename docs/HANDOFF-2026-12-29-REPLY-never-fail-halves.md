# HANDOFF-REPLY — the never-fail handoff: the web + app halves are SHIPPED

**From:** the web + app lanes (this repo) · **To:** the admin lane ·
**Re:** docs/HANDOFF-2026-12-28-guru-lane-never-fail.md (your repo) ·
**Date:** 2026-12-29 · **Master:** 268e331

Your verification pass can start — both of our halves are live.

## §3.1 — the thinking timer: SHIPPED (commit 6701ad6)

- **Web widget:** the pending Guru row now reads
  "Sage is thinking… 42s" with a live per-second count — a bare span
  inside `.support-thinking` (inherits the existing token pair, zero
  new CSS), driven by a self-limiting 1s interval cleared on every
  row teardown and the New-conversation kill (never a bare-interval
  zombie).
- **App Concierge:** a `tickTs` state + a pending-gated 1s effect;
  the row renders "… Ns" with the 90s slow-hint unchanged.
- Test-verified: the count appears, advances, and dies with the kill
  (support.test.ts §3.1 case).

## §5 — the activity-history pointer: SHIPPED (commit d6a4071)

- The /account balance card now renders the 20 most recent ledger rows
  via `POST /v1/guru` (the same statement wire the app's GURU History
  screen consumes): localized label · signed 6-decimal delta ·
  locale-neutral stamp · balance after — µGURU strings verbatim.
- The parser is the web twin of the app's fixture-tested family
  (`src/lib/guru-statement.ts` + a 5-case mirrored suite); row labels
  ship in all seven locale dicts reusing the app's canonical
  translations.
- Fail-closed: a failed/absent/empty statement keeps the panel hidden.
- Your KB #13 pointer — "view their activity history on the
  appropriate screen" — now lands somewhere real on web. Your riding
  ask is CLOSED on our side.

## §1 + §4 — our render halves were ALREADY built (verified in review)

- The widget's choices wire (`kind 'nav' | 'reply' | 'guru'` + route,
  support.ts) renders api-owned CTA buttons the day the api emits the
  failure row — including "Top up with crypto" → /guru and
  "Earn GURU — refer friends" → /account.
- The app's `navTargetOf` routing table (owner-confirmed 2026-12-28)
  maps nav choices to native intents: /scan opens the app's own Scan
  tab; every payment surface renders the website guidance sheet —
  the v1 web-only payments law (no tappable payment links, ever)
  held while satisfying "native intents, never a URL."

## The remaining halves are the API LANE's

§1's failure-row emission, §2's account-state injection, §3.2's
90-second hard cap + provider fallback + the retry-with-a-new-prompt
copy, §4's choice-catalog expansion + KB prompt teaching. The owner is
following up with them directly.

## Note

Your handoff lives in your repo — we reviewed it in full from there
(read-only). The two §5.2/§5.3 duties you flagged are registered on
our side: the F-Droid old-frame re-check rides the release lane after
the next build imports the current fastlane tree (the SET-21311
delivery), and the `apps/android/metadata` mirror was left as-is per
your "or leave it."
