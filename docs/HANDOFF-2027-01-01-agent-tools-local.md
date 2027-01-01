<!-- docs/HANDOFF-2027-01-01-agent-tools-local.md -->
# HANDOFF — 2027-01-01 — the on-device agent loop + read-only tool registry (Phase 1) + web_fetch + the guarded shell (Phase 2) — the Concierge Local AI Harness lane

**Owner order:** "the BIGGER TASK is to enable TOOLS for our AI agents … within the Concierge — so if you want to know disk size, you can run `bash`, if you need to query a website, you can do that too … i need to know how to get the LOCAL AGENT and our GURUS to be able to execute tool commands" → approved the plan "(a) the local agent loop + read-only registry → (b) web_fetch + guarded shell behind approvals → (c) GURU server-side tools + the app-executor bridge" with "PERFECT! LET'S PROCEED!!". The two references the owner named are NOT recorded (inspiration-source hygiene law); the earlier "Pi-like" wording in the 2027-01-01 harness-eval handoff + AGENTS was scrubbed in the same commit.

**Branch:** `concierge-guru-lock` @ `c973ce93` (NOT merged).
**Build:** build_only `53208030024` green → APK sha256 `05e7252afcf1250688e390511056995c7c6bd902c1f514cf50f9b658eab594c1` (16,564,111 B), installed on the Pixel 3 (`8CHX1PEQ1`, sha256 verified on device); app launched; Concierge → Qwen → LOCAL AI HARNESS renders (`Qwen · STOPPED`, START LLAMA-SERVER, the empty state).
**Gates (apecsdev-namecheap VM, /tmp/gate-harness @ c973ce9):** jest 27 suites / 481 tests green; tsc only the pre-existing `usb-host.ts(264,47)` TS2345; eslint 0 errors on the changed files (8 warnings); gate-10 253 controls / 0 dead.

## (a) The local agent loop + read-only tool registry

### `apps/android/agent.ts` (NEW, pure)
- `AGENT_MAX_STEPS = 8`, `AGENT_RESULT_CAP = 400`, `AGENT_SYSTEM_PROMPT` (the tool contract: one JSON object per turn — `{"tool":"<name>","args":{...}}` or `{"done":"<summary>"}`; report only tool values; error/empty → unknown; never repeat a call; done only when you can answer).
- `extractJsonObject` (the agent-demo balanced-brace parser — braces inside strings ignored), `parseAgentAction` (tool | done | null), `actionKey` (sorted-args repeat-guard key), `truncateResult` (whitespace collapse + cap), `toolCatalogText`, `buildAgentPrompt` (ChatML: system + catalog + history + transcript, ends `<|im_start|>assistant\n`; trims the oldest history first, then the oldest transcript step pair, to fit `HARNESS_MAX_PROMPT_CHARS` 12000; the goal always stays), `runAgentLoop(goal, {complete, runTool, specs, history, maxSteps, resultCap, onStep})` → `{ok, summary, steps, reason?: 'cap'|'complete_failed'|'prompt_too_long'}`, `formatAgentStep`, the `AgentStep` union (action/result/error/invalid/done).
- The loop feeds every failure back to the model as an error result: unknown tool, repeat refused, tool throw, malformed reply (corrective error).
- Tests: `__tests__/agent.test.ts`.

### `apps/android/agent-tools.ts` (NEW)
- The read-only registry over EXISTING native modules (no new native code): `device_facts` (AuditModule.getHarnessDevice), `storage` (getStorage → GiB), `health` (getHealth), `apps_list(query?, limit?)` (AppsModule.listApps), `app_detail(pkg)`, `components(pkg)` (compsList), `firewall_state` (rootzdFirewallList), `cleanup_list` (rootzdCleanupList), `corpses` (rootzdCorpses), `fs_list(path)`, `fs_read(path)` (rootzdFsList/Read), `privacy_status` (PrivacyModule.status), plus `web_fetch` and `shell` (see (b)).
- `runAgentTool(name, args)` → string; unknown → `error: unknown tool "…"`; thrown → `error: …`.
- Tests: `__tests__/agent-tools.test.ts` (mocked modules).

### `apps/android/screens/LocalHarnessChat.tsx`
- The local llama lane now runs the agent loop (the BYO provider lane unchanged): `runAgentLoop(text, {specs: AGENT_TOOL_SPECS, history: prior 8, complete: requestCompletion, runTool: runAgentTool, onStep})`; the outcome summary becomes the assistant message; failure → `agent_no_answer` / `harness_too_long` / `harness_chat_error`.
- The run's steps render in the chat footer as mono rows (`→ tool(args)`, `← result`, `! error`, `? raw`, `done` skipped); transient (the persisted chat keeps the final answer only).

## (b) web_fetch + the guarded shell

### `apps/android/webfetch.ts` (NEW, pure)
- `fetchHost`, `isFetchableUrl` (SSRF wall: http/https + public host only — no localhost/.localhost/.local/.internal, no 127/10/0/172.16-31/192.168/169.254, no ::1/fe80/fc/fd), `htmlToText` (strip script/style/noscript/comments/tags + entities), `formatFetchResult` (cap 4000), `WEB_FETCH_TIMEOUT_MS` 8000.
- The `web_fetch` tool: fetch GET with the abort timer; non-ok → `http <status>`; result = `url → text`.
- Tests: `__tests__/webfetch.test.ts`.

### `apps/android/command-guard.ts` (NEW, pure) — the app-side CommandGuard MIRROR (CommandGuard.kt / guard.rs / agent-demo.mjs — 1:1)
- `splitSegments` (quotes respected; `;` `|` `||` `&&`), `stripEnvAssignments`, `classifyCommand`, `decideCommand` → `{risk, allow, needsApproval, findings}` (max risk across segments).
- Rules: the full agent-demo list (destructive: pm clear/uninstall, rm -r/-f, dd of=, mkfs, wipe, fastboot, recovery --wipe, rootzd account; dangerous: rm, am force-stop, pm disable-user, kill, mount, iptables, ip6tables; caution: settings put, setprop, device_config put, appops set, pm enable, pm suspend/trim, svc, cmd sensor_privacy/nfc/power set-mode/connectivity airplane-mode, rootzd privacy set, reboot, logcat -c, input, su, sh/bash/.sh).
- Tests: `__tests__/command-guard.test.ts`.

### The `shell` tool + approval
- `agent-tools.ts`: `setAgentApprovalHandler(fn)` (the ConfirmSheet-backed hook; none registered = fail-closed). `shell(cmd)`: DESTRUCTIVE → refused (reason); CAUTION/DANGEROUS → `approvalHandler(cmd, reason, risk)` → denied = `refused by the user`; then `RootzdLaneModule.runShell(cmd)`.
- `RootzdLaneModule.kt`: new `runShell(cmd, promise)` — `su -c "<cmd> 2>&1"` 15 s cap (rejects SHELL_INVALID / SHELL_TIMEOUT / SHELL_UNAVAILABLE).
- `shared.tsx`: `runShell(cmd: string): Promise<string>` added to the RootzdLaneModule type.
- `LocalHarnessChat.tsx`: registers the approval handler on mount (a pending approval is denied on unmount), renders `ConfirmSheet` (title `agent_approve_title`, confirm `agent_approve_run`, message = cmd + reason).
- i18n ×7: `agent_no_answer`, `agent_approve_title`, `agent_approve_run`.

## Not verified on device

- The local agent run needs llama-server on the phone (the Pixel 3 has no `/data/local/tmp/llama`; the Pixel 5 is not attached). The loop is jest-covered (481 tests) and the UI renders; the first live run + the `llama-server /v1/chat/completions` `tools` check remain.
- The guarded shell needs root (su) — the Pixel 3's KernelSU allowlist has only `com.android.shell` (the app has no root grant).

## Next — (c) the GURUs + the app-executor bridge

1. Server-side GURU tools: add `tools` to the api `providerChat` body, accumulate `delta.tool_calls` in the SSE reader, run the tool in the worker (web fetch, KB search, plan/account lookups), append the `role:'tool'` message and re-call the model in a capped loop (the turn deadline + the ledger cover the extra calls). Verify whether the provider models accept `tools`; the fallback is the JSON-action protocol in the system prompt.
2. The app-executor bridge: the GURU turn returns a tool-call directive → the app runs it locally through the same registry → posts the result back into the turn (works on non-rooted phones for the app-level tools).
3. BYO provider agent parity (Phase 3): the same loop over `{baseUrl}/chat/completions` with the `tools` field when supported, JSON fallback otherwise; the daemon `execModel` parity for the web /harness.
