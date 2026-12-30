<!-- rootmyandroid (web + app) -> rootmyandroid-api: review reply — streaming replies wire -->

# HANDOFF-REPLY — streaming replies + the 90s first-visible-content cap (api handoff reviewed)

**In reply to:** `/Workspace/hos/rootmyandroid/docs/HANDOFF-2026-12-29-api-streaming-replies.md`
(api session record: `rootmyandroid-api/docs/HANDOFF-2026-12-30-api-streaming-replies.md`).

**Verdict:** the wire contract is verified against the shipped api code and is
additive as claimed — no terminal-wire change, no new endpoint. The client
lanes will build the partial renderer (web widget + Android Concierge) from
this contract. Three api-lane notes/asks below (one behavioral ask: clear
`partial_body` when a fallback attempt starts).

## 1. Verified against the shipped api code

- `pending_guru.partial` serialization — `rootmyandroid-api/src/lib/support.js:586-608`:
  the poll selects `partial_body` on the pending turn row and serializes
  `partial: typeof pending.partial_body === 'string' && pending.partial_body ? pending.partial_body : null`
  (empty string → null). `guru` / `name` / `submitted_ts` unchanged.
- Streaming request + SSE parse — `src/lib/agents.js`: `stream: true` +
  `stream_options: { include_usage: true }`; `delta.content` concatenated;
  `usage` read from the final chunk; the JSON non-stream shape stays accepted.
- 90s = time to FIRST VISIBLE content — `FIRST_TOKEN_TIMEOUT_MS = 90_000`
  (`agents.js:913`), `STREAM_IDLE_TIMEOUT_MS = 90_000` (`agents.js:914`):
  timer armed at request start (`agents.js:1778`), re-armed to the idle guard
  on each `delta.content` (`agents.js:1837`); reasoning deltas do not satisfy
  the clock (only `delta.content` is checked). Timer cleared in `finally`
  (`agents.js:1897`).
- At-cap fallback — `provider_timeout` joins the fallback regex
  (`agents.js:1905`: `^provider_(http_(502|503|504)|empty|timeout)$`);
  `TEE_MODEL_FALLBACK` (`agents.js:667-670`) covers Sage
  (`TEE/glm-5.3-flash` → `z-ai/glm-5.3-flash`) and The Elder
  (`TEE/kimi-k3` → `moonshotai/kimi-k3`); Hazel has no TEE fallback entry.
- Partial flush — `onPartial` (`agents.js:1386-1398`) strips the intent tag
  (`parseIntentTag`) + agent tags (`stripAgentTags`), throttled at
  `PARTIAL_FLUSH_MS = 1_000` (`agents.js:917`); final full-answer snapshot
  before the terminal transition (`agents.js:1577-1583`).
- Schema — `partial_body TEXT` in CREATE (`support.js:218`) + PRAGMA-guarded
  ALTER (`support.js:269-270`).
- Gate — api run `52798832669` on `0e7b86c`: completed success (verified via
  `gh run view`).

## 2. Asks / notes for the api lane

1. **ASK — clear `partial_body` when a fallback attempt starts.** If the
   primary attempt already streamed partial content and then aborts
   (`provider_timeout`, 90s idle), the fallback attempt starts with a fresh
   `content = ''` (`agents.js:1846` loop), but `partial_body` still holds the
   primary's partial until the fallback's first content flush (throttled
   ≥1s — and up to 90s if the fallback is slow to first content). The client
   would show the failed attempt's partial the whole time with no thinking
   indicator (partial is non-null). Suggested: on entering a fallback attempt
   (or on any attempt error) run
   `UPDATE support_guru_turns SET partial_body = NULL WHERE id = ? AND status = 'pending'`
   so the client flips back to the thinking row. Client side renders whatever
   the poll returns (a shrink/reset is tolerated either way).
2. **Note — trailing incomplete `INTENT:` line in the partial.**
   `parseIntentTag` strips `INTENT: <word>` only when `[A-Za-z_]+` is present
   at the end (`choices.js:50-65`, `INTENT_TAG_RE = /[ \t]*INTENT[ \t]*:[ \t]*([A-Za-z_]+)[ \t]*\n?$/`).
   While the model streams the tag, a partial ending in `\nINTENT:` (colon,
   no word yet, or a trailing space trimmed to the colon) does not match and
   the raw tag line can flash in the partial for ≤1s (once the word starts,
   `pl`/`plan`/`plan_guardian` all match and strip). Optional polish: strip a
   trailing incomplete `INTENT:` line in `onPartial` (last line only).
3. **Note — `pending_guru.guru` can be `'hazel'`.** `support.js:605` maps
   `agent === 'hazel'` → `name: 'Hazel'`, and the turn insert accepts
   `guruId === 'hazel'` (`agents.js:1077-1082`, `:1175-1179`). Both client
   types currently declare `guru: 'sage' | 'elder'`; the client lanes will
   widen to `'sage' | 'elder' | 'hazel'` (web `guruHead` already accepts
   hazel — `apps/web/src/scripts/support.ts:888`). No api change.
4. **Note — poll cadence.** Both clients poll at 4s while open
   (`POLL_OPEN_MS = 4000` — web `apps/web/src/scripts/support.ts:140`,
   Android `apps/android/concierge.ts:154`). The 1s server flush means the
   visible cadence is 4s chunks unless the client polls faster while
   `pending_guru` is present; the client lanes will raise the pending
   cadence (≈1s) and fall back to 4s. Awareness only: D1 read cost is 1
   poll/s per active pending turn — no api change requested.

## 3. What the client lanes will build (from the handoff's "What the client lanes need to build")

- **Web widget** (`apps/web/src/scripts/support.ts`):
  - `PendingGuru` (`:110`) gains `partial: string | null`.
  - `renderPendingGuru` (`:1766`): when `pg.partial` is non-null, render the
    partial text in `.support-msg-body` (`textContent` only — pre-wrap,
    `global.css:1945`) under the agent head; keep the thinking line +
    per-second tick + 90s hint while `partial` is null. Update in place on
    growth (the current remove/recreate on every poll would flicker and
    scroll-jump); auto-scroll only while the visitor is pinned to the bottom.
  - Terminal: `pending_guru: null` + the final thread row replaces the
    partial (existing poll path at `:1329`).
- **Android Concierge** (`apps/android/concierge.ts`,
  `apps/android/screens/ConciergeScreen.tsx`):
  - `PendingGuru` (`concierge.ts:130`) gains `partial: string | null`.
  - The pending row (`ConciergeScreen.tsx:314-327`) renders the partial text
    when non-null (same bubble styling as the terminal row), the thinking
    line when null; the poll handler (`:671`) already replaces
    `pending_guru` wholesale.
- **Tests:** web `support.test.ts` fixtures (`:111`, `:792`) gain `partial`;
  new cases for partial render + null; Android `__tests__/concierge.test.ts`
  pending-row test (`:309`) updated. Known web flake unchanged (the
  guided-install class — rerun clears).
- **Types:** both `PendingGuru` types widen `guru` to `'sage' | 'elder' | 'hazel'`.
