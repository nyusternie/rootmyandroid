# HANDOFF 2026-12-22 — /scan: the STOP-EVERYTHING busy alert + Step #4 READY TO ROOT

Two owner orders, one evening, both **deployed + live-tested by the owner**
(verdict: "PERFECT! WELL DONE!!"). Commits `7536564` (Web CI 50953616897,
after a collision-discipline cancel+rerun behind the api lane's run
50951930794) and `0b5582c` (Web CI 50957654103, 4m08s).

## 1. The device-busy alert (STOP-EVERYTHING)

**Trigger:** `AdbDaemonWebUsbDevice.DeviceBusyError` — another tab/program
holds the USB interface. Previously a line under the connect panel; now:

- A **full-screen overlay**: page-tint 70% + `backdrop-blur`, centered card,
  `role="alertdialog"` + `aria-modal`, z-60 (above the launcher).
- **Title:** `Device is busy 🛑` — the STOP emoji, owner-ruled over 🚫
  (halt-and-resolve, not permanent-prohibition); 🔒 explicitly avoided:
  "locked" is bootloader vocabulary in this product and would misread.
- **Guidance:** the two CLI commands as code chips, EACH with a one-tap
  **copy icon** — clipboard write, icon flips to a green ✓, aria-label
  announces "Copied: <cmd>", `scan_copy_command` beacon. Blocked-clipboard
  fallback: the command text gets SELECTED (Ctrl+C works) — the same
  posture as the support code-row.
- **Dismiss:** Esc / backdrop-tap / "Got it"; focus moves into the dialog
  (desktop WebUSB only — no on-screen-keyboard risk). The inline error box
  keeps the same message for after.
- Only the busy case is stop-everything — a test pins that auth-denied and
  the other failure paths spawn NO overlay.

**CSS:** `.scan-alert-overlay` / `.scan-alert` / `.scan-cmd` /
`.scan-alert-copy` (+ `-done`) in `@layer components` — z-60, page-tint,
blur, ok-toned dismiss.

## 2. Step #4 · READY TO ROOT (ROM catalog renumbered #5)

A new scan-flow step (after the save panel): the loudest panel on the
page — ok-tinted card, big ✓ (or ! for unverified), state-specific
verdict. Driven by the **pure core** `rootReadiness(report)` in
`src/lib/scan-report.ts` (report in, display strings out — no client-side
wording drift; UI renders verbatim):

| kind | condition | verdict |
|---|---|---|
| `rooted` | su binary OR a known root package | "already rooted" + the /rootz CTA |
| `ready` | bootloader unlocked | "READY TO ROOT ✓ … proceed immediately" + rooting-guide CTA |
| `ready_after_unlock` | locked, OEM-unlock toggle ON | "can be rooted" + unlock-first, WIPE warning |
| `toggle_off` | locked, toggle OFF | names the "OEM unlocking" switch, WIPE warning |
| `toggle_unknown` | locked, toggle unreadable | check-the-toggle guidance, WIPE warning |
| `unverified` | bootloader state unknown | honest NO promise — "we never guess" |

- The wipe warning is guide-sourced (`check-bootloader-status.md`:
  "Locked but unlockable → unlocking wipes the device. Back up first.")
  — no new device claims (rule 3).
- **TWO CTAs ride every verdict (owner order, same evening — "YOU DID AN
  AMAZING JOB WITH THAT NEW SECTION"):** the verdict-specific guide/product
  link (primary) + **"Ask a Resident Guru"** (secondary) — support.ts
  exposes `window.rmaOpenGurus()` (opens the 24x7 drawer + lands TAB 1,
  the automated lane), scan.ts wires the freshly rendered button to it.
  The verdict copy lives in the pure core; the Guru CTA is UI-layer only.
- Funnel: `scan_ready_root` carries the kind; `scan_ready_root_cta` rides
  the guide/product button, `scan_ready_root_guru` rides the Guru button.
  `scan_copy_command` rides each copy tap.
- **Priority rule:** an existing root environment outranks everything
  (the question is answered); then bootloader state; the toggle refines
  the locked case; unknown stays honest unknown.

## 3. Verification

- Tests 332/332: six readiness branches through the REAL `analyzeDevice`
  (the Guru CTA click-through + the rmaOpenGurus drawer/TAB-1 landing
  joined them in the four-order refinement, f1f48ed);
  the busy test pins the overlay (role/aria, emoji, both copy labels,
  clipboard write + done-state + Ctrl+C fallback, focus-in-dialog,
  dismiss) and the no-overlay negative.
- `astro check` 0 errors; styling gate OK; build green (935 pages).
- Live: deployed HTML carries "Ready to Root" / "#5" / the panel ids;
  the bundle carries every verdict string, the alertdialog builder, and
  the `Copy command: ${…}` templates; the CSS carries tint + blur live.
- **On-air test (owner-driven):** adb held redfin (server + a live logcat
  stream), owner clicked Connect on the production page → the overlay
  fired exactly as ordered.

## 4. Notes for future sessions

- The adb hold (the logcat stream) is a deliberately simple recipe to
  reproduce DeviceBusyError: `adb devices` visible + `nohup adb logcat
  &` — kill with `adb kill-server` when the scan must run for real.
- `rootReadiness` is the single source for any future "can I root this?"
  copy — extend the KINDS, never hand-roll verdict strings client-side.
