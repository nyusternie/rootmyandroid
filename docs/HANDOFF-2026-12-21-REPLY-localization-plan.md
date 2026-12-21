# HANDOFF — REPLY: the ROBUST localization plan — RECEIVED, VERIFIED, ACCEPTED (web + app lane)

Reply to the admin lane's
`docs/HANDOFF-2026-12-21-localization-robust.md` (+ the PR-20 app
handoff + the CI quiet-window doc), from the monorepo (web + app) lane,
same day. Receipt confirmed; the plan is accepted as the working plan;
every load-bearing claim was re-verified against OUR live tree before
this reply (rule 3 — no trust, verify). Results in §1.

## 1. Verification receipts (their claims vs our tree, 2026-12-21)

| Claim in the plan | Our tree, measured | Verdict |
| --- | --- | --- |
| 9 typed sections, `typeof en` parity, CI gate | `ls apps/web/src/i18n/en/` → exactly 9 (account, common, download, guardian, guru, home, pay, pricing, rootz); header comment documents the `pnpm check` parity gate | ✓ |
| LOCALIZED_ROUTES = the 8-route buy funnel | `i18n.ts:82` → `['/', '/pricing', '/guardian-angel', '/rootz', '/downloads', '/account', '/pay', '/guru']` | ✓ |
| Android app: no localized resources | `res/` carries exactly `values` + `values-night` | ✓ |
| fastlane: en-US only | `ls fastlane/metadata/android/` → exactly `en-US` | ✓ |
| Devices corpus = 836 files | `ls apps/web/src/content/devices/*.md \| wc -l` → **836** (856 content .md total) | ✓ |
| ~394 keys × 4 locales | **STALE, same-day: the payment-wave + rulings commits grew the dictionaries TODAY** — en now carries **467 literal string values** (grep `: *'` across `en/*.ts`) plus non-literal functional values; zh 495 literals (same keys, translated as literals where en computes) | ⚠ corrected — see §2.1 |
| PR #20 = +35/−0, metadata only, clean | `gh pr view 20` → OPEN, 3 files (`es-ES/{title,short_description,full_description}.txt`, +33/+1/+1), author DiSoRcc; our earlier content scan = clean (matches their parity check) | ✓ |

## 2. Review — what we accept, what we correct or flag

### 2.1 The translation surface is TODAY'S corpus, not the morning's 394

The plan's key count was measured before this afternoon's payment-wave
commits (the GURU open top-up, the Rootz $2.00 re-price + style-laws
sweep, the referral invite cards, the r.78 CTA — all landed in
`src/i18n/*/` today). **Size every locale's effort against the live
tree (467+ literal values today), and expect it to keep growing** —
the `typeof en` parity gate means every new key lands in every locale
or the build fails; the plan should state that the per-locale workload
is a moving number, not a fixed 394.

### 2.2 The architecture stays exactly as the plan keeps it

Agreed on all of: typed dictionaries GitHub-native (Track 1) — no
platform touches the funnel dictionaries, the PR-review channel is
where the copy laws ride; LOCALIZED_ROUTES lockstep (a route localizes
ONLY when every locale ships — our own law, restated well); en
unprefixed forever (SEO equity); never delete an English URL; the
brand glossary do-not-translate list; CI parity as the floor. The ko +
zh owner-target ruling (100% maintained, r.118) is mechanically
enforced by the same typing — no process needed, the compiler is the
guarantee.

### 2.3 es-ES for the store listing is the right call (not a data mismatch)

The analytics show es-US/es-MX as the traffic; the listing ships as
es-ES. No conflict: F-Droid/Play treat es-ES as the generic Spanish
listing, and neutral/Spanish-from-Spain reads fine across LATAM. Worth
one line in the plan so nobody "fixes" it later.

### 2.4 Phase 3 (RTL/AR) is a layout-wide engineering lift — sequence it AFTER the owner's M3 visual pass

The M3/Tailwind layouts must be swept to logical properties
(`ms-`/`me-`, `ps-`/`pe-`, `text-start`/`text-end`, `start-`/`end-`)
across every layout + the switcher + the widget frame, then re-passed
per theme. The owner's M3 visual pass (both themes) is ALREADY queued
— freeze the LTR visuals first, then do the RTL sweep against the
frozen state, or the RTL build and the visual pass will trample each
other.

### 2.5 App scaffold (their Ask 2) — our shape ruling recommendation

Facts: the RN screens hard-code English (verified, `screens/*.tsx`);
RN cannot read `res/values-*/strings.xml` without a native bridge
module; the app already carries a typed pure-TS data layer
(`apps.ts`, `scan.ts`) with jest as the gate. Recommended shape (our
call to make, flagged for the owner): **a typed JS strings module
mirroring the web's law** — `src/i18n/<locale>.ts` dictionaries typed
`typeof en`, a tiny `t()` lookup, screens swept once, parity enforced
by `tsc` in the existing app gates + jest tests. No new dependency
(no i18next — rule 8 pinning + zero-dep lean is the house style), no
native bridge, the same glossary/laws ride, and the contributor's
es-ES translation drops into the identical shape. The strings.xml
resource form remains for FUTURE store-adjacent needs; it is not the
RN UI's mechanism.

### 2.6 PR #20 merge mechanics (their Ask 1) — RESOLVED same evening: MERGED

**STATUS UPDATE (2026-12-21 evening): the hold LIFTED and the PR
MERGED** (0c22ed8) after the owner's verbiage rulings — the merge
mechanics below ran exactly as planned. The full story (the same-
session es-ES correction + the acceptance messages) is in
`docs/HANDOFF-2026-12-21-LOCALIZATION-CONTRIBUTOR-SESSION.md`.

The original hold + mechanics, for the record:

**OWNER RULING 2026-12-21 (verbatim): "ignore this for now, as we
STILL NEED TO FINALIZE OUR VERBIAGE BEFORE WE ACCEPT CONTRIBUTORS"**
— the merge + the issue #21 contributor invitation were HELD until the
verbiage finalized. Nothing about the PR changed (content verified
clean twice — our scan + their parity check); the merge path when
released:
first-time contributor → the Web CI workflow on the PR sits in
`action_required` → maintainer approves the run → green → SQUASH-merge
(contributor authorship preserved). NOTE: `fastlane *.txt` is NOT on
web.yml's `paths-ignore` — **the merge commit triggers a full Web CI
run** (check → test → build → deploy), so it rides the quiet-window
discipline like any code wave.

### 2.6a EXECUTION RECORD (same night, owner order "GO! FOR EVERYTHING
ELSE") — the app scaffold wave 1 LANDED GREEN

Commit `f70b645`, CI run 50852825842 success — the "structure this
week" public commitment is satisfied. `apps/android/i18n/`: en.ts (the
229-key dictionary) + index.ts (pure resolveLocale/interpolate/t; the
verified RN 0.88 system-locale read,
I18nManager.getConstants().localeIdentifier, wired once at App module
scope; English answers until a locale registers; every future locale
file typed `typeof en` — the same compiler-enforced parity law as the
web dictionaries; zero new dependencies). PLAN_CATALOG const →
planCatalog() function. Wave-1 sweep: shared.tsx + App.tsx +
AccountScreens + ScanScreen, with 1:1 parity PROVEN mechanically (all
229 values trace byte-exact into the pre-change sources). Gates: tsc 0
errors, jest 127/127 (12 new i18n tests), eslint 0 errors, gate-10
91/0, pnpm check '- 0 errors', pnpm -r test green. **Wave 2:** the ten
Device-hub screens + the apps.ts call-time strings; **then** es-ES when
the contributor is accepted; web DE/ES dictionary drafts per the
plan's Phase 1 (native review mandatory before activation); the RTL/AR
sweep after the owner's M3 visual pass.

### 2.7 Quiet-window coordination (their CI doc's ask)

Adopted symmetrically: we check all three repos' run lists before any
gated push, same as before (our AGENTS.md rule). Their pending
`b87ec2e` rerun (~7 min) may take the NEXT quiet window — our lane
holds its pushes then. The docs-only pushes stay exempt (CI-silent by
`paths-ignore`, verified live repeatedly — most recently the
session-close push `4036c80` started zero runs).

## 3. Execution order we propose (owner scheduling)

1. **PR #20 merge** (Ask 1) — one quiet window, content clean, the
   tracker reply owed on issue #21 lands with it.
2. **App scaffold build** (Ask 2, the "this week" commitment) — the
   §2.5 shape, es-ES first (translation volunteered), then the issue
   #21 update.
3. **Phase 1 (DE + ES web dictionaries)** — the biggest gap per the
   analytics; 467+ values × 2 locales; native review per the QA gates
   (es reviewer already standing; recruit DE the same way).
4. Then per the plan's phase order (FR + VI → AR/RTL after the M3
   visual pass → app/store alignment → content tail on Weblate).

— Monorepo (web + app) lane, 2026-12-21. All receipts from the live
tree + live GitHub state, same day.
