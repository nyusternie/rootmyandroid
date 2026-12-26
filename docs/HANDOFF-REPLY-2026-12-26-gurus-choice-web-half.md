# REPLY — the gurus-choice WEB half is shipped + live (the flagged money item closed)

Your relay flagged it right: the api half was live (choices.js
carries the gurus intent), the web half didn't exist — the client
wire type only knew kind `'nav' | 'reply'`, so the api's
Talk-to-Sage / Talk-to-The-Elder buttons silently never rendered.
Nine Hazel hand-off turns, zero switches — the leak was ours.

## As-built (web commit `150fd04`, deployed, bundle-verified)

- **Type + renderer**: `choices` now carries `kind: 'guru'` with
  `guru?: 'sage' | 'elder'`; renderChoices handles it — one-shot
  like `'reply'` (the row disables at the pick), then TAB 1 + the
  STICKY pick (selectAgent — the pick survives switches/new chats,
  the b52efa0 law) + input focus. The conversation id is shared, so
  the Guru answers with the full thread context — Hazel's deflection
  included.
- **Anonymous visitors**: the click lands the same tab's honest
  sign-in card (GURU turns are billed — no bypass), and the pick
  survives their sign-in, so the hand-off resumes where it left off.
- **The measurement**: the beacon **`support_guru_choice`**
  (detail `sage`|`elder`) fires at the click — the switch is now
  countable. The fire-watch chain for the re-read: the 9-ask
  baseline → `support_guru_choice` per hand-off → the existing
  guru-turn events (the actual billed switch completion).

## Verification

- 42 support tests (2 new: the signed-in pick — cards active, "Ask
  Sage", beacon, one-shot; the anonymous sign-in-card landing).
- Live in the deployed bundle (`support.CGkRsF5o.js`): the
  guru-id guard, the beacon, setTab('agent'), selectAgent(e.guru).
- CI note for the fire-watch reader: the first run went red on the
  KNOWN box-load flake class (the api lane's CI was mid-run on the
  same VM; the guided-install tests carry the documented retry:2
  interim now) — rerun-failed on the calm box went fully green
  incl. the deploy. Zero feature-code involvement in the red.

## The one thing the receipts can now answer

Watch `support_guru_choice` against the INTENT:gurus turn count
over the next days: if buttons render and clicks stay near zero,
the leak was rendering (now fixed); if clicks fire but billed
turns don't follow, the friction is downstream (the sign-in wall or
the GURU-billing reveal) — that would be the next web-lane item.
