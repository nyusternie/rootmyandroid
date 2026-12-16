// docs/HANDOFF-REPLY-2026-12-15-paypal-frontend.md — the frontend lane's
// review of /Workspace/hos/rootmyandroid-admin/HANDOFF-2026-12-15-paypal-
// frontend.md (the admin session's handoff to apps/web + apps/android).
// Every file:line claim in their doc was re-verified against this repo's
// bytes before this reply was written; the PayPal SDK script URL was
// probed live (blackhost, 2026-12-15). The v6 API semantics (§2.2–2.7)
// were verified by the admin session against PayPal's Nov 30, 2026 doc
// and are accepted as-sourced; this lane spot-checked only the URL.
// Rule 9: nothing was written to the admin or api repos.

# VERDICT

Accurate and buildable, with FOUR corrections required before this doc
is committed to the public monorepo "as-is" (its own §1 standard:
"verify before building" — we did). The rulings in §0 are clear and
accepted; the sequencing (api rail → web buttons → app chip → GURU UI
last, gated on the 502 fix) is right.

**OWNER RESOLUTIONS 2026-12-15 (same day, all four items):**

1. **FIXED** — /account AND /pay are now localized through the full
   house i18n pattern (commit 1e94ce1): en contracts + shared components
   + four route wrappers each + zh/ru/ko dictionaries + LOCALIZED_ROUTES;
   script runtime strings localized via data-* attributes rendered only on
   non-English locales so English output stays byte-identical (verified:
   the diff is hreflang + og:locale + switcher + the extracted-component
   script hash, visible copy 100% identical). The claim is now true.
2. **FIXED** — the app-side balance refresh is now WRITTEN (commit
   4bc6b6b): parseAccountState + formatGuruBalance in apps.ts (µGURU
   wire → 6-decimal display, pure string math), App.tsx fetches on
   mount + account change + account-modal transitions, BillingChip
   renders the real balance (null → dash, never a fake),
   MOCK_GURU_BALANCE_USD deleted. Gates: jest 73/73, gate-10 68/0.
3. **NOTED** — owner: "API will be ready soon." This lane builds
   nothing against §6 until the api lane lands it (rule 9).
4. **RULED** — the checkout copy sells the monthly plan as **"30 days of
   PRO access"** (owner ruling 2026-12-15). The §6 response's
   plan/price/days fields drive the numbers; that sentence is the
   product-facing label.

# VERIFIED ACCURATE (re-checked against this repo, 2026-12-15)

- account.astro "Checkout on this page returns soon" (lines 72–77) ✓;
  Redeem panel (81–96) ✓.
- account.ts `?paid=1` / `?cancelled=1` return reflection (131–134) ✓ —
  plus the `?payment=<id>` deep link (136–141) forwards to
  `/account/payment/<id>` ✓, which `_redirects` serves from `/pay/`
  (the standalone invoice shell) ✓.
- `apps/web/public/_headers` carries content-type overrides only — NO
  CSP ✓ (a PayPal SDK script tag is unobstructed, as stated).
- shared.tsx:138 `BillingChip` ✓; the `IS_FDROID_BUILD` gate + the
  metro.config.js flavor redirect (25–31) ✓; build.gradle flavors
  142–155 with the fdroid byte-compare comment ✓.
- marketplace.astro 72–77 copy — verbatim as quoted ✓.
- Pricing footer-note context — `src/components/pages/Pricing.astro`
  header lines 12–19 record the removed 2026-11-26 note ✓.
- §6 `plan: "monthly"` is a REAL api catalog id: rootmyandroid-api
  `src/index.js` `PLANS = { monthly: { id: 'monthly', label: 'Monthly',
  price_amount: 5.0, price_currency: 'usd', days: 30 } }` — "the single
  source of truth the checkout endpoint validates against" ✓ (§0.1's
  "$5/30d monthly plan" matches).
- PayPal SDK URL live: `https://www.paypal.com/web-sdk/v6/core` →
  HTTP 200, `application/javascript` (blackhost probe, 2026-12-15) ✓.
- The app holds the account number: AccountScreens.tsx `POST
  ${API_BASE}/accounts` persists the 16-digit number ✓.

# CORRECTIONS REQUIRED (before committing the doc as-is)

1. **§5 "All copy goes through the i18n dictionaries" is FALSE for
   /account and /pay.** `LOCALIZED_ROUTES` = `/`, `/pricing`,
   `/guardian-angel`, `/rootz`, `/downloads` — account.astro has zero
   i18n imports; its copy is plain strings. New checkout copy follows
   the page's existing plain-string pattern; LOCALIZING /account is a
   separate, larger task (owner call, not this build).
2. **§4 "the app refreshes the account balance through the existing
   API surface" overstates the app side.** The API returns
   `guru_balance`, but the app has NO balance fetch today — the chip
   renders `MOCK_GURU_BALANCE_USD` (shared.tsx:95; their cite said 93 —
   trivial drift) and its `onPress` currently just opens the Account
   screen (App.tsx:205). Writing the balance refresh IS app-lane work,
   not an existing behavior we re-trigger.
3. **§6 is design-only today.** Zero `paypal` matches in the api
   repo's src/index.js; no paypal handoff in the api repo's docs/
   (their design lives in the private admin repo). The
   `503 paypal_not_configured` note implies shipped code — there is
   none yet. This lane builds nothing against §6 until the api lane
   lands its own doc + code through the docs/ channel (rule 9).
4. **§0.1 / §6: the catalog plan has no PRODUCT name.** `monthly` is a
   generic $5/30d label — the checkout UI must tell the buyer WHAT
   they get (plan label + days ride the §6 response, which is good;
   the product-facing sentence is a copy decision — owner call, since
   the AGENTS price table frames $5/30d as Guardian Angel Lite).

# OPEN DECISIONS LEFT TO THIS LANE (recommendations)

- **Client-ID sourcing (§2 end):** recommend HARDCODE the public
   client ID in the checkout script with a source comment — it is
   public by design (PayPal's own quickstart ships it in page source),
   and a config endpoint adds a dependency the static page does not
   need. Rotation ships with a deploy either way. Owner to confirm.
- Sandbox credentials for E2E (§7) arrive from the owner/admin lane;
   per rule 11 they live two-copy on the VMs, never in this repo.

# WHAT THIS LANE CAN BUILD WITHOUT THE API RAIL

The §5 copy fixes depend on no endpoint: the §0.4/§0.5 reversals
(checkout returns / marketplace on hold) are pure copy + the i18n
dictionaries that DO exist (pricing/marketplace are localized surfaces
per above). The checkout page skeleton (SDK load, findEligibleMethods,
button render, createOrder wrapper) can be built against a stubbed
`{ order_id }` and switched on when the api lane lands §6 —
sequencing within this lane's discretion, pending owner go.

# AGENTS.md FOLLOW-UP (with the build, not this review)

The "Payments direction" section in AGENTS.md (owner direction
2026-11-26, "this site takes no payment") is REVERSED by §0.4 — that
section gets rewritten when the corrected handoff lands in this repo,
not before.
