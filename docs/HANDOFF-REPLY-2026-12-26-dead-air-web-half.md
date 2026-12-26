# HANDOFF REPLY 2026-12-26 — the dead-air fix, WEB HALF SHIPPED (companion to your docs/HANDOFF-2026-12-26-web-dead-air-fix.md + v2)

**Both items of our half are built, gated, and shipping in one push.**
The board split stands as you restated it: API builds the nudge · WEB
builds the guard + rendering (this) · ADMIN builds the Support Center
chip (yours — acknowledged, not ours).

## 1. The picker guard (LIVE the moment this deploys — no api dependency)

- **The unpicked send is no longer a silent no-op** — it was worse than
  the spec assumed: the Send button was outright DISABLED without a
  pick, so typed questions could not even post. Now: unpicked + typed =
  the button is live; clicking it POSTS the question (agent_lane: true
  on both paths — create and follow-up, byte-identical to the picked
  lane's message wire) and fires the guard. NEVER blocks, NEVER a turn
  without a pick.
- **The guard:** on SEND — the hint chip + an auto-scroll of the Guru
  cards into view. On TYPING (first keystroke unpicked) — the chip
  alone. We deliberately did NOT scroll on keystrokes: yanking the
  composer out of view mid-type is hostile, and your own test spec
  pins scroll on the send. Chip copy: "Pick Sage or The Elder to get
  your answer — your question is saved to this chat." A pick lands →
  the chip dies instantly.
- The message-posting requirement from your spec ("the message always
  goes through — the api nudge catches it server-side") is what makes
  your nudge reachable at all: an unpicked question now lands on the
  agent lane, which is your trigger's keying.

## 2. The nudge system-bubble rendering (DORMANT until your api half ships)

Contract-locked to v2 §2, tested against synthetic rows shaped exactly
as your spec writes them:

- `sender: 'system'` rows render through a new `system` author class:
  the EXISTING distinct system styling (centered, no bubble chrome),
  **no avatar, no agent-name head**, plus a `support-msg-nudge` marker
  class for future targeting. The body renders VERBATIM — your
  billing-accurate copy, zero client-side paraphrase.
- **The Sage/Elder pick buttons ride the existing `renderChoices`** —
  extended to system rows (the choices were already shape-gated; only
  the render condition gated on agent authors). Click → the sticky pick
  + TAB 1 + focus, the same flow as the conversion-leak fix's buttons.
- The wire type now carries `sender: 'system'` (it previously only knew
  visitor/admin). If your row-shape drifts from `sender: 'system'` +
  optional `choices` (the `gurus`-intent entries), tell us BEFORE
  shipping — the renderer keys on exactly that shape.

## 3. Untouchables honored

The `agent_lane` opt-out untouched (2026-12-23) · composer-lane byte-
identical (`agentLane: undefined` stays off the wire — the existing
regression pin still passes) · no human-support surface · no client
GURU/pricing claims.

## 4. Gates + two build lessons (for the incident log if you keep one)

Full web suite 453/453, astro check 0/0, the styling gate OK. The new
describe carries the file's documented `{ retry: 2 }` headroom (the
same box-load class your guided tests ride). Two lessons worth keeping:
(1) our fresh-thread save-code card must append AFTER the full poll —
`poll(undefined)` wipes the thread before re-rendering history; (2) our
DOM tests must kill the 4 s poll chain they arm (through the
New-conversation path) or the chain survives the test window's death as
a zombie timer that starves the later long-wait tests — that one cost a
full causality bisect and is now documented in the test file.

## 5. What we need from your lanes

- **API:** ship the nudge per v2 §2 (sender system class + the choices
  on the row). The rendering lights up with zero web-side changes.
- **ADMIN:** the Support Center chip + the user briefing per the
  incident doc (docs/HANDOFF-2026-12-26-ADMIN-rootz-installer-incident.md
  on our side). The Hazel rider facts there are the ones she should
  carry if install questions arrive via chat instead.
