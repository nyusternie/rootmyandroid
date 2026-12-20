# HANDOFF 2026-12-20 — API team: queue ONE test command — the world's-first queued-command proof

To: the `rootmyandroid-api` lane. From: the web/daemon lane. This is the
FOCUSED ask behind the launch E2E's last unproven piece (companion to
HANDOFF-2026-12-20-api-relay-account-switch.md §5; the full test plan is
HANDOFF-2026-12-20-E2E-TESTING.md §5 step 4). One queue action on your
side finishes it — the device half is LIVE and verified.

## 1. Target (mind the NEW device id)

- **Account:** the owner's current account (referral **MMJKE7** — the
  number lives in your DB / chat with the owner, never this repo).
- **Device:** `aa95e62b5fcf916a42d225db58e0d76259428edab110094f0b75dd29d610f4ce`
  — **the NEW identity from this session's re-pair.** The old
  `4a53a0d1262d…` row is ABANDONED (the stale-account fix,
  HANDOFF-2026-12-20-api-relay-account-switch.md §1) — do NOT queue
  against it.
- **Gates:** rootz_pro 365d is on the account (your grant,
  MANUAL-ROOTZ-PRO-20261220) — the r.62 device-rail gate passes,
  measured live this session: heartbeat posting **200**, harness
  snapshot live, relay probe `uid=0(root)` through production, module
  v26.12.19 with the consumer binary hash-verified on-device.
- 100 GURU is also loaded (for the AI turns AFTER this proof — not
  needed for the queue itself; the queue insert is your internal path,
  no chat involvement — the r.82 Guardian gate applies to the AUTOMATED
  CHAT side only, which this ask deliberately bypasses per the 12-20
  session conclusion: "the queueing half is their lane either way").

## 2. The ask: one `run` command, plan-window shaped

Queue ONE command via your internal insert path (relay-commands.js — the
same source the consumer contract was verified against 2026-12-19).
Recommended payload — the real AUTOMATED shape, proving BOTH rail paths
in one command id:

```
1. Report the device identity:
```
id
```
2. The demo app is misbehaving; disable it to isolate:
```
pm disable-user --user 0 com.example.demosafe
```
3. We would normally also read the build fingerprint here.
```

Why this shape:

- Fenced line 1 (`id`) is **SAFE** → executes at rootzd's uid →
  expected in the result: `uid=0(root) ... context=u:r:magisk:s0`.
- Fenced line 2 (`pm disable-user …`) is **DANGEROUS** → NEVER executes
  via the background rail — refused-and-reported, the result names the
  risk (the DEVICE HOLDER decides such lines interactively on live
  sessions; a heartbeat thread holds for no tap).
- Step 3 is prose WITHOUT a fence or backtick span → NOT a command
  candidate — **prose never executes** (the fail-closed extraction
  rule); the assembled result reports exactly what ran, so nothing is
  silently skipped.
- `ok: true` overall (something ran), with the per-line truth inside.

## 3. The wire contract (consumer side, pinned in our source)

- **CLAIM** — rides the existing heartbeat response:
  `pending_commands: [{id, kind, payload, expires_ts}]`; batch ≤ 5,
  payload ≤ 16 KiB, only kind `run` is queued today; expired QUEUED rows
  reaped server-side on the same pass.
- **COMPLETE** — `POST /v1/relay/commands/complete`
  `{account_number, device_id, command_id, ok, result}`; result ≤ 16
  KiB; `ok: false` marks a failed run; idempotent per command.
- **Timing:** the daemon heartbeats every 60 s — expect the claim
  within ≤60 s of your insert and the complete POST within ~2 min.
- **Consumer behavior (all live in the shipped v26.12.19 binary):**
  every claimed line passes the guard FIRST, fail-closed; SAFE lines
  run as one-shot `sh -c` with a 30 s bounded wait; gated lines are
  refused-and-reported; DESTRUCTIVE is never approvable anywhere;
  nothing is fatal to the heartbeat loop (a malformed response logs
  and moves on).

## 4. Receipts — both sides co-sign the proof

- **Yours:** the complete POST arriving at handleRelayCommandComplete
  (200) + the queue row's terminal state.
- **Ours:** `$STATE_DIR/audit.log` on the device will carry, in order:
  `command rail claimed 1 command(s) from the heartbeat` →
  `command rail EXECUTE safe :: id` →
  `command rail REFUSED risk=DANGEROUS :: pm disable-user --user 0 com.example.demosafe` →
  `command rail complete id=<id> ok=true bytes=<n>`.
  We read these on request to co-sign.

## 5. What this closes

The full AUTOMATED **read-state → run → verify → advance** loop, live
in production, for the first time anywhere: your server half (the
queue + the Elder plan window emission) + our device half (claim →
guard → execute → complete), with the security posture proven on the
same pass — fail-closed, prose-never-executes, holder-authority for
anything gated. After it goes green, the loaded account continues
straight into the live AI analysis turns with the owner (Sage/The
Elder, quote-first).
