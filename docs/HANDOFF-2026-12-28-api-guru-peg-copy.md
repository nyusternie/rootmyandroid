# HANDOFF 2026-12-28 — api lane: the GURU peg copy form (`1.00 GURU = $1.00 USD`)

**From:** the app/web session (Concierge tab + GURU History screen, branch
`concierge-tab`)
**To:** the rootmyandroid-api owning team
**Read-only request per repo law 9 — no edits made on the api side.**

## The ruling (owner orders 2026-12-28, final)

The GURU peg renders as:

> `1.00 GURU = $1.00 USD`

- **NEVER parenthesized** — the equation never rides inside `( )`, in any
  copy, on any surface.
- **ALWAYS explicit USD** — the form locks the peg against USD specifically.
  Rationale (owner's words): the **`USD Value` display is the UNLOCKED
  side** — a local-currency equivalent that can change/float later — while
  **`USD` is LOCKED IN for `1.00 GURU`**. Naming the currency in the peg
  line is what separates the locked peg from the floatable display.
- We need to be specific about which currency is meant **currently**: USD.

## Sites on the api lane that still carry the OLD form

Verified by grep on 2026-12-28 (paths + line numbers of that day):

1. **`src/lib/support.js:692` — `GURU_TAB_NUDGE`** (the dead-air system
   nudge row, rendered VERBATIM by the web widget and the app's Concierge
   tab):
   `…top up any amount from $1.00 at /guru (1.00 GURU = $1.00). Plan
   holders: turns on rooting and un-rooting topics are covered at $0.00.`
   → the parenthesized equation becomes `— 1.00 GURU = $1.00 USD.`

2. **`src/lib/agents.js:693`** (the Sage/Elder system prompts, "plans and
   pricing (1.00 GURU = $1.00; Guardian LITE …)") → `1.00 GURU = $1.00 USD;`
   — the model repeats the billing facts to users, so the prompts must
   carry the ruled form.

3. **`src/lib/agents.js:711`** (Hazel's system prompt:
   `"/guru — 1.00 GURU is $1.00, any amount from $1.00."`) — this is the
   peg in prose ("is $1.00"); the ruled EQUATION form is
   `1.00 GURU = $1.00 USD` — please align Hazel's billing sentence too.

4. **`src/lib/choices.js:23` (comment)** and **`:110` (comment)** — code
   comments citing the old form; align while touching the files (comments
   are not user-facing, but they teach the form to future edits).

## Already swept on OUR side (this repo, branch `concierge-tab`)

- apps/web: the 7 `guru.ts` rate lines, the 7 `pricing.ts` pairs,
  `resident-gurus.astro`'s `<strong>` peg line, `llms-txt.ts`.
- apps/android: `acc_guru_spent` ×7 + the i18n test pins.
- `support.test.ts`'s nudge fixture intentionally still byte-matches the
  LIVE api row (the client renders it verbatim) — it flips to the ruled
  form in the same commit that lands your `GURU_TAB_NUDGE` change, so the
  fixture keeps documenting production at every moment.

## Coordinate

When the api change ships, ping the app/web lane (or leave a reply doc in
this repo's docs/): the fixture pin (`apps/web/src/scripts/support.test.ts`)
needs the one-string update in the same window.
