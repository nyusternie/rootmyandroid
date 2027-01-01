# HANDOFF — WEB + ANDROID — the badge 14 → 11 cleanup + the Concierge button makeover + the OPTIONS sheet + the Plans screen — 2027-01-01

> **STATUS (2027-01-01): RELEASED in v27.1.2** (tag `v27.1.2` @ `5f619ba`, `docs/HANDOFF-2027-01-01-v27.1.2-release-cut.md`).

**From:** the web + android lane · **To:** the next session
**Branch:** `badge-integration` @ `e3d2191` (off `origin/master` `a6937b7`;
AWAITS REVIEW/MERGE — master pushes are release events only)
**Source handoffs:** `docs/HANDOFF-2027-01-01-BADGE-INTEGRATION.md` (§4.1
cleanup) + the owner's live review orders (2027-01-01).

## §1 — The badge 14 → 11 client cleanup (BADGE-INTEGRATION §4.1)

- Stale "14-badge" comments → 11: `apps/web/src/lib/badges.ts:2`,
  `apps/web/src/lib/api.js:153`, `apps/web/src/styles/global.css:2638`,
  `apps/android/badges.ts:2`, `apps/android/screens/RewardsScreen.tsx:5`,
  `apps/android/App.tsx:296`.
- The 14-id test fixtures → the 11 live ids (`scanner`, `first_steps`,
  `rooted`, `guru_student`, `backup_believer`, `bridge`, `evangelist`,
  `collector`, `patron`, `under_hood`, `follow`):
  `apps/web/src/lib/badges.test.ts` (the orderBadges + badgeArtUrl
  blocks), `apps/android/__tests__/badges.test.ts` (same).
- `docs/HANDOFF-2026-12-31-BADGE-ART-HYBRID-REMOTE.md` synced to 11/11
  (the 11 code-owned ids, "all 11 live", the open item closed).
- The badge art program is COMPLETE 11/11 live (media repo 7325b47,
  deploy 8665f6e0, manifest 216 / 79,379,072); zero client code change
  for the art (the fixed `<id>.png` URL pattern).

## §2 — The Concierge button makeover (owner order: "I CAN'T REALLY TELL
WHAT ARE BUTTONS TO CLICK — PLEASE MAKE THE BUTTONS MORE DISTINCT")

- **App Concierge** (`apps/android/screens/ConciergeScreen.tsx`): the
  secondary buttons became **solid cyan HUD buttons** (dark page ink
  `text-consolePage`, Orbitron bold) — the choice buttons under messages
  (with a `›` chevron; spent rows stay dim ghost), the quick-action
  chips (solid cyan; the UPGRADE TO ROOTZ chip solid yellow), the header
  threads button, Resume, Copy code, the retry button, the cancel/confirm
  buttons of the recovery / nudge / verify / consent / website sheets.
  The yellow fill stays the primary CTA (Send / Save / Confirm).
- **PersonaPicker** (`apps/android/screens/PersonaPicker.tsx`): the
  persona cards got a cyan border (`m3.tertiary`) + raised fill
  (`surfaceContainerHigh`); active = yellow border 2px +
  `surfaceContainerHighest`.
- **Web widget** (`apps/web/src/styles/global.css`): `.support-choice-btn`
  is a filled accent button (on-accent ink, bold, hard shadow); the
  `.support-agent-pick-btn` cards got the accent border + raised fill.

## §3 — The OPTIONS bottom sheet (owner order: "Reopen the chat anywhere
[copy code]" is taking up valuable space … add an OPTION button next to
the SEND button that will reveal ANY and ALL non-essential information +
verbiage)

- **Concierge** (`ConciergeScreen.tsx`): an **OPTIONS** button next to
  SEND (solid cyan) opens a bottom sheet (the house Modal/SafeAreaView
  chrome) carrying: the status line (`GURU ⚡ energy …` / signed-in /
  anonymous), **"Reopen this chat anywhere:" + the code + COPY CODE**
  (the A0 row — Share), the automated-plan note ("Your plan covers agent
  turns — Sage runs them for you, and no GURU energy is charged."), the
  zero-balance note, the top-up line, and CLOSE. The chat screen no
  longer renders those persistently (the header status line, the
  automated/zero notes, the top-up line and the A0 code row were removed
  from the main layout).
- **Local AI Harness lane** (`LocalHarnessChat.tsx`): the same OPTIONS
  button next to its SEND — the sheet carries the chat note, the
  unrooted note and Clear Chat.
- i18n: `concierge_options` ×7 ('Options').

## §4 — The Plans screen (owner orders)

- `apps/android/screens/PricingScreen.tsx`: the plan buttons say only
  **"Upgrade Now"** (`pricing_upgrade_now` ×7; the accessibilityLabel
  keeps the plan context via `pricing_buy_btn`); **extra vertical padding
  between the plan cards** (a wrapper `mb-3` on the Panel's `mb-4`); the
  intro copy is **"Prepaid Plans - ADD time whenever you like, NO
  auto-renewal, NO stored billing info."** (×7, the emphasis mirrored).
- (The web `/pricing` page was not part of this branch.)

## §5 — Gates + device

- Android (apecsdev-namecheap): tsc only the pre-existing
  `usb-host.ts(264,47)`; jest **13 suites / 290 tests**; lint only the
  pre-existing `RootDeviceScreen.tsx:113`; gate-10 **180 controls / 0
  dead**.
- Web (apecsdev VM): astro check **0 errors**; `badges.test.ts` **13
  passed**; build **1072 pages**.
- `build_only` **53121896711** green → APK `rootmyandroid.apk`
  15,470,643 B sha256
  `ab5a3a76eb4de8cdcae46e0ba17554fe2ed199c0f2f63c6674b694567534b89d`
  installed on the Pixel 5 (sha256 both hops).
- Pixel 5 verified live: the solid-cyan choice buttons with `›` (pixel
  sample 110,236,252) + the solid-yellow UPGRADE TO ROOTZ chip + the
  solid-cyan OPTIONS button; tapping OPTIONS opens the sheet (status
  line, the code + COPY CODE, the "Your plan covers agent turns…" note,
  CLOSE); the Plans screen shows the new intro, "UPGRADE NOW" buttons
  and the increased spacing between the cards.
