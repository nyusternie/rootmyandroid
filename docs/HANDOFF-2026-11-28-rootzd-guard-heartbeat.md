<!-- docs/HANDOFF-2026-11-28-rootzd-guard-heartbeat.md -->

# HANDOFF — rootzd v26.11.29: CommandGuard port, audit log, harness heartbeat

**To:** owner + daemon + web workstreams
**Date:** 2026-11-28
**Owner orders this session:** (1) implement the rootzd heartbeat writer;
(2) document CommandGuard publicly at `/command-guard`; (3) implement the
rootzd-side guard + audit log ("VERY GOOD idea"); (4) revoke the abandoned
2026-11-10 rootzd identity — DONE first (HTTP 204, permanent).

---

## 1. What shipped (rootzd v26.11.29, versionCode 5)

- `src/guard.rs` — the 1:1 port of the app's `CommandGuard.kt`:
  `split_segments` (quotes honored; `;` `&&` `||` `|` split; single `&`
  not), `strip_env_assignments`, the full gated-verb table with the same
  pattern keys and consequence texts, and `decide` with the approval-set
  semantics (DESTRUCTIVE never remembered). rootzd calls it fail-closed
  (empty stores): SAFE passes, everything gated is refused with the app's
  exact stderr text. CommandGuard.kt remains the source of truth; the
  agent-demo JS mirror is the third copy — keep all three in sync
  deliberately.
- `src/session.rs` — the session stdin pump now routes every complete
  line through the guard before the shell: allowed lines forward
  verbatim (`\n` and bare `\r` both terminate; netcat-style Enter works),
  refusals drop the line and keep the session alive. The first control
  byte (< 0x20 except `\n`/`\r`, or 0x7f — Ctrl+C, ESC, tabs) or a line
  over 1 MiB flushes the buffer and switches the session to RAW MODE:
  interactive input cannot be line-guarded; the transition is
  audit-logged. The `__harness_model__` interception order is unchanged
  (protocol command first — app parity), and the marker now only matches
  at a line START (`startsWith` parity with the app, unit-tested).
- `src/audit.rs` — `$STATE_DIR/audit.log` (0600): one line per session
  open, every guard decision (allow/refused, risk + pattern key), every
  raw-mode transition. Rollover at 5 MiB → `audit.log.1`. Best-effort
  writes; audit failures never kill a session.
- `src/heartbeat.rs` — the `/harness` heartbeat writer for rootzd's OWN
  device row (the app writes only its identity): 60 s interval, free
  `POST /v1/harness/heartbeat`, field parity with the app's
  `HarnessHeartbeat.kt` (device from getprop + /proc/meminfo + battery
  sysfs; llama-server /health + /props; the measured Qwen3-4B profile
  when healthy). Divergence documented in e2e-protocol.md §5: thermal is
  a conservative /sys/class/thermal zone mapping, not the framework's
  PowerManager labels.
- `relay.rs` — `resolve_account()` (env `ROOTZD_ACCOUNT` → paired marker)
  is now shared by the relay lane and the heartbeat; the dead
  `RelayConfig.account` field was removed.

## 2. The web page — https://rootmyandroid.com/command-guard

`apps/web/src/pages/command-guard.astro` — content page, ZERO JavaScript,
100% Tailwind (styling gate green). The gated-verb table, risk classes,
approval model, fail-closed relay behavior, raw-mode limitation and the
unknown→SAFE rationale — all sourced verbatim from `CommandGuard.kt` /
`guard.rs`; FAQPage JSON-LD mirrors the visible FAQ (same array renders
both). Footer link in all four locales (`footerCommandGuard`, glossary:
product name untranslated).

## 3. Answers recorded for the owner (2026-11-28 questions)

- **"Both identities" = the Rootz app AND rootzd.** Each daemon install
  mints its own Ed25519 identity (app: `filesDir/relay/device.key`;
  rootzd: `$STATE_DIR/device.key`) — one phone running both = TWO device
  rows on the account (2 of the 5-device cap). A user who sets up ONLY
  rootzd has exactly ONE identity/row in `/harness`.
- **Asset naming:** "the app daemon" = the Rootz app
  (`com.rootmyandroid.rootz`, Kotlin; uid 2000 wireless-ADB lane,
  CommandGuard lives there); rootzd = the Rust root-tier daemon (uid 0).

## 4. Verification plan for the deploy

1. CI cargo tests (auto-run on push) — the guard port, scanner
   line-start fix, LineGuard machine, and heartbeat pure parts are
   unit-tested; web CI gates the page.
2. Dispatch `rootzd.yml` → install `rootzd-magisk-module-v26.11.29.zip`
   → reboot → the boot lane must come up env-free (v26.11.28 precedent).
3. Live: (a) the `/harness` page must show rootzd's row LIVE (heartbeat
   arriving — check `POST /v1/harness/agents/list`); (b) a DESTRUCTIVE
   probe line (`rm -rf /data/local/tmp/…`) must be REFUSED with the
   app-parity text and never execute; (c) `$STATE_DIR/audit.log` must
   carry the decision lines; (d) a SAFE probe line still executes as
   root; (e) the model chat still works end-to-end.
