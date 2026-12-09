# HANDOFF — 2026-12-09 — Feature A: Visitor Reply Visibility (A0 resume UX + A3 magic-link handler)

**From:** the `rootmyandroid-admin` Feature-A ruling session (owner order
2026-12-09: "deliver TWO handoffs, to the respective repos").
**To:** the `apps/web` frontend session (the owner's planned next frontend
session). Owner ruling: **this session owns the A0 + A3 visitor-facing
lanes end-to-end.** The sibling handoff for the backend lanes is
`rootmyandroid-api/docs/HANDOFF-2026-12-09-support-emails-api.md` (A1
verify-email + A2 notify-on-reply). **Scope: Feature A ONLY** — visitor
reply visibility. Feature B (the Support Email Center) is DONE and live in
the private `rootmyandroid-admin` repo; it involves NO apps/web work.
Public-repo hygiene applies to this document: no credential values, no
customer PII; every citation below was verified read-only at handoff time.

## 0. The mission, as ruled by the owner (2026-12-09)

1. **P1, design-first:** visitors who leave messages must be able to come
   back and see the team's responses. The owner wants UX design reviewed
   BEFORE wire-up — this handoff is the design brief for exactly that.
2. **A0 needs NO backend change** — it is pure widget UX over the existing
   wire contract.
3. A3 (the magic-link handler) depends on the API lane's A2 contract —
   design now, wire when A2 lands (cross-ref the api handoff §3).

## 1. What exists today (sourced map)

**The widget** is `apps/web/src/scripts/support.ts` (1103 lines), included
by the JS-shipping app pages (e.g. `scan.astro`, `terminal.astro`,
`pay.astro`, `harness.astro`). Verified behaviors that matter to A0/A3:

- **Session storage:** the conversation session (id + 64-hex token) lives
  in `localStorage['rma-support']` (`support.ts` ~91-108: `loadSession`,
  save, remove; `STORAGE_KEY`), presented to the API as the
  `x-support-token` header via the helpers in `apps/web/src/lib/api.js`
  (`getSupportMessages` / `postSupportMessage`).
- **Polling:** `POLL_OPEN_MS = 4000` while the panel is open,
  `POLL_CLOSED_MS = 30000` closed heartbeat (powers the unread badge)
  (`support.ts:78-79`).
- **Email nudge:** one-time inline card after ~60 s without a team reply
  (`support.ts` ~232-239, `nudgeDone` flag ~35): "The team looks away
  right now — your message is delivered and replies land here. Want to
  leave an email…". The address is posted **into the thread as a
  message** ("My email for a reply: <addr>") — it does NOT touch the
  conversation's `email` column (the API side's storage) today. The nudge
  is suppressed once a TEAM message exists (`hasTeamMessage`, `support.ts`
  ~366 — Guru turns never suppress it, ruling 2026-11-08).
- **The API side** (`rootmyandroid-api`, read-only context): the token is
  returned **exactly once** at conversation creation and only its hash is
  stored — the API's own comment: "Losing it means the conversation can
  never be reopened by the visitor" (`src/lib/support.js:294`). Wire
  contract: `rootmyandroid-api` README §Support conversations.
- **Do not couple:** `apps/web/src/lib/api.js` also calls
  `POST /v1/support/conversations/{id}/guru` + `…/guru/quote` (~196/207) —
  those routes are still UNIMPLEMENTED server-side and are a separate
  lane. Feature A must not lean on them.

**The gap:** resume works only while localStorage survives. Cleared
storage, new device, different browser → the visitor can never see the
team's reply. Conversations without email have no out-of-band channel at
all.

## 2. A0 — explicit resume UX (no backend change)

Design-first; owner reviews the UX copy before build (ruling §0.1).

- **"Save your code" affordance:** the creation flow returns the token
  exactly once — surface it deliberately: a copyable resume CODE with an
  explicit warning that it is the only way back into the conversation
  (mirror the API comment's stakes: losing it = the thread cannot be
  reopened). Suggested placement: the first assistant greeting card /
  panel footer; non-modal, never blocking the chat.
- **Re-enter-token recovery:** a "resume a previous conversation" entry
  (widget pill / panel header) accepting the 64-hex code: validate the
  shape, store it as the session (same `STORAGE_KEY` record), and resume
  through the EXISTING poll (`getSupportMessages` with
  `x-support-token`). Unknown/invalid token → the API answers uniformly
  (anti-enumeration by design) — render a neutral "not found" message,
  never a distinction between "bad token" vs "no such conversation".
- **Nudge interplay:** keep the existing nudge card as-is for A0 (it is
  the ask-for-email lane). When the API's A1 verify-email endpoint lands
  (api handoff §2), the nudge submits through THAT endpoint instead of
  posting the address into the thread — coordinate the copy swap in the
  A1/A2 session, not before.
- **A0 ships independently** of A1/A2/A3: it is pure client UX.

## 3. A3 — the magic resume link opens the thread

Depends on A2 (api handoff §3). Design now, wire on A2's contract:

- **URL shape (proposal, coordinate with the api lane):**
  `https://rootmyandroid.com/support?resume=<token>` — the resume token is
  a NEW scoped token minted per conversation by the API; it is NOT the
  raw `x-support-token` and never becomes it. The link arrives in a
  text-only notification email (no thread content — A2's guardrails).
- **Handler:** on widget load, if the `resume` param is present: exchange
  it per the A2 contract (expected shape: an endpoint returning the
  conversation id + a session-equivalent bearer; the exact exchange is
  the api lane's ruling), store the session, and open the thread on the
  conversation in question.
- **Error UX:** unknown/expired/resumed-away tokens must all render
  identically (anti-enumeration cuts both ways); offer the A0 recovery
  input as the fallback path on that screen.
- **Copy (owner review — the content ruling is open, §5):** suggested
  plain text: "The Root My Android team replied to your support chat.
  Reopen it here: <link>". No message content, no urgency pressure —
  this is transactional mail, not marketing.
- **Storage decision (proposal):** after a successful resume-link
  exchange, store the resulting session like a normal one (future visits
  keep working); whether the raw resume link stays valid after first use
  is the API lane's call (their §3) — the handler must work under both
  single-use and reusable contracts.

## 4. Constraints that bind the implementation

- The monorepo AGENTS.md governs this session (its rules on styling,
  versioning, CI gates — not restated here).
- Visitor chat is deliberately PII-light (Mullvad-style accounts; email
  only in the support lane, at the visitor's request) — A0/A3 add no new
  PII. No credential values, no customer data in fixtures (synthetic
  only).
- Do not touch the admin console or the API repo from the web session;
  the sibling handoffs own those lanes (rule 9 as ruled 2026-12-09).
- Transactional mail is never GURU-billed or quoted (GURU contract) —
  irrelevant to client code, recorded so the UX never implies a charge
  for reopening a conversation.

## 5. Verification recipes

- **A0 (local, no backend):** open the widget, create a real conversation
  (the public live flow), copy the code, clear `localStorage['rma-support']`,
  paste the code into the recovery input → thread reopens. Then a
  garbage token → uniform "not found" rendering.
- **A3 (after A2 lands):** have the API lane send a notification to an
  address you control → click the link → thread opens on that device
  (the cross-device case IS the test). Expired/reused link → same
  "not found" as everything else.
- The widget pages must stay Lighthouse-clean (the repo's standing web
  bar) — the resume affordance is DOM-light by design.

## 6. Open items for the owner (recorded, not blocking design)

1. **Notification content ruling:** magic resume link vs plain nudge (the
   parent brief's open item — decides whether A3 exists at all).
2. **UX copy for the save-code warning + the recovery entry point**
   (P1 design-first: the owner reviews before build).
3. **Resume param name + exchange contract** — settled jointly with the
   api lane's session (their §3, our §3).
