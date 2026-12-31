# Rootz Daemon (`rootzd`)

Rust-based daemon that runs on a **rooted Android device** (owner ruling
2026-11-07). The **Rootz PRO** professional tools — Terminal Editor, Log
Analysis ($15 / 365 days) — attach to this daemon. Mascot: **Colonel Soo**
(name ruled FINAL 2026-11-08, after the 2026-11-07 interim "Colonel Rewt").

Rootz PRO applies to BOTH the Rootz APK product and this daemon (owner
ruling 2026-11-08).

Status: **v1 in progress** (daemon team) — v26.11.28: boot-self-sufficient
relay lane (with `ROOTZD_ACCOUNT` unset the state-dir `paired` marker is
the account — no env, no manual steps after the first pair) + the
`__harness_model__` chat extension with on-demand llama-server (owner
rulings 2026-11-27/28: the model is NOT loaded at boot; the first model
request starts it). v26.11.9: the relay tunnel
client + E2E-encrypted sessions landed (docs/relay-handoff.md §2,
docs/e2e-protocol.md — pairing, challenge, `wss` dial-out, per-session
piped `/system/bin/sh` multiplex; env `ROOTZD_ACCOUNT` arms the lane).
v26.11.8: piped `/system/bin/sh` bridge, uid-based tier detection,
localhost listener (default bind 127.0.0.1; NO AUTH — kept as the dev/LAN
fallback; the authenticated path is the relay tunnel).
Binary renamed `rootz` -> `rootzd` (owner ruling 2026-11-08, superseding the
2026-11-07 name freeze): the Rootz brand moves to the no-wipe APK product
(`apps/rootz`); the daemon carries the conventional d-suffix.

Notes for the daemon team:

- Not a pnpm workspace package (no `package.json`) — `pnpm -r` scripts skip
  it; CI is `../../.github/workflows/rootzd.yml` (cargo tests on master
  pushes touching the crate; manual dispatch builds + packages + publishes
  the rolling prerelease).
- Package ids are owned elsewhere: `com.rootmyandroid` (Root My Android
  Android + iOS editions), `com.rootmyandroid.guardian_angel` (Guardian
  Angel). The daemon is installed on rooted devices, not distributed as an
  APK — distribution mechanism TBD by you.
- Repo rules (../.. /AGENTS.md) apply: no guessing device behavior, read-only
  by default, never wipe third-party app data.

## Tiers and privilege persistence

Canonical reference: [docs/privilege-tiers.md](docs/privilege-tiers.md) —
the three uid tiers (root / shell / app), what each can actually do, and
the reboot-vs-root persistence table (incl. the blueline adbd enrollment
trap). Install and dev-usage sections below defer to it.

## Build (remote only — NEVER on the local host)

    scripts/build-rootzd-remote.sh [target]   # default aarch64-linux-android

Uses `.env.local` (gitignored — see `.env.local.example`) for the runner
connection. Artifacts land in `apps/rootzd/dist/` (gitignored).

## Install (root tier — customer path): Magisk module zip (Option B)

Owner ruling 2026-11-09. Package + verify on device:

    scripts/package-rootzd-module.sh    # needs the built binary in dist/
    adb push apps/rootzd/dist/rootzd-magisk-module-v26.12.1.zip /data/local/tmp/
    adb shell "su -c 'magisk --install-module /data/local/tmp/rootzd-magisk-module-v26.12.1.zip'"
    adb reboot                          # Magisk finalizes module installs at boot

Module source files live in `module/` (`module.prop`, `service.sh`,
`customize.sh` — arm64-only guard + exec-bit fix). The module **supersedes**
the manual `/data/adb/service.d/rootzd.sh` install — never run both (the
second bind to 127.0.0.1:7357 collides). Customers install by tapping
"Install from storage" in the Magisk app; enable/disable/uninstall is then
one tap, and the module survives OTAs via Magisk's own mechanism.
Verified on redfin 2026-11-09 (RS-44; v26.11.8 EOF fix RS-45).

## Interactive approval (device holder decides gated commands)

The CommandGuard holds gated relay-lane lines (CAUTION / DANGEROUS)
PENDING on the device — they never reach the shell until the device
holder decides from any root shell they hold:

    rootzd pending
    rootzd approve ab12cd          # CAUTION once (session grant)
    rootzd approve ab12cd always   # persisted grant (CAUTION/DANGEROUS)
    rootzd deny ab12cd

Decisions travel an abstract-domain unix socket guarded by SO_PEERCRED
(uid 0 only). Pending lines expire (refused) after 180 s. DESTRUCTIVE
commands are never approvable — app parity (CommandGuard.kt decide()
ignores the approval stores for that class). See
https://rootmyandroid.com/command-guard.

## Secure-sync clients (approve browsers — v26.12.22+)

The relay node holds a key-mode browser connect PENDING and asks this
daemon (`{"type":"approve_request"}`); KNOWN clients reconnect silently,
NEW clients wait for the device holder:

    rootzd clients list
    rootzd clients approve <id-or-prefix>
    rootzd clients deny <id-or-prefix>
    rootzd clients forget           # mass revoke — every client re-asks
    rootzd clients mode [new|every]

Pending clients expire (refused) after 60 s (the node's fail-close
deadline). Known clients persist in `$STATE_DIR/clients` (0600).

## Notices

Both notices (gated-command approvals + pending sync clients) post via
`cmd notification post` spawned as **uid 2000 (shell)** — a root (uid 0)
post is dropped by the notification service (measured 2026-12-31 on the
Pixel 5). Idle text: `Rootz Daemon is idle...`; pending text lists the
queue + the decision command. The heartbeat snapshot carries
`daemon: {name: "rootzd", version}` (the /harness page gates rootzd <
26.12.22 — those builds cannot approve browsers).

## Usage (dev, shell tier — no root needed)

    adb push apps/rootzd/dist/rootzd-aarch64-linux-android /data/local/tmp/rootzd
    adb shell chmod 755 /data/local/tmp/rootzd
    adb shell 'nohup /data/local/tmp/rootzd >/dev/null 2>&1 </dev/null &'
    adb forward tcp:7357 tcp:7357
    nc 127.0.0.1 7357          # remote /system/bin/sh as uid 2000 (no PTY in v26.11.8)

Client contract (pinned by RS-45): the daemon closes the connection once
the piped shell exits (e.g. after an `exit` line) — clients read until
EOF; they do NOT need to half-close first (pre-fix builds deadlocked
against wait-for-EOF clients; fixed in the v26.11.8 line via socket-level
shutdown()).

`ROOTZD_LAN_BIND=0.0.0.0` exposes the LAN fallback (camera path) — only after
pairing lands.
