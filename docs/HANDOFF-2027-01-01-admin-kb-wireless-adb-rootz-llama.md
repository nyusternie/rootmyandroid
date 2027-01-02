# HANDOFF — Admin KB training: Wireless ADB + Rootz → llama-server (2027-01-01)

**Owner order (2027-01-01):** "NEED A HANDOFF FOR THE ADMIN TEAM TO TRAIN
THE KB WITH THE WIRELESS ADB + ROOTZ PROCESS TO START LLAMA-SERVER".

**To:** the admin lane (rootmyandroid-admin — the KB / Guru prompts).
**From:** the web/android lane (rootmyandroid).
**Status of the flow:** verified end-to-end on the Pixel 3 (blueline,
Android 12, NON-root) on 2027-01-01 — the setup gauges filled, the
Rootz app started llama-server, `/health` → `{"status":"ok"}`, the
local agent loop ran a real tool call.

---

## 1. What the user wants to do (the short story)

Run the **on-device AI model (Qwen3-4B)** on a phone **without root**:

1. Install the **Rootz app** (it owns the wireless-ADB stack).
2. Pair **wireless debugging** once (the 6-digit pairing code).
3. In the Root My Android app: **Apps → Agent Harness → Download + install
   llama-server** (≈2.6 GB) → **Start llama-server**.
4. Chat with **Qwen** in **Concierge** (the on-device persona).

The Root My Android app is a **thin client**: it sends explicit broadcasts
to the Rootz app and shows the progress gauges. **No `su` / no root is
used** — the Rootz app drives the phone's own wireless-ADB endpoint.

---

## 2. The exact UI path (the words the KB should use)

### Root My Android app — the Agent Harness screen

**Apps tab → Agent Harness** (header: `AGENT HARNESS`; subtitle "Run the
on-device AI model — the engine behind the Local AI Harness chat in
Concierge.").

- **ON-DEVICE MODEL** panel: Status (`RUNNING` / `STOPPED` / checking),
  Model `Qwen3-4B-Instruct-2507 (Q4_K_M)`, Runtime
  `llama.cpp b13895-af9545a50`, Context `4096`, Threads `8`.
- **SETUP** panel — the five gauges:
  1. **Wireless ADB** — `Connected` (with the endpoint) or `Not connected
     — pair wireless debugging in Rootz`.
  2. **llama-server binary** — 0–100 %.
  3. **Model (Qwen3-4B)** — 0–100 %.
  4. **Install** — 0–100 %.
  5. **llama-server** — 0–100 %.
  - Note: `~2.6 GB download — Wi-Fi recommended (llama-server 89 MB +
    model 2.5 GB).`
  - Button: **Download + install llama-server** (phases: Downloading
    llama-server → Extracting → Downloading the model → Installing →
    Installed; error → Setup failed).
- **Start llama-server** button (yellow) — starts the server when the
  setup is installed.

### The Rootz app (launcher-less by design)

- Package: `com.rootmyandroid.rootz`; rolling APK from the
  `rootz-preview-apk` release (`rootz.apk`).
- **Install it from the main app:** **Devices tab → Rootz → Rootz App
  (rootz)** (the existing Rootz installer — rolling `rootz.apk`, pinned
  signer, system installer).
- **It has NO launcher icon** (owner order 2026-11-25, option B: a
  daemon should not sit in the app drawer). Open it from **Devices →
  Rootz → Rootz App (rootz)** (when installed, the row opens
  `com.rootmyandroid.rootz/.MainActivity`) or from its notification
  ("Rootz — Tap to open").
- **Pairing:** the Rootz app pairs with the phone's Wireless debugging
  endpoint (the 6-digit pairing code from Settings → System → Developer
  options → Wireless debugging → "Pair device with pairing code").
  Pairing is once per phone.

### Concierge — the Qwen lane

- **Concierge tab → the Qwen persona** (the persona row: Hazel · Qwen ·
  Sage · The Elder).
- The lane's header reads **CONCIERGE**; below it: **`Qwen · RUNNING`**
  (or `Qwen · STOPPED`).
- Empty state: "Ask the on-device model about this phone." / "On-device
  model · free · nothing leaves the phone".
- The model can call **local device tools** (device facts, storage,
  health, apps list, app detail, components, firewall state, cleanup
  list, corpses, privacy status, web fetch). `write` / `edit` ask for
  confirmation; the relay tools (`read` / `write` / `edit` / `bash`)
  need an active Rootz LITE/PRO plan.
- A **CANCEL** button (magenta) appears while a request is in flight.
- The chat is stored on the phone (`concierge_local_chat`, cap 40
  messages); **OPTIONS → Clear Chat** wipes it.

---

## 3. What happens under the hood (for the KB answers)

1. **Wireless ADB pairing** — the Rootz app advertises over mDNS
   (`_adb-tls-connect._tcp`), resolves the phone's own endpoint, pairs
   with SPAKE2 + TLS, stores the key.
   - **Known quirk:** the Rootz app's discovery finds the endpoint only
     after a **Wireless-debugging off/on toggle** (the phone re-announces
     on the state change). Its discovery watchdog restarts every 10 s
     (×6).
2. **Download + install** — the Rootz app downloads:
   - llama.cpp **b13895** android-arm64 (≈89.5 MB tarball) → extracts
     `llama-server` + `*.so`;
   - the model **Qwen3-4B-Instruct-2507 Q4_K_M** (2,497,281,120 B,
     ≈2.5 GB) → saved in the Rootz app's external files dir
     (`/sdcard/Android/data/com.rootmyandroid.rootz/files/llama/`);
   - pushes the binary + libs (18 files) to **`/data/local/tmp/llama`**
     over the wireless-ADB sync connection (≈25 MB/s).
3. **Start llama-server** — the Rootz app runs it over the wireless-ADB
   shell (`shell,v2,raw`, no pty):
   `LD_LIBRARY_PATH=/data/local/tmp/llama setsid nohup taskset ff
   /data/local/tmp/llama/llama-server -m <model> -t 8 -c 4096 --host
   127.0.0.1 --port 8399 > /data/local/tmp/llama/llama-server-rootz.log
   2>&1 </dev/null &`.
   - The server listens on **127.0.0.1:8399**.
   - Healthy: `GET http://127.0.0.1:8399/health` → `{"status":"ok"}`
     (HTTP 503 while the model is loading).
   - Model load on the Pixel 3: ~21–25 s.

---

## 4. Error strings (match the KB to the UI exactly)

| UI string | Meaning / fix |
| --- | --- |
| `Not connected — pair wireless debugging in Rootz` | The Rootz app has no wireless-ADB connection. Turn Wireless debugging on, toggle it off/on, pair in Rootz. |
| `No root — the Rootz app starts llama-server on demand over wireless ADB. Open Rootz, pair this phone, then connect from rootmyandroid.com/harness.` | Shown when Start is tapped without the Rootz path (the message names the Rootz app; the web page is the desktop companion). |
| `llama-server is not running — tap Start llama-server first.` | The chat needs the server: tap **Start llama-server** in the Agent Harness screen. |
| `Could not reach the on-device model server.` | The completion failed or timed out (300 s cap) — check the server status, tap Start again. |
| `Setup failed` | The setup phase errored (network or storage) — tap **Download + install llama-server** again. |
| `~2.6 GB download — Wi-Fi recommended (llama-server 89 MB + model 2.5 GB).` | Size note — Wi-Fi strongly recommended. |

---

## 5. Facts the KB must NOT get wrong

- **No root, no `su`** — the whole flow is non-root (the Rootz app's
  wireless-ADB stack; the main app is a thin client).
- **The Rootz app has no launcher icon** — it is opened from the main
  app's **Devices → Rootz → Rootz App (rootz)** row (or its
  notification).
- **The local model is free** — no account / no plan needed. Only the
  **relay tools** (`read` / `write` / `edit` / `bash`) are plan-gated
  (an active Rootz LITE/PRO plan).
- **Speed:** the Pixel 3 CPU runs Qwen3-4B at ≈4 tok/s (466 tokens in
  121.8 s) — replies can take 1–3 minutes per step. The completion
  timeout is 300 s; the CANCEL button stops a request.
- **The GURUs (Hazel / Sage / The Elder) do NOT run tools today** —
  only the local Qwen lane runs tools (the GURU server-side tools are
  paused).
- **The persona order:** Hazel · Qwen · Sage · The Elder.
- **The chat persists** on the phone across app restarts (cap 40
  messages); the lane selection persists (`concierge_lane`).
- **After a reboot:** Wireless debugging can turn off — re-enable it
  (off/on if already on) and wait for the Rootz card to read ready; the
  Rootz relay service restarts on its own.

---

## 6. KB answer templates (English)

**Q: How do I run the AI model on my phone without root?**
A: Install the Rootz app (Devices → Rootz → Rootz App). Turn on Wireless
debugging (Settings → System → Developer options → Wireless debugging)
and pair it in Rootz with the 6-digit pairing code. Then open Apps →
Agent Harness → Download + install llama-server (about 2.6 GB — use
Wi-Fi), then Start llama-server. When the status reads RUNNING, open
Concierge and pick the Qwen persona.

**Q: The wireless ADB gauge says "Not connected".**
A: The Rootz app has not paired with this phone's wireless debugging
endpoint. Turn Wireless debugging off and on again (the phone
re-announces its endpoint), then pair in Rootz with the 6-digit code
from "Pair device with pairing code".

**Q: I don't see Rootz in my app drawer.**
A: Rootz is a daemon and deliberately has no launcher icon. Open it from
the Root My Android app: Devices tab → Rootz → Rootz App (rootz), or
from its "Rootz — Tap to open" notification.

**Q: Why is Qwen so slow?**
A: The model runs on the phone's CPU (no GPU offload). On older phones it
runs at about 4 tokens per second — a reply can take a few minutes.
Tap CANCEL to stop a request.

**Q: Does Qwen cost GURU?**
A: No — the on-device model is free and nothing leaves the phone. Only
the relay tools (read / write / edit / bash) need an active Rootz plan.

---

## 7. Reference (repo paths, for the admin team's verification)

- `apps/android/screens/HarnessScreen.tsx` — the Agent Harness screen
  (ON-DEVICE MODEL + SETUP gauges).
- `apps/android/screens/LocalHarnessChat.tsx` — the Concierge Qwen lane.
- `apps/android/rootz-setup.ts` — the gauge phase mapping.
- `apps/android/relay-shell.ts` — the relay tools (plan-gated).
- `apps/android/agent-tools.ts` — the local tool catalog.
- `apps/rootz/.../LlamaSetup.kt` — the download/extract/push flow.
- `apps/rootz/.../StartLlamaReceiver.kt` — the llama-server start
  command.
- `apps/rootz/.../AdbConnection.kt` — the wireless-ADB transport
  (`shell,v2,raw`).
- `docs/HANDOFF-2027-01-01-rootz-thin-client-setup-gauges.md` — the
  engineering record + receipts.
