<!-- docs/HANDOFF-2027-01-01-pixel3-test-guru-lock-harness-eval.md -->
# HANDOFF — 2027-01-01 — the Pixel 3 (non-rooted) test + the Concierge GURU-lock order + the Terminal 402 fix + the Agent Harness evaluation

**Branch:** `concierge-guru-lock` (off master `540abeb8`; commits `b0bafc59` + `b3aa7c12`; NOT merged — review pending)
**Device:** Pixel 3 (blueline, serial `8CHX1PEQ1`, Android 12 / SDK 31, build SP1A.210812.016.C2)

## 1. The Pixel 3 state (verified on-device)

- `ro.boot.flash.locked=0` · `ro.boot.verifiedbootstate=orange` · `ro.boot.vbmeta.device_state=unlocked`
- KernelSU Next is installed (`com.rifsxd.ksunext`), `su -c id` from adb shell = `uid=0 … context=u:r:ksu:s0`, module `/data/adb/modules/rma_bootanimation` present.
- The KernelSU allowlist carries only `com.android.shell` — **the app has no root grant**. The app's scan reads `Rooted: No` / `Integrity: Failing (unlocked bootloader)`; every root-gated screen shows its honest non-rooted state.
- So "non-rooted" is true only for the app's root grant — the device itself carries KernelSU Next.

## 2. The v27.1.3 walkthrough (the release build, sha256 `dbd7ee8a…`)

- Installed via `adb push` → `pm install -r` (sha256 verified both hops); `dumpsys` → versionCode `20270103` / versionName `27.1.3`.
- **Scan:** Pixel 3 (blueline) · Android 12 (SDK 31) · Build SP1A.210812.016.C2 · Bootloader Unlocked · Rooted No · Integrity Failing → DEVICE READINESS CERTIFICATE: READY TO ROOT! · UPGRADE TO ROOTZ (LITE $2.00 / PRO $15.00) · Manual Root / Assisted Root · BUILD DETAILS · DEVICE PROPERTIES (616).
- **Devices:** YOUR DEVICES (Google Pixel 3 · THIS DEVICE ✓ · Not synced yet) · DEVICE DETAILS (1.7 GiB/3.5 GiB RAM, 43.3 GB free, 90% battery, Root `no rootzd`, 247 apps, VPN Firewall off) · TOOLKIT (Integrity Auditor → Scan tab, Root & ROM, Root Another Device, Master Key) · REMOTE (Sync Clients → ROOTZD UNREACHABLE · `su unavailable (is root enabled?)`).
- **Root & ROM:** back row `‹ DEVICES`; Integrity Auditor, Rooting Guide, Bootloader Guide, Logcat Guide; DEVICE HEALTH (Health Monitor: Battery 90% · 25.7°C · good; Storage Manager 8.3 GB used of 51.6 GB); ROOTZ → Install Rootz.
- **Master Key:** BETA banner, 4 steps, "Waiting for a connection…", Knox truth, Lost & found, BACK.
- **Agent Harness:** STOPPED, Runtime `llama.cpp unknown`, Threads 8, Device Pixel 3 · Android 12, RAM 1.72/3.50 GiB; START LLAMA-SERVER → "No root — the Rootz app starts llama-server on demand over wireless ADB. Open Rootz, pair this phone, then connect from rootmyandroid.com/harness."; BYO AI Provider → Rootz PRO gate + UPGRADE TO ROOTZ PRO.
- **Concierge:** greeting; personas Hazel FREE SUPPORT · Qwen ON-DEVICE · Sage GURU-BILLED · The Elder PREMIUM; RUN THE FREE SCAN / UPGRADE TO ROOTZ; Qwen opens LOCAL AI HARNESS (Qwen · STOPPED) with the same no-root note.
- **Hazel round-trip:** picked Hazel → typed "How to root my Pixel 3?" → ASK HAZEL → conversation created (CONVERSATIONS (1), thread title "How to root my Pixel 3?"); the reply rows rendered (choice rows TOP UP WITH CRYPTO / EARN GURU — REFER FRIENDS + the team-away email nudge).
- **Discover:** feed only — no Web Browser URL panel, no Root & ROM (the owner order verified live).
- **Apps:** AI & Automation (Agent Harness) · Packages (App Manager, Components) · Network (Firewall & Package Control) · Privacy (Privacy Lockdown, Tracker Scan) · Storage (Disk Cleanup, CorpseFinder) · Files (File Manager) · Guardian (console, App Manager, Monitoring consent, Media & camera roll, Set up a device) · Remote (Terminal).
- **App Manager:** "Per-app data sizes need root with the rootzd module installed." · 247 INSTALLED (2 USER, 245 SYSTEM, 44 UPDATED SYSTEM) · sizes `—` · RETRY… (ROOTZD).
- **Firewall:** Tier `local VPN (not enforcing)` · Active network Wi-Fi · Blocked right now 0 apps.
- **Tracker Scan:** 432 signatures · Exodus Privacy · AGPL-3.0 · version `bf6922f7c95c…`; SCAN USER APPS → 2 scanned, 0 with trackers, 2 clean.
- **Privacy Lockdown:** RIGHT NOW all UNKNOWN (no root); MANUAL TOGGLES note: "Local writes need rootzd (root tier). Without root, the same toggles ride the relay lane — each one approved by you on this phone."
- **Disk Cleanup:** "Per-app cache clearing needs root with the rootzd module installed…"; RETRY LOADING CACHE STATE WITH ROOT (ROOTZD).
- **File Manager:** tabs "Browse with root" (SYSTEM — NEEDS ROOTZD) / "Browse your storage" (YOUR STORAGE (NO ROOT)); CHOOSE FOLDER; "Nothing loaded yet."; read-only note.
- **Guardian Angel console:** ACCOUNT panel shows the stored account display-only (editable=false); "No devices on this account yet"; DEVICE name/paired/device_id `—`.
- **Crypto rail:** Plans → UPGRADE TO LITE → CHOOSE HOW TO PAY (PAY WITH PAYPAL / CARD · PAY WITH CRYPTO) → coin sheet (BTC/XMR/ZEC/BCH/LTC + ticker) → LTC → deposit sheet: address, `Amount: 0.04929505 LTC (2 USD)`, `Expires: …`, **OPEN WALLET** → "No wallet app answered — copy the address and send manually."
- **Install Rootz flow:** Install Rootz → system "Install unknown apps" → Allow → back → Install Rootz again → system installer "Rootz — Do you want to install this app?" → Install → "App installed." → **Rootz 26.12.21 (versionCode 20261221) installed**; re-entering Root & ROM shows "Rootz Installed — Version 26.12.21 is installed on this phone." + Open Rootz. (The row stays "Installer opened…" until the screen is re-entered — a small refresh gap.)

### Findings from the walkthrough

1. **Terminal 402** — `POST /v1/relay/devices/list` answers HTTP 402 `plan_required` on a free account; the screen showed the generic "Could not load devices. Retry in a moment." **Fixed** on the branch (`b3aa7c12`): `listFailureKey(status)` in `terminal.ts` (jest-pinned) maps 402 → `term_err_plan_required` → "The relay needs an active Rootz plan — see the plans, then retry." + the **SEE THE PLANS** CTA (`openPricing`). Verified live on the Pixel 3 (build `d54848f3…`).
2. **Install Rootz row state** — stays "Installer opened. Confirm the install on the phone." after install until the screen is re-entered (the status probe runs on mount only). Left as-is.
3. **The Elder's tag** renders `PREMIUM` (the existing `concierge_guru_premium` key, untouched by the FREE SUPPORT / ON-DEVICE / GURU-BILLED order) — **RESOLVED (owner ruling 2027-01-01): keep PREMIUM** — "SO WE DO NOT BREAK THE BILLING TIERS": the Elder's tier (TEE/kimi-k3, charge 3145 / 315 / 16150 nUSD/tok) stays distinct from Sage's GURU-BILLED (TEE/glm-5.3-flash, 255 / 51 / 850). A GURU-BILLED change was made (`070316bf`) and reverted (`5a3dd831`); the tree equals `b3aa7c12`.

## 3. The Concierge GURU-lock order (owner order 2027-01-01)

Owner: "Sage and The Elder should be GREY'D OUT, when there is NO `GURU` and NO active plan" + "they should trigger a BOTTOM SHEET message with a CTA" + "only when disabled".

- `concierge.ts`: pure `gurusLockedOf({ signedIn, guruSupported, guruBalance, balanceZero, hasActivePlan })` — locked only when signed in + supported + (balanceZero OR the account balance reads zero) + `hasActivePlan === false`; unknown (null) never locks (fail-open). Jest-pinned (2 tests).
- `PersonaPicker.tsx`: new `gurusLocked` prop; Sage/The Elder render greyed (`borderColor m3.outlineVariant`, `backgroundColor surfaceContainerHighest`, `opacity 0.55`, `text-outline` labels); the cards stay pressable.
- `ConciergeScreen.tsx`: new props `guruBalance` + `hasActivePlan` (from App.tsx: `guruBalance`, `planDays === null ? null : planDays.length > 0`); a locked Sage/The Elder tap opens `ConfirmSheet` ("GURU ENERGY NEEDED" · message with the web top-up URL · **SEE PLANS** → `openPricing()`); rendered in BOTH the cloud lane and the Local AI Harness lane (the same intercept on `onPickPersona`).
- `LocalHarnessChat.tsx`: `gurusLocked` passed through to its PersonaPicker.
- i18n ×7: `concierge_guru_locked_title` / `_msg` / `_cta`.
- Gates (namecheap): tsc only the pre-existing `usb-host.ts(264,47)`; jest 23 suites / 413 tests; eslint 0 errors; gate-10 242 controls / 0 dead.
- Build_only `53186487168` (b0bafc59) + `53188499479` (b3aa7c12) green; Pixel 3 verified: pixel-sampled locked cards (border (44,50,45) = outlineVariant at 0.55 vs unlocked (0,240,255) cyan; bg (20,29,31) vs (18,29,35)); tapping Sage/The Elder opens the sheet; SEE PLANS opens PLANS; the Local AI Harness picker shows the same sheet.

## 4. Agent Harness evaluation (owner question: a Pi.dev-like on-device agent)

**What exists today (facts from the repo):**

- `screens/LocalHarnessChat.tsx` — a chat lane inside Concierge; `POST 127.0.0.1:8399/completion` with a ChatML prompt (`buildChatMlPrompt`, `harness.ts`), the device-evidence block prepended (`evidenceBlock`), a light markdown renderer, a persisted local thread (`concierge_local_chat`, cap 40), a per-second thinking ticker, Start llama-server, Clear Chat, OPTIONS sheet.
- `harness.ts` — `HARNESS_SYSTEM_PROMPT` = "You are the Rootz Agent on this Android device. Answer concisely and do not claim to have run commands. You may explain device evidence."; `completionBody` (temp 0.6, n_predict 256, cache_prompt, stops); 20 messages × 4000 chars, 12000-char prompt cap.
- `harness-client.ts` — /health, /props, /completion (non-streaming), start via `RootzdLaneModule.startLlamaServer()` (su spawn) → `requestRootzStartLlama()` (Rootz app broadcast over wireless ADB) → honest no-root error; /health poll up to 180 s.
- `provider.ts` — Bring Your Own AI Provider (Rootz PRO): OpenAI-compatible `POST {baseUrl}/chat/completions` `{model, messages, temperature, max_tokens}` → `choices[0].message.content` — chat only, no tools.
- Runtime (measured): `/data/local/tmp/llama/llama-server` + `Qwen_Qwen3-4B-Instruct-2507-Q4_K_M.gguf`, `taskset ff … -t 8 -c 4096 --host 127.0.0.1 --port 8399` (Rootz app `RelayDaemon.kt:670` / `StartLlamaReceiver.kt:32`).
- `screens/HarnessScreen.tsx` — status (STOPPED), model/runtime/context/threads/device/RAM/battery, REFRESH, START LLAMA-SERVER, BYO provider panel (Rootz PRO gate).
- The web `/harness` + the Rootz relay `execModel` path (ChatML /completion, same prompt family).
- **The measured agent history** (`docs/HANDOFF-2026-11-12-on-device-agent-harness.md`): a ChatML loop over /completion driving a guarded shell exists as `apps/rootzd/tools/agent-demo.mjs` (JSON action per turn: `{"tool":"shell","cmd":…}` or `{"done":…}`; the CommandGuard mirror; temp 0.6 + a repeat guard completes a 5-item audit in 6–9 turns; greedy temp 0 loops; run 5 produced a false negative "no root" on a rooted phone; rule: treat every unsupported negative as "unknown").
- The app's native tool surface already exists: `AppsModule` (listApps, getAppDetail, uninstallApp, rootzdApps, rootzdAppDetail, rootzdFirewallList/Block/Allow, rootzdPkgDisable/Enable/Stop, compsList, rootzdCompDisable/Enable, rootzdCleanupList/Clear, rootzdCorpses, rootzdFsList, rootzdFsRead), `AuditModule` (getHealth, getHarnessDevice, getStorage, collectBackupAudit, …), PrivacyModule, TrackersScannerModule, SafFilesModule, the Terminal (E2E relay shell, Rootz PRO, CommandGuard approvals).

**Gap to a Pi.dev-like experience:** the harness is chat-only — no tool protocol, no loop, no task/plan state, no approvals, no streaming, and the system prompt explicitly forbids claiming actions.

**Proposed path (phased, smallest first):**

- **Phase 1 — the loop + read-only tools (in-app, `LocalHarnessChat`):**
  - A pure agent core (`agent.ts`): a bounded loop (max N steps, e.g. 8) over the llama-server: build the prompt (system + tool catalog + rolling transcript + tool results), parse ONE JSON action per turn (`{"tool":"<name>","args":{…}}` / `{"done":"<summary>"}` — the agent-demo protocol already proven at temp 0.6), execute the tool through a registry, append the result, repeat; a repeat-guard + a step cap; temp 0.6; the "unsupported negative = unknown" rule.
  - Tool registry (read-only first, compact schemas): `device_facts` (scan/getprop snapshot), `list_apps`, `app_detail`, `trackers_scan`, `list_components`, `firewall_state`, `disk_cleanup_list`, `corpses`, `fs_list`, `fs_read` (SafFiles / rootzd when rooted), `device_health`, `harness_status`.
  - Context: the 4096-token cap is the binding constraint — keep the tool catalog ≤ ~600 tokens (short names + one-line args), cap tool results (truncate to ~400 chars), summarize older turns, drop the evidence block into a tool result instead of always-on.
  - UI (an agent task view): a task view inside the chat — the plan/steps, each tool call as a row (name + args, result collapsible), the thinking timer, Stop/Cancel, and the final answer; stream the completion (llama-server SSE) for the live feel.
  - System prompt: replace "do not claim to have run commands" with the tool contract (the model may call tools; report only tool results; never invent).
- **Phase 2 — actions behind approvals:**
  - Wire the existing guarded actions (firewall block/allow, package disable/enable/stop, component toggles, cache clear) through a tool approval sheet (ConfirmSheet) mirroring CommandGuard's classes (CAUTION once/always/deny; DANGEROUS always/deny; DESTRUCTIVE never on relay); read-only tools auto-run.
  - Reuse the relay/rootzd guard semantics when rooted; on non-rooted the same features ride the local VPN tier or the relay lane (approved on-phone).
  - A task/plan model: the model emits `{"plan":[…]}`, the UI renders the checklist and ticks items as tool results land (the todo-list pattern).
- **Phase 3 — parity + memory:**
  - The same loop on the BYO provider lane (OpenAI-compatible `tools` field when the provider supports it; JSON fallback otherwise) and in the Rootz daemon's `execModel` so the web `/harness` gets tasks too.
  - Session memory: keep the task transcript; a compact summary for new turns; "resume task".
- **Verify first:** on the rooted device, check whether the installed llama-server build serves `/v1/chat/completions` with `tools` and whether the Qwen3-4B-Instruct-2507 chat template emits tool calls natively — if not, the JSON-action protocol over `/completion` (agent-demo) is the fallback that is already measured to work at temp 0.6.

**Do not:** rely on the model alone for verification — the 2026-11-12 measurements showed false negatives; the driver/tool layer must re-probe negatives and mark "unknown".

---

**2027-01-01 follow-up:** the Master Key wire fixes (F1–F6 from the protocol
review) landed in BOTH twins — web master `67d805be` (Web CI `53199852719`
green) and the Android branch `concierge-guru-lock` @ `49efc0a7` (build_only
`53197972889` green, APK `33bfb67d…` on the Pixel 3) — see
docs/HANDOFF-2027-01-01-master-key-wire-fix.md. The GURU Energy top-up
screen + Concierge text size + Hazel GUEST SERVICES wave: see
docs/HANDOFF-2027-01-01-guru-energy-screen-text-size.md.

---

**2027-01-01 status — Phase 1 + 2 LANDED (branch `concierge-guru-lock` @
`c973ce93`, build_only `53208030024`, APK `05e7252a…` on the Pixel 3):**
see docs/HANDOFF-2027-01-01-agent-tools-local.md. Deltas from the plan
above:
- Phase 1 tools shipped as `device_facts`, `storage`, `health`,
  `apps_list`, `app_detail`, `components`, `firewall_state`,
  `cleanup_list`, `corpses`, `fs_list`, `fs_read`, `privacy_status`
  (`trackers_scan` / `harness_status` are NOT in the first cut).
- Phase 2 shipped as `web_fetch` (SSRF-guarded public http(s) only) +
  `shell` (the CommandGuard mirror in command-guard.ts: SAFE runs,
  CAUTION/DANGEROUS via the ConfirmSheet approval, DESTRUCTIVE refused)
  via the new `RootzdLaneModule.runShell` (su -c, 15 s).
- Still open: the live agent run on a device with llama-server (none on
  the Pixel 3; the Pixel 5 not attached); the llama-server
  /v1/chat/completions `tools` check; the Phase 3 BYO provider parity;
  (c) the GURU server-side tools + the app-executor bridge.
