# Handoff — 2026-12-01 session end → the Material 3 makeover session

For the next agent session. Owner order (2026-12-01, verbatim): *"in the
next session, i want to address the UI/UX. we need to do a FULL MAKEOVER
TO https://m3.material.io/"* — that is Material 3, the design system
specified at m3.material.io (color roles, type scale, shape/elevation,
components, motion).

## Where the app stands (all shipped, verified, CI-green)

- **Version 26.12.2, unreleased** (versionCode 20261202, changelog at
  `fastlane/metadata/android/en-US/changelogs/20261202.txt`). The
  makeover can ride the same version — no user saw any of this yet.
- **Hub shell LIVE** (commit 2584b84): fixed 4-tab layout
  **Scan · Device · Files · Account**; features land as Device-hub
  tiles, NEVER new tabs (owner ruling 2026-11-30 — final). App.tsx
  split into `shared.tsx` (design system, module casts, hooks,
  `useFirewallLane`) + `screens/*` (9 screens). Visual identity was
  intentionally unchanged in that pass — IA only. **The M3 makeover
  is the visual pass.**
- **File Explorer v1 LIVE** (9b1f885 + Kotlin fixes 7cf9259/2d69357):
  root lane (rootzd `fs list`/`fs read`, live-verified on redfin:
  listings with mode/owner/group, detail sheet, text preview — the
  full rootzd audit.log renders in-app) + SAF non-root lane
  (SafFilesModule; androidx.documentfile 1.0.0). NEVER relay-wired
  (owner-confirmed). The SAF tree-picker grant has NOT been exercised
  yet — it needs the holder's finger on the system dialog (OS ruling:
  OS dialogs for OS actions).
- **Device-hub tiles all live-verified**: App Manager (root-tier
  sizes), Firewall (root tier; EvoNext disarm intact), Disk cleanup
  (123.5 MB), CorpseFinder (3 corpses, 78.3 MB), Root & ROM.
- APK on redfin: sha `d9d4608f8dc81053fa90`; rootzd daemon healthy
  (relay up, heartbeat, identity `4a53a0d1262d…`). The 30-minute
  device window closed after verification — **treat redfin as busy
  until the owner says otherwise.**

## The makeover mission — read BEFORE designing anything

1. **Scope question FIRST (owner must answer):** which surface(s)?
   The main RN app is the default read of the order, but Rootz
   (`apps/rootz`, Material 2 terminal-green, 4dp corners, 8dp grid)
   and the web (Astro + 100% Tailwind, hard rule 7) are candidates
   the owner may mean too. Do not assume — ask.
2. **The 2026-11-29 "no Material You redesign" ruling** was made in
   the Rootz/Butler context. Ask the owner whether M3 with FIXED
   brand tokens (Android green `#3DDC84`, dark identity) is what they
   want for the main app, or full dynamic-color Material You. The
   brand canon (`.agents/skills/brand-image/`) is unchanged: full-body
   characters, no head-only crops, no root/plant motifs.
3. **Component strategy (RN):** today the app is hand-rolled RN
   primitives (panels, rows, sheets — see `shared.tsx`) with ZERO UI
   libraries, deliberately (F-Droid build simplicity). Two paths:
   (a) hand-rolled M3 token system in `shared.tsx` (color roles,
   2021 type scale, elevation overlays, M3 shape corners) — no new
   deps, recipe untouched; (b) react-native-paper v5 (M3, MIT) — a
   new dep chain: rule 8 exact pins, `.npmrc save-exact`, the F-Droid
   reproducibility pipeline re-runs, and any scanignore additions need
   the 13a preflight. Present both to the owner with this trade.
4. **IA is FROZEN**: 4 tabs, hub tiles, ConfirmSheet (never
   `Alert.alert`), busy buttons disable AND dim (opacity 0.5, Working…
   labels), OS dialogs for OS actions. Restyle, do not restructure.
5. **Gates for every UI change:** tsc, eslint, jest (46/46 today),
   gate-10: `node apps/android/tools/check-dead-controls.mjs App.tsx
   shared.tsx screens/*.tsx` from apps/android (60 controls, 0 dead
   today), then the ~30-min android.yml CI round. TS-side changes are
   covered by local gates; only NEW Kotlin needs the
   framework-source-audit discipline (docs/VIOLATIONS.md — three
   rounds of .kt compile failures are logged there).
6. android.yml is dispatch-only: `gh workflow run android.yml --ref
   master`. One semantic change per push.

## Feature queue behind the makeover (owner-ruled order)

1. **Components manager** — measurement plan ready in
   `docs/HANDOFF-2026-11-30-hub-shell-files.md` (throwaway-package
   component disable semantics, dumpsys sections, reboot persistence).
2. **Per-network firewall rules** — needs redfin interface
   measurements (wlan0/rmnet names, `-o <iface>` matching).
3. **Tracker scanner** — parked on the owner's Exodus Privacy call
   (bundled vs fetched, licensing).
4. **Files v2** — editor (PAID when built) + search, staged by the
   2026-11-29 rulings; trash-bin-only deletion for any write lane.

## Session side-notes (repo-relevant only; private ops live on the credentialed hosts)

- The NOWPayments payout API key is stored two-copy (rule 11):
  blackhost `/root/.nowpayments/api-key` + apecsdev
  `~/.config/nowpayments/api_key` (600, byte-identical; ops record
  OPERATIONS.md alongside). Values and account details are NOT in this
  repo (rule 3a).
- The apecsdev host = local VirtualBox VM "APECS" (`VBoxManage startvm
  "APECS" --type headless`, then ssh alias `apecsdev` → 127.0.0.1:2222).
- Verification of the hub shell + Files happened in a 30-minute
  post-freeze window on 2026-11-30; evidence is in
  `docs/HANDOFF-2026-11-30-hub-shell-files.md` + commit 6a374c7.
