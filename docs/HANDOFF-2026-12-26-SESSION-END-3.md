# SESSION END 3 — 2026-12-26 (the post-compaction continuation; read AGENTS PART 5 alongside)

## Master state

**`d8f0c83`** — everything CI-green + deployed + live-verified. The
suite is now **436/436 (34 files)**. Two verification laws hardened
this segment: astro check by the **summary line** (`- 0 errors` —
the per-line grep is ANSI-blind, VIOLATIONS (j)); and `--amend`
absorbs the stage (VIOLATIONS (k)).

## What shipped (all live)

1. **No plan pre-selected + the attention modal** (34abe17/3169493):
   zero default-checked radios on /account, /rootz,
   /guardian-angel; the no-pick continuation fires `#rma-modal`
   with the pick-first guidance (both rail variants, ×6 locales).
   Every checkout-driving test picks through the real UX first.
2. **The TAB-1 flake FIXED** (cd2d216): support.test.ts to
   per-test fresh Windows — the shared-Window timer debt was the
   root cause. 431/431 twice consecutively (from two consecutive
   430/431 reds). The window-hardening interim is superseded.
3. **2x the accepted-cards row** (d0d4241): glyphs 2.3rem, chips
   1.4rem, container metrics ×2, fixture lockstep.
4. **The guided-install web half** (d8f0c83): the seeded
   conversation (APK chip tap → drawer + auto-sent question → the
   live api rider answers), the "Help me install" chips (widget +
   dead-end panel), `window.rmaOpenHazelInstall()`, the
   `hazel_install_guide` beacon (chat|panel), and the
   **cross-origin download bug fix** (APK taps fired `outbound
   github.com`, never `download` — classification reordered) with
   `data-rma-src` tags (`?src=` in the download detail:
   hazel_chat / deadend_panel / deadend_guardian; /downloads keeps
   its `apk_download_click_*` chain as the downloads_page
   baseline). Reply doc: HANDOFF-REPLY-2026-12-26-guided-install-
   web-half.md.
5. **Hazel OUT of the pill/header** (d8f0c83, owner order): the
   header-right avatar gone entirely; the pill reverted to
   text-only "Questions? Chat with us"; the avatar class dropped.
   **Standing law: Hazel the persona lives ONLY inside threads**
   (auto-responder + picker card); never a pill/header/launcher
   placement; the toggle stays bubble/Sage (12-21).

## The lane debts (not ours)

- **App**: the one `app_first_open` line (App.tsx, the `first`
  classifyStartup class) — the install-tracking handoff's half.
- **Admin**: the fire-watch read side (downloads by source · first
  opens · the install rate) rides after the app line ships.
- **Api**: nothing owed on guided-install; the desktop
  auto-install rider stays an unruled offer.

## The standing queue

kernels og-card (media lane) · Guardian Phase 2 (api read-rail) ·
api P1 relay strike-ban (owner GO pending) · scan→widget handshake
· GSC (owner-gated) · DE localization train · e2e testTimeout
raise · **2027-01-07 analytics re-read** (now includes: the funnel
beacons, the src-tagged downloads, the install-guide chain) ·
F-Droid index watch (26.12.24 publish) · the flavor-gate law etc.
all standing from AGENTS.

## Operational notes

- The webhost VM ran load 20+ twice this session (the api lane's
  CI mid-job) — the box-calm preflight (`ssh apecsdev uptime`)
  before every push held; one push deliberately waited out their
  run.
- Full-suite runs go backgrounded + polled (`nohup … &` + sleep/
  grep under the 180s cap) — the retry-hardened support file can
  burn minutes under load.
- The workspace suite grew: analytics +1 (cross-origin/src),
  support +3 (the seeding), scan +1 (the chip) — 436 total.
