# Handoff — hub shell + File Explorer (2026-11-30)

Session continuation of the three-feature build (App Manager → Firewall →
Cleanup → CorpseFinder). Owner orders this session: the UI makeover
("we can't just keep adding more tabs"), the ROOT File Explorer
(reference: github.com/d4rken-org/butler — ideas only, GPL code never
copied), with six scoping rulings recorded in AGENTS.md.

## Shipped (all on master)

| Commit    | What |
| --------- | ---- |
| `2584b84` | Hub shell: 4 fixed tabs (Scan · Device · Files · Account), App.tsx split into `shared.tsx` + `screens/*`, `useFirewallLane` extracted, `files` NavIcon |
| `9b1f885` | Files v1: rootzd `fs list`/`fs read` (`apps/rootzd/src/fsbrowse.rs`), AppsModule fs bridge, SafFilesModule (SAF lane), FilesScreen, jest fixtures |
| `7cf9259` | Kotlin fix 1: one `android.support.v4.provider` call the androidx migration missed |
| `2d69357` | Kotlin fix 2: `currentActivity` local shadowing the base-class property |
| `d489c3a` | AGENTS.md session state + docs/VIOLATIONS.md incident lines |

Gates at the last code commit: tsc clean, eslint 0 errors, jest 46/46
(includes the full-tree App render + the live redfin `fs read` fixture),
cargo 83 tests, rootzd CI run 46320783416 green, gate-10
`60 controls, 0 dead` (file-list invocation recorded in AGENTS.md).

## Live verification state (honest)

DONE before the adb freeze (rootzd side, on redfin):
- `rootzd fs list /data/local/tmp/rootzd --json` — full facts (mode,
  owner, group, mtime, size); binary swapped on the module
  (`7cc874a792d028bd…` first attempt had the CLI arg bug; the fixed
  build answered).
- `rootzd fs list /data/user/0/com.rootmyandroid --json` — the
  namespace map proven live (owner 10269 rows via `/proc/1/root`).
- `rootzd fs read /data/local/tmp/fs-preview-test.txt --json` —
  base64 round-trip `ZnMtbGl2ZS10ZXN0` = "fs-live-test"; captured as
  `apps/android/__tests__/fixtures/rootzd/fs-read-redfin-20261129.json`.
- Daemon restarted after the swaps: relay tunnel up, heartbeat 200,
  identity `4a53a0d1262d…` preserved.

DONE in the 2026-11-30 post-freeze window (APK sha
d9d4608f8dc81053fa90, installed + walked). Everything below was
executed; the ONLY unexercised item is the SAF tree-picker grant
(owner's finger). Historical checklist:
1. `gh release download android-apk …` → `adb push` →
   `su -c 'pm install -r …'` (the standing install recipe;
   `/data/local/tmp` staging, never `/sdcard`).
2. uiautomator walkthrough: hub shell (4 tabs; Device hub chips: root
   via rootzd, app count, storage, battery; tiles → App Manager,
   Firewall, Disk cleanup, CorpseFinder, Root & ROM), then the Files
   tab: root lane quick-jumps, a directory listing, a file detail
   sheet, one text preview, and the SAF lane ("Choose folder" opens
   the system tree picker — that grant needs a finger; the owner taps
   it).
3. Confirm the old Apps-tab content is all reachable (nothing lost).

## The adb freeze (owner order 2026-11-30)

Another team is using the redfin for a few hours: NO adb pushes,
installs, probes, uiautomator, or logcat until the owner's all-clear.
The rootzd daemon there is healthy and stays untouched.

## Next after that: the remaining big-four items

**Components manager** (next). Constraints already ruled (AGENTS.md):
`pm disable` family is DANGEROUS in the CommandGuard — the app-UI path
with the holder's tap (ConfirmSheet) + a dedicated rootzd op is the
sanctioned local writer; family / launcher / core-system components
never touchable; enable never refused; audit line for every write.
MEASUREMENT PLAN (rule 3 — measure on the freed device before coding):
- `pm list packages -f` — confirm `-f` prints the APK path per package.
- `dumpsys package <pkg>` — the activity/receiver/service/provider
  sections: exact section names and per-component enabled states.
- Component-level disable semantics to measure:
  `pm disable --user 0 <pkg>/<component>` on a THROWAWAY app's receiver
  (NOT a third-party app — use our own `app.evonext.debug` or a
  `com.rootmyandroid.*` family package, and re-enable immediately):
  does it stick across reboot? What does `dumpsys package` show for
  the state? Is the same granularity available via
  `pm disable-user` vs `pm disable`? (rootzd runs as root: plain
  `pm disable` may be allowed — measure, do not assume.)
- Which components CANNOT be disabled without side effects (launch
  activities vs broadcast receivers) — record per-type behavior.
- THEN design `rootzd pkg components <pkg>` (read) +
  `pkg comp-disable/comp-enable` (write, audit line, boundary checks).

**Per-network rules**. Measure first: `ip link` / `ip addr` on redfin
for the real interface names (wlan0 / rmnet_data* expected — verify),
how the current rootzd firewall op can key an interface (iptables
`-o <iface>` matching), and what happens to the block when the
interface goes down. Then extend `firewall.rs` with an optional
interface argument + its own family/self-lockout tests.

**Tracker scanner** — still parked on the owner's DB-sourcing call
(Exodus Privacy standard source; bundled vs fetched; licensing).

## Standing notes for the APK verification session

- android.yml is dispatch-only (`gh workflow run android.yml --ref
  master`); builds take 15–35 min on the single runner.
- The pipeline is GREEN: run 46331575753 at head `32cc6bc` (Kotlin fix
  round 3 — `ctx.currentActivity`, the framework-source fix). The APK
  is on the `android-apk` release tag; download and install it when
  the freeze lifts. If any future run is red, read the compile log
  FIRST (.kt errors are invisible to the TS gates;
  docs/VIOLATIONS.md has the incident lines and the audit gate).
- After install: gate-10 walkthrough + the Files root lane uses the
  SAME Magisk-prompt cadence as the other root screens (first su call
  pops the prompt; the probe tolerates denial).
- The SAF picker dialog is the OS's own UI — ConfirmSheet is not used
  there (owner ruling: OS dialogs for OS actions).
