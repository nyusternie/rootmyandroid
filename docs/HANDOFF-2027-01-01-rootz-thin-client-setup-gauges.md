# HANDOFF — the thin client, the Rootz-app setup, the setup gauges, the shared relay tools (2027-01-01)

Branch: `concierge-guru-lock` (off master).

## Owner orders (verbatim)

- "NO! NO! NO! WHY ARE YOU RECOMMENDING **DUPLICATING CODE** THE WHOLE
  POINT IS TO KEEP THE CLIENT MINIMAL **REMEMBER, WE HAVE THE WEB
  CLIENT TOO, SO WE CAN'T JUST FORK EVERYTING**"
- "i just want to use the Rootz app, which has already solved this,
  instead of 'forking' all the code over"
- "Why not just send them to the Agent Harness screen? YES! and we plan
  to further expand that screen"
- "we should have gadges to track and show the progress of all these
  setups"
- "Root My Android should install Rootz for the user"
- "NO! i want ALL rooting-related tools on DEVICES screen"
- "UNDER THE DEVICES SCREEN add a NEW section 'Rootz': - Rootz App
  (rootz) - Rootz Daemon (rootzd)"
- "UNDER DEVICES, 'ROOT & ROM' SHOULD NOT BE IT'S OWN SCREEN — MAKE IT
  INTO ITS OWN SECTION WITH THE LINKS IT HAS ON THE SCREEN; 'DEVICE
  HEALTH' SECTION EITHER GETS MOVED TO SCAN SCREEN OR REMOVED; AND MOVE
  THE 'ROOTZ' SECTION UP TO IT'S PARENT"
- "we are NOT using `su` until we get non-root working 100%"
- "for the shell/fs tools: confirm they should ride the existing relay
  command rail — the same one the web /terminal uses — so both clients
  share one implementation" → "GO!"
- "okay, PERFECT!" (write = full file overwrite; edit = exact snippet
  replacement, approval-gated via the ConfirmSheet handler)

## What shipped

### 1. The fork reverted (3e83c33a)

The ported wireless-ADB stack (AdbKey/AdbKeyStore/AdbTls/AdbConnection/
PairingSession/PairingCipher/Spake2/SpakeTables/Hkdf/Ed25519/
AdbWifiDiscovery/AdbWifi + AdbWifiModule + PairingNotifier/
PairingReplyReceiver + LlamaSetupModule + conscrypt + R8 rules + the
manifest receiver + adb-wifi.ts + WirelessAdbSetup + the 24 i18n keys)
is GONE from the main app. The Rootz app owns the wireless-ADB stack.

### 2. The Rootz app (the single implementation)

- `StartLlamaReceiver.kt` + `RelayDaemon.kt`: the llama-server start
  command gains `LD_LIBRARY_PATH=/data/local/tmp/llama` (the b13895
  android-arm64 `llama-server` is a 7 KB wrapper that loads
  `libllama-server-impl.so`; without it the loader fails).
- `AdbConnection.kt`: `pushFile` (the ADB sync protocol SEND/DATA/DONE)
  + `MAX_PAYLOAD 4096 → 262144` + chunk = `MAX_PAYLOAD - 8`.
- `LlamaSetup.kt` (NEW): the in-app llama-server + model setup —
  downloads the llama.cpp b13895 android-arm64 tarball (89.5 MB) + the
  Qwen3-4B-Instruct-2507 Q4_K_M GGUF (2.5 GB) into the app's external
  files dir, extracts `llama-server` + `*.so`, pushes the binary + libs
  to `/data/local/tmp/llama` over the wireless-ADB sync connection
  (shell user — no root). The model stays in the external files dir
  (shell-readable). Progress persisted in the `llama_setup` prefs
  (`phase` / `pct` / `detail`) + broadcast
  `com.rootmyandroid.rootz.SETUP_PROGRESS` (with the `wireless`
  connect endpoint).
- `SetupReceiver.kt` (NEW, exported): `SETUP_LLAMA` → start the setup;
  `SETUP_STATUS` → broadcast the current state.
- `StartLlamaReceiver` / `RelayDaemon`: the model path follows
  `LlamaSetup.modelFile(context)` when it exists (the
  `/data/local/tmp/llama` path stays the fallback).

### 3. The main app (thin client)

- Concierge OPTIONS sheet → **SET UP WIRELESS ADB** → navigates to the
  **Agent Harness** screen (Apps → Agent Harness).
- `harness-client.ts` `requestStartLlama`: the Rootz app's wireless-ADB
  broadcast only (no su).
- `RootzSetupModule.kt` (NEW) + `RootzSetupPackage`: the broadcast
  bridge — `startSetup()` / `requestStatus()` send the Rootz broadcasts;
  a receiver emits the `rootzSetupProgress` JS event.
- `rootz-setup.ts` (NEW): the gauge helpers (`phaseIndex`, `gaugePct`,
  `setupPhaseKey`) + the module cast.
- `screens/HarnessScreen.tsx`: the **SETUP** panel with the gauges —
  Wireless ADB / llama-server binary / Model (Qwen3-4B) / Install /
  llama-server + the phase label + the `~2.6 GB — Wi-Fi recommended`
  note + the Download + install button.
- 17 new i18n keys ×7 (`setup_*`).
- `screens/DeviceHubScreen.tsx` (the DEVICES hub):
  - the **Rootz** section: Rootz App (rootz) — install (the existing
    `useRootzInstaller` flow: rolling rootz.apk + pinned signer +
    system installer) or open when installed — + Rootz Daemon (rootzd)
    status (re-probes rootzd on press).
  - the **Root & ROM** section (its own screen removed): Integrity
    Auditor + the Rooting / Bootloader / Logcat guides (the links the
    old screen had).
  - the old Device Health panel removed (the hero carries the device
    facts).
  - `RootRomScreen.tsx` deleted; `DeviceScreen` loses `'rootrom'`.

### 4. The pi.dev-style tools ride the shared relay rail

- `relay-shell.ts` (NEW): runs ONE shell command line through the same
  relay tunnel the web `/terminal` uses (`dialKeyMode` → E2E session →
  `{kind:'stdin'}` line → stdout/stderr frames). Sentinel boundary:
  `printf '\n__RMA_DONE__\n'` after the command; `cleanShellOutput`
  slices at `\n__RMA_DONE__`. The device side is the Rootz app's
  RelayDaemon (wireless ADB + CommandGuard) or rootzd.
- `agent-tools.ts`: the tool list is now `device_facts`, `storage`,
  `health`, `apps_list`, `app_detail`, `components`, `firewall_state`,
  `cleanup_list`, `corpses`, **`read`** (path, offset?, limit?),
  **`write`** (path, content — full-file overwrite, approval-gated),
  **`edit`** (path, old, new — exact snippet replacement, approval-
  gated), `privacy_status`, `web_fetch`, **`bash`** (cmd — relay shell;
  the device-side CommandGuard gates risky lines). The su-based
  `shell` / `fs_list` / `fs_read` are removed.
- Tests: `__tests__/relay-shell.test.ts` (NEW), `__tests__/
  agent-tools.test.ts` updated (relay-shell mock), `__tests__/
  rootz-setup.test.ts` (NEW).

## Gates (apecsdev-namecheap VM, branch tip e222a8c0)

- jest: 29 suites / 497 tests pass.
- tsc: only the pre-existing `usb-host.ts(264,47)` TS2345.
- eslint: 0 errors.
- gate-10: 251 controls / 0 dead.

## Receipts

- Rootz MVP build `53239907575` — SUCCESS (commit 82f2ef32; the Rootz
  app's LlamaSetup / SetupReceiver / AdbConnection.pushFile compile) →
  rolling prerelease `rootz-preview-apk` rootz.apk sha256 `072e759c…`
  (13,286,413 B) installed on the Pixel 3.
- Android app build `53240755139` — SUCCESS (commit 5fd061bf; the
  RootzSetupModule reactApplicationContext fix) → APK sha256
  `778926c4…` (16,575,443 B) installed on the Pixel 3.
- Pixel 3 verified live (the DEVICES hub): the **Root & ROM** section
  renders the 4 links (Integrity Auditor / Rooting Guide / Bootloader
  Guide / Logcat Guide); the **ROOTZ** section renders Rootz App (rootz)
  — "Version 26.12.21 is installed on this phone." — + Rootz Daemon
  (rootzd) — "Not installed (root module required)".
- Pixel 3 verified live (the Concierge OPTIONS sheet → SET UP WIRELESS
  ADB → the Agent Harness screen): the **SETUP** panel renders all five
  gauges — Wireless ADB ("Not connected — pair wireless debugging in
  Rootz"), llama-server binary 0%, Model (Qwen3-4B) 0%, Install 0%,
  llama-server STOPPED — the phase label ("Not started"), the
  "~2.6 GB download — Wi-Fi recommended (llama-server 89 MB + model
  2.5 GB)." note and the DOWNLOAD + INSTALL LLAMA-SERVER button.
- Gates at e222a8c0: jest 29 suites / 497 tests, tsc only the
  pre-existing usb-host.ts(264,47), eslint 0 errors, gate-10 251/0.

## The local model — RESOLVED (2027-01-01)

- **The Rootz app's wireless-ADB llama-server start was killing the
  process.** llama-server started, loaded the model, listened on 8399 —
  then exited (`cleaning up before exit…`) when the ADB shell stream
  closed. Root cause: the ADB connection opened the old `shell:<cmd>`
  service (pty) — the pty SIGHUP on stream close killed the backgrounded
  server. `setsid` did not help. **Fix:** `AdbConnection` advertises
  `shell_v2,cmd` in the CNXN banner AND opens the shell_v2 raw service
  (`shell,v2,raw:<cmd>`) — the daemon selects shell_v2 from the SERVICE
  NAME, and `raw` = pipes, no pty. The shell_v2 packet stream (1-byte id
  + 4-byte LE length + payload; stdout/stderr collected) is parsed.
  **Verified:** START LLAMA-SERVER via the Rootz app → llama-server
  alive (pid 9631), model loaded, `/health` → `{"status":"ok"}`, the
  Agent Harness screen shows RUNNING (Qwen3-4B-Instruct-2507 (Q4_K_M),
  llama.cpp b13895-af9545a50, ctx 4096, threads 8).
- **The local agent loop tool parsing:** the model emitted
  `{"tool":"device_facts()"}` (mimicking the catalog's `name(args)`
  form) → `unknown tool` error. Fix: `parseAgentAction` strips a
  trailing call suffix (`(...)`) from the tool name. **Verified:** the
  loop ran `storage()` → the result row
  `← {"total_gib":"51.58","free_gib":"34.73","used_gib":"16.85"}`.
- **The completion timeout:** the Pixel 3 CPU runs Qwen3-4B at ~4 tok/s
  (measured: 466 tokens in 121.8 s) — the 180 s completion cap cancelled
  a live step. Bumped to 300 s (`LLAMA_COMPLETION_TIMEOUT_MS`).

## Session state at pause (2027-01-01 evening)

- Branch `concierge-guru-lock` @ `e70e83c8` (gates green: jest 29/498,
  tsc pre-existing only, eslint 0 errors, gate-10 251/0).
- Android build `53248267066` (the 300 s completion timeout, commit
  `b34c87ef`) was IN PROGRESS at the pause; the prior build
  `53246813320` carries the `parseAgentAction` fix (APK `4fe1f783…` on
  the Pixel 3).
- Rootz build `53245678685` carries the shell_v2 raw service fix (APK
  `b700c073…` on the Pixel 3) — llama-server RUNNING.
- The relay-shell live test: DEFERRED by the owner ("let's NOT test the
  relay right now") — the account (tail 6491) has no active plan
  (`rootz_lite_days=0`, `rootz_pro_days=0`, `guru_balance=0`);
  `POST /v1/relay/devices/list` → `plan_required`. Needs an active Rootz
  LITE/PRO plan + the client-approval ceremony tap.
- The mDNS quirk (must know): the Rootz app's discovery finds the
  `_adb-tls-connect._tcp` endpoint only after a Wireless-debugging
  off/on toggle; start the Rootz app's discovery FIRST (broadcast
  SETUP_STATUS), THEN toggle, THEN act (SETUP_LLAMA / START_LLAMA).

## Not yet verified on device

- The full Rootz-app setup run (the Rootz app paired over wireless
  debugging → SETUP_LLAMA → download/extract/push → the progress
  broadcasts filling the gauges). The Rootz app must be paired (its own
  pairing UI) first — the gauge shows "Not connected" until then.
- The relay-shell tools live (needs a paired relay device + the
  approved relay client ceremony — the Terminal screen's flow).
