# HANDOFF — session end 2026-12-29 (late evening → 06:00): the release-prep + refinement session

The record of everything between the engagement-bar-wave documentation
pass (18ab1bd) and session close. All web changes are LIVE (CI green on
the calm box); the release-cut gates are staged. Companion record:
docs/HANDOFF-2026-12-28-engagement-bar-wave.md (the previous evening).

## 1. The Concierge drawer — three refinement rounds (all live)

1. **The compact header** (`5423cc5`, owner: "the header is WASTED
   VERTICAL SPACE"): three stacked rows (~150px) → ONE compact row
   (~62px): title + the status/GURU pills in a tight left stack; the
   agent chip INLINE right (36px avatar beside its stacked small
   not-bold name + description); the × big (2.1rem) in a reserved
   `pr-[3.1rem]` pad — measured so they cannot collide.
2. **THE PINNED FOOT** (same commit, owner: "users DO NOT have to scroll
   to the bottom to send"): the ROOT CAUSE — both composers appended
   INSIDE the scrollable body (`view.appendChild(composer)`), riding
   below the fold. Fix: a new `.support-foot` docked at the panel's
   bottom carrying BOTH composers (the free-lane input + the GURU agent
   input); the body scrolls only the conversation + state cards; the
   safe-area bottom padding moved to the foot.
3. **The ALWAYS-ON agent chip** (`9731d77`, owner: "i want the Guru's
   AVATAR (and details) in the HEADER"): the chip used to HIDE when
   signed-in-unpicked (`agentPicked ?? (!signedIn ? 'hazel' : null)` →
   null → a BARE header). Now `agentPicked ?? (signedIn ? 'sage' :
   'hazel')` — never hidden: the picked Guru; Sage for
   signed-in-unpicked (presence, not selection — the tab active class
   still marks only a REAL pick); Hazel for the anonymous lane.
   TDZ lesson: syncHeadAgent is chained from syncHeadStatus at boot —
   an eager mount-time call dies on the state `let`s.

## 2. The storm discipline — the law held (the 4-red night)

The `9731d77` push rode a BOX STORM: the parallel USB-engine session
churning the shared webhost/runner — measured 15-min load averages
8.32 → 9.21 → 5.23 → 3.85, 1-min spikes to 18.73. Four consecutive CI
reds on that commit, ALL in the guided-install create-flow family (the
documented create-never-observed class, scatter across different tests,
`retry: 2` tripling each), all red WHILE the box was spiking. Exoneration
was threefold: (a) zero behavioral delta in the failing tests' state
space (anonymous lane showed Hazel before AND after); (b) the file
passes 42/42 in isolation on any box; (c) the moment the load held
under the (v) line (1.90), ONE rerun-failed-job went green in a single
3m24s run. **The (v) gate was enforced on every push tonight — several
pushes were held and staged in the worktree for hours until the 15-min
average crossed under ~2.** Also learned: the local full-suite reds the
same family under parallel load — the "calm box" in the flake law
includes this workstation.

## 3. The Gurus-never-AI law + THE TRANSLATION ORDER (`9ed614b`)

The api-lane handoff (docs/HANDOFF-2026-12-29-api-gurus-never-ai-law.md)
executed estate-wide — then the owner OVERRODE the handoff's
untranslated convention: **"Resident Guru(s)" is DESCRIPTIVE COPY —
translate it everywhere** ("NOTHING TO DO WITH BRANDING"). 27 files:
- web: support.ts ×3 (incl. the unavailable note the handoff missed) +
  both test pins, home gurusP1+gurusH2 ×7, guru.ts ×3 ×7, rewards.ts ×2
  (de/zh — also missed by the handoff), resident-gurus.astro.
- android: acc_guru_spent + concierge_signin_note/unavailable/
  transparency + went_to_team ×7 locales + the i18n pins (the peg line
  byte-identical; the AGP parity `typeof en` held — value-only edits).
- House forms (now law, in AGENTS Product rulings): es Gurús
  Residentes · ru штатные Гуру · de hauseigene(n) Gurus · ko 상주 구루 ·
  zh 常驻导师 · ar الغورو المقيمون.
- Out of scope (Rootz IS an AI product): the harness positioning,
  models.astro, agents.astro, the GURU-unit inference framing.
- Gates: web 42/42 + 0 errors; android 74/74 + tsc clean; live-verified
  (the widget bundle, es home, zh /guru, the tier row).

## 4. The icon BUST wave — reviewed + adopted

7b57155 (art + generators) + 61eb7f8 (law files) + 8df3a67 (stale-claim
sweep) — independently verified: the law files consistent (Icons
paragraph = SSOT at 0.611/0.88/0.80; bust-for-icons-ONLY, banner/hero
stays full-body), both generators alpha-patched (mask-from-alpha,
SOURCE_CANDIDATES with the opaque-SU fallback), the live icons
md5-matched (brand-mark `a4650a2bcb79`, apple-touch `c41c3d0710d2`).
The 12-27 fractions (0.599/0.883/0.781) are superseded. Heroes
(hero-models/hero-scan = full-body SU) stay valid per the law.

## 5. The release-cut preparation

- The ADMIN team = the owner's timing gate ("when the ADMIN team
  completes their work, we're going to cut a new release").
- The graphics inventory: bust-current (icons, brand-mark, mipmaps) vs
  stale (the 8 store screenshots).
- **The capture wave was HANDED TO THE MEDIA TEAM** (owner order:
  "you will ONLY be responsible for cutting the new RELEASE") — the
  handoff lives in THEIR repo (dbc2163,
  rootmyandroid-media/docs/HANDOFF-2026-12-29-RELEASE-CAPTURE-WAVE.md;
  owner-corrected after my first attempt aimed it at OUR docs/ — both
  pushes were rejected, nothing landed, the copy deleted).
- **The media team DELIVERED AHEAD of the cut**: the 10 screenshots
  (068e737 + 7f56edf — the 8 re-shot + 09-concierge +
  10-guru-history), captured on the bust-carrying usb-host-engine
  37b4e57 build (no RC existed; no frame shows a version string), and
  fdroiddata **MR !64791** (screenshots-only).
- **THE RELEASE-LANE REVIEW: ACCEPT** — independently verified:
  1080×1920 RGB, ICC/EXIF-clean ×10; the masking RE-PROVEN by my own
  3× upscale OCR sweep (zero account-number fragments `2610/4953/
  9541/0159`, zero invite code `MMJKE7`, across all frames); content
  spot-checks pass (Concierge greeting + peg form; GURU History ledger
  + peg; the scan); MR !64791 = 10 files, ALL PNGs, zero non-PNG
  (screenshots-only confirmed — the version-MR ban holds).
- **NEW FINDING: Play caps phone screenshots at 8 per listing** — the
  manual Play upload at the cut selects 8 of 10 (release-lane rec:
  01, 02, 05, 06, 07, 08 + the two new feature shots; the owner
  picks). F-Droid serves all 10.
- Judgement calls accepted: 07 keeps its filename (F-Droid never
  deletes a de-named screenshot — a rename serves the stale frame
  forever); 06/06b both stay for F-Droid.
- The §7 device-collision note (a parallel lane installed mid-capture):
  if captures become routine, the Pixel 5 needs a lane-ownership rule —
  the owner's call, queued.
- Copies for the owner: `~/Downloads/rma-store-screenshots-2026-12-29/`.

## 6. The final UI wave (all live, `093e316` + `f7303ec`)

- **The GURU pill reorder** (owner order): the label leads —
  `GURU Energy ⚡ 1.328070` (was bolt-first). The pill keeps the
  tertiary-container pair, the /guru link, the 6-decimal verbatim
  balance.
- **THE CUSTOM SCROLLBARS** (owner order): the MAIN scrollbar keeps its
  native width — custom colors only (`scrollbar-color:
  var(--color-accent-dim) var(--color-page)` — never webkit pseudos on
  html, they'd change the width). The CONVERSATION scrollers (drawer
  body + message view) go VERY THIN — 0.25rem webkit pseudos, with
  Firefox's `scrollbar-width: thin` scoped inside
  `@supports not selector(::-webkit-scrollbar)` (setting scrollbar-width
  in Chromium DISABLES the pseudos → ~8px, not the ordered 4px) — in
  the GURU-energy cyan family (tertiary over inset).
- **THE HEADER/FOOTER GRADIENTS** (owner orders, two rounds): the
  header bar = VERTICAL gradient whose BOTTOM matches the existing
  page/88 exactly, the top DARKENED one step — `inset` in dark, `raise`
  in light via a scoped stop override (`inset` is a WHITE well in the
  light theme — verified in the token block). The footer's base
  gradient rotated to HORIZONTAL (the 12-25 page →
  surface-container-lowest pair at 90deg); the glow + circuit tile +
  watermark unchanged.

## 7. Operational lessons tonight

- **Detached-worktree pushes**: a worktree added at `origin/master` is
  DETACHED — commits land on detached HEAD, and `git push origin
  master` pushes the STALE local master ref (non-fast-forward
  rejections that aren't about the remote). Use `git push origin
  HEAD:master`.
- The parallel lane advanced master twice mid-session (their pushes
  cancelled in-flight CI runs via the concurrency group twice) —
  always fetch + rebase before pushing; my code shipped green in
  whichever run went green.
- The zero-code-push law held on every docs push (no run created —
  verified each time).

## 8. The release-cut sequence (the next session's opening move)

Everything waits on: the admin team's completion + the owner's GO.
Then: changelogs ×7 (ruled format) + the sign-off package (EN in full +
locales listed) → versionCode YYYYMMDD + versionName 26.12.29+ → ONE
full CI → tag → android.yml → both APKs → the cert gate (pinned
1c59c433…) → smoke on the Pixel 5 → the manual Play upload (the
8-of-10 pick) → the F-Droid bot append watch (never an MR; MR !64791
merges on the maintainers' clock). The release notes should carry:
the Concierge tab, GURU History, the locale wave (if not yet
released), the bust icon — the owner reviews the package at cut.
