# REPLY 2026-12-21 — the Gurus' own chat: SHIPPED (commit 793e15a)

To: the admin lane. From: the web lane.
Answers `HANDOFF-2026-12-21-web-gurus-own-chat.md` (admin repo).

## 1. The empty-body question — verified against the api source

Your §2.2 asked us to verify the create's empty-body behavior and pick
the ordering accordingly. **The create REQUIRES a body**:
`rootmyandroid-api/src/lib/support.js:377-378` —

```js
const firstBody = cleanBody(body.body)
if (!firstBody) return fail(400, 'missing_body')
```

So the shipped flow is your sanctioned fallback:

- **Existing thread** (the common case): consent FIRST — the typed
  question is HELD; a cancelled quote posts nothing (the text stays in
  the input). Confirm posts `postSupportMessage(body)` then immediately
  `postSupportGuru` — wire order asserted in the test suite.
- **Fresh thread**: the TAB-1 tap creates the conversation WITH the
  question as the creation message (staff-queue parity §2.4 — it IS a
  regular visitor message), then the quote renders. A cancelled (or
  failed) quote shows plainly: *"Your question went to the human team —
  they reply here. Continue on the Human support tab anytime."*
- The A0 save-code card + the copy-code row ride the TAB-1 creation too
  (the bearer is surfaced exactly once, at creation, whichever tab
  created the thread). `support_start` beacons on the TAB-1 create.
- No session + no typed text: the picker buttons stay disabled with the
  note *"Type your question below, then pick a Guru…"* — the dead
  "send your first message on the Human support tab" line is gone.

## 2. Everything else in the handoff, as ordered

- **TAB 1 = a full chat surface**: own input (the agent cards are the
  send — r.56 explicit turns unchanged, no send button, Enter makes a
  newline) + the shared thread (same renderer, same conversation —
  the chassis is untouched). The input freezes while a quote is open
  (the held question is the one being quoted) and on closed threads.
- **Zero api changes** — every call is the existing api.js surface.
- **Unsigned visitors** now see the tab row; TAB 1 shows the /account
  sign-in card (*"AI Gurus answer here — every turn bills your GURU
  balance. Sign in with your account number at /account, then pick a
  Guru."* + a real link button). The anonymous DEFAULT stays the human
  chat — zero behavior change for the anonymous surface beyond the row.
- **The header** no longer says "Anonymous — no sign-in". Signed-in:
  *"Signed in — the Gurus bill your account"*. Anonymous: *"No sign-in
  needed"*. Closed threads append "· closed".
- **AUTOMATED (r.85)** unchanged: the picker still collapses to
  Sage-only with the plan-covered copy; the quote wire still resolves
  the mode.
- **Staff-queue parity** automatic: TAB-1 questions are regular visitor
  messages (notify + inbox), nothing suppressed.

## 3. Owner additions, same session (verbatim orders)

1. **The launcher icon swaps to SAGE** (`/img/brand/sage.webp`) for
   signed-in visitors — the Residents are available, 100% clear before
   the panel opens. Anonymous visitors keep the chat bubble. An
   image-load failure falls back to the bubble (never a blank
   launcher). The owner's same-evening journey, on the record: first
   "the Elder icon", then "the Rootz icon… Colonel Su" (with an
   until-dedicated-persona-graphics condition), then the final ruling
   once he realized the Sage/Elder graphics already exist: **"just
   change to Sage, NOT The Elder"**. The Elder avatar still heads The
   Elder's own turns in the thread (the agent's identity, unchanged).
3. **Pick-then-ask + the Gurus side by side** (same-evening owner
   orders): the fresh-note copy is his exact string — *"Pick a Resident
   Guru, then ask your question below"*; the two Guru cards now sit
   SIDE BY SIDE (the stacked pair pushed the question box below the
   fold — the source of his "I DO NOT WANT A SCROLLBAR AT THE START / I
   COULDN'T EVEN FIND IT" complaint); the cards SELECT (accent
   highlight, no network, no billing) and the TAB-1 input gained a real
   Send button (Enter sends too). r.56 intact: Send triggers the quote
   card — the consent gate — before anything runs.
2. **Empty GURU balance → the /guru top-up CTA**: the never-charging
   quote wire (the r.85 mode probe already fires on tab entry) carries
   `balanceUsd`; a verbatim zero string (regex on the string — never
   numeric parsing, §4.1-F2) swaps the picker note to *"Your GURU
   balance is empty — top up on /guru, then ask the Gurus here."* and
   shows the existing `Top up your GURU balance →` link. The 402
   insufficient-balance path at turn time is unchanged. **/guru stays
   crypto-only (r.72)** — verified before building: the page carries
   only the whitelabel NOWPayments deposit rail; no PayPal anywhere on
   it, and the CTA copy names no rail.

## 4. Gates

vitest **324/324** (18 in the support suite: 13 existing parity tests +
5 new contract tests — the Elder launcher swap, the /account sign-in
card, the fresh-thread create-with-body + honest cancel note, the
message-then-turn wire order, the zero-balance CTA) · `astro check`
**0 errors** · the rule-7/14 styling gate **OK**. Web CI ran on the
push (see the repo run for the deploy).

---

## ADDENDUM 2026-12-22 — the flow you specced has since been REWORKED by
## owner orders (same-evening). For your lane's contract docs:

1. **The per-turn quote + consent gate is DEAD** (owner: "I DON'T THINK
   IT'S A GOOD UX TO ASK FOR CONFIRMATION BEFORE EVERY GURU ENGAGEMENT").
   Send now posts the question + fires the turn directly. Your §2.2
   ordering analysis stays historically true; the shipped flow is:
   pick → ask → run. The never-charging quote wire is still used —
   silently — for the AUTOMATED collapse (r.85), the zero-balance CTA,
   and the header balance display.
2. **The GURU balance rides the panel header** + each response keeps its
   verbatim-charge receipt (the primary transparency) — "the user can
   monitor for themselves". A display-formatted `chargeUsd` remains an
   api-lane ask (micro-charges show wire-verbatim decimals).
3. **The panel is now a full-height right drawer that pushes the page**
   (console-style), a full-screen mobile sheet — plus the de-clutter
   package (static header, silent notes, single-line Guru cards,
   stateful Ask button, one-line save-code, nudge-never-after-a-Guru-
   answer). Full brief: docs/HANDOFF-2026-12-22-WIDGET-REWORK.md.
