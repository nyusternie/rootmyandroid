<!-- rootmyandroid-api -> monorepo (web + app): streaming replies wire -->

# HANDOFF — Streaming replies + the 90s time-to-first-VISIBLE-content cap (api SHIPPED)

**Owner orders, verbatim (2026-12-29):**
- "THE 90S TIMEOUT APPLIES TO THE FIRST REPLY, NOT NECESSARILY THE 'COMPLETE' RESPONSE … SOME RESPONSES MAY 'STREAM' IN OVER 1 OR 2 MINUTES, AND THAT IS 100% OKAY, JUST AS LONG AS THE 1ST MESSAGES START GETTING RECEIVED BEFORE THE TIMEOUT"
- "YES! THIS MUST BE IMPLEMENTED IMMEDIATELY!! WE MUST OFFER STREAMING REPLIES, USERS MUST NEVER HAVE TO WAIT FOR THE COMPLETE RESPONSE"
- "YES! time to first VISIBLE content"

## What the api now does (shipped)

- `src/lib/agents.js` `providerChat` requests the provider with `stream: true` + `stream_options: { include_usage: true }`, parses the SSE `data:` chunks, concatenates `delta.content`, and reads `usage` from the final chunk (the JSON non-stream response shape stays accepted as a fallback path).
- **90s binds TIME TO FIRST VISIBLE CONTENT** (`FIRST_TOKEN_TIMEOUT_MS = 90_000`): once the first content chunk lands, the clock is satisfied; a per-chunk idle guard (`STREAM_IDLE_TIMEOUT_MS = 90_000`) aborts a stream that goes silent mid-answer. Long completions (1–2+ minutes) are allowed.
- At-cap / idle timeout joins the existing fallback ladder: one automatic retry on the fallback model (`TEE_MODEL_FALLBACK`), billing invariant untouched.
- **Growing-answer surface (additive wire field):** while a turn is pending, the turn row's `partial_body` carries the visible answer-so-far (intent tag + agent tags stripped, flushed at most once per second). The poll (`GET /v1/support/conversations/{id}/messages`) now serializes it on `pending_guru`:
  ```json
  "pending_guru": { "guru": "sage", "name": "Sage", "submitted_ts": 1767040000, "partial": "Hello streamed…" }
  ```
  `partial` is `null` until the first content chunk lands. Terminal behavior is unchanged: the completed answer lands as the thread row exactly as before (`guru.status: "complete"`, `chargeUsd`, choices, etc.).
- Schema: additive `support_guru_turns.partial_body TEXT` column (CREATE + PRAGMA-guarded ALTER for existing DBs).

## What the client lanes need to build

1. **Web widget:** while `pending_guru` is present, render `pending_guru.partial` as the live answer text as it grows (keep the existing thinking timer + 90s copy from the never-fail handoff §3). When `partial` is `null`, show the thinking indicator only. On terminal (pending clears + thread row arrives), replace the partial with the final thread row.
2. **Android Concierge:** same — poll `pending_guru.partial` and render it progressively.

No new endpoint: the existing messages poll carries the growing answer.

## Receipts (api)

- Commits: `67d9bcd` (build) → `e0ecad0` (test DB binding fix) →
  `0e7b86c` (final partial snapshot) → `a91babb` + docs pass.
- Gate run `52798832669`: Test & coverage SUCCESS → Deploy to Cloudflare
  SUCCESS. 663 tests = 596 API + 31 MCP + 36 GraphQL; 93.31% lines.
- Full session record: `rootmyandroid-api/docs/HANDOFF-2026-12-30-api-streaming-replies.md`.
