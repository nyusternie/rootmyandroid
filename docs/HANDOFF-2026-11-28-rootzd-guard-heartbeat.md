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

## 4. Verification — ALL PASSED LIVE 2026-11-28 on redfin

CI: 50 tests green (the guard port, scanner line-start fix, LineGuard
machine, heartbeat pure parts — plus two test-expectation corrections
where the Kotlin parity was on the implementation side, not the test
side). Web CI green; **https://rootmyandroid.com/command-guard is live
(HTTP 200)** with the footer link in all four locales.

Deployed `rootzd-magisk-module-v26.11.29.zip` (sha256-verified) and
rebooted: the module started rootzd uid 0 with **zero env vars** (the
earlier boot-lane precedent held). One environmental note: the phone was
on a captive-portal guest Wi-Fi for a while — the heartbeat and lane
armed correctly and retried cleanly ("connection reset" loops, exactly
the designed failure mode), then landed within one cycle of the network
healing:

- **Heartbeat:** `heartbeat posted (200)`; `POST /v1/harness/agents/list`
  returns rootzd's own row LIVE — Pixel 5 (redfin), Android 14, Rootz
  Agent, and an HONEST snapshot: `status: stopped`, `model: unknown`,
  `resident: 0` (llama-server was not running; on-demand), no invented
  numbers.
- **Relay lane:** `relay tunnel up (device 4a53a0d1262d)`.
- **Guard, SAFE:** `id` → `uid=0(root) context=u:r:magisk:s0`, full
  round-trip `exit 0`.
- **Guard, DESTRUCTIVE:** `rm -rf /data/local/tmp/guard-canary-dir` →
  refused with the exact app text — "blocked by on-device CommandGuard
  (risk: DESTRUCTIVE) — gated commands need the device holder's
  interactive approval (a later build)"; nothing executed.
- **Guard, CAUTION canary:** `settings put global guard_canary_test 1` →
  refused (risk: CAUTION); the read-back `settings get …` returns
  **null** — proof the write never happened.
- **Audit log:** `$STATE_DIR/audit.log` carries session opens, both
  refusals (`key=rm -r/-f`, `key=settings put`) and the SAFE allows.
- **Model chat:** llama-server was NOT running; the request started it on
  demand (progress stderr visible) and returned the model answer with
  `exit{0}` — full round-trip on the guarded build.

**Thermal fix (v26.11.29 asset update):** the first snapshots reported
`thermal: "severe"` on an idle phone — the redfin `soc` thermal zone is a
dummy reporting a fixed **274 °C** (measured). The zone scan now skips
readings over 120 °C as implausible and the mapping is a tested pure
function; verified live afterward: `thermal: nominal`.

**Tunnel keepalive (v26.11.30, versionCode 6):** during the same session
a guest-Wi-Fi flap left a HALF-OPEN tunnel — healthy locally (3 sockets),
"device_offline" at the relay. The session loop now sends a protocol Ping
every 25 s and re-dials after 70 s of inbound silence. Cloudflare's
runtime was verified to answer protocol pings with Pongs BEFORE the
design was trusted (740 ms RTT, live, through the app's tunnel DO).
Final build battery on v26.11.30 (deployed + module staged for next
boot): `pm uninstall` REFUSED with the exact text (`key=pm uninstall` in
the audit log); tunnel alive across multiple ping/pong cycles with ZERO
spurious keepalive expirations; heartbeat row shows `thermal: nominal`,
`battery: 100`, and `status: running` while llama-server is resident —
honest values throughout.

**Deployed state at session end:** the module dir carries the v26.11.30
binary + `versionCode=6`; the running instance is the same binary
started manually for log visibility (`$STATE_DIR/manual.log` — service.sh
sends stderr to /dev/null). A plain reboot brings it up via service.sh
env-free, as verified on the earlier builds of the same lane.
