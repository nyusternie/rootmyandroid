<!-- docs/HANDOFF-2027-01-01-health-scan-rebrand-and-last-tab.md -->
# HANDOFF — 2027-01-01 — the HEALTH SCAN rebrand (IN PROGRESS — not universal yet) + the LAST TAB persistence

## Owner orders (2027-01-01)

1. **HEALTH SCAN rebrand:** "PLEASE CHANGE 'SCAN' TO 'HEALTH SCAN'. YOU DO
   NOT HAVE TO MAKE THE CHANGE UNIVERSALLY NOW. WE HAVE OTHER PRIORITIES,
   BUT PLEASE DOCUMENT IT FOR THE RECORD AND MAKE CHANGES ON THE SURFACES
   YOU COME IN CONTACT WITH. PLEASE START WITH THE 1ST SCAN SCREEN" +
   "PRIMARILY WE ARE STARTING 'SCAN' TO 'HEALTH SCAN' ON OUR WEB AND MOBILE
   PLATFORMS" + "MEDIA WILL COME LATER".
2. **LAST TAB:** "IT WOULD BE BETTER IF THE APP SAVED THE 'LAST TAB' BUT
   DEFAULT WOULD BE 'SCAN', IF 1ST LAUNCHED, OR THAT WAS THE LAST TAB.
   OTHERWISE, PLEASE LAUNCH ON THE LAST TAB USED".

## What shipped in this pass (the first surfaces)

### Android — `concierge-guru-lock` @ `f8d686d5`
- **The Scan screen title + the tab label (×7 locales):** `scan_title`
  and `tab_scan` → `Health Scan` (en) · `Escaneo de Salud` (es) ·
  `Gesundheits-Scan` (de) · `فحص الصحة` (ar) · `헬스 스캔` (ko) ·
  `Скан состояния` (ru) · `健康扫描` (zh). The dock is icon-only, so
  `tab_scan` is the tab's accessibility label. The ScreenTitle renders
  uppercase (`HEALTH SCAN`).
- **The last-tab persistence:** `shared.tsx` gains `PREF_LAST_TAB =
  'last_tab'` + `launchTabFromPref(raw)` (a known tab id → that tab;
  anything else / first launch / 'scan' → `'scan'`). `App.tsx` reads the
  pref after mount and restores the last tab (only while the user is
  still on the boot default), then persists every tab change once the
  load settled (the boot default never overwrites the stored value).
  Tests: `__tests__/App.test.tsx` pins `launchTabFromPref` (known tabs
  restore; null/undefined/''/bogus → scan); `__tests__/i18n.test.ts`
  updated for the new `tab_scan` strings.
- Gates (apecsdev-namecheap VM, /tmp/gate-harness @ f8d686d5): jest 27
  suites / 482 tests green; tsc only the pre-existing `usb-host.ts(264,47)`
  TS2345; eslint 0 errors on the changed files; gate-10 253 controls / 0
  dead.

### Web — master `c8e1aecd`
- `apps/web/src/pages/scan.astro`: the page `<title>`, the `<h1>`, the
  `ogImageAlt` and the share text now say **Health Scan** ("Health Scan
  your Android device"); the description reads "run a health scan right
  in your browser".

## Receipts

- **Android build:** build_only `53211745420` green (branch
  `concierge-guru-lock` @ `f8d686d5`) → APK sha256
  `5683c97dae1c819b9597ca3670fa8e74311c68b8095c96ac1a74564ba812812f`
  (16,565,707 B), installed on the Pixel 3 (`8CHX1PEQ1`, sha256 verified
  on device).
- **Pixel 3 verification (live):** the Scan screen title renders
  `HEALTH SCAN`; the Scan tab's content-desc reads `Health Scan`. Last
  tab Concierge → force-stop + relaunch opens `CONCIERGE`; last tab Scan
  → relaunch opens Scan (`HEALTH SCAN`). (Force-stop + relaunch shows the
  telemetry consent sheet — the known behaviour — dismissed with NOT
  NOW.)
- **Web:** Web CI `53211710132` GREEN + deployed (Lint, test & build
  21m29s on the loaded apecsdev VM; the deploy job followed).

## The paused GURU agent tools (Phase c) WIP — api repo, UNCOMMITTED

Started before this rebrand order, paused mid-work (nothing gated, nothing
pushed; another lane's uncommitted SmartHub sessions work in the same repo
was NOT touched):

- `rootmyandroid-api/src/lib/agent-tools.js` NEW — the server tool
  registry: `web_fetch` (SSRF wall + htmlToText + 4000 cap), `kb_search`
  (the `kbTerms`/`kbScoreEntry` moved there from agents.js),
  `GURU_TOOL_SPECS` (2 server + 12 read-only device tools),
  `runDeviceToolBridge` (parks `tool_call_json` on the pending
  `support_guru_turns` row, waits for the app's `tool_result_json`).
- `rootmyandroid-api/src/lib/agents.js` — `providerChat` rewritten with
  the tools loop: `tools` in the request body, `delta.tool_calls` SSE
  accumulation (+ the non-stream shape), `MAX_TOOL_ROUNDS = 3`,
  `role:'tool'` feedback, summed usage across rounds, the 400/422
  tools-rejected retry without tools, `onPartial` movement tick on
  tool_calls deltas.
- STILL TO DO: `support.js` columns (`tool_call_json`, `tool_result_json`)
  + PRAGMA migration + `pending_guru.tool_call` + `postGuruToolResult`,
  the `index.js` `POST /v1/support/conversations/{id}/guru/tool-result`
  route, the `runAgentTurnLadder` `toolOpts` wiring (the 6 providerChat
  calls), the api tests, and the Android Concierge poll → run
  `runAgentTool` → post-result half.

## Still to do later (the rest of the rebrand — NOT done in this pass)

- **Mobile copy:** the remaining Scan-screen strings (`scan_run` 'Run
  scan', `scan_intro` 'Scanning is FREE!', `scan_scanning`, `scan_failed`,
  `scan_runs_note`, `scan_other_name` 'Scan Another Device', the QR
  titles), the scan-report certificate stamp (`scan_cert_stamp` 'SCAN
  VERIFIED'), the funnel/Concierge copy, the i18n ×7 for each.
- **Web copy:** the header CTA `navScan` ('Scan NOW!' ×7), `footerScan`
  ('Scan' ×7), the homepage scan copy, the /scan body copy, guides, the
  OG poster for /scan (media later).
- **Media:** the rebranded art/posters — the owner said media comes
  later.
- **Desktop / rootz / rootzd surfaces:** any "Scan" labels there.

## Notes

- The owner's other active thread (the GURU agent tools, Phase c) is
  paused mid-work in `/Workspace/hos/rootmyandroid-api` (uncommitted:
  `src/lib/agent-tools.js` new + `src/lib/agents.js` providerChat tool
  loop; the SmartHub sessions WIP from another lane is also uncommitted
  there and was NOT touched).
