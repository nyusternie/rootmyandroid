# FULL HANDOFF — session end 2026-11-28 (rootzd guard/approval + evals + next-build brief)

Read this FIRST in the next session, then AGENTS.md (rootzd + "Next
builds" sections), then the two feature handoffs it points at. Mission
of the NEXT session: the three owner-ordered builds at the bottom.

## 1. Where we are (one paragraph)

Both daemons are at **v26.12.1** and fully verified live on redfin:
rootzd (Magisk module, uid 0, boot lane + heartbeat + guarded stdin +
interactive device-holder approval with the CLI decision lane) and the
Rootz app (v26.12.1 / versionCode 20261201, relay daemon with the
notification-tap approval, wireless-ADB shell lane working). The relay
tunnel is keepalive-hardened (ping/pong, v26.11.30). /command-guard is
live with the final copy. The approval feature is COMPLETE — pending →
notification → holder decision → grant → execution, proven end-to-end on
BOTH daemons. Everything below is evidence pointers + the next mission.

## 2. What shipped this session (commits af717cf → d6971c8 → bf78200)

- **v26.11.29 asset update:** thermal fix — the redfin `soc` zone is a
  dummy reporting a fixed 274 °C (measured); readings >120 °C are
  skipped; label mapping extracted to a tested pure fn. Live result:
  `thermal: nominal`.
- **v26.11.30:** WS tunnel keepalive — protocol Ping every 25 s,
  re-dial after 70 s inbound silence. Root cause found live: a
  guest-Wi-Fi flap left a HALF-OPEN tunnel ("up" locally,
  `device_offline` at the relay). Cloudflare's Pong behavior was
  verified live (740 ms RTT via the app's tunnel DO) BEFORE trusting
  the design. Zero spurious expirations after deploy.
- **v26.12.1 — interactive device-holder approval, BOTH daemons**
  (owner order: "YES! please proceed"). rootzd `approvals.rs`
  (pending queue, `approval_required` inner frame, `cmd notification`
  holder notice, 180 s TTL + sweeper, `rootzd pending|approve|deny`
  CLI over `$STATE_DIR/approvals.sock` (0600 — the socket file is the
  root-only gate), session/always stores with
  `$STATE_DIR/approvals` persistence, the re-feed-through-guard
  design). Rootz app: `ApprovalNotifier` + `ApprovalReceiver`
  (exported=false ON PURPOSE), `ApprovalChoice` +
  `offeredApprovalChoices` in CommandGuard.kt (pinned by
  ApprovalOfferTest), RelayDaemon approval flow riding its drain sweep.
  Web: `approval_required` decode (e2e.ts) + /terminal pending render;
  probe prints the frame; /command-guard copy updated ("The device
  holder decides"). Version convention applied: after 26.11.30 comes
  26.12.1 — NEVER 26.11.31.
- **Docs:** `HANDOFF-2026-11-28-rootzd-guard-heartbeat.md` (§4 live
  battery), `HANDOFF-2026-11-28-interactive-approval.md` (design + §5
  full live battery), `AI-EDGE-GALLERY-EVAL-2026-11-28.md`,
  `APPFUNCTIONS-EVAL-2026-11-28.md` (decision record + gates), AGENTS.md
  brought current, this handoff.

## 3. Live verification evidence (do not re-run to "check"; read first)

- rootzd battery (§5 of the interactive-approval handoff): SAFE
  executes; CAUTION once-approval → canary EXECUTED (audit
  PENDING→APPROVED→allow); session-store repeat coverage; deny →
  property NEVER set; DANGEROUS once → CLI ERR (parity), always →
  executed + `$STATE_DIR/approvals` = `rm`; **restart → grant survived,
  no new pending**; DESTRUCTIVE instant refusal (no pending); TTL
  expiry audited `guard EXPIRED … 180 s` at exactly the window.
- App battery (same §5, "COMPLETED after the owner paired Wireless
  debugging"): SAFE `uid=2000(shell)`; granted line executes no-ask
  (`APPOK=0`, canary 5); fresh `appops set` key → notification (3
  actions, dumpsys-verified) → ALWAYS → persisted into the app's
  `command_guard` prefs → executed over wireless ADB; DANGEROUS
  notification carries **actions=2 only** (no "Allow once" — offer
  contract at the UI layer); `rm` always-grant → second line executed
  instantly (`RMDONE2=0`); DESTRUCTIVE refused with the exact text.
- Heartbeat row LIVE: `thermal: nominal`, `agent: running` (llama
  resident), honest stopped/unknown states when not.
- /command-guard live (HTTP 200, new copy verified in the HTML).

## 4. Deployed state on redfin (Pixel 5, serial 0C151FDD400648, Android 14, Magisk)

- Magisk module dir carries rootzd v26.12.1 (versionCode 7). The
  RUNNING instance is the same binary started via manual nohup for log
  visibility (`$STATE_DIR/manual.log`); a plain reboot brings it up via
  service.sh env-free (boot lane verified on 26.11.28/29/30 builds).
- rootzd identity `4a53a0d1262d…` paired to the owner's account;
  old identity `a89a61be0f03…` revoked (204, permanent).
- Rootz app v26.12.1 installed (`pm install -r`), wireless debugging
  PAIRED (owner did it; mDNS resolves, app device id
  `f67cacf8567c…`, tier=shell lane working end-to-end).
- State dir: `/data/local/tmp/rootzd` (`device.key`, `device_id`,
  `paired`, `approvals`, `approvals.sock` while running, `audit.log`,
  `manual.log`). Account numbers are CREDENTIALS (rule 3a) — mask in
  any output; the paired marker holds the account.
- Probe: `node apps/rootzd/tools/e2e-probe.mjs --device <64hex>
  --account <16> --cmd '…'` (+ `--json`, `--hard-timeout`).
  rootzd CLI: `adb shell su -c "/data/adb/modules/rootzd/rootzd
  pending"`. App receiver dev-hook (root only):
  `su -c 'am broadcast -n com.rootmyandroid.rootz/.ApprovalReceiver
  --es approval_id <id> --es approval_choice ONCE|ALWAYS|DENY'` — this
  is the exact broadcast the notification tap fires.

## 5. Session-learned operational facts (the expensive ones)

- The probe's 30 s no-output stall kills one-shot runs before a slow
  approver decides — approvals resolving after the client leaves STILL
  EXECUTE on the daemon (canary-proven) and land in the audit log.
  A `--wait-approval` probe mode is a nicety, never built (unruled).
- The runner's Rust toolchain predates std abstract sockets +
  peer_cred → filesystem socket + 0600 inode permission is the
  pattern that works. tungstenite 0.30: `Message::Ping(Vec::new()
  .into())` (Bytes).
- `cmd notification` posts but has NO remove/cancel subcommand;
  same-tag posts REPLACE (fixed-tag self-updating card pattern).
- Sticky `/data/local/tmp`: uid 2000 cannot delete root-owned files
  there (owner-delete-only) — create test files as shell
  (`adb shell` without su) when testing the app lane.
- Captive-portal/guest Wi-Fi resets all cloud traffic from the device;
  the daemon retries cleanly by design — wait for a real network,
  don't chase phantom daemon bugs.
- CI push cancels in-progress dispatched runs (concurrency group) —
  sequence: push → auto CI → THEN dispatch builds.
- The app-lane approval tap was verified via the receiver broadcast
  (root); a PHYSICAL notification tap remains the one step only the
  owner's finger can prove.

## 6. Open items (unchanged unless noted)

- Device-list endpoint for /terminal (API team; `relay-api-todo`).
- PTY (forkpty) for rootzd sessions.
- Undecodable-frame diagnostic log — PROPOSED, awaiting ruling.
- App's parked-403 copy contradicts permanent revoke — flagged, not fixed.
- AppFunctions: waiting on trigger (Play push OR v16 device) — gates in
  `APPFUNCTIONS-EVAL-2026-11-28.md`; do NOT start early.
- AI Edge Gallery shelved ideas (MediaPipe GPU small-model lane;
  prefill/decode TPS split) — unruled, shelf only.

## 7. NEXT SESSION MISSION — three owner-ordered builds (2026-11-28)

Ordered verbatim at session end: "Add App Manager / Add Firewall and
Package Control / Add a Disk Cleanup Utility". These are product
features for the Rootz/Root My Android ecosystem. ASK THE OWNER THE
SCOPING QUESTIONS FIRST (which surface — Rootz app UI vs rootzd
terminal commands vs web /harness; which tier(s) — root/shell/app; free
core vs paid lane; per-feature priority order). Constraints already
ruled or structural (also in AGENTS.md "Next builds"):

1. **App Manager** — inventory (names, sizes, versions, permissions).
   `pm uninstall` = DESTRUCTIVE (never approvable on the relay lane);
   `pm disable-user` = DANGEROUS. Destructive actions, if wanted at
   all, belong in the LOCAL app UI behind the holder's direct tap —
   never through the relay lane. Rule 6 (never wipe third-party app
   data) is unconditional. Note the app already reads package data for
   the backup audit — same PackageManager surface.
2. **Firewall and Package Control** — per-app network + package-state
   control. Root tier = iptables via rootzd (RULE 3: verify on-device
   behavior first, no guessing); non-root = VpnService. `iptables` is
   NOT in the CommandGuard table today — if any agent-driven lane
   executes it, add the guard rule FIRST. The firewall must never be
   able to cut the device's own routes (relay.rootmyandroid.com,
   rootmyandroid.com) — self-lockout = bricked remote support; build
   the protect-our-own-ruleset as a hard invariant + test.
3. **Disk Cleanup Utility** — cache/redundant-file analysis + cleanup.
   `pm clear` = DESTRUCTIVE (rule 6 — never); `pm trim-caches` =
   CAUTION (approvable). Per-app CACHE clearing must stay strictly on
   the cache side of the cache/data line and SAY so in the UI copy.
   du/df analysis is read-only SAFE.

Patterns to ride: pure fixture-tested logic under src/lib or Kotlin
objects; tier model; CommandGuard + interactive approval for any gated
verb (the approval flow is now a reusable primitive on both daemons);
audit log; honest UI copy; rule 13 (test before push) and the
no-build-on-host rule (blackhost runners only).

## 8. Quick key-file map

- rootzd: `apps/rootzd/src/{main,relay,session,guard,approvals,audit,
  heartbeat,harness,proto,e2e,identity}.rs`;
  `apps/rootzd/docs/e2e-protocol.md` §3.1/§3.2/§4/§5;
  module recipe in `apps/rootzd/module/`.
- Rootz app: `apps/rootz/app/src/main/java/com/rootmyandroid/rootz/
  {CommandGuard,RelayDaemon,ApprovalNotifier,ApprovalReceiver,
  E2eSession,HarnessHeartbeat}.kt`.
- Web: `apps/web/src/lib/e2e.ts`, `apps/web/src/scripts/terminal.ts`,
  `apps/web/src/pages/command-guard.astro`.
- Probe/tools: `apps/rootzd/tools/e2e-probe.mjs`,
  `apps/rootzd/tools/agent-demo.mjs`.
- CI: `.github/workflows/{rootzd,rootz,web}.yml` (rootzd cargo auto on
  push; rootz + rootzd module builds via dispatch; web CI auto +
  Pages).
