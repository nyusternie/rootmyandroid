# HANDOFF: the GURU-DRIVEN DEVICE-OPS lane (ruling 2026-12-22) — the
# training runbook + the webapp-surface map for the admin team's Guru training

> Owner ruling (2026-12-22, verbatim): "NO! NO! NO! that is NOW the job
> of the Webapp using the Resident Gurus — that was ALWAYS THE POINT."
> + "Admin team is currently TRAINING THE GURUS on the process — so
> that is how i want to proceed."

**What this changes:** device operations (the re-root, the daemon/module
rolls, the boot-image work) are NO LONGER the agent's manual adb/fastboot
lane. The product path owns them: the Webapp + the Resident Gurus. The
agent's role shrinks to (a) writing THIS runbook so the Gurus can be
trained on the true process, (b) building webapp surfaces when ruled,
(c) never touching the device again without a fresh same-task order.
The Admin team (rootmyandroid-admin repo) trains the Gurus on this
process — this document is the canonical process source.

## 1. The current device state (redfin, serial 0C151FDD400648 — all verified live 2026-12-22)

- **UNROOTED by owner order since 2026-12-20** (the minimal unroot:
  stock boot reflashed to slot _b; bootloader STILL UNLOCKED; documented
  in /Workspace/hos/device-backups/redfin/pre-unroot-20261220/
  MANIFEST.json — the pre-unroot backup, every file sha256-pinned there).
- Live measures tonight: no `su`, no `magisk`, zero rootzd processes,
  uptime 53 min (rebooted on its own schedule; the busy-hold logcat
  stream died 2026-12-21 21:57), slot `_b`.
- **The relay registry row for redfin's old identity is GONE** (the
  2026-12-20 finding: the challenge answers `device_not_found`) — a
  fresh pair is part of any roll.

## 2. The staged-asset inventory (ready for the process, zero re-fetch)

On the phone at /data/local/tmp/ (verified tonight):
- `rootzd-magisk-module-v26.12.22.zip` — 1,167,183 B, sha256
  `db629f24cc92a0621c4ba334cd7301809f53c8b35c57610cbb1ba818c0e4f812`
  (the CURRENT module: the secure-sync client ceremony + the
  every-connect prompt policy; published on the rootzd-preview
  prerelease).
- `rootzd-magisk-module-v26.12.19.zip` — the prior train (retained).
- `preunroot-backup/` — the on-device second copy of the unroot-session
  backups, including `boot_b.img` (see below).

On the workstation (/Workspace/hos/device-backups/redfin/pre-unroot-20261220/):
- `boot_b.img` — the **Magisk v31.1-patched B2 boot**, sha256
  `df97c69951a9687f0b3215b8c95079dc894dbd072efa332769262107478bf5f6` —
  THE re-root image (flashing this to slot _b restores Magisk + the
  preserved module state in /data/adb mounts at boot).
- The stock boot the unroot flashed: sha256
  `e2ce2f175d3443218c2d2a01906719931ad97ec839df8181df47ea780d96f6ea`
  (the rollback image, library-provenanced).
- `rootzd-state.tar.gz` + `data-adb.tar.gz` + `app-data.tar.gz` — the
  full state backups (sha256s in MANIFEST.json).

## 3. THE PROCESS (the canonical runbook — train the Gurus on THIS)

**Step A — re-root redfin** (the unroot reversed):
1. Verify the image bytes before any write:
   `sha256sum boot_b.img` == `df97c699…` (workstation + the on-device
   staging copy both verified 2026-12-22).
2. `adb reboot bootloader` → the phone enters fastboot (bootloader
   already unlocked — no unlock dance).
3. `fastboot flash boot_b boot_b.img` (the patched boot onto the ACTIVE
   slot _b — never slot _a; that slot holds an older build's coherent
   snapshot, per the MANIFEST decision).
4. `fastboot reboot` → Magisk v31.1 loads → the preserved modules
   (rootzd + droidspaces in /data/adb — untouched by the unroot) mount
   at boot → `su` returns.

**Step B — roll the module to 26.12.22**:
5. `adb shell "su -c 'magisk --install-module /data/local/tmp/rootzd-magisk-module-v26.12.22.zip'"`
   (the QUOTING TRAP from the 12-20 incident note: `su -c 'a; b; c'`
   strips quotes host-side — nest them exactly as written).
6. Reboot. Verify by the BINARY, never module.prop alone (the
   2026-11-28 lesson): the new binary contains `clients` + `relay
   tunnel` ops (`su -c "grep -ac 'relay tunnel'
   /data/adb/modules/rootzd/rootzd"` > 0) and the startup log emits the
   device_id line.

**Step C — re-pair the relay lane** (the registry row is gone):
7. The fresh identity pairs to the guardian's plan'd account (account
   digits stay OUT of every repo — the account-entry + rule-3a laws).
   rootzd env-bootstrap or `rootzd account <16 digits>` (ships in
   module v26.12.20+).
8. Lane-up proof: the heartbeat posts, the relay challenge answers,
   and a shell probe (`id` → uid=0) round-trips.

**Step D — the live ceremony proof** (the secure-sync centerpiece):
9. The webapp client enrolls (POST /v1/relay/clients) → key-mode
   connect → the phone prompts (rootzd: the notification card; the
   decision over the approvals socket or the main app's Sync-clients
   screen; the Rootz app: the Approve/Deny notification) → `client_authed`
   → the E2E bridge answers.
10. With the every-connect policy armed, even approved clients re-ask —
    the strict-mode demonstration.

**Then the owner's one-word flip** — `CLIENT_KEY_ENFORCEMENT` on the
relay node — after which the account number stops being a tunnel
credential everywhere.

## 4. The webapp-surface map (what a Guru-driven flow rides on TODAY)

- **/scan — the WebUSB ADB transport, browser-side** (the free core):
  getprop-class read-only analysis in the browser, zero installs. A
  Guru can DRIVE analysis through it. **Measured boundary:** flashing
  is OUT OF /scan v1 SCOPE — no fastboot-over-WebUSB package is
  verified to exist (npm registry check 2026-10-27); do NOT promise
  browser-driven boot flashes anywhere until that engineering exists.
- **/guides — the knowledge corpus** (incl. the universal rooting
  procedure + the version-discipline + cable-or-wireless panels): the
  Gurus' grounded source for device-behavior truth (the no-guessing
  rule: every device fact cites our own captures).
- **/terminal + /harness — the relay lanes**: E2E sessions to device
  daemons; the secure-sync client ceremony (shipped this session)
  gates every client behind on-device approval.
- **The Rootz app's shell-tier daemon** runs on NON-rooted phones
  (uid 2000 over wireless ADB) — the ceremony + the relay lane work
  WITHOUT root: an unrooted-phone flow exists today.
- **The Gurus' own chat** (the widget TAB 1: Sage / The Elder; GURU-
  billed; quote → consent → run) — the conversation surface the
  admin team is training now.

## 5. OPEN ITEMS for the Guru-lane design (owner rulings pending)

1. **Guided vs driven:** does the Guru WALK the human through the steps
   (the human's hands on the terminal/phone), or does the webapp
   EXECUTE device commands the Guru composes (WebUSB ADB class)?
   The ADB-shell class is web-executable today (/scan); the
   fastboot-flash class is NOT (no verified package) — that step is
   guided until new engineering lands.
2. **The Gurus' tool surface** (their lane, api-side): which device
   facts/ops are exposed to the Guru as tools vs read from the
   conversation? The agents.astro MCP map is the precedent surface.
3. **Billing posture:** GURU-metered per the /guru contract (the
   published per-request price before each request — the existing
   widget flow already does quote → consent → run).

## 6. What stands SHIPPED tonight (all CI-green, none blocked)

- The 26.12.22 module RELEASED on the rootzd-preview prerelease
  (sha-verified end to end; staged on the phone).
- The Rootz app APK (ceremony + toggle) on the rootz-preview-apk
  prerelease; the main app APK (Sync-clients tap UI) building on the
  android-apk prerelease.
- The browser client half deployed live (the ceremony wired into
  /terminal + /harness, 375/375 web tests).
- rootzd 122/122; the every-connect policy on all three daemons.
