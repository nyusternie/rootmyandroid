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

## 5. Verification (fill-in as executed)

- CI: rootzd cargo tests include the approvals module lifecycle
  (session-store grant, DANGEROUS-once rejection, DESTRUCTIVE
  unapprovable, denial frame, wire roundtrip); app ApprovalOfferTest
  pins the offer contract; web CI type-checks the new frame.
- Live on redfin (to verify on the shipped build):
  - SAFE probe → executes as before.
  - CAUTION (`settings put …`) → `approval_required` frame + stderr
    note + notification + `rootzd pending` lists it; `rootzd approve
    <id>` (once) → executes; repeat line in the same daemon process →
    no new ask (session store).
  - `rootzd deny <id>` on a fresh pending → denial stderr.
  - DANGEROUS (`rm /data/local/tmp/x`) → `approve <id>` without
    `always` → CLI error; with `always` → executes; daemon restart →
    still covered (persisted store).
  - TTL expiry → `approval expired` stderr + audit EXPIRED line.
  - DESTRUCTIVE (`pm uninstall com.example.x`) → instant refusal, new
    text, no pending.
  - App lane: gated line → notification; action tap (drive via root
    `am broadcast` as the receiver-level equivalent of the tap, then a
    physical tap by the owner for the final word) → executes; DENY →
    refusal frame.
- Post-ship: /command-guard updated (English, default locale only —
  the page is not in LOCALIZED_ROUTES) — "The device holder decides"
  replaces the "later build" copy; FAQ answers updated to match.

## 6. Open items (unchanged)

- The interactive approval for the LOCAL app terminal already existed
  (local dialog + ReceiptCode vocabulary); the relay lane now matches
  it. rootzd's LAN bridge (127.0.0.1:7357) gets the same guard
  treatment automatically (LineGuard is per-session, not per-lane) —
  but the LAN bridge itself remains NO-AUTH dev-only; do not expose it.
- The parked-403 copy fix in the app (account-switch wording vs
  permanent revoke) is still flagged, not fixed.
- PTY, device-list endpoint, undecodable-frame diagnostic log: all
  still awaiting their own rulings/builds.
