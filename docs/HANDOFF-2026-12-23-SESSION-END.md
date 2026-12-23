# HANDOFF — 2026-12-23 SESSION END (part 3): the Pixel 5 walkthrough with
# Sage + the multi-conversation widget + GURU ENERGY

The prior close-outs: `docs/HANDOFF-2026-12-22-SESSION-END.md` (the
morning) + `docs/HANDOFF-2026-12-22-SESSION-END-2.md` (the secure-sync
evening). THIS record covers the walkthrough session — the first live
exercise of the device-ops ruling (device ops = the Webapp + the
Resident Gurus), the widget features born from it, and the energy
rebrand.

## 1. The walkthrough — the product path, exercised live

- **The KB mint shipped first** (admin lane f2ca96d): rows 32-36 — the
  re-root procedure, the module roll (+ the quoting trap), the relay
  re-pair, the client ceremony, the redfin live-state — embedded +
  verified; the Gurus are TRAINED on the canonical process (the §7
  mechanism: training = minting into guru_knowledge).
- **The owner drives Sage in their own browser** — the real product
  surface. The agent's role, ruled explicitly mid-session: give the
  EXACT prompts, verify Sage's responses against the runbook — and
  EXECUTE NOTHING on the device ("I DO NOT WANT YOU EXECUTING ANYTHING").
  The web/CLI ADB conflict is real: both cannot hold the phone — the
  workstation adb server was KILLED so the webapp's WebUSB owns the
  device (the phone stays attached, serial 0C151FDD400648).
- **Prompt discipline, ruled live**: the operator-style scripted
  prompts were REJECTED ("DEFINITELY NOT REALISTIC!! the average user
  is just going to ask 'how do i root my phone?'") — the walkthrough
  rides the REAL user query, one step at a time, the owner relays
  Sage's responses back in chat.
- **In flight at session end**: Prompt 1 (`how do i root my phone?`)
  in a fresh conversation; the first Sage response not yet relayed.

## 2. The multi-conversation ruling → shipped (a744345, CI 51211509901)

Born live from the walkthrough: "is clearing even possible today?"
(it wasn't — new chat only on closed threads) → the owner ruled:
MULTIPLE conversations for ALL users with Resident-Guru access
(LITE/PRO plans + GURU energy holders), with an easy switch.
- **The registry**: browser-local `rma-support-threads` —
  {id, token, title, lastTs}; the SAME per-conversation bearers;
  NOTHING account-keyed (the account number is never a list
  credential — the secure-sync lesson held by design).
- **The switcher**: a Conversations bar on the Resident Gurus tab
  (active-thread title + registry count), the dropdown (title from the
  first message + relative time, active highlighted), ＋ New
  conversation ALWAYS available; switching swaps the bearer and
  re-renders the full history through the standard poll pipeline.
- **Porting any ONE thread across browsers** stays the A0 resume code.
- The one-time migration seeds the pre-existing single session as
  "Previous conversation"; the stale-401 path drops dead-bearer rows.
- Pure lib `src/lib/support-threads.ts` (13 tests) + 4 widget tests.

## 3. TWO live-caught regressions — fixed same-minute, both owner QA

- **b52efa0 (CI 51215417322) — the sticky Guru pick**: the switcher's
  switch + the now-always-reachable new-chat reset `agentPicked` —
  every thread entry dropped the visitor back to the disabled
  plane-icon state ("send button is disabled on ALL conversations new
  & old"). FIX: the pick is STICKY across switches and new
  conversations; the highlight/label/button re-sync to the preserved
  pick AFTER the per-thread resets (an ordering bug the regression
  test caught on first run).
- **d86edd7 (CI 51217395834) — the picker comes back**: both reset
  paths called hideAgentCard() — fresh conversations opened with NO
  Guru cards ("new conversation DOES NOT allow me to select a Guru").
  FIX: tab-aware picker visibility (`activeTab`, set by setTab) —
  fresh conversations and every thread entry RESTORE the cards;
  askAgent re-hides them once a turn fires (the de-clutter rule,
  per-thread, unchanged).
- **The lesson** (VIOLATIONS.md line added): new conversation-
  lifecycle flows must preserve conversation-INDEPENDENT UX state
  (the pick, the picker visibility). The green gates missed both
  because no test pinned those contracts — the regression tests ARE
  the gate now.

## 4. GURU ENERGY (0568662, CI 51218569686) — the display-term rebrand

Owner ruling, verbatim target: `GURU energy 1.335588` + the lightning
emoji (the app chip's `Guru⚡` form) + "PLEASE USE 'energy' to refer
to a 'GURU balance' moving forward". The widget header reads
`GURU⚡ energy <amount>`; every user-facing "GURU balance" string
became "energy" sitewide — the widget ×6 strings, the /guru +
/rewards dicts ×6 locales (es energía / ar طاقة / ko 에너지 / zh 能量 /
ru энергия), the-gurus.astro (FAQ + schema mirrored together),
llms.txt, and the mobile app's acc_guru_panel/acc_guru_balance strings
(en/es/ar — rides the next app train). Wire + db names UNCHANGED
(guruBalance/balanceUsd/guru_balance — only display copy says energy).
The standing ruling block lives in AGENTS (the 2026-11-26 block).
Live-verified: the deployed bundle byte-identical; /the-gurus +
/es/guru carry zero "balance"/"saldo".

## 5. The admin lane's same-day widget rulings (their commits, VM-gated)

- **0192bb0** — the Human Support tab REMOVED entirely (owner ruling:
  humans are the troubleshooting backstop, never a chat option): tab
  row hidden, the 24h human-reply note gone, copy swept, tests
  rewritten. The widget is Gurus-only; humans monitor all chats
  silently from the admin queue and intervene at their own discretion.
- **a0f2721** — the 402 fresh-thread note made race-proof: the
  module flag got reset by THIS lane's thread-switcher renders —
  fixed by capturing the fresh-thread fact locally in askAgent
  (the cross-lane integration, handled in their lane, CI 51228604386).
- **744d9cd** — NO fallback surface anywhere (humans monitor + act;
  never a visitor-facing path): the degraded-Guru-lane composer
  fallback reverted; the composer is the unsigned input only.
- **378b77c** — the composer-container test cast (astro check).
All four landed AFTER the energy ship; the end-state widget = Gurus-only
+ the switcher + sticky pick + restored picker + energy header.

## 6. The conversation↔account association — answered, by design

Both sides store pieces; the durable link is CLIENT-side only and
implicit: the registry + the account number sit in the same browser's
localStorage. Server-side, `support_conversations.account_number`
exists but is NULL on every widget thread (both create sites pass
undefined); `support_guru_turns` has no account column — each turn
bills the account number from the request body (BE-1, per-request).
Cross-browser = one thread at a time via the A0 resume code; the admin
queue sees threads with no account. IF the owner wants a durable
server-side association (admin sees the account per thread), that is
an api-lane handoff + a privacy ruling (threads become account-linked
records) — OFFERED, not ruled.

## 7. Next

1. **The walkthrough continues**: the owner relays Sage's first
   response to `how do i root my phone?` — one step at a time, the
   agent verifies each step against the runbook; the device work
   happens through the webapp (the phone is attached to this
   workstation, adb server OFF, WebUSB-free for the browser).
2. The standing queue: the GA relay open rulings (child-phone approval
   surface, the Pro data menu, the GA plan gate) + the flip
   (CLIENT_KEY_ENFORCEMENT) after the Guru-driven proof; MR !63475
   (F-Droid maintainer review); the app train for the energy strings;
   admin rerun window; e2e timeout; the media-account balance watch.
