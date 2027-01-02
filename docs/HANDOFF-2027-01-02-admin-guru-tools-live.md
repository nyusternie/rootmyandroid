# HANDOFF — Admin KB update: GURU tools are LIVE (2027-01-02)

**To:** the admin lane (rootmyandroid-admin — the KB / Guru prompts).
**From:** the web/android/api lanes (rootmyandroid + rootmyandroid-api).
**Why:** the GURU agent tools (Phase c) shipped — the KB entry #58 ("The
on-device AI model (Qwen) — running it without root") says *"only the
Qwen lane runs tools (GURUs do not)"*. That line is now STALE: **Hazel,
Sage and The Elder can call tools too.**

---

## 1. What shipped (api `6114d09`, rootmyandroid branch
`concierge-guru-lock` @ `4380642f`)

**The provider tool loop** (rootmyandroid-api `src/lib/agents.js`
`providerChat` + `src/lib/agent-tools.js`): the answering provider calls
now carry the OpenAI `tools` catalog; the model may reply with
`tool_calls`; each call runs; the assistant `tool_calls` message + the
`role:'tool'` result are appended and the provider is called again.

- **MAX_TOOL_ROUNDS = 3** — the last round drops the tools so the model
  must answer in text.
- A provider that refuses the tool schema (400/422 on round 0) is
  retried once **without** tools (the pre-tools baseline).
- Usage sums across every provider call of the turn (the receipt stays
  honest).
- Wired on: **Hazel** (free lane), the **assisted** agent (Sage/Elder),
  and the **automated** Sage execution leg.

## 2. The tool catalog

**Server tools** (run inside the worker):
- `web_fetch` — fetch a public http(s) page, readable text (4000 chars
  cap, 8 s timeout; SSRF-guarded — loopback/private/internal refused).
- `kb_search` — search the `guru_knowledge` table (the same table the
  turn context loads from; 5 hits, 4000 chars cap).

**Device tools** (the app-executor bridge — the Root My Android app runs
them through its own `agent-tools.ts` registry):
- `device_facts`, `storage`, `health`, `apps_list`, `app_detail`,
  `components`, `firewall_state`, `cleanup_list`, `corpses`, `read`,
  `privacy_status`.

**NOT exposed to the GURUs:** `write`, `edit`, `bash` (no shell, no
writes from a cloud turn). `read` rides the relay (plan-gated).

## 2b. LIVE VERIFICATION (Pixel 3, 2027-01-02)

Asked in the Concierge composer (the free Hazel lane, composer-lane
message → the Hazel auto-respond): **"How much storage is free on my
phone?"**

- The turn parked the `storage` device tool on the pending row
  (`pending_guru.tool_call`).
- The app's Concierge poll ran the tool through its own `agent-tools.ts`
  registry and POSTed the result to `/guru/tool-result`.
- Hazel answered: **"You've got 34.68 GiB free out of 51.58 GiB total —
  about 16.90 GiB in use. Something else worth knowing: …"** — matching
  the device's real storage tool output (total 51.58 GiB, free ~34.7 GiB,
  used ~16.9 GiB).
- The app must stay open on the Concierge tab while the turn waits (the
  poll is every 4 s; the server waits 45 s for the device's answer).

## 3. How the device-tool bridge works (for the KB answers)

1. The turn PARKS the call on the pending `support_guru_turns` row
   (`tool_call_json`).
2. The app's Concierge poll sees `pending_guru.tool_call`
   (`{ id, name, args }`), runs the tool through `runAgentTool`, and
   POSTs the result to
   `POST /v1/support/conversations/{id}/guru/tool-result`
   (`{ id, result }`, visitor bearer).
3. The waiting turn reads the result, feeds it to the model as a
   `role:'tool'` message and clears the parked call.

**The 45-second window:** the server waits up to 45 s for the app's
answer. **The app must be open on the Concierge tab (polling) to answer
a device tool** — if the app is closed or not polling, the tool returns
`error: the device did not answer (the app is not connected or not
polling this conversation)` and the model answers from what it has
(usually the KB + its knowledge — it does NOT guess device facts).

## 4. What the KB should now say

- **Hazel / Sage / The Elder CAN run tools** — the server tools always;
  the device tools when the Root My Android app is open on the Concierge
  tab.
- The GURUs never run `bash` / `write` / `edit` — the device tools are
  read-only (plus `read`).
- A device tool that times out means the app was not open/polling —
  not that the device has no data.
- The local Qwen lane still runs its own tools on the phone (free,
  on-device); the GURU tools run server-side + via the app bridge
  (Hazel free; Sage/Elder GURU-billed or plan-covered).

## 5. KB entries to update (admin lane)

- **#58 "The on-device AI model (Qwen) — running it without root"** —
  replace the "only the Qwen lane runs tools (GURUs do not)" line with
  the new truth above.
- Optionally add a short entry: *"Guru tools — what Hazel/Sage/The Elder
  can look up"* (the catalog + the 45 s app-open rule).

## 6. Reference

- `rootmyandroid-api/src/lib/agent-tools.js` — the catalog + the
  server runners + `runDeviceToolBridge`.
- `rootmyandroid-api/src/lib/agents.js` — the `providerChat` tool loop +
  the `toolOpts` wiring in `runAgentTurnLadder`.
- `rootmyandroid-api/src/lib/support.js` — `tool_call_json` /
  `tool_result_json` columns + `postGuruToolResult`.
- `rootmyandroid-api/src/index.js` — `POST .../guru/tool-result`.
- `rootmyandroid/apps/android/screens/ConciergeScreen.tsx` — the app
  executor in the poll.
- `rootmyandroid/apps/android/concierge.ts` — `PendingGuru.tool_call` +
  `postGuruToolResult`.
