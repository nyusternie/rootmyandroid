# Interactive device-holder approval for relay lanes — handoff (2026-11-28)

Owner order 2026-11-28, verbatim: "The interactive approval flow for
relay lanes (a dialog-equivalent so gated commands can be approved
remotely) is the roadmap item for both daemons — say the word and I'll
build it. / YES! please proceed with this."

Both daemons shipped the flow in **v26.12.1** (version convention: the
`26.11.30 → 26.12.1` rule written in the app's build.gradle — never
`26.11.31`).

## 1. The security model (unchanged, now with a decision path)

- **The approver is ALWAYS the device holder, on the device.** The
  remote operator can never approve their own command — the /terminal
  user receives a rendered waiting state, nothing more.
- **DESTRUCTIVE is never approvable** — no tap, no flag, no exception.
  Kotlin parity (`decide()` ignores both stores; `recordAlways()`
  refuses it). The refusal text on both daemons is now: *"blocked by
  on-device CommandGuard (risk: DESTRUCTIVE) — destructive commands are
  never approvable over the relay lane"*.
- **Uncovered CAUTION/DANGEROUS lines are held PENDING** — they never
  reach the shell until a decision arrives. TTL 180 s on both daemons;
  expiry answers with an explicit stderr line, never silence.
- **Grant semantics are the CommandGuard.kt stores, unchanged:**
  `once` covers CAUTION keys in a process-lifetime session store
  (rootzd: in-memory set; app: the existing `sessionApproved`);
  `always` persists every non-SAFE key (rootzd: `$STATE_DIR/approvals`,
  0600, one key per line; app: the existing `command_guard` prefs).
  **DANGEROUS has NO once-path** — `recordRunOnce` records CAUTION keys
  only (asks again every time).

## 2. rootzd (Rust) — `src/approvals.rs` (new module)

- Held line: `Pending` entry (line bytes, findings, sid, outbound,
  session stdin sender, created). Global `Mutex<HashMap<id, Pending>>`.
- Remote notice: `Inner::ApprovalRequired { id, risk, command,
  ttl_secs }` — additive inner frame, daemon→client only, plus a
  human-readable stderr note.
- Holder notice: `cmd notification post rootzd '<queue listing>'` —
  text-only (no actions exist in the shell command — verified on
  redfin 2026-11-28: `cmd notification` has no remove/cancel
  subcommand, no action support; same-tag posts replace, so ONE
  self-updating card always lists the current queue).
- Decision channel: abstract-domain unix socket `rootzd_approvals`
  (`std::os::unix::net`, stable API), **SO_PEERCRED via
  `peer_cred()` — uid 0 only**. Anyone holding root on the device
  already outranks rootzd's permission model — uid 0 IS the holder's
  authority class. CLI in the same binary:
  - `rootzd pending`
  - `rootzd approve <id>` (CAUTION once → session store)
  - `rootzd approve <id> always` (persisted)
  - `rootzd deny <id>`
  One command per connection; the daemon half-closes so the CLI can
  read the reply block to EOF. A second daemon instance loses the
  socket bind (logged; decisions route to the socket owner).
- **The re-feed design:** on approval the held line is sent through the
  session's `to_stdin` channel — it re-enters the LineGuard, now finds
  the grant, and executes. The guard stays the single choke point; no
  bypass path exists.
- Sweeper thread (5 s tick) expires pendings past TTL; refuse + audit.
- Audit vocabulary: `guard PENDING id=… risk=… :: cmd`,
  `guard APPROVED id=… risk=… (once|always)`, `guard DENIED id=…`,
  `guard EXPIRED id=… (no decision within 180 s)` — plus the existing
  allow/REFUSED lines.
- Wire texts (app parity, byte-identical where shared):
  - pending note: `approval required (id X, risk R) — the device holder
    decides on the phone; 180 s to decide`
  - denial: `denied by the device holder (id X)`
  - expiry: `approval expired — no decision from the device holder
    within 180 s (id X)`

## 3. Rootz app (Kotlin)

- `CommandGuard.kt` gained the pure offer contract:
  `enum ApprovalChoice { ONCE, ALWAYS, DENY }` +
  `offeredApprovalChoices(risk)` — CAUTION: ONCE/ALWAYS/DENY;
  DANGEROUS: ALWAYS/DENY; anything else never reaches approval (pinned
  by `ApprovalOfferTest`).
- `ApprovalNotifier.kt` (new): IMPORTANCE_HIGH channel
  `guard_approvals`, one notification per pending id with the exact
  command in the title/expanded text and an action per offered choice.
  The tap IS the interactive approval.
- `ApprovalReceiver.kt` (new): broadcast target for the actions.
  **exported=false, deliberately** — an exported receiver would let
  any local app approve gated commands (unlike the pairing dev hook,
  which grants nothing sensitive). Decisions resolve onto
  `RelayDaemon.activeInstance` (companion `@Volatile`), set in
  `start()`, cleared in `stop()`.
- `RelayDaemon.execLine`: DESTRUCTIVE → instant refusal (new text);
  otherwise `requestApproval()` holds the line (ConcurrentHashMap),
  emits the same `approval_required` frame (E2eSession encoder) + the
  same stderr texts, posts the notification. `resolveApproval()`
  runs on a single-thread approval executor: ONCE →
  `guard.recordRunOnce` + re-run execLine (covered → executes);
  ALWAYS → `guard.recordAlways` + re-run; DENY → refusal frame.
  TTL sweep rides the existing 5 s drain sweep (`expireApprovals()`,
  elapsedRealtime-based). `stop()` cancels every pending notification.
- Android 12+ trampoline rule respected: notification actions use
  broadcast PendingIntents (allowed), never service/activity
  trampolines.

## 4. Web client + probe

- `e2e.ts`: `Inner` gains
  `{ kind: 'approval_required'; id; risk; command; ttlSecs }` (decode
  only — clients never send it).
- `terminal.ts`: renders `⏳ approval required (id X, risk R) — the
  device holder decides on the phone (Ns)` + the waiting copy; the
  outcome arrives as the stderr refusal or the command's normal output.
- `e2e-probe.mjs`: prints `approval_required — id=… risk=… ttl=…s`.

## 5. Verification — EXECUTED on the shipped v26.12.1 (2026-11-28, redfin)

CI: rootzd cargo green (approvals lifecycle tests included), Rootz
gradle `testDebugUnitTest` green (ApprovalOfferTest), Web CI green.
Both production builds shipped from the blackhost runner: rootzd
module v26.12.1 (versionCode 7, sha-verified, installed + running)
and the Rootz APK v26.12.1 (versionCode 20261201, `pm install -r`,
versionName confirmed on device).

Live battery on rootzd (probe = apps/rootzd/tools/e2e-probe.mjs;
audit = `$STATE_DIR/audit.log`):

- **SAFE**: `id` → `uid=0(root) context=u:r:magisk:s0`, exit 0.
- **CAUTION pending → once-approval → execution**: `settings put
  global approval_canary 1` → `approval_required` frame
  (`id=dd8931 risk=CAUTION ttl=180s`), stderr note, `rootzd pending`
  listed it, `rootzd approve dd8931` → `approved id=dd8931 (once)` →
  canary read-back **1**; audit: `PENDING` → `APPROVED … (once)` →
  `allow risk=CAUTION`.
- **Session-store coverage**: a second `settings put …` line in the
  same daemon process executed with NO new pending (Kotlin
  recordRunOnce parity — repeats don't nag; canary2=7).
- **Deny**: `setprop … denycanary` pending `id=4263b8` →
  `rootzd deny 4263b8` → CLI `denied id=4263b8`, audit
  `guard DENIED`, property read-back EMPTY (nothing executed).
- **DANGEROUS once-rejection**: `rm /data/local/tmp/approval-rm-test`
  pending `id=042c61` → bare `approve` → CLI ERR "DANGEROUS approvals
  must be `always` (app parity: no once-path)".
- **DANGEROUS always → execution + persistence**:
  `approve 042c61 always` → file deleted, audit
  `APPROVED … (always)` + `allow risk=DANGEROUS`; `$STATE_DIR/approvals`
  contains `rm`. **Daemon restarted** → a different `rm …` line executed
  with NO pending (audit `allow risk=DANGEROUS` on the fresh process —
  the persisted grant survived the restart).
- **DESTRUCTIVE**: `pm uninstall com.example.approvaltest` → instant
  refusal, new text "… destructive commands are never approvable over
  the relay lane", NO pending (audit `REFUSED risk=DESTRUCTIVE
  key=pm uninstall`).
- **TTL expiry**: pending `id=2b2b15` left undecided → audit
  `guard EXPIRED id=2b2b15 (no decision within 180 s)` at 18:21:56Z,
  182 s after registration (sweeper tick granularity).
- **Holder notice**: `cmd notification post` path live (the queue card
  re-posts on every state change; shell `cmd notification` verified
  earlier: posts work, no cancel subcommand — hence the fixed-tag
  self-updating design).

App lane (Rootz v26.12.1, device f67cacf8567c…, tier=shell):

- Gated `settings put global app_approval_canary 5` →
  `approval_required` frame (`id=e6ad41 risk=CAUTION`, probe-verified).
- The notification rendered on the phone: channel `guard_approvals`
  (IMPORTANCE_HIGH), title "Rootz: gated command needs your approval",
  **3 actions** — Allow once / Always allow / Deny (dumpsys-verified
  PendingIntents).
- Receiver resolution driven via root
  `am broadcast -n …/.ApprovalReceiver --es approval_choice ONCE`
  (the exact broadcast the tap's PendingIntent fires; exported=false
  blocks non-root) → logcat `RootzRelay: ! approval e6ad41 allowed
  (once)` → notification canceled (dumpsys count 0) → execLine re-ran.
- **COMPLETED after the owner paired Wireless debugging (same day):**
  SAFE `id` → `uid=2000(shell) context=u:r:shell:s0` over wireless ADB;
  the earlier-granted `settings put` line executed with NO new ask
  (`APPOK=0`, canary **5**) — the pending→notification→receiver→grant
  →execution chain closed exactly as designed. Fresh key cycle:
  `appops set` pending `id=8d32d6` → notification on the phone →
  ALWAYS broadcast → **persisted into the app's `command_guard` prefs
  (`<boolean name="appops set"/>`)** → command executed over wireless
  ADB (`FRESH=255` — the fake-op rc; the line RAN). DANGEROUS cycle:
  `rm /data/local/tmp/app-lane-file` pending `id=f49bc5` → notification
  with **actions=2 only** (Always allow / Deny — no "Allow once",
  offer-contract enforced at the notification layer) → ALWAYS → `rm`
  key persisted → a SECOND `rm` line executed instantly with no new
  approval (`RMDONE2=0`, file deleted; the first target was a root-
  owned file in the sticky /data/local/tmp — uid 2000 correctly could
  not delete it, Linux sticky-bit semantics, not a guard defect).
  DESTRUCTIVE `pm uninstall com.example.approvaltest` → instant refusal
  with the exact new text. The full flow — pending, notification,
  tap-resolution (via the exact broadcast the tap fires; exported=false
  so only root or the PendingIntent can reach it), grant persistence,
  and execution over the production relay — is live-proven on BOTH
  daemons. A physical tap of a live notification remains the one step
  only the owner's finger can prove.

Web: **https://rootmyandroid.com/command-guard is LIVE (HTTP 200)**
with the new copy ("The device holder decides", the rootzd CLI, the
never-approvable DESTRUCTIVE class); /terminal renders the pending
state (approval_required decode in e2e.ts + terminal.ts).
Post-ship heartbeat sanity: rootzd row LIVE, `thermal: nominal`,
`agent: running` (llama-server resident), collected 18:22:31Z.

## 6. Open items (unchanged)

- The interactive approval for the LOCAL app terminal already existed
  (local dialog + ReceiptCode vocabulary); the relay lane now matches
  it. rootzd's LAN bridge (127.0.0.1:7357) gets the same guard
  treatment automatically (LineGuard is per-session, not per-lane) —
  but the LAN bridge itself remains NO-AUTH dev-only; do not expose it.
- The probe's 30 s no-output stall ends a one-shot run before a slow
  approver can decide — approvals that resolve after the client leaves
  still execute on the daemon (canary proven) and the decision lands
  in the audit log. A `--wait-approval` probe mode is a possible
  future tooling nicety; not owner-ordered.
- The parked-403 copy fix in the app (account-switch wording vs
  permanent revoke) is still flagged, not fixed.
- PTY, device-list endpoint, undecodable-frame diagnostic log: all
  still awaiting their own rulings/builds.
