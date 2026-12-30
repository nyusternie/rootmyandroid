<!-- rootmyandroid (web + app) — streaming-replies client handoff (2026-12-30) -->

# HANDOFF — Streaming replies, the CLIENT halves (fresh-session handoff)

**Mission:** implement the client halves of the api's streaming-replies wire
(owner orders, verbatim, 2026-12-29: "YES! THIS MUST BE IMPLEMENTED
IMMEDIATELY!! WE MUST OFFER STREAMING REPLIES, USERS MUST NEVER HAVE TO WAIT
FOR THE COMPLETE RESPONSE" + "YES! time to first VISIBLE content"). The api
half is SHIPPED + DEPLOYED (gate run `52798832669` @ `0e7b86c`). **The web
widget half is SHIPPED + DEPLOYED (2026-12-30, master `bb46ab5`, Web CI
`52840510550` green first-try — §2.2 carries the full ship record).** The
Android Concierge half is NOT started (§3).

## 0. Read order (fresh session)

1. **THIS doc.**
2. The api's handoff:
   `/Workspace/hos/rootmyandroid/docs/HANDOFF-2026-12-29-api-streaming-replies.md`
   + their session record
   `rootmyandroid-api/docs/HANDOFF-2026-12-30-api-streaming-replies.md`.
3. Our review reply (wire verified against the shipped api code + the
   client build plan + 3 non-blocking api asks):
   `docs/HANDOFF-REPLY-2026-12-30-api-streaming-replies.md` (commit `e4ebfdb`).
4. Repo `AGENTS.md` (session-end synced through the 2026-12-30 waves — the
   /why gallery state, the GRID LAW gate, the standing queue).

## 1. The wire (additive; terminal behavior unchanged)

- Poll `GET /v1/support/conversations/{id}/messages` now carries, while a
  turn is pending:
  `pending_guru: { guru, name, submitted_ts, partial }` — `partial` = the
  visible answer-so-far (intent tag + agent tags stripped server-side,
  flushed at most 1 s), **null until the first content chunk**. On terminal,
  the thread row lands exactly as before and `pending_guru` goes null.
- `guru` can be **'hazel'** on the free lane (the api serializes her pending
  turns identically — `support.js:605`).
- The api's 90s deadline binds TIME TO FIRST VISIBLE CONTENT; after content
  streams, the completion may run as long as it needs (90s idle guard).
- No new endpoint; both clients already poll this route.

## 2. Current state of the web half (WIP branch `streaming-client-wip` @ `89ad67e` — the WIP commit `90ec415` + master merged through `5b5e46a`)

- **`/tmp/rma-master` is checked out on `streaming-client-wip`** — the code
  greets you in the working tree. `node_modules` IS installed there now
  (`pnpm install --frozen-lockfile --prefer-offline`, 22.5 s from the shared
  store) — vitest + astro check run locally.
- Two files changed vs master (`git diff master...streaming-client-wip`):
  - `apps/web/src/scripts/support.ts` (+95/-6)
  - `apps/web/src/scripts/support.test.ts` (+75, purely additive)
- The full commit message on `90ec415` documents every design decision —
  read it (`git log -1 streaming-client-wip`).

### 2.1 What the code does (all verified by the new test)

- `PendingGuru` widens `guru` to `'sage' | 'elder' | 'hazel'`, `name` gains
  `'Hazel'`, and adds `partial?: string | null` (optional — an older deployed
  api may omit the key).
- `POLL_PENDING_MS = 1000`: `nextPollDelay()` → panel open + turn pending =
  1 s poll (the api flushes partials at 1 s; 4 s would render the stream in
  4 s chunks). Panel open, no turn = 4 s. Closed = 30 s (unchanged).
- `renderPendingGuru` rework — **in-place growth**:
  - `partial === null` → the thinking-only row exactly as before (§3.1
    per-second tick off `submitted_ts` + the 90 s "large logs" hint). NO new
    user-facing copy anywhere.
  - `partial` non-null → the growing answer renders in the agent's own
    `.support-msg-body` bubble (colored by the existing
    `.support-msg-sage/elder/hazel .support-msg-body` rules — zero new CSS)
    ABOVE the kept timer line; growth updates the **same body node**
    (remove/recreate per poll would flicker mid-stream and scroll-jack).
  - Auto-scroll only while the visitor is pinned to the bottom (< 80 px);
    a full re-render (open/resume/switch) still scrolls unconditionally.
  - Module refs `pendingBodyEl` / `pendingThinkingEl` / `pendingPartialLast`;
    rebuild only when the guru changes or the row is gone.
- **THE FLICKER FIX (root cause found live — do not "simplify" away):** the
  scheduled poll chain passed `poll(lastMessageId || undefined)` —
  `undefined` is the FULL re-render trigger, so while a thread has no
  rendered messages yet (`lastMessageId === 0`) **every scheduled poll tore
  the pending row down + rebuilt it** — a per-second flicker under the 1 s
  streaming cadence. The chain now passes `|| 0` (identical wire: no
  `?after=` suffix; incremental render — the pending row + its ticker
  survive). Plus the pending row is re-pinned LAST in `poll()` when new
  messages render below it (otherwise the terminal answer renders under the
  row it replaces for one frame).
- New test: **"STREAMING (api 2026-12-29): pending_guru.partial renders as
  the live answer — thinking-only while null, in-place growth, terminal row
  replaces it"** — call-count mock on the messages-GET URL (polls 1-2 →
  partial null, 3 → 'Hello streamed…', 4 → full text, 5+ → terminal);
  asserts thinking-only → body appears with the timer line kept → the SAME
  node grows in place → terminal row replaces it (old node disconnected);
  ends through the **startNewChat kill** (the timer-outlives-DOM law). Uses
  explicit `vi.waitFor` timeouts (5000); runs ~8 s on the real 1 s poll
  phases. **GREEN** (single-test run).

### 2.2 What is NOT done (the fresh session's queue, in order)

> **SHIPPED 2026-12-30 — the whole §2.2 queue is DONE.** Master commit
> `bb46ab5` (Web CI `52840510550` green first-try on the calm box +
> deployed). Queue outcomes: (1) the full-file run went red on the
> STREAMING test itself — NOT the known trio — diagnosed from the log:
> the code was correct, the call-count mock coalesced lifecycle phases
> inside one waitFor DOM sample under full-suite contention; the mock is
> now STAGE-GATED (payload freezes per phase until observed) + the
> strict toBe asserts restored — the remaining reds were EXACTLY the
> documented known-flake set (the guided-install trio + the clickable-
> choices one-shot). (2) astro check `- 0 errors`; (3) both tools gates
> OK; (4) rebased through the concurrent why-gallery master pushes
> (`44c3238` → `b0b5371` → `3e1dce7` — zero overlap, clean); (5) the
> webhost storm was waited out (~50 min: the generations CI + a
> concurrent session's vitest on the VM; 15-min load 0.86 at the push);
> (6) shipped + watched; (7) live-verified: the deployed
> support.DlPpMVW2.js carries the new-only markers (lastElementChild,
> partial); (8) this registration + AGENTS.md. The Android half (§3)
> remains owed.

1. **Full-file test run** — `cd /tmp/rma-master/apps/web && npx vitest run
   src/scripts/support.test.ts` (was ABORTED mid-run by the owner when the
   handoff was requested; only the single STREAMING test is proven green).
   Known flakes in this file (rerun clears; NEVER a regression —
   AGENTS "the web support.test.ts dead-air flake"): the guided-install
   trio ("the revealed Help chip re-seeds", "window.rmaOpenHazelInstall
   seeds with the panel detail", "the APK chip tap seeds the guided
   conversation") + "clickable choices … one-shot". If a red is NOT in that
   list, diagnose from the log before touching anything.
2. `astro check` — REQUIRED (`.ts` changed). Chain the cwd INSIDE one
   command (the cwd law): `cd /tmp/rma-master/apps/web && pnpm check` —
   grep the `- 0 errors` SUMMARY line, never per-line output (ANSI colors
   false-pass).
3. `node tools/check-web-styling.mjs` + `node tools/check-pinned-versions.mjs`
   from the repo root (should pass — no markup/CSS/deps touched).
4. **Rebase** `streaming-client-wip` onto master (the kernels lane pushes to
   master concurrently — fetch first, expect moved master).
5. Check `ssh apecsdev uptime` (webhost VM; 15-min load > ~2 = WAIT).
6. Commit to master (the WIP commit message on `90ec415` is the draft —
   trim the WIP header, keep the design record) + push. Watch web CI; a
   support.test.ts flake red → `gh run rerun --failed` (documented interim).
   NO bare `vi.waitFor` anywhere in the new code (the 2026-12-26 sweep law).
7. Live verify: the deployed bundle carries the new code (grep the built
   JS on rootmyandroid.com for `POLL_PENDING_MS`/partial strings) + one real
   Sage turn if the owner wants to spend ~$0.005 (the api streams live now).
8. Docs: register the ship in `AGENTS.md` (the standing queue + a wave
   bullet) and here (§2 → shipped).

## 3. The Android half (NOT started — review-branch flow, CI DISCIPLINE)

- Touchpoints (all in the main checkout, mirrored in /tmp/rma-master):
  - `apps/android/concierge.ts:130` `PendingGuru` — add
    `partial?: string | null`; widen `guru`/`name` for hazel if her pending
    turns can reach Concierge (they can — same wire).
  - `apps/android/concierge.ts:154` `POLL_OPEN_MS = 4000` — add
    `POLL_PENDING_MS = 1000`; the poll scheduler
    (`ConciergeScreen.tsx:717-732` region) tightens to 1 s while
    `pendingGuru` is non-null (POLL ONLY WHILE OPEN — owner ruling; the 1 s
    cadence only applies while the tab is open, never a closed heartbeat).
  - `apps/android/screens/ConciergeScreen.tsx:314-327` the pending row —
    render `row.pg.partial` in the agent's bubble (same styling as the
    terminal row's body Text) when non-null; the thinking line when null.
    Keep the elapsed tick visible in both states (the web keeps the §3.1
    timer line under the streaming body — mirror that).
  - `ConciergeScreen.tsx:671` `setPendingGuru(data?.pending_guru ?? null)`
    — already replaces wholesale; growth is just a re-render (RN reconciles
    the Text — no flicker work needed on Android).
  - Tests: `apps/android/__tests__/concierge.test.ts:309` (the pending-row
    ordering test) + add partial cases.
- **The lane law:** android app changes ride the CI DISCIPLINE loop — commit
  → push the REVIEW BRANCH → `gh workflow run android.yml --ref <branch>
  -f build_only=true` (assembles ONLY, ~5 min; the apksigner cert gate
  ALWAYS runs) → `adb install` on the attached device → **OWNER review**.
  Master pushes are RELEASE EVENTS ONLY — the android half reaches master
  at the owner's word (with the release-cut sign-off law if it rides a
  release). Do NOT push android code to master directly.
- The APK transfer path: `adb push <apk> /data/local/tmp/` then
  `pm install -r /data/local/tmp/<apk>`.

## 4. The api-lane asks (non-blocking, filed in the reply doc)

1. **ASK:** clear `partial_body` when a fallback attempt starts (a primary
   that streamed partial content then timed out leaves the stale partial
   visible for up to 90 s while the fallback spins). Client tolerates
   either way.
2. Note: a trailing incomplete `INTENT:` line can flash in the partial for
   ≤1 s (optional `onPartial` polish).
3. Note: `pending_guru.guru` can be `'hazel'` (client types now widened).
4. Note: the 1 s pending poll cadence = ~1 D1 read/s per active streaming
   visitor (awareness only).
- The api team's reply lane: watch for a `HANDOFF-REPLY` from their side in
  `/Workspace/hos/rootmyandroid/docs/` (their repo is READ-ONLY to us —
  rule 9).

## 5. Environment + standing facts (fresh-session orientation — synced
2026-12-30 session end, AFTER the web-half ship)

- Working checkouts at session end: **`/Workspace/hos/rootmyandroid` = main
  checkout on the kernels/why lane's branch — do NOT touch**; **`/tmp/rma-master`
  = ON `streaming-client-wip` @ `29d7f29`** (the why-gallery team's session-end
  merges — the branch now = master + the WIP commits; the WEB half is SHIPPED,
  so this branch is archive/reference only); **`/tmp/rma-web` = ON
  `docs-2026-12-30-session-sync` @ `8a1274e` = master** (this session's web
  + docs worktree); **`/tmp/rma-mobile` = ON `pushy-concierge` @ `f2c96b5`**
  (the Pushy mobile lane — see
  docs/HANDOFF-2026-12-30-pushy-concierge-mobile.md); media repo
  `/Workspace/hos/rootmyandroid-media`.
- Never build on the host; web CI runs the build on the webhost VM. Bash
  tool timeouts ≤ 180 s; longer work runs detached + polled.
- `ssh apecsdev uptime` before any non-docs master push (15-min load > ~2 =
  WAIT — the 2026-12-30 storm window was waited out ~50 min: the generations
  CI + a concurrent session's vitest on the VM raced; web.yml's master
  concurrency group CANCELS in progress — never push master while another
  team's run is in flight).
- Docs-only master pushes are CI-silent (web.yml paths-ignore — confirmed
  silent twice this session: `8a1274e` + the why-gallery docs pushes).
- Standing context: the `/why` Gallery of Solutions card art is COMPLETE
  15/15 (samples 12–15 shipped 2026-12-30; master through `8a1274e`); the
  F-Droid v26.12.29 bot append watch continues
  (`node apps/android/tools/check-fdroid-public.mjs`).
- The ANDROID half (§3) remains the owed work: review-branch + build_only
  flow, owner device review; it merges with/after the Pushy mobile branch
  (§3's touchpoints do not overlap the Pushy files — concierge.ts:130/154 +
  ConciergeScreen.tsx:314-327/671 vs the Pushy lane's registration effects).
