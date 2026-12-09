# HANDOFF — 2026-12-09 — Admin Support Email Center (Chat | Email) + visitor reply visibility

**From:** the `rootmyandroid` (public repo) agent session, 2026-12-09 UTC.
**To:** the `rootmyandroid-admin` team (admin.rootmyandroid.com). Owner
ruling this session: **your team owns this work end-to-end.**
**Lane notes:** Feature A endpoints belong to `rootmyandroid-api`;
visitor-facing UX belongs to `apps/web` — the owner returns for a fresh
FRONTEND session with this repo's agent next, so **do not touch
`apps/web`**. Rule 9 compliance: this document is this agent's only
write; nothing was written to any sibling repo. Every citation below was
verified read-only during this session.

## 0. The mission, as ruled by the owner (2026-12-09)

Owner's original order (verbatim): *"in the next session, we need to
start managing our Support Chat emails in Admin."* Session rulings:

1. **P1, design-first — NOT wire-up this session:** visitors who leave
   messages must be able to come back and see the team's responses
   (§2). The owner wants this treated first in sequencing.
2. **Two tabs in the Support Center: `Chat` | `Email`** (§3).
3. **The Email tab is a simple but complete email client:** read, move
   to (pre-defined) folders, delete — owner added *"or maybe just
   archive"* and asked for thoughts (§3).
4. **RULED YES: IMAP→D1 sync poller on blackhost** (§5).
5. **RULED YES: new `support_emails` table in the existing
   `rootmyandroid-support` D1** (§4).
6. **RULED YES: label the `[RMA Support]` mirror emails** (§4.3) —
   label only, no auto-archive.
7. Mailbox credentials mirrored to apecsdev — DONE this session (§6).

## 1. What exists today (sourced map)

**The chat pipeline is complete and live.** Visitor widget →
`POST /v1/support/conversations` + `GET|POST …/messages`
(`rootmyandroid-api/src/index.js:1702-1712`, token model in
`rootmyandroid-api/src/lib/support.js`) → dedicated D1
`rootmyandroid-support` (binding `SUPPORT_DB`,
`rootmyandroid-api/wrangler.jsonc:56`) → **your worker already reads AND
manages it**: inbox list with `awaiting_team`, thread view, team reply,
close/reopen (`rootmyandroid-admin/src/lib/support.js`; routes
`rootmyandroid-admin/src/index.js:455-469`; UI `public/app.js:22-32`).
Your `HANDOFF-2026-11-03-support-v2-api-admin.md` describes the v2
widget (always `realtime` from the widget, 30 s heartbeat, email nudges
arriving as thread messages `My email for a reply: <addr>`).

**The notification flow** (`rootmyandroid-api/src/lib/support-notify.js`):
every new conversation and every visitor follow-up emails the team via
Resend — subject `[RMA Support] New … conversation` / `[RMA Support]
Visitor message (…)`, body carries `Conversation: <id>` — to
`SUPPORT_NOTIFY_TO` (includes `hello@rootmyandroid.com`,
`wrangler.jsonc:85`) from `SUPPORT_NOTIFY_FROM`
`Root My Android Support <support@mail.rootmyandroid.com>`
(`wrangler.jsonc:91`). Team replies never notify.

**The mailbox** (facts from the credential-file header on blackhost,
verified 2026-11-01, and a read-only IMAP probe run 2026-12-09):
- `hello@rootmyandroid.com` is a real **Namecheap Private Email**
  mailbox: IMAP `mail.privateemail.com:993`, SMTP `:465`. MX cutover
  2026-11-01; **Cloudflare Email Routing is deliberately disabled**
  (owner, 2026-11-01) — Email Workers are therefore NOT an option; do
  not re-route MX.
- Probe (BODY.PEEK — no `\Seen` flags disturbed): folders `Drafts,
  Archive, Trash, Spam, Sent, INBOX`; **INBOX 111 messages, 62 unseen;
  every other folder 0**. Split: **30 `[RMA Support]` mirrors** of
  conversations already visible in your console, **81 provider/ops
  mails** (Namecheap, Cloudflare, NOWPayments, X, Whop, TikTok,
  Resend), **0 direct user support emails**.
- The mailbox is thus mostly a mirror of the chat console + ops noise
  today — the client is still built complete per the owner's ruling;
  the mirror label (§4.3) keeps that noise filterable.
- Workers cannot speak IMAP (no raw TCP in the Workers runtime) — hence
  the poller (§5).

## 2. Feature A (P1) — visitor reply visibility (design-first)

**Current mechanics (sourced):** `POST /v1/support/conversations`
returns the 64-hex bearer token **exactly once** — *"Losing it means
the conversation can never be reopened by the visitor"*
(`rootmyandroid-api/src/lib/support.js`, createConversation return
comment); only its SHA-256 is stored. The widget keeps it in
localStorage and resumes (4 s poll while open, 30 s closed heartbeat,
unread badge — your v2 handoff). `'message'`-mode email is stored
**unverified** (`email_verified` column reserved at 0 — *"no
mail-sending capability exists in this stack today"*, support.js
header). **No email is ever sent to a visitor today.**

**The gap:** resume works only while localStorage survives. Cleared
storage, new device, different browser → the visitor can never see the
team's reply. Conversations with no email have no out-of-band channel
at all.

**Proposal (phased; A0 needs no backend change):**
- **A0 — apps/web lane (owner's frontend session, next):** explicit
  resume UX: "save your code" + re-enter-token recovery; keep the
  existing email nudge (widget v2 asks after 60 s without an admin
  reply).
- **A1 — rootmyandroid-api lane:** verify-email step when the visitor
  supplies an email (Resend send from the already-verified sender
  `support@mail.rootmyandroid.com`; sets `email_verified=1`; no schema
  migration needed — the column exists).
- **A2 — rootmyandroid-api lane:** on team reply (your
  `postAdminReply` already stores `sender='admin'` rows), fire a
  visitor notification: text-only, **no thread content**, carrying a
  **magic resume link**. The link holds a NEW scoped token — never the
  raw `x-support-token` — hashed at rest like `token_hash`, uniform 404
  responses (anti-enumeration), per-conversation send cap (suggest
  ≤1/hour), closing the conversation stops notifications.
- **A3 — apps/web lane:** the magic link opens the thread.
- **GURU:** transactional mail is not inference — never billed, never
  quoted (GURU contract, this repo's AGENTS.md).
- **Admin lane: nothing required.** Later nice-to-have: a "visitor
  notified" indicator in the thread pane.

Out of scope here: the AI support endpoints the widget calls
(`POST /v1/support/conversations/{id}/guru`, `…/guru/quote` —
`apps/web/src/lib/api.js:196,207`) are still unimplemented in
`rootmyandroid-api` (grep of its `src/index.js`, this session) — a
separate lane. Future, not v1: inbound email auto-creating conversation
threads; reply-from-Admin via SMTP (once that exists, email senders see
responses in their own inbox natively — Feature A becomes inherent for
the email lane).

## 3. Feature B — the Email tab (this session's build)

Two tabs in the Support Center (`public/app.js` `supportView`): **Chat**
(existing inbox/thread/reply/close — unchanged) | **Email** (new).

Scope as ruled: **read, move to a pre-defined folder, delete-or-archive.**
Thoughts the owner asked for (recommendations, not rulings):

- **"Delete (or maybe just archive)": implement both, both as MOVE.**
  Archive = `MOVE` to `Archive`; delete = `MOVE` to `Trash`. **No
  expunge in v1** — Trash is recoverable, matches standard client
  semantics, and irreversible expunge through an async relay deserves
  its own owner ruling later.
- **Pre-defined folders = the server's existing set** (measured):
  `INBOX, Archive, Spam, Trash, Sent` (`Drafts` exists, empty). No
  folder creation in v1.
- **Read state = the IMAP `\Seen` flag**, synced by the poller. The
  mailbox stays the single source of truth; Admin and any real mail
  client agree.
- **UI reads D1 only** (no IMAP in the request path); every mutating
  action goes to the `support_email_actions` queue drained by the
  poller (§5). Show a pending state until acked; the reconcile pass
  keeps D1 truthful even if the mailbox is touched from another client
  concurrently.
- **v1 body policy:** text/plain part first, HTML stripped/sanitized,
  capped (suggest 256 KiB, truncation marker); attachments by NAME
  only, no blobs. State the limitation in the UI.
- **Mirror label + filter chip** (§4.3) so chat-notification duplicates
  don't drown real mail. Label only — auto-archive was NOT ruled.

## 4. Data model (PROPOSAL — you own the final shape)

The admin worker becomes the **only writer** of these two tables (the
poller talks only to your worker; `rootmyandroid-api` never touches
them). That is consistent with your stated principle *"schema ownership
is the writer's"* (`rootmyandroid-admin/src/lib/support.js` header) —
you self-ensure YOUR tables, and the DDL mirror discipline continues
exactly like `test/support.test.js` does for the conversation tables
(`rootmyandroid-api/src/lib/support.js:29-31`).

```sql
CREATE TABLE IF NOT EXISTS support_emails (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  folder TEXT NOT NULL,            -- 'INBOX'|'Archive'|'Spam'|'Trash'|'Sent'
  uid INTEGER NOT NULL,            -- IMAP UID within folder (changes on move)
  message_id TEXT,                 -- RFC Message-ID — identity across moves
  from_addr TEXT NOT NULL,
  from_name TEXT,
  subject TEXT,
  body_text TEXT,                  -- sanitized text, capped (see §3)
  ts INTEGER NOT NULL,             -- unix seconds of the Date header
  seen INTEGER NOT NULL DEFAULT 0, -- mirror of IMAP \Seen
  labels TEXT,                     -- csv; 'rma-support-mirror' per §4.3
  synced_ts INTEGER NOT NULL,
  UNIQUE(folder, uid)
);
CREATE INDEX IF NOT EXISTS idx_support_emails_folder_ts
  ON support_emails(folder, ts);

CREATE TABLE IF NOT EXISTS support_email_actions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  email_id INTEGER NOT NULL,        -- support_emails.id
  action TEXT NOT NULL,             -- 'read'|'unread'|'move'|'archive'|'trash'
  target_folder TEXT,               -- for move/archive/trash
  requested_ts INTEGER NOT NULL,    -- set by the admin UI
  acked_ts INTEGER,                 -- NULL = pending; set by the poller
  error TEXT                        -- NULL on success
);
```

### 4.3 Mirror-label rule (exact strings)

`labels` gains `rma-support-mirror` when the subject starts with
`[RMA Support]` AND the sender is
`Root My Android Support <support@mail.rootmyandroid.com>`
(`rootmyandroid-api/wrangler.jsonc:91`; subjects from
`support-notify.js`). UI: badge + filter chip. The notification body's
`Conversation: <id>` line makes a "view in chat" cross-link possible
later — optional, not v1.

## 5. Sync endpoints + poller (blackhost — RULED YES)

**Auth:** new Worker secret `EMAIL_SYNC_TOKEN`, digest-compared bearer
— the exact precedent is `SNAPSHOT_TOKEN`
(`rootmyandroid-admin/src/index.js:251-264`). The machine endpoints
below are bearer-gated; the UI endpoints stay SIWE-session-gated
(existing `requireSession`).

**Endpoints (PROPOSAL):**
- `POST /api/support/email-sync` (bearer) — upsert one message
  `{folder, uid, message_id, from_addr, from_name, subject, body_text,
  ts, seen, labels}`; idempotent on `UNIQUE(folder, uid)`.
- `POST /api/support/email-sync/reconcile` (bearer) —
  `{folder, uids:[…]}`: delete that folder's rows absent from the list
  (mailbox = source of truth; catches moves/expunges from any client).
- `GET /api/support/email-actions?limit=50` (bearer) — pending queue,
  joined with `folder`+`uid` for the poller.
- `POST /api/support/email-actions/ack` (bearer) —
  `{acks:[{id, ok, error}]}`.
- `GET /api/support/emails?folder=&filter=unread|all&label=` (SIWE) — list.
- `GET /api/support/emails/{id}` (SIWE) — full body.
- `POST /api/support/emails/{id}/action` (SIWE) —
  `{action, target_folder?}`: optimistic D1 update + queue row.

**Poller (owner-ruled host: blackhost; cron ~1 min):**
- Source the IMAP credentials at
  `/root/.pi/agent/secrets/rootmyandroid-email.env` (§6 for the
  two-copy record); `EMAIL_SYNC_TOKEN` gets the same two-store
  treatment (suggest `rootmyandroid-email-sync.env` on both hosts) and
  is set on your Worker via `wrangler secret put`. **No secret value
  ever enters any repo** — both repos are public.
- Loop: per watched folder — `SELECT`, capture `UIDVALIDITY` (a change
  ⇒ full resync of that folder), `UID SEARCH ALL` → reconcile POST;
  fetch bodies for UIDs above the stored watermark (`BODY.PEEK` —
  never set `\Seen` as a side effect) → sync POST. Then drain actions:
  read/unread → `STORE ±FLAGS \Seen`; move/archive/trash → move; ack;
  logout.
- **Rule 3 (no guessing) flag:** VERIFY the server's `UID MOVE`
  (RFC 6851) support on `mail.privateemail.com` before relying on it;
  fallback is `COPY` + `\Deleted` + `EXPUNGE`. Writes were NOT tested
  this session — the probe was read-only.
- Poller code lives in your repo (it exists to feed your worker —
  `rootmyandroid-admin/scripts/…` fits). Blackhost deployment is host
  ops — coordinate with the owner (that box also hosts this repo's CI
  runner). Node and python3 are both present on blackhost (python3 ran
  today's probe); your call.
- Take a fresh IMAP backup before the first write pass; the last
  snapshot is
  `blackhost:/root/backups/rootmyandroid-email-20261103-150732.tar.gz`
  (Nov 3).

## 6. Credentials record (DONE this session, 2026-12-09)

Rule 11 (this repo's AGENTS.md) — every secret on BOTH hosts:

- `blackhost:/root/.pi/agent/secrets/rootmyandroid-email.env` (600, dir 700)
- `apecsdev:~/.config/rootmyandroid/email.env` (600, dir 700)
- byte-identical: sha256 `fa0aadf0416ddcb442f73d8f475f3f8076212877d407baa6a32d2f91fad88387` on both hosts.

Flagged, not yet mirrored (single-copy on blackhost, awaiting owner
go-ahead): `/root/.pi/agent/secrets/` also holds
`rootmyandroid-resend.env`, `rootmyandroid-resend-sendonly.env`,
`rootmyandroid-nanogpt.env`, `rootmyandroid-nanogpt-cookies.txt`,
`rootmyandroid-social-x.env`, `rootmyandroid-x402-wallet.env`,
`rootmyandroid-admin-snapshot.env`, `rootmyandroid-analytics.env`
(plus non-project files: `agenticdroid*`).

## 7. Verification recipes

Read-only IMAP probe (run ON the credential host; touches no flags):

```bash
set -a; . /root/.pi/agent/secrets/rootmyandroid-email.env; set +a
python3 - <<'PY'
import imaplib, os
m = imaplib.IMAP4_SSL(os.environ["IMAP_HOST"], int(os.environ["IMAP_PORT"]))
m.login(os.environ["EMAIL_USERNAME"], os.environ["EMAIL_PASSWORD"])
m.select("INBOX", readonly=True)
typ, d = m.search(None, "ALL")
print("INBOX:", len(d[0].split()))
m.logout()
PY
```

Post-landing smoke: open a fixture conversation in the Chat tab → the
next poller pass shows the `[RMA Support]` mirror in the Email tab
labeled → mark read → verify `\Seen` server-side → archive → row leaves
INBOX and appears in `Archive` after the next reconcile.

## 8. Constraints that bind the implementation

- **Public-repo hygiene (rule 3a):** no credential values, no account
  numbers, no customer PII in code, tests, or fixtures — synthetic
  data only. `hello@rootmyandroid.com` and host paths are fine to
  publish; secret VALUES never.
- UI endpoints SIWE-gated; machine endpoints bearer-gated; cap sync
  body sizes; the dedicated `rootmyandroid-support` D1 is the right
  containment for public-surface load (design note,
  `rootmyandroid-api/src/lib/support.js` header).
- Do not touch `apps/web` (owner's frontend session is next) and do
  not re-route MX / re-enable Cloudflare Email Routing (owner-disabled
  2026-11-01).
- Your repo's AGENTS.md governs your builds and deploys.

**Open items for the owner (ask when convenient):** expunge-delete in a
later version (v1 is Trash-move only); reply-from-Admin via SMTP (not
ruled into v1); visitor-notification content (magic link vs plain
nudge) when Feature A is ruled into build.
