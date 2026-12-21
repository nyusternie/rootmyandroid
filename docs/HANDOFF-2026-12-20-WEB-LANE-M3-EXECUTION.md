<!-- docs/HANDOFF-2026-12-20-WEB-LANE-M3-EXECUTION.md -->

# HANDOFF 2026-12-20 (EVENING) — WEB LANE: the M3 migration executed + the /scan adjustments + the /harness gating copy

**The record of the web lane's post-release evening train** — the
execution half of `rootmyandroid-admin/docs/HANDOFF-2026-12-20-web-m3-tailwind.md`
(the admin session's work order). All three pushes CI-green, deployed
to Cloudflare Pages, and live-verified with `curl -sL` recipes
(the site 308s to the trailing-slash canonical — plain grep
false-passes).

## 1. /harness — the r.102 FINAL gating copy (commit `ee3660f`)

Per the admin pair `HANDOFF-2026-12-20-{web,api}-harness-gating.md`
(rulings cited there: r.102 FINAL + the 12-20 harness-service ruling;
the API half — `rootzActive = lite || pro` + `tier: 'rootz'` — is the
api lane's, owner-confirmed at admin `25800b8`).

- Both dead 2026-11-26 "heartbeat is free" citations replaced
  (harness.astro sync panel + relay-setup section) with the Rootz
  Lite/Pro + zero-GURU statement.
- Gating FAQ added to the dual-use `faqs` array (visible `<details>`
  copy AND the FAQPage JSON-LD — one edit feeds both).
- Meta description carries the gate ("Included with Rootz Lite or
  Pro.").
- **402 `plan_required` renders as its own state** in
  `src/scripts/harness.ts`: an explicit branch + a `#plan-required`
  notice with a `/pricing` CTA; the sample/audit fallback stays
  **404-only** (the 402/404 distinction is load-bearing per the api
  route contract — a 402 never falls back).
- `/pricing` gains "On-device AI — the Harness (included, never
  GURU)" in the Rootz Lite AND Pro feature lists, all four locales
  (en source; zh/ru/ko translated, product names untranslated per the
  glossary).
- OUT OF SCOPE, untouched: `/models` catalog (r.88 — its "free"
  strings are RAM, not pricing), the Guardian lists (r.102 FINAL).

**Live verification (all PASS):**
`curl -sL https://rootmyandroid.com/harness | grep -c "heartbeat is free"` → **0**
`grep -o "Rootz Lite or Rootz Pro"` → **5** · /pricing
`grep -o "On-device AI — the Harness"` → **4**

## 2. /scan — the owner's four adjustments (commit `fa8d837`)

1. Save panel heading: **"3 · Create a NEW Account + Save Your
   Report"** (old "Save this report" gone), with keep-the-number copy
   ("it is the only way back into the account").
2. **The account field is NEVER empty (owner order):** at script load
   a stored number prefills it (`rma.guardian.account`, the shared
   key); at save-panel reveal a visitor with no stored number gets a
   **freshly minted account through `POST /v1/accounts`** — numbers
   only exist once the server assigns them, so the API mint is the
   only honest "auto-generate". The minted number persists to the
   shared key + retires the now-stale "Create an account" CTA. A
   failed mint leaves a visible note; the save validation still
   guards.
3. **"4 · Browse the ROM catalog"** — new post-save section linking
   `/roms` (the existing curated catalog), revealed with the report.
4. **"What the scan does"** — Reads/Derives/Never does now render as
   bullet lists (`list-disc` ×3 live).

**Live verification (all PASS):** heading ×1, old heading 0, catalog
section ×1 + `/roms` links, `list-disc` ×3, keep-number copy ×1, and
the mint logic present in the shipped bundle
(`scan.astro_astro_type_script_index_0_lang.CyPQShYo.js` carries the
"Could not generate an account number" failure path).

### 2a. The /scan rework rulings (owner orders, later the same night)

- **The automatic account (verbatim ruling):** AS SOON AS THE SCAN
  COMPLETES, if the visitor has no saved account number, one is
  generated for them automatically — NO button; the scan is THE
  recommended way to get an account. The Account page stays the
  manual alternative. The "Create your account" CTA panel +
  `post_scan_cta` are GONE. Shipped at `d4bd576` (live: CTA 0 hits,
  mint + status lines in the bundle).
- **THE LIVE BUG the owner caught:** the API returns `account_number`
  space-formatted (`formatAccountNumber`, "1234 5678 9012 3456") —
  the mint's `/^\d{16}$/` test rejected every SUCCESSFUL mint as a
  failure, so the field stayed empty and the failure note showed. The
  response is now digit-normalized; the number displays 4-4-4-4 and
  stores bare (the shared-key convention, every reader tests bare
  digits). The same latent family fixed at every writer: account.ts
  create + lookup, app-detail.ts; account.ts restore displays spaced.
- **Heading format (owner order):** "Step #1 · Connect Your Device" —
  Title Case ×4 steps, the "#N" doubled + primary via `.step-num`
  (`text-[2.3rem]` = exactly 2× the `.panel h2` size).
- **ROM-catalog dedup (owner order):** the old "Browse the ROM
  catalog" entry inside the report's Next steps is GONE (scan-report.ts
  `nextSteps` — unlocked devices now get "What is rooting?" only);
  the dedicated "Step #4 · Browse the ROM Catalog" section is the only
  ROM surface (live: bundle label 0, HTML heading 1).

## 3. THE M3 MIGRATION (commit `7f5530e`) — the main event

Owner order 2026-12-20 (admin handoff): the site on Material 3, 100%
Tailwind, matching the app. Executed as a **token migration with zero
markup churn**:

- **`apps/web/src/styles/global.css` `@theme`** now carries the FULL
  M3 role set under canonical kebab-case names (primary…scrim/shadow
  + the one custom `warn`), hexes **verbatim from
  `packages/shared/src/theme.ts`** (m3Dark default; m3Light under
  `html[data-theme='light']`). The LEGACY token names are aliased
  onto M3 roles so every existing utility followed automatically:
  page/inset→surface family, raise→surface-container,
  line→outline-variant, ink→on-surface, **accent→primary — the blue
  #3d9df2 retires**, ok→primary (green IS this scheme's success),
  danger→error, on-accent→on-primary, accent-dim→primary-container,
  the *-ink notice colors→M3 on-container pairs (warn-ink = warn at
  full tone — M3 defines no warning container).
- **The r.14 ladder preserved per handoff §3.8:** body/dim/faint are
  **on-surface-variant stepped toward on-surface** (computed, never
  darker greys): dark `#dce1d9` 13.91 / `#d5dbd2` 13.10 /
  `#cdd3ca` 12.11 on surface `#101510` (ink = on-surface 14.3); light
  `#262d27` 13.46 / `#414942` 8.87 / `#5d645d` 5.81 on `#f6fbf3`
  (ink 16.3). The retired-hex bans + the styling gate are unchanged.
- **M3 type scale + shape scale tokens** added (spec values, source
  `apps/android/tailwind.config.js`; `--text-display-large…--text-
  label-small`, `--radius-m3-xs…-xl`). The existing heading sizes
  already sit at scale values (h1 32px = headline-large, h2 24px =
  headline-small) — no forced churn.
- **Component refinements (minimal-diff):** `.btn` = the M3 tonal
  analog (secondary-container fill, on-secondary-container label,
  borderless, 8px small shape, `hover:brightness-110`, focus-visible
  2px primary outline); `.btn-primary` = the filled analog (primary +
  on-primary, hover = the computed tonal step `accent-hover`:
  `#a4deb2` dark / `#2a5b3c` light); text fields take the 4px
  extraSmall shape; the support badge uses the on-error/error spec
  pair (not white-on-error). Hover states on filled elements keep the
  tone-swap idiom — literal /8 state-layer overlays break
  single-background elements; the transparent-element washes remain
  available where structurally clean.
- **Base.astro** theme-color metas + the brand-SVG eye fills track
  the M3 surfaces (`#101510`/`#f6fbf3`; both gate-allowlisted in
  `tools/check-web-styling.mjs`).

**Live CSS verification (all PASS, bundle `Base.CFWS3iWv.css`):**
`#96d5a6` (primary) in · `#3d9df2`/`#58adf5` (blue) **0 hits** ·
ladder hexes `#dce1d9`/`#d5dbd2`/`#cdd3ca` present · light surface
`#f6fbf3` present · secondary-container `#384b3c` present.

**Remaining verification (owner):** the visual pass — flip the theme
toggle on any page; dark AND light should both read green.

## 4. Ops notes

- **The harness-gating deploy taught the slow-vs-dead lesson:** the
  webhost VM ran our deploy while the api repo's runner was mid-job
  on the same box; the deploy step showed "steps pending" for ~40
  minutes. Process forensics proved it LIVE (Runner.Worker executing
  wrangler-action) — it completed green. The VM carries BOTH runner
  services (`actions-runner.service` + `apecsdev-api-runner.service`);
  `ps aux | grep Runner` before declaring a runner down.
- Gates per push (standing rule — local gates before EVERY push):
  `pnpm check` 0 errors (includes check-web-styling), vitest 145/145.
- Web CI runs: harness copy `50672000685`, scan `50676152824`, M3
  `50677882963` — all green + deployed.

## 5. The payment-rail evening (2026-12-21 early hours, owner-verified)

**"Neither PayPal nor Crypto working" — the owner's live report — was two
different failures, neither the obvious one.** Full diagnosis + fixes:

- **Crypto (live matrix, fresh account, real checkouts):** the rail is
  healthy — monthly+btc / monthly+ltc / monthly+xmr / rootz_lite+ltc all
  created real payments. **DASH is refused by NOWPayments outright** (the
  pair fails at every price — their lane, handoff delivered), and **XMR
  below the per-pair minimum fails at $2.50** (rootz_lite+xmr FAIL,
  monthly+xmr OK, rootz_lite+btc OK — the owner's deduction confirmed).
  The old placeholder example was 'dash' — it steered the owner into
  the one broken coin.
- **Shipped (commits 20ec4cc + c48a843, dispatch run 50708269806 green +
  deployed):** one-tap coin chips (BTC/XMR/ZEC/BCH/DASH/LTC, i18n ×4,
  `#coin-chips [data-coin]` — tap = select AND checkout via the shared
  runner), the honest search input for every other coin, the deposit
  panel CLEARS on coin input / chip tap / plan change (owner order),
  and the 502 copy now says "that coin may be temporarily unavailable —
  try another coin." The DYNAMIC per-plan chips (owner directive)
  need the api lane's per-pair minimums — asked in the handoff, no
  client-side guesses.
- **PayPal:** the popup opened and closed instantly in the owner's
  browser (title paypal.com, NO ad-blocker) — the **third-party-cookie
  session block** (Chrome's modern default; the same popup was verified
  working at the 12-19 launch). Fix: the popup session is RETIRED —
  the SDK renders `<paypal-button>` only; the click creates the order
  and navigates the top-level page to the API's `approve_url`, and
  /account captures on the PayPal-appended `token` on return
  (`?paid=1`), refreshing the plan display. **Owner-verified working
  end-to-end: "PayPal working now!"**
- **The api-lane handoff** (`docs/HANDOFF-2026-12-20-api-crypto-dash-pair.md`):
  the dash pair (check with NOWPayments), surface the swallowed
  NOWPayments error text, proxy the coin list WITH per-pair minimums
  (for the dynamic chips + honest below-minimum copy).

## 6. The CI wedge + the permanent web-runner fixes (same night)

Three measured wedges inside `actions/setup-node@v7` (two 35-minute
deploy-job hangs, one 20-minute dispatch grind): its nodejs.org manifest
fetch hangs indefinitely on the webhost VM's degraded egress — even
with the toolchain cached and the version exact-pinned (v7 fetches the
manifest regardless). web.yml now pins the runner's cached node
directly (`RUNNER_TOOL_CACHE/node/22.24.0/x64/bin` — zero network; the
proof run went green in ~2 minutes vs the 12-17-minute norm), and
gained `workflow_dispatch` — the sanctioned post-wedge recovery that
runs the FULL gate on master including the deploy (the deploy `if`
takes dispatch runs; a workflow-only push is silent by design, so the
dispatch is how a fixed workflow gets exercised). Ops recipe: suspect
a wedge → `ps aux | grep setup/index.js` on the VM + flatlined CPU
time → cancel → `gh workflow run web.yml --ref master`.
Incident logged: the first pin edit orphaned `cache: pnpm` (invalid
YAML, 0s parse-fail run) — docs/VIOLATIONS.md; gate: parse workflow
YAML before every workflow push.

## 7. Where this leaves the family

App (M3 since 12-01) + admin (their parallel local migration) + web
(this migration) = one brand-seeded M3 system: the Android green as
primary, one type scale, one shape language. The blue accent era on
the web is over.
