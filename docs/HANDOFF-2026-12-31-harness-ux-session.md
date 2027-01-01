<!-- docs/HANDOFF-2026-12-31-harness-ux-session.md -->


> **2027-01-01 follow-up:** the `/harness` megamenu row landed — the Resources column gains the Harness link (`footerIcons.harness` + `footerHarness` ×7), commit `4790ac7`, live-verified 2× `href="/harness"` on `/` and `/de/`. The page stays English-only (LOCALIZED_ROUTES + ×7 still open).
# HANDOFF — /harness UX review + chat wave (2026-12-31)

**To:** next session (web + rootzd lanes)
**From:** web/rootzd lane
**Date:** 2026-12-31
**Status:** all deployed and live; two open items at the bottom.

---

## 1. What the owner asked and what shipped

The owner review of the AI-harness setup ("many users have been complaining
that it's too complicated") produced P1–P6 + B + C + chat UX. Every item is
on master and deployed.

### /harness page (apps/web/src/pages/harness.astro + scripts/harness.ts)

- **P1 — one state machine** (`#setup-action`, `SetupState` /
  `setSetupAction`): no account → `Get your 16-digit account` → `/account`;
  account, no device → `Set up the phone` → `#setup-guide`; device, no
  snapshot → `Retry sync`; synced → `Refresh snapshot`; 402 → `See Rootz
  plans`. `sync-btn` demoted to secondary.
- **P2 — phone setup lives on the page** (`#setup-guide`): the four
  `/terminal` pairing steps + Rootz STEP #3 + the llama-server start
  command (`taskset ff ./llama-server -m <model.gguf> -t 8 -c 4096 --host
  127.0.0.1 --port 8399`, binary/model in `/data/local/tmp/llama/`).
  Owner ruling: `/rootzd` is an INFORMATIONAL SITE ONLY — the command
  belongs on /harness.
- **P3 — operator vocabulary behind `Operator Details`**: routes/schema,
  quant/params/context/resident/endpoint, runtime/backend/collected/last
  sync/daemon; default agent card = Model / Size / Last seen; status
  strings plain (`Snapshot synced.`, `Synced · updated …`).
- **P4 — empty default**: boot = `NOT SYNCED` + "No agents reported yet";
  the sample renders only from `Load sample snapshot`.
- **P5 — one plain error line**: raw stderr behind a Details disclosure in
  the chat bubble and in `#relay-test-detail`.
- **P6 — status truth (owner ruling: LIVE)**: `/rootz` AI badge → LIVE;
  `aiP1` + the two harness FAQ lines in `i18n/*/rootz.ts` ×7 and
  `rootzProLi2` + FAQ line in `i18n/*/home.ts` ×7 now say included/live.
- **B — honest ceremony copy**: `harness-relay.ts` maps 4408 →
  `approval_timeout` and 4401 → `challenge_failed`; `relayErrorMessage`
  says "No one approved this browser on the phone within 60 s — approve
  the prompt on the phone (Rootz app), or on a rooted device run rootzd
  clients approve <id> in a root shell, then retry." / "The browser's
  connect challenge was rejected — retry the relay check."; the setup
  block gains the **Approve this browser on the phone** step.
- **C — daemon version gate**: the heartbeat snapshot carries `daemon
  {name, version}` (rootzd: `CARGO_PKG_VERSION`; Rootz app: `versionName`);
  `lib/harness.ts` parses the optional field; Operator Details shows
  `Daemon`; a synced `rootzd < 26.12.22` gates the relay/chat with
  "rootzd v<X> is older than v26.12.22 and cannot approve browsers —
  update rootzd (rootzd-preview), then retry."
- **Chat feedback**: a `.support-thinking` bubble (`Rootz Agent is
  thinking… Ns`) + per-second elapsed ticker on the status line (the
  NEVER-FAIL TIMER pattern) + live `Phone: <stderr line>` progress from
  the daemon (`llama-server: starting on demand (cold model load — up to
  180 s)`); all cleared on finish / clear / device change.
- **Persistent chat**: `localStorage['rma.harness.chat.<device_id>']`,
  last 40 messages, saved on every user/assistant message, restored on
  load and on device switch; **Clear Chat** removes it; the page copy now
  says "the conversation is saved in this browser only (localStorage) so
  it survives a refresh — it is never stored on our servers."
- **Copy Chat** button: copies the role-prefixed transcript (`You: …` /
  `Rootz Agent: …` blocks) via `navigator.clipboard.writeText` with the
  house `.toast` feedback.
- **TITLE CASE** (owner order 2026-12-31): "Rootz Daemon" notices and the
  /harness headings (Sync With a Device, First Time? Set Up the Phone
  (Once), Agent Registry, Relay Check, Operator Details, The 8 GB Reality:
  4-Bit, One Big Model at a Time, Resident Budget, If the Relay Says
  “Wireless ADB Not Ready”).

### rootzd (apps/rootzd) — v26.12.31 → v27.1.4, all rolled to the Pixel 5

- **v26.12.31 / 13** — `clients.rs` post_notice + `approvals.rs` notice
  spawn `cmd notification post` with `.uid(2000).gid(2000)`: root's post
  is DROPPED (measured on the Pixel 5: shell post → dumpsys count 1, root
  post → count 0), so the device holder saw no prompt.
- **v27.1.1 / 14** — heartbeat snapshot carries `daemon {name: "rootzd",
  version: env!("CARGO_PKG_VERSION")}`; the Rootz app's HarnessHeartbeat
  carries `daemon {name: "rootz-app", version: versionName}`.
- **v27.1.2 / 15** — notices title-cased: `Rootz Daemon`.
- **v27.1.3 / 16** — idle notice `Rootz Daemon is waiting...`.
- **v27.1.4 / 17** — idle notice `Rootz Daemon is idle...` (owner order).
- Pending text stays `Rootz Daemon: N client(s) asking to sync:` /
  `Rootz Daemon: N gated command(s) awaiting YOUR approval:`.

### Relay DO eviction (found live while testing the chat)

The /harness chat returned "no response" on the Pixel 5 while llama-server
HAD generated the reply. Root cause: the relay Durable Object evicted
during the ~40–70 s model wait; `keyClients` is an in-memory Set
(rootmyandroid-relay/src/tunnel.js:63) and `restoreHibernatedState()`
rebuilds only the daemon — the daemon's stdout/exit frames were dropped.
Web guard shipped: `harness-relay.ts` sends a sealed inner
`{"type":"keepalive"}` every 5 s while a command runs (both daemons ignore
unknown inner types). Verified with a key-mode E2E probe: with the
keepalive the same chat returns `exit (code 0)` + the reply. Relay-team
handoff: `docs/HANDOFF-2026-12-31-relay-keyclients-hibernation.md`.

## 2. The Pixel 5 live test record

- rootzd v27.1.4/17 running; relay `/connect?device=aa95e62b…f4ce` → 101.
- Ceremony: browser client `710e4c25…` (Web terminal) approved → known
  client → silent reconnects; `rootzd clients list` shows known clients.
- Relay check: `Relay ready — Pixel 5 · root · v27.1.2. uid=0(root)
  gid=0(root) groups=0(root) context=u:r:ksu:s0`.
- Chat: `how much ram do we have available` → llama-server started on
  demand → reply received (`llama-server-rootzd.log` task 0, 91 tokens).
- Notification verified via dumpsys: pending → `Rootz Daemon: 1 client(s)
  asking to sync:`, after approve → `Rootz Daemon is idle...`.

## 3. Conversation review — the model invents evidence (open, GO'd)

The on-device model (Qwen3-4B-Instruct-2507 Q4_K_M) answered a system
optimization chat with *"Evidence: Your device shows high background
activity from social media apps"* and named Instagram/TikTok — NO evidence
is sent to it: the chat command carries only the messages
(`__harness_model__${JSON.stringify({messages, temperature, n_predict})}`)
and rootzd builds the prompt from SYSTEM_PROMPT + messages only
(harness.rs:33,74-99). Its RAM answer ("Android devices do not provide
real-time RAM metrics … without root") ignored the snapshot the page
already has (total/free RAM) and the fact the phone is rooted.

**SHIPPED (commit `07b9bfd`, Web CI `53047869219` green + deployed):**
`evidenceText(snapshot)` prepends a device-evidence message to the SENT
messages array — device name/model/Android, total + free RAM, thermal,
battery, runtime name/version/backend/threads, agents
(name/model/quant/status/resident), snapshot collected + the guardrail
"Device snapshot from this phone. Use ONLY this evidence; never invent app
names, measurements, or evidence — if it is not here, say unknown." —
web-only, works for both daemons; built from the last SYNCED snapshot only
(never the labeled sample); never displayed, never stored in chatHistory
(which still feeds `chatHistory.slice(-8)`). Plus `appendMarkdown` for the
assistant bubble (`**bold**` → `<strong>`, `- ` bullets → `• `, `#`
headings → bold line — DOM nodes, no innerHTML; the raw markdown stays in
chatHistory so Copy Chat copies the original text). VM gate: check 0
errors, 39 files / 488 tests, build 1071 pages; live-verified the
deployed harness bundle carries the guardrail + fields.

## 4. Open items

1. **The Pixel 3 (unrooted) test** — the Rootz app is the daemon there;
   its execModel only POSTs to `http://127.0.0.1:8399/completion` and
   NEVER starts llama-server (rootzd does, on demand) — the non-rooted
   path needs llama-server already running; address before/during the
   test.
3. **Relay DO keyClients fix** — relay team (handoff above).
4. **The Pixel 5's old rootzd note** — the installed module was v26.12.20
   (no approve_request ceremony); rolled to v27.1.4 during this session.

## 5. Receipts

- Commits (master): `2bb6c8e` (P1–P6), `c6e0625` (uid 2000), `88afa68`
  (B+C + daemon version), `36e5cf8` (basic notice), `ef783f5` (keepalive +
  title case + relay handoff), `eb9a03c` (chat feedback + is waiting...),
  `51b9e92` (persistent chat), `ce69ef8` (Copy Chat), `dd7c966` (is
  idle...), `a450f57` (AGENTS + handoff + rootzd README docs push —
  silent, no CI), `07b9bfd` (evidence block + markdown render).
- VM gates (apecsdev webhost): check `- 0 errors`; tests 39 files / 487
  passed (488 after the markdown test); build 1071 pages.
- rootzd: `cargo test --locked` 122 passed on blackhost (apecsdev-namecheap);
  build runs `53036599592` (v27.1.1), `53038942377` (v27.1.2),
  `53040823574` (v27.1.3), `53045895007` (v27.1.4).
- Web CI: `53026356567`, `53034840334`, `53036582829`, `53038925264`,
  `53040801540`, `53042740075`, `53045872647`, `53047869219` — all green
  + deployed.
