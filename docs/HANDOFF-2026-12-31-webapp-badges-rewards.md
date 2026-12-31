# HANDOFF — WEB + APP — the badge & stars rewards grid — 2026-12-31

**From:** the web + android lane · **To:** the next session
**Branch:** `badges-rewards` (off `origin/master` 51073b4 — NOT merged;
master pushes are release events only).
**Source handoff:** the admin lane's
`HANDOFF-2026-12-31-webapp-badges-rewards-surfaces.md` (+ the api
handoff `HANDOFF-2026-12-31-api-badges-d1.md`), both in the admin repo.

## §1 — WHAT SHIPPED (both surfaces)

### Web — `/rewards` gains the badge grid
- `apps/web/src/lib/badges.ts` (new, pure, vitest-pinned): the wire
  parser (`parseBadges`), the catalog+progress merge (`mergeBadges`),
  `nextObjective`, `newlyUnlocked`, and the placeholder-art map
  (`badgeArt` — 14 ids → glyph + tint; unknown id → the neutral star).
- `apps/web/src/lib/api.js`: `getBadges(accountNumber)` → `POST
  /v1/badges { account_number }`; `verifyFollowBadge({accountNumber,
  handle})` → `POST /v1/badges/follow/verify { account_number, handle }`.
  Wire aligned with the api lane's route names (their WIP on the
  apecsdev VM: `POST /v1/badges`, `POST /v1/badges/follow/verify`,
  catalog `rungs`, `unlock_ts` numeric string, feature-off 503
  `follow_verification_disabled` / `follow_verification_not_ready`).
- `apps/web/src/components/pages/Rewards.astro`: the `#badges-panel`
  (`#badges-body`) + the new `data-msg-*` locale attributes.
- `apps/web/src/scripts/rewards.ts`: `loadBadges` (404/non-conforming →
  the honest pending line — never mock progress), `renderBadges` (the
  `.badge-grid` of `.panel.badge-card` cards: fixed `.badge-art` slot,
  name, star pips = UI, the catalog ladder with the next objective
  highlighted, greyed `.badge-card-locked` → full-color
  `.badge-card-unlocked`), the once-per-device unlock celebration
  (`localStorage` `rma.badges.celebrated` → `.badge-card-pop` + the
  `+1 GURU` toast), the Follow gate UI (lock note, share-referral
  action = the existing invite-link copy, handle-paste input + Verify,
  the honest per-step outcomes, 503 → "coming soon"), and the beacons
  `badge_view` / `follow_verify_attempt` / `follow_verify_pass`
  (window.rmaEvent).
- `apps/web/src/styles/global.css`: the `--animate-badge-unlock`
  keyframe + the `.badge-*` component classes (the greyed state is the
  programmatic `grayscale` filter on the art — never a second asset).
- `apps/web/src/i18n/*/rewards.ts` ×7: 16 new keys (LOCKSTEP — every
  locale typed `typeof en`).

### Android — the Rewards screen
- `apps/android/badges.ts` (new, pure, jest-pinned): the same parser /
  merge / nextObjective / newlyUnlocked / celebration-list helpers /
  placeholder-art map (tint classes).
- `apps/android/screens/RewardsScreen.tsx` (new): the full-screen modal
  screen (the Account / GURU History chrome): POST /v1/badges read,
  the 2-column badge grid, the star pips, the ladder, greyed art
  (opacity) → full-color unlocked, the Animated pop + the `+1 GURU`
  toast (once per badge per device — AuditModule pref
  `badges_celebrated`), the Follow gate (Share.share with the referral
  link + handle TextInput + Verify → the honest outcomes; 503 →
  coming soon), and the consent-gated beacons `badge_view` /
  `follow_verify_attempt` / `follow_verify_pass`.
- `apps/android/App.tsx`: `rewardsOpen` state, the Account-modal
  `Panel` + `ToolRow` (Rewards → Badges & Stars), the full-screen
  `Modal` hosting `RewardsScreen` (renders only with a signed-in
  account).
- `apps/android/i18n/*.ts` ×7: 21 new keys (`typeof en` parity).
- `apps/android/tailwind.config.js`: `./badges.ts` added to `content`
  (the tint classes live there).

## §1-bis — THE OWNER FOLLOW-UP (same session)

1. **The Follow badge is pinned into the TOP5 badges** (owner order
   2026-12-31: the gated Follow card's lock note / share button /
   handle input / Verify live in the top five). Both surfaces' pure
   modules gained `orderBadges` — `mergeBadges` returns the catalog
   order with `follow` moved to index 4 when the wire carries it later
   (already in the top five → order stands; absent → no-op). Tests pin
   it on both surfaces.
2. **The mobile Rewards screen is now the SAME SCREEN as the web
   /rewards page** (owner order: the referral rewards tracking on the
   same screen on both platforms): `RewardsScreen.tsx` gained the
   referral summary (invite code + rewards earned off
   `GET /v1/accounts/{n}` via `parseReferralFields`, Share button), the
   per-friend history off `GET /v1/referrals/{n}` (the new pure
   `parseReferralHistory` in `apps.ts` — masked rows only, the web's
   exact milestone null semantics, unknown keys verbatim, non-200 →
   the honest pending line), and the "How it works" panel. 15 new i18n
   keys ×7 (same copy as the web dicts). The web /rewards page already
   carried these sections (summary → badges → history → how).

## §2 — GATES (receipts)

- **Web (apecsdev VM, runner checkout 51073b4 + the changed files,
  checksum-verified):** `astro check` → `- 0 errors` (exit 0);
  `node tools/check-web-styling.mjs` OK; `node tools/check-pinned-versions.mjs`
  OK; `pnpm test:coverage` → 40 files / 493 tests passed, coverage
  91.87% lines / 95.33% functions (exit 0); `pnpm build` → 1067 pages,
  Complete (exit 0).
- **Android (this host, `/tmp/rma-badges` worktree):** jest 12 suites /
  269 tests passed (incl. the new `__tests__/badges.test.ts`); tsc clean
  except the pre-existing `usb-host.ts:264` flag; eslint 0 errors;
  gate-10 160 controls / 0 dead.
- **Android (main checkout = mobile-theme-selector + the same badge
  edits):** jest 13 suites / 282 tests passed; gate-10 163 / 0.

## §3 — OPEN (the riders)

- The api lane's endpoint is not yet merged/deployed (their WIP runs on
  the apecsdev VM) — until it ships, both surfaces show the honest
  pending line (never mock progress).
- The media team's real SVGs swap into the fixed `.badge-art` slot per
  badge with zero layout change (placeholders ship now).
- Android `build_only` dispatch + Pixel review for the Rewards screen
  (the branch is pushed, no CI).
- The Concierge KB badge-system entry is the admin lane's mint
  (tracked in their handoff).
