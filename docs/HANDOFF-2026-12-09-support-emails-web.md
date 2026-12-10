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

> **Updated 2026-12-09 (web session, executing):** owner design rulings
> recorded (§0.4); §2 recovery corrected against the wire contract (the
> code carries id + token — 96 hex); §3 rewritten — resume happens directly
> in the chat window, no new page; §2 gains the pulsing unread indicator.
> A0 + the indicator are being built this session.
>
> **SHIPPED 2026-12-09 (A1 + A3, same-day follow-up session):** A1 — the
> nudge attaches the address server-side (`POST …/email`) and swaps to an
> in-chat verify-code card (pure `parseVerifyCode`, 32-hex, fixture-tested
> in `src/lib/support-verify.test.ts`); the address is no longer posted
> into the thread. `nudgeDone` is set only on verify or skip, so an
> abandoned flow can complete on a later visit (the code lives 24 h
> server-side). A3 — `?supportid=<token>` (renamed from `?resume=` by
> the owner the same day; the widget honors the old param as a silent
> fallback) exchanges via
> `POST /v1/support/resume`, auto-opens the panel directly on the resumed
> thread, spends the URL param on success (`history.replaceState`), and
> renders every failure shape identically with the A0 recovery card as
> the fallback. Commit `25aa51d`, CI `48432839752` green (blackhost
> preflight: check 0 errors, 131/131 tests, build 909 pages), deployed —
> verified live in bundle `support.B_DCooIh.js`. Feature A is now complete
> across all three lanes (api `7529e85`, admin seam `6b31ab1`, web
> `25aa51d`).
>
> **AMENDED same day (owner ruling, smoke-test session): the reply email
> offers BOTH the link and the code** — the A2 mail carries the resume
> token as a pasteable line in addition to the clickable link, and the
> widget's "Resume a previous chat" input accepts BOTH shapes: the 96-hex
> save-code (id ++ session token) and the 64-hex email token
> (`parseResumeToken` in `src/lib/support-code.ts`, fixture-tested; the
> token path exchanges via `POST /v1/support/resume` — a resume token is
> NOT a session bearer, so it never probes the poll route). The emailed
> link param is ruled too: **`?supportid=`** (renamed from `?resume=`
> the same day — the URL now self-describes its purpose and matches the
> pasteable code; the widget honors the old param as a silent fallback,
> and zero `?resume=` links had shipped before the rename). API side
> pairs: `rootmyandroid-api` `ef2c705` (link + code) plus the rename
> commit.

## 0. The mission, as ruled by the owner (2026-12-09)

1. **P1, design-first:** visitors who leave messages must be able to come
   back and see the team's responses. The owner wants UX design reviewed
   BEFORE wire-up — this handoff is the design brief for exactly that.
2. **A0 needs NO backend change** — it is pure widget UX over the existing
   wire contract.
3. A3 (the magic-link handler) depends on the API lane's A2 contract —
   design now, wire when A2 lands (cross-ref the api handoff §3).
4. **Owner rulings 2026-12-09 (web design review, this session):** (a) the
   magic link resumes DIRECTLY IN THE CHAT WINDOW — no new page; (b) a
   pulsing notification indicator shows while a response is waiting.

## 1. What exists today (sourced map)

**The widget** is `apps/web/src/scripts/support.ts` (1103 lines), included
by the JS-shipping app pages (e.g. `scan.astro`, `terminal.astro`,
`pay.astro`, `harness.astro`) and the landing page
(`components/pages/Home.astro` — the sanctioned exception, owner request
2026-11-04). Verified behaviors that matter to A0/A3:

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
  `POST /v1/support/conversations/{id}/guru` + `…/guru/quote`
  (`postSupportGuru` / `postSupportGuruQuote` — api.js:211/222 today) —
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
- **Re-enter-code recovery:** a "Resume a previous chat" entry in the
  greeting state (no stored session — the new-device/cleared-storage
  case). The wire contract needs BOTH the conversation id (32-hex, URL
  path) and the token (64-hex, `x-support-token` header) —
  `getSupportMessages` (api.js:189-195) — so the saved code carries
  both: **the resume code is `id ++ token`, 96 hex chars**, copyable as
  one block; recovery strips whitespace/hyphens, validates 96-hex,
  splits 32/64, stores the pair as the session (same `STORAGE_KEY`
  record) and resumes through the EXISTING poll. CORRECTED 2026-12-09
  (was "accepting the 64-hex code" — a token alone cannot address the
  poll route). Unknown/invalid code → the API answers with DISTINCT
  codes (401 `invalid_token` on an existing conversation, 404
  `conversation_not_found` on an unknown id —
  rootmyandroid-api/src/lib/support.js:304-322), so uniform rendering is
  the WIDGET's job: a neutral "couldn't find that chat" message, never
  a distinction between "bad code" vs "no such conversation". (The
  widget already treats '401' and '404' identically on the
  stale-session paths — poll()/send() error handlers.)
- **Pulsing unread indicator (owner ruling 2026-12-09):** while a
  response is waiting (unread badge > 0, panel closed), the badge pulses
  — an `--animate-badge-pulse` keyframe token in global.css `@theme`
  (hard rule 7), `motion-reduce:animate-none` like the existing
  `--animate-support-ping`; stops when the panel opens (unread
  resets).
- **Nudge interplay:** keep the existing nudge card as-is for A0 (it is
  the ask-for-email lane). When the API's A1 verify-email endpoint lands
  (api handoff §2), the nudge submits through THAT endpoint instead of
  posting the address into the thread — coordinate the copy swap in the
  A1/A2 session, not before.
- **A0 ships independently** of A1/A2/A3: it is pure client UX.

## 3. A3 — the magic resume link opens the thread

Depends on A2 (api handoff §3). Design now, wire on A2's contract:

- **URL shape (OWNER-RULED 2026-12-09 — no new page; the resume happens
  directly in the chat window; param renamed to `?supportid=` by the
  owner later the same day so the URL self-describes its purpose and
  tells one story with the mail's pasteable code):**
  `https://rootmyandroid.com/?supportid=<token>` — the homepage already
  ships the widget (`components/pages/Home.astro`, sanctioned exception
  2026-11-04), so the email link needs no new route and no hard-rule-4
  extension; the handler lives in `support.ts`, which ships on every
  widget page, so ANY widget URL accepts the param — the email links
  point at the homepage. The resume token is a NEW scoped token minted
  per conversation by the API; it is NOT the raw `x-support-token` and
  never becomes it. The link arrives in a text-only notification email
  (no thread content — A2's guardrails).
- **Handler:** on widget load, if the `supportid` param (or its legacy
  `resume` alias) is present: exchange
  it per the A2 contract (expected shape: an endpoint returning the
  conversation id + a session-equivalent bearer; the exact exchange is
  the api lane's ruling), store the session, and **auto-open the panel
  directly on the resumed thread** (the chat window IS the resume
  surface — owner ruling 2026-12-09).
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
  (the public live flow), copy the code (creation card or the panel
  footer row), clear `localStorage['rma-support']`, reload, "Resume a
  previous chat" → paste the code → thread reopens. Then a garbage
  code → the same neutral "couldn't find that chat" rendering for every
  failure shape (96-hex garbage, truncated, non-hex).
- **Pulsing indicator:** with a live session and the panel closed, have
  the team reply (or wait for a Sage turn) → the badge pulses; opening
  the panel stops it.
- **A3 (after A2 lands):** have the API lane send a notification to an
  address you control → click the link → thread opens on that device
  (the cross-device case IS the test). Expired/reused link → same
  "not found" as everything else.
- The widget pages must stay Lighthouse-clean (the repo's standing web
  bar) — the resume affordance is DOM-light by design.

## 6. Open items for the owner (recorded, not blocking design)

1. **Notification content ruling:** magic resume link vs plain nudge (the
   parent brief's open item — decides whether A3 exists at all).
2. **UX copy for the save-code warning + the recovery entry point** —
   shipped with the A0 build for live review (P1 design-first: the
   owner reviews the rendered result).
3. **Resume exchange contract** — param name (`resume`) and path
   (homepage, no new page) are RULED; the endpoint shape stays settled
   jointly with the api lane's session (their §3, our §3). The api
   lane received the rulings + corrections as
   `docs/HANDOFF-2026-12-09-support-emails-api-reply.md` (this repo).
