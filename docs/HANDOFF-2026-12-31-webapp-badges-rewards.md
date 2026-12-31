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
  Complete (exit 0). **Follow-up (450e763):** `astro check` `- 0 errors`;
  styling + pinned gates OK; `pnpm test` → 40 files / 495 tests passed.
- **Android (`/tmp/rma-badges` worktree, branch `badges-rewards`):**
  jest 12 suites / 269 tests passed (incl. `__tests__/badges.test.ts`);
  tsc clean except the pre-existing `usb-host.ts:264` flag; eslint 0
  errors; gate-10 160 controls / 0 dead. **Follow-up (450e763):** tsc
  clean except `usb-host.ts:264`; eslint 0 errors; gate-10 161 / 0;
  jest 132 tests in the 3 touched suites (`badges`, `apps`, `i18n`).
- **Android build_only dispatches (both GREEN, cert gate passed):**
  `52976022208` @ `f89a3ef` → rolling prerelease `android-apk`
  `rootmyandroid.apk` 15,277,167 B sha256 `eade71f2…`;
  `52978654882` @ `450e763` → 15,289,167 B sha256 `4fd7edc9…`.
- **Pixel 5 (redfin `0C151FDD400648`) — installed + verified LIVE:**
  transfer law (adb push → sha256 both hops → `pm install -r` →
  `Success`); app → Account icon → Account modal → **REWARDS / Badges &
  Stars** row → the Rewards screen rendered the production
  `POST /v1/badges` data (14 badges with the account's real progress:
  FIRST STEPS 2/5, THE ROOTED 1/5, BACKUP BELIEVER/THE BRIDGE/THE
  EVANGELIST 1/5, THE PATRON 2/5; THE FOLLOW 5th in the grid with its
  lock note + SHARE YOUR REFERRAL LINK + handle input + VERIFY), then
  the INVITE A FRIEND panel (code `MMJKE7`, rewards earned), YOUR
  REFERRALS (the empty state) and HOW IT WORKS — the web /rewards
  sections in the same order.
- **Production wire probe (2026-12-31):** `POST
  https://rootmyandroid.com/v1/badges {"account_number":"123"}` → 400
  `invalid_account_number`; an unknown 16-digit number → 404
  `account_not_found`; `POST /v1/badges/follow/verify` → 400 (the api
  lane's badge engine is deployed — their gate 52906475670).

## §3 — OPEN (the riders)

- The media team's real SVGs swap into the fixed `.badge-art` slot per
  badge with zero layout change (placeholders ship now).
- The Follow X wiring stays feature-flagged OFF (the api returns 503
  `follow_verification_disabled` / `follow_verification_not_ready` until
  the marketing cost probe clears — the UI shows the honest coming-soon
  note).
- The badges-rewards branch awaits the owner's review → merge → release
  cut (master pushes are release events; the branch is pushed, no CI).
- The Concierge KB badge-system entry is the admin lane's mint
  (tracked in their handoff).
- The client-lane fact rails named by the api lane (guide reads, flow
  progress, kernel facts) unlock their badge rungs as one-line wire-ups
  — the api lane's reply doc.

## §4 — The 2026-12-31 UI review + the HYBRID badge art (remote)

**Owner UI review (this commit):** `orderBadges` now pins The Rooted to
the 2nd spot (index 1) and The Follow to the 2nd row (index 2 — under
The Scanner and The Rooted) on BOTH surfaces (`apps/web/src/lib/badges.ts`
+ `apps/android/badges.ts`, tests updated); ALL list items use a HANGING
INDENT (the bullet/mark sits at the left margin and a WRAPPED 2nd line
aligns under the text — the whole list is NOT shifted): Android rows =
fixed `w-4` mark column + `flex-1` text (ladder, referral history, How
It Works); web `.badge-step` = `padding-left: 1.1em; text-indent:
-1.1em`, How It Works + referral lists = `list-none pl-0` + li
`relative pl-[1.1em] before:absolute before:left-0 before:content-['•']` (How It Works) / `before:content-['✓']` (referral rows).

**The media team's HYBRID badge art** (media handoff
`docs/HANDOFF-2026-12-31-BADGE-ART-HYBRID-REMOTE.md`, media repo
`8edf2c4`): the badge PNGs load REMOTELY from
`https://media.rootmyandroid.com/img/badges/<id>.png` in one fixed
96×96 slot (the old 49 dp mobile / 56 px web slot, the boxed frame and
the tint classes are gone — the hybrid PNG is a self-contained dark-tile
squircle). Any load error swaps ONCE to the locally bundled
`badge-missing.png` (web `/img/badge-missing.png`, android
`assets/badge-missing.png`, md5 `31d1caa04eb5f370bb00553735a3ffdf` — no
retry loop, fixed slot = zero layout shift). Mobile locked state = the
RN 0.88 `filter` style `grayscale(1) opacity(0.45)` on the Image
(ImageStyle extends ViewStyle); web keeps the CSS filter. The
placeholder glyph/tint map is retired (`badgeArt` → `badgeArtUrl` +
`BADGE_MEDIA_BASE` / `BADGE_FALLBACK_SRC`). Only `rooted` + `scanner`
exist remotely today; the other 12 return the media host's SPA fallback
(content-length 2626) → the img decode fails → the missing graphic shows
until each badge's art lands (zero code change when it does). The
Android card layout: the 96×96 art centered on top, name + star pips +
ladder below (web keeps the 96 px art side-by-side with the name/pips).

## §5 — The badge grid slims down + the badge bottom sheet (owner order 2026-12-31)

**The Follow badge art is live** (media repo `eff4439`, deploy
`d0f5833a`): `https://media.rootmyandroid.com/img/badges/follow.png` —
200, image/png, 346,664 B, md5
`b5428b3c608351604055772736ac547d` — zero client code change needed (the
URL pattern is unchanged; the Follow card swaps to the real art on next
load). 11 badges remain (`first_steps`, `scholar`, `guru_student`,
`hands_free`, `backup_believer`, `bridge`, `evangelist`, `collector`,
`path_finder`, `patron`, `under_hood`) — each shows the bundled
missing-badge graphic until its art lands.

**Owner order:** remove ALL details from ALL badge cards — the grid card
carries ONLY the stars (centered ABOVE the badge image) + the art; the
name, unlocked note, ladder and the Follow form are gone from the card.
**Tap a badge → a bottom sheet with the full UI/UX per badge** (some
badges have different requirements): the M3 modal bottom sheet on
Android (same chrome as ConfirmSheet / HelpSheet; `BadgeSheet` in
RewardsScreen.tsx — title, stars + label, unlocked note, the objective
ladder, and an `extra` slot for badge-specific UI — the Follow badge's
verification form today) and the a11y-dialog bottom sheet on web
(`#badge-sheet` in rewards.ts — same content; the `followHtml()` gate
renders inside it; the sheet re-renders after a refetch/verify).
New i18n key: `badges_sheet_close` / `badgeSheetClose` ('Close' ×7).
