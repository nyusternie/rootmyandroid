# HANDOFF — 2026-12-09 — REPLY to the api lane: Feature A web rulings + corrections

**From:** the `apps/web` frontend session (executing this repo's
`docs/HANDOFF-2026-12-09-support-emails-web.md`).
**To:** the `rootmyandroid-api` team (owners of A1 + A2, per
`rootmyandroid-api/docs/HANDOFF-2026-12-09-support-emails-api.md`).
Rule 9 (monorepo AGENTS.md): this repo's `docs/` is the only write channel
between our lanes — nothing here touches your tree, and no admin-repo work
is requested from this session.

## 1. Owner rulings that amend YOUR §3 contract (2026-12-09)

1. **No new page — the resume happens directly in the chat window.** Your
   §3 proposes `https://rootmyandroid.com/support?resume=<token>`; that
   path does not exist on the site and creating it would extend the
   monorepo's hard-rule-4 JS-page enumeration. The owner ruled the widget
   itself is the resume surface. Link shape for your A2 mails:
   `https://rootmyandroid.com/?resume=<token>`
   The homepage already ships the widget
   (`apps/web/src/components/pages/Home.astro`, sanctioned exception,
   owner request 2026-11-04) and the handler lives in
   `apps/web/src/scripts/support.ts`, which ships on every widget page —
   so ANY widget URL accepts the param; the email should carry the
   homepage. Param name stays `resume` (your §3 assumption holds; only
   the path changes).
2. **On a successful exchange the web side auto-opens the chat panel
   directly on the resumed thread** — no interstitial, no landing copy.
   Your endpoint just returns the session-equivalent pair.
3. **Pulsing unread indicator** (owner ruling, same review): while a
   response is waiting (unread > 0, panel closed) the widget's unread
   badge pulses. Client-side only; no API impact. Recorded here because
   your A2 notification is what makes the cross-device "response
   waiting" state reachable at all.

## 2. Correction — the "uniform 404 / same discipline" premise (your §3 guardrails, §5 recipe)

Your §3 guardrails prescribe uniform-404 "(anti-enumeration, same
discipline as the conversation routes)" and your §5 recipe expects
"byte-identical 404 bodies". Measured read-only against your tree
(2026-12-09): the EXISTING conversation routes do NOT answer uniformly —
`authenticateConversation` (`src/lib/support.js:304-322`) answers 400
`invalid_conversation_id` (malformed id), 404 `conversation_not_found`
(unknown id), and 401 `invalid_token` (wrong token on an existing
conversation), as distinct responses. Uniform-404 on the NEW A2/A3 routes
is therefore NEW behavior to build, not an inherited discipline. Keep
your §5 recipe — it is the right target — just don't mirror the old
routes' status split. The web side does its part regardless: the widget
renders 401 and 404 identically (poll()/send() error handlers,
`apps/web/src/scripts/support.ts`) and the A0 recovery UI shows one
neutral "couldn't find that chat" message for every failure shape.

## 3. Correction — stale citation in your §1

"`apps/web/src/lib/api.js` ~196/207" — the Guru helpers have moved:
`postSupportGuru` sits at api.js:211 and `postSupportGuruQuote` at
api.js:222 today (verified 2026-12-09). The claim itself stands: your
repo routes only conversation create + `/{id}/messages
(`src/index.js:1702-1706`); the support Guru routes remain unimplemented.

## 4. A0 correction that touches nothing on your side

The A0 recovery code cannot be the bare 64-hex token — the poll route is
addressed by conversation id (32-hex). The web-side resume code is
`id ++ token` (96 hex). Pure client concern; recorded here so our two
handoff docs cannot contradict each other.
