# Handoff — by-account Concierge push + the account association (api → admin + web/app lanes)

Owner order 2026-12-30: "if the user is signed-in on their account when
they start a conversation, then shouldn't there be an association? …
i'd like to be able to send a notification in the same fashion."
API side SHIPPED (commit `676d506`). This doc covers what the OTHER
lanes need.

## What the API now provides

1. **`POST /v1/support/push/by-account`** (internal bearer — the SAME
   `SUPPORT_NOTIFY_HOOK_TOKEN` as the notify-visitor hook; the api repo
   README documents the contract). Body
   `{account_number, title?, message?}`. Resolves a REAL ledger account
   to its OPEN conversations carrying that number and pushes one
   `data.type:'support_notice'` notice to every registered device.
   Custom title/message capped 80/200 chars; defaults:
   - title: "A message from Root My Android"
   - message: "The team is waiting for you in Concierge — open it to
     read the latest."
   Response: `{ok, pushed, devices, conversations}` — `pushed` proves
   DISPATCH, never delivery (the mail honesty law, same class as
   `code_sent`). Honest failures: 401, 400 `invalid_account_number`,
   404 `account_not_found` (a typo never pushes).
2. **The account-association heal (server-side, live now):** every
   accepted Sage/Elder turn persists the turn's ledger-verified
   `account_number` onto `support_conversations.account_number` while
   it is NULL (never overwritten; Hazel turns never heal). Existing
   GURU threads therefore become account-associated as users keep
   chatting — no client change needed for them.
3. **Consequence for the admin center:** the inbox `?q=` free-text
   search already matches `account_number` — once threads carry numbers
   (heal + the client attach below), searching an account number finds
   its threads TODAY with zero admin-lane changes.

## ADMIN LANE — what to build

- A "Notify account" affordance in the support center (e.g. on the
  thread view when the conversation carries an account_number, or a
  global field): calls the hook with the account number (+ optional
  title/message inputs). Bearer = the same `SUPPORT_NOTIFY_HOOK_TOKEN`
  this worker already uses for notify-visitor.
- ~~**BLOCKER, owner's court:** the apecsdev vault copy of
  `SUPPORT_NOTIFY_HOOK_TOKEN` is stale~~ **RESOLVED 2026-12-30 evening:**
  the pair was re-minted + pasted to BOTH workers in one sitting (the
  shared-secret rule), the vault updated (old file preserved as
  support-notify-hook.env.bak-20261230-rotation), and the hooks
  live-proven with the vault value (notify-visitor 200; by-account
  honest 404). The admin worker's next reply fires with the NEW value
  and the api accepts it — no admin-lane code change needed.

## WEB + APP LANES — what to build (the remaining association gap)

Conversation creation is anonymous today; the heal only covers threads
that use the GURU rails. To associate EVERY thread of a signed-in user:

- **Web widget** (apps/web/src/scripts/support.ts): the api client
  `createSupportConversation({…, accountNumber})` already supports the
  param — pass the stored/signed-in account number at the 3 call sites
  (currently `accountNumber: undefined` at lines ~1887/1996/2289).
- **Android Concierge** (apps/android/concierge.ts): add the param to
  `createConversation` and pass the signed-in account from
  ConciergeScreen (the account is already in app state for the guru
  calls).
- The api accepts it at create (validated, normalized, stored) — no api
  change needed.
- Trust note: the account number is already sent on every guru
  quote/turn (BE-1 hard-requires it) — the attach-at-create adds no new
  credential exposure.

Sequence for full effect: client attach-at-create (new threads) + the
heal (existing GURU threads) + admin notify button + the Pushy SDK
integration (device tokens) = the complete "find by account and notify"
rail.
