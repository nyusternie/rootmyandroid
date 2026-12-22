# HANDOFF — 2026-12-22 SESSION END (web lane)

The full record of today's session, superseding nothing before it —
every ship is also recorded in its own AGENTS block. All commits are
pushed, CI-green, and live-verified; nothing is uncommitted.

## 1. What shipped today (chronological, with commits)

| Ship | Commit(s) | CI |
| --- | --- | --- |
| The guide art batch (media account) + hero/og/success wiring + index thumbnails | `fd4da76` (+ docs `85512fd`) | 51073996897 |
| Records sweep (rules 4+5 amendments, brand skill, handoff addenda) | `ad0c37a` | docs-only |
| The five-order ship (below) | `42915c1` (+ docs `daee82b`) | 51082524268 |
| Symmetric pricing cards (new Guardian art) + hanging indent | `ea20973` + `e8b129c` (+ docs `ad2a46e`) | 51089057193 |
| The alignment fix + the two walls of text | `d3f260e` (+ docs `591e7ed`) | 51092841610 |

### The five-order ship (owner orders, verbatim topics)

1. **Guide pages** — "The path" → **"The Path, Step by Step"** (Title
   Case) + a vertical step timeline (accent rail, numbered nodes ON the
   rail, medium-weight titles). The old horizontal chip-wrap crowded 8
   steps on mobile.
2. **Pricing** — **Rootz PRO** carries **Recommended** alongside GA PRO
   (full featured treatment: chip + accent border + primary CTA).
3. **Pricing card titles carry the tiers** — Rootz LITE / Rootz PRO /
   Guardian Angel LITE / Guardian Angel PRO, glossary-pure in all six
   locales; the LITE/PRO tag lines below the titles removed (dict
   `level` field deleted ×6).
4. **All pricing feature lists text-left**, then (follow-up order) the
   **hanging indent**: absolute ✓ + `pl-[1.6rem]` — wrapped lines align
   under the text start (the Guardian page's own tier-card pattern).
5. **The rails everywhere** — pricing Upgrade CTAs link to the product
   pages (Rootz cards → `/rootz`, Guardian cards → `/guardian-angel`),
   and **both product pages carry the same upgrade rails as /account**:
   the new shared component `src/components/UpgradeRails.astro` +
   driver `src/scripts/plan-rails.ts` — family-scoped plan cards,
   PayPal JS SDK v6 top-level-redirect flow, the plan-time whitelabel
   crypto rail with one-tap coin chips + the shared DepositPanel.
   ACCOUNT-ENTRY RULING upheld: the account is DISPLAYED
   (readonly + disabled, prefilled from `rma.guardian.account`); no
   store → the honest sign-in line; every flow reads the store, there
   is no typed path. The ?paid capture handler stays on /account (the
   api wires return_url there server-side). New `upgrade` dict section
   ×6 locales (three strings); the rails copy reuses the account + pay
   dictionaries verbatim. **/account's own rails are untouched.**

### The graphics round (owner: "what happened to the Guardian Angel
### graphics / the cards look mis-aligned / generate NEW graphics, but
### they MUST be symmetrical")

- Root cause chain: the 12-17 makeover retired the raster GA badges for
  56px inline SVG shields — but the `'Lite'` vs `'LITE'` case bug kept
  the RETIRED 256px rasters rendering until the five-order fix restored
  the SVGs; 56px shields next to Colonel Su's 256px imgs = the
  misalignment the owner caught.
- **NEW canon art, generated on the MEDIA team's dedicated NanoGPT
  account**: `public/img/brand/guardian-card-{lite,pro}.webp` — 512×512
  webp q92 (the Colonel Su card spec), canon prompt (green robot, ONE
  golden halo LITE / TWO stacked PRO, navy `#0E0F13`, flat design),
  OCR-verified text-free. Sources + prompts committed
  (`tools/assets/guardian-card-*.{jpg,txt}`).
- All four pricing cards render the identical `<img class="app-badge">`
  at the same 256px — alts rewritten ×6.

### The alignment round (owner: "'Rootz LITE' is HIGHER")

- NOT the Recommended tag — the **global stacked-panel margin**
  (`.panel + .panel` = `mt-[1.25rem]`) was landing INSIDE the grid on
  cards 2–4; card 1 had none. The structural override
  (`.tier-grid .panel + .panel { mt-0 }`) already existed; the pricing
  grid never carried the class. Fix: one class (`tier-grid`), zero new
  CSS. **LAW: any grid of `.panel`s must carry `tier-grid` (or
  `steps-grid`) or the sibling margin will stagger it.**
- The two walls of text reformatted (owner order): `ledeLines` (three
  short stacked lines) + `footnotePoints` (a left-aligned list of five
  short hanging-indent rows), ×6 locales — and the stale
  "checkout runs on the account page" sentence corrected to the truth:
  **checkout runs on the Rootz, Guardian Angel, and account pages.**

## 2. The media-account image lane (the standing engine routing)

- Owner ruling 2026-12-22: brand/site art renders on the **MEDIA team's
  dedicated NanoGPT account** — the key lives at
  `apecsdev:~/.config/rootmyandroid/nanogpt.env` (rule 11 location,
  mode 600; also carries a mgmt token + metadata — never in git).
- The sanctioned invocation: `ssh apecsdev cat …/nanogpt.env | <launcher>`
  — the launcher parses the env lines into the PROCESS environment only;
  `apps/web/tools/gen-image.py` reads `NANOGPT_API_KEY` from the env
  BEFORE the pi auth store. The web lane's own pi-login key measured
  $0.0011 (drained) and is NOT the art budget.
- Model: the roster lists `gemini-3-pro-image-preview` but the
  `/images/generations` endpoint 400s on it (measured 12-22) — renders
  run on the default `google/gemini-nano-banana-3`; $0.0359 per render.
- Today's spend, all receipted in commit messages/AGENTS: 5 guide cards
  + 1 success re-render + 2 Guardian cards ≈ **$0.29**.
- QA doctrine: og-cards OCR-verify `rootmyandroid.com`; character art
  OCR-verifies TEXT-FREE; an **OCR-FLAG is a re-render gate** — never
  ship uncleared (the success-card flag → re-render → OCR-OK is the
  worked example).

## 3. Incidents + gates gained today

- **docs/VIOLATIONS.md** — one line: the `ea20973` partial commit (a
  typo'd `git add` pathspec silently dropped the art + component; the
  CI `cancel-in-progress` concurrency killed the incomplete run before
  any deploy). **New gate: never push a multi-file ship without
  `git show --stat HEAD` against the intended file list** (applied on
  every push since).

## 4. Numbers at session end

- Tests: **352/352, 31 files** (plan-rails 11/11 new; guide-index 3/3
  earlier in the session). astro check 0. Styling gate OK. Build
  **943 pages**. Coverage ratchet unchanged (lines 91 / functions 80).
- LOCALIZED_ROUTES unchanged: `/`, `/pricing`, `/guardian-angel`,
  `/rootz`, `/downloads`, `/account`, `/pay`, `/guru`, `/rewards` —
  guides + device routes English-only; `/the-gurus` + `/agents`
  deliberately English-only.

## 5. Standing queue for the next session

1. **MR !63475** (F-Droid v26.12.23) — awaiting maintainer review; after
   the next index deploy, run the entry.json diff probe (published or
   escalate). Never merge/edit/labels — their lane.
2. **adb hold** still live on Pixel 5 (`0C151FDD400648`, logcat
   busy-stream at `/tmp/busy-hold.log`) — owner says "release" →
   `adb kill-server` frees it for a real scan (Step #4 + Guru CTA).
3. The owner may want re-roll rounds on the new Guardian card art — one
   command per card on the media account.
4. **Media-account balance watch** — today's ≈$0.29 is receipted; the
   account is the dedicated art budget going forward.
5. Older standing items (all recorded in prior session-end docs): GURU
   rail, updater, Play pre-warn, e2e timeout raise, admin rerun window,
   DiSoRcc #21, DE web dicts, M3 visual pass, api-lane
   display-formatted `chargeUsd` receipts.

## 6. The chain (for the record)

`1ca38d9` → `fe8ac55` → `b79214b` (account sweep) → `f1e3ac8` →
`e26b9f9` (rewards wire) → `09da87a` → `79253d7` → `7f60ad5` (toast) →
`81016fa` → `5f7349d` → `42362ad` (upsell) → `6f92f52` →
[`9ee1d03`, `750ac46` admin-lane direct] → `309da62` (URL split) →
`5d73a48` → `fd4da76` (ART) → `85512fd` → `ad0c37a` (docs sweep) →
`42915c1` (five orders) → `daee82b` → `ea20973`/`e8b129c` (symmetric
cards) → `ad2a46e` → `d3f260e` (alignment + reformat) → `591e7ed` →
this close-out. Every push CI-green or docs-silent; every ship
live-verified.
