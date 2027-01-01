<!-- docs/HANDOFF-2026-12-31-mobile-harness-og.md -->

> **RELEASED in v27.1.1** (tag `v27.1.1` @ `1635592`, 2027-01-01).
>
> **SUPERSEDED (same day):** the mobile UI/UX wave — the 5-tab icon-only dock, the Device hero + toolkit, the Apps hub, Explore, the Concierge Local AI Harness (Qwen persona), Scan Another Device, the SCAN magnifying glass, Root HQ, the "Scan" title, the Master Key nav/footer link — is recorded in `docs/HANDOFF-2026-12-31-mobile-uiux-wave.md`. This file keeps the AI Harness screen + Rootz wireless-ADB start + OG verbiage record as built at that point.

# HANDOFF — mobile AI harness (Root My Android screen + Rootz wireless-ADB start) + homepage OG verbiage — 2026-12-31

**From:** web/mobile lane · **To:** next session
**Branch:** `harness-mobile` @ `2fcdc2d` (from master `7c0f746`; NOT merged — review branch; master pushes are release events only). The OG verbiage commit `0501acd` is ON MASTER (live).
**Status:** harness APK installed on the Pixel 5, AI Harness screen open for the owner's review; OG verbiage live.

---

## 1. The owner orders this carries

1. "this needs to be RESOLVED, so that we can start on the device perhaps with Wireless ADB" — the unrooted phone had no way to start llama-server (the Rootz app's `execModel` only POSTed to `127.0.0.1:8399/completion`).
2. "AND WE NEED TO BUILD A HARNESS UI/UX INTO ROOT MY ANDROID" — the main app had no harness screen (only the Concierge "Setup my AI harness" chip seeding a cloud Guru chat).
3. The OG feedback from opengraph.xyz + the media handoff `docs/HANDOFF-2026-12-31-home-og-verbiage.md` ("PLEASE REVIEW FROM THE MEDIA TEAM").
4. "PLEASE PUSH TO THE PIXEL 5 AS SOON AS IT'S READY FOR MY REVIEW".

## 2. Rootz app — on-demand llama-server start over wireless ADB (`harness-mobile`)

`apps/rootz/app/src/main/java/com/rootmyandroid/rootz/RelayDaemon.kt`:
- `ensureLlamaRunning(sidKey)` called from `execModel` before the `/completion` POST:
  - `llamaHealthy()` = GET `http://127.0.0.1:8399/health` → 200.
  - Not healthy → `adbWifi.connectEndpoint` (the app's own wireless-ADB lane, uid 2000);
    no endpoint → honest stderr "llama-server is not running and wireless adb is not
    ready on the device — open Rootz and follow the wireless adb line, then retry" + exit 1.
  - Spawns the rootzd-parity command via `AdbConnection.runShell`:
    `nohup taskset ff /data/local/tmp/llama/llama-server -m /data/local/tmp/llama/Qwen_Qwen3-4B-Instruct-2507-Q4_K_M.gguf -t 8 -c 4096 --host 127.0.0.1 --port 8399 >/data/local/tmp/llama/llama-server-rootz.log 2>&1 </dev/null &`
  - Progress stderr "llama-server: starting on demand via wireless adb (cold model load — up to 180 s)"; polls `/health` up to 180 s; failure → stderr + exit 1.
- `StartLlamaReceiver.kt` — exported broadcast receiver, action `com.rootmyandroid.rootz.START_LLAMA`: starts the same spawn over wireless ADB (waits up to 8 s for the mDNS endpoint). Lets the sibling app request the start (explicit broadcast, setPackage).
- Constants `LLAMA_BIN/LLAMA_MODEL/LLAMA_LOG` exposed on `RelayDaemon`'s companion.
- Build: `rootz.yml` dispatch `53051587320` green (unit tests + release APK + cert gate).

## 3. Root My Android app — the AI Harness screen (`harness-mobile`)

- **Device hub tile** (`screens/DeviceHubScreen.tsx`): new Panel "AI Harness" → `onOpen('harness')` (new `DeviceScreen` `'harness'` in `shared.tsx`; `App.tsx` renders `HarnessScreen`).
- **`screens/HarnessScreen.tsx`**:
  - **On-Device Model** panel: Status (RUNNING/STOPPED/Checking), Model + quant, Runtime build_info, Context, Threads, Device (model · Android), RAM (free/total), Battery · thermal; REFRESH; START LLAMA-SERVER; the non-rooted note.
  - Start: `RootzdLaneModule.startLlamaServer()` (su `nohup taskset ff …` spawn; non-zero exit now rejects) → on failure `requestRootzStartLlama()` (explicit broadcast to the Rootz app) → on failure the honest no-root message; polls `/health` up to 180 s with a per-second "Starting llama-server… Ns" label.
  - **Chat With the Rootz Agent**: POST `http://127.0.0.1:8399/completion` with the daemon-parity ChatML prompt (`buildChatMlPrompt`: system prompt + 1–20 msgs + 4000-char/msg cap, 12000-char prompt cap; `completionBody`: temperature 0.6, n_predict 256, cache_prompt, stop `<|im_end|>` / `\nuser:` / `\nassistant:`); the evidence block + guardrail (`evidenceBlock` — device/RAM/thermal/battery/runtime/agent/collected); light markdown render (`markdownLines`: **bold**, `- ` bullets, `#` headings); per-second thinking ticker; Clear Chat; error lines.
  - Bottom spacer (`h-40`) so the chat composer scrolls clear of the floating dock (the dock overlays the ScrollView bottom edge ~170 px).
- **`harness.ts`** (pure, jest-pinned `__tests__/harness.test.ts`): `parseLlamaProps`, `canonicalModel` (Qwen3-4B Q4_K_M profile + honest unknowns), `evidenceBlock`, `buildChatMlPrompt`, `promptWithinCap`, `completionBody`, `markdownLines`, `elapsedSeconds`, `formatGiB/formatStamp`.
- **Native**: `AuditModule.getHarnessDevice()` (Build/ActivityManager.MemoryInfo/BatteryManager/PowerManager thermal/threads); `RootzdLaneModule.startLlamaServer()` + `requestRootzStartLlama()`.
- **Manifest**: `android:networkSecurityConfig="@xml/network_security_config"`; `res/xml/network_security_config.xml` allows cleartext ONLY to 127.0.0.1 / localhost (the Rootz app's config twin).
- **i18n**: 34 keys ×7 (en/es/ar/de/ko/ru/zh).

### Gates (blackhost worktree, namecheap)
- tsc: clean except the pre-existing `usb-host.ts:264` flag.
- jest: 12 suites / 269 tests passed (incl. `__tests__/harness.test.ts`).
- eslint: 0 new errors (the pre-existing `RootDeviceScreen.tsx:113` hook error remains).
- gate-10: pass (0 dead controls).
- Android build_only: `53051580161` green (first), `53054580130` green (su exit-code check + spacer).
- APK: `rootmyandroid.apk` 15,285,231 B sha256 `e93950eb40f9477e509b7a8de347cb9f13bd8c58009da881e832fb934d1ce0e4` (both hops verified) — installed on the Pixel 5 (`0C151FDD400648`), app left on Device → AI Harness.

### Pixel 5 test notes (measured)
- Screen renders: Status STOPPED, Model unknown (unknown), Runtime llama.cpp unknown, Context —, Threads 8, Device Pixel 5 (redfin) · Android 14, RAM 3.76 GiB / 7.29 GiB, Battery 100% · nominal.
- **KernelSU Next allowlist** (`/data/adb/ksu/.allowlist`): only `com.android.shell` (+ the magisk.db policies 2000/10269/10285). `com.rootmyandroid` (uid 10289) is NOT granted → `su -c` from the app is denied → the start falls through to the Rootz-app broadcast → the Rootz app is not installed on the Pixel 5 → the honest no-root line shows. Grant com.rootmyandroid superuser in KernelSU Next (Superuser tab) to exercise the rooted start + chat on the Pixel 5.
- `llama-server` was not running during the screen checks (`ps -A | grep llama` empty).

## 4. Homepage OG verbiage (on master — commit `0501acd`, Web CI `53052903426` green + deployed)

Media handoff `docs/HANDOFF-2026-12-31-home-og-verbiage.md` reviewed and executed:
- Media claims verified: `https://media.rootmyandroid.com/img/og/home.png` live md5 `ff10295c69cd03f5493e4ec57982521d`, 524,958 B, 1200×630; OCR (tesseract, local) shows "Unlock the FULL Power of Your Android Phone", the lede, the CTA "Scan Your Device — FREE!", rootmyandroid.com — opengraph.xyz's "missing CTA text" is its own detection miss. `why.ts` order confirms TOP 3 = AI Harness, De-Googled OS, Parental Controls.
- Shipped: `en/home.ts` metaTitle → 'Unlock the FULL Power of Your Android Phone'; `Home.astro` ogImageAlt → "Root My Android — unlock the full power of your Android phone: free read-only device scan in your browser"; metaDescription shortened 195 → 124 chars ("Unlock the FULL power of your Android phone — on-device AI, a de-Googled OS, and privacy-first parental controls. Free scan.") per the opengraph.xyz 125-char truncation warning; schemaAppDescription verb aligned (Release → Unlock); six locales' metaTitle/metaDescription/schemaAppDescription translated.
- Live-verified: `<title>` / `og:title` = "Unlock the FULL Power of Your Android Phone — Root My Android"; meta description / og:description = the 124-char string; og:image unchanged; og:image:alt updated; all six locale homepages carry the new titles.
- Flags: rendered title = 62 chars incl. the " — Root My Android" suffix (2 over the 60-char target); opengraph.xyz's "description 20 characters" reading contradicts the live tag (was 195).
- The media handoff doc stays untracked in `docs/` (another lane's file, like the API handoffs).

## 5. Open items

1. **harness-mobile review** — owner verdict on the AI Harness screen (Pixel 5) + the Rootz-app on-demand start; then merge + release cut.
2. **Pixel 5 KernelSU grant** — com.rootmyandroid superuser allow (rooted START + chat test).
3. **Pixel 3 (unrooted) test** — the Rootz app path (rootz-preview-apk prerelease carries the new build); save for last per the owner.
4. **OG title length** — the 62-char rendered title vs the 60-char target (owner/media call).
5. **Relay DO keyClients fix** — relay team handoff `docs/HANDOFF-2026-12-31-relay-keyclients-hibernation.md`.

## 6. Receipts

- Commits: `0501acd` (OG verbiage, master), `03b4ffe` → `2fcdc2d` on `harness-mobile` (mobile harness + Rootz wireless-ADB start + su exit check + spacer).
- Web CI `53052903426` green (check 0 errors, 39 files / 488 tests, build 1071 pages, deploy).
- Android build_only `53051580161`, `53054580130`; Rootz build `53051587320`.
- Pixel 5 APK sha256 `e93950eb40f9477e509b7a8de347cb9f13bd8c58009da881e832fb934d1ce0e4`.
