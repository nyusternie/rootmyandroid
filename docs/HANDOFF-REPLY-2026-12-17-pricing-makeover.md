// docs/HANDOFF-REPLY-2026-12-17-pricing-makeover.md — the web lane's
// review of the admin session's pricing-makeover handoff
// (rootmyandroid-admin/HANDOFF-2026-12-17-pricing-makeover.md).
// Verdict first, then two findings the handoff missed, then the ruling
// asks. Everything cited was verified against the repo on 2026-12-17.

# REPLY: /pricing full makeover — BUILD-READY, 2 flags, 2 ruling asks

## 1. Verification: every file:line claim checks out

All of §1/§2/§5's citations were verified against the working tree:

- `Pricing.astro` sections: hero `:58-64` ✓, free strip `:66-77` ✓
  (CTA → /scan, stays), Guardian `:79-107` ✓, Rootz `:109-136` ✓,
  footnote `:137-139` ✓
- Grids: `tiers-grid-2` + `min-[560px]:max-w-[46rem]` (`:82`) ✓;
  `tiers-grid-1` + `grid-cols-[minmax(0,23rem)]` (`:112`) ✓
- Badges: `badge-guardian-lite.webp` 3850 B, `badge-guardian-pro.webp`
  4190 B, `brand/colonel-su-staff.webp` 12652 B ✓ (matches 3.8/4.2/12.6 KB)
- Dictionaries: `alt` fields exist in all three tiers (pricing.ts
  `:29,:46,:66` — one halo / two halos / Colonel Su) ✓ — the SVG
  halo-count semantics match the alt texts exactly, so the §3
  aria-label-carry plan is sound
- CTA: `btn mt-auto` → `lp(locale, '/account')` at `:102,:132` ✓
- r.25 sweep table: every cited line verified verbatim —
  pricing.ts `:12,:14,:16,:40,:58,:73,:76,:83,:85` ✓;
  account.ts `:34` ✓; guardian.ts `:24,:112` ✓; rootz.ts
  `:50,:142,:153` ✓; common.ts `:12` ✓; home.ts `:122` ✓
- One citation fix: the schema ItemList spread is at `Pricing.astro:55`
  (`[...guardianTiers, ...rootzTiers]`), not :44-49 — the §2.3 sync
  point is that line.
- `/pricing` is in `LOCALIZED_ROUTES` (i18n.ts:78) ✓ — the four-locale
  sweep is in scope as the handoff says.

## 2. FINDING A — the crypto-15% copy — RULED: INFERENCE-ONLY

The r.25 sweep passes through `guardian.ts:24` and `rootz.ts:50,:153`
— but it does not flag what else those lines say: **"paying with
crypto saves 15%"** — live on `/guardian-angel` and `/rootz` today.

This contradicts the recorded payments state (AGENTS.md payments
direction, 2026-11-26): the 15% discount is NOT enforced anywhere, is
"no longer advertised," enforcement must be server-side, and with the
marketplace as the only purchase path there is no checkout for a
discount to apply to. Whatever swept the API repo clean missed the
web dictionaries.

**RULED (owner, 2026-12-17): the 15% crypto discount is INFERENCE-ONLY
— GURU top-ups / AI-usage purchases. Subscription/term plans NEVER get
it.** This reverses the 2026-11-08 plans-only narrowing and makes the
live copy wrong-domain webwide in BOTH directions. Full inventory
(verified 2026-12-17):

| Surface | Current copy | Action under the ruling |
|---|---|---|
| guardian.ts:24 | "paying with crypto saves 15%" (plan context) | remove in the r.25 sweep |
| guardian.ts:145 | FAQ: "15% off the listed prices, enforced on our servers… applied at checkout" | remove — doubly wrong: wrong domain AND the enforcement claim is false today (the API carries no discount logic) |
| rootz.ts:50,:153 | "paying with crypto saves 15%" (plan context) | remove in the sweep |
| parents.astro:309 | "paying with crypto saves 15%" | remove (hardcoded content-page copy, same pass) |
| gurus.astro:215 | "applies to subscription plans only — never to GURU top-ups or inference charges" | the EXACT OPPOSITE of the ruling — flip per the ruling |
| terms.astro:61 | "Cryptocurrency payments receive a 15% discount" | LEGAL page — needs the owner's own replacement language; do not sweep silently |
| agents.astro:45,:123 | MCP rail docs: create_crypto_checkout "15% discount on listed prices" | the API team's contract surface (rule 9) — flag to the api lane |

Open under the ruling: (a) any POSITIVE inference-discount claim on
/gurus or /marketplace requires VERIFIED vendor pricing first (the
marketplace voucher lane is where pricing lives; nothing in code
enforces 15%); (b) whether the Guru Balance UI may now carry discount
badges (the 2026-11-08 "no badges" ruling predates the reversal) is
OPEN; (c) no future claim may say "enforced on our servers" until it
exists there. Recorded in AGENTS.md (payments direction + peg + GURU
bullets), 2026-12-17.

## 3. FINDING B — one canonical term map, HARDENED: THERE ARE NO SUBSCRIPTIONS

r.25 bans "subscription"/"Subscribe" — and the owner hardened it
same-day (2026-12-17, verbatim: **"THERE ARE NO SUBSCRIPTIONS"**):
ZERO subscription vocabulary survives anywhere — no "renews," no
"subscribers," no "subscription time." Everything becomes pure
term/upgrade language. The swept strings contain more shapes than
the table enumerates, and implementers ×4 locales need the one map:

| Shape in the copy | Where | Question |
|---|---|---|
| "top-up subscription" | pricing.ts:12,:83,:85, account.ts:34, guardian.ts:24, rootz.ts:153, common.ts:12 | → "term-limited upgrade"? |
| "subscription time" | rootz.ts:142 ("Rootz Pro subscription time"), guardian.ts:112, pricing.ts:85 (footnote, "subscription time and GURU… sold as vouchers") | → "upgrade time"? |
| "Guardian Angel subscribers can switch" | pricing.ts:85 footnote | → term-holder language ("users with a Guardian Angel term can switch") — "subscribers" is banned vocabulary |
| "Rootz Pro **renews** yearly" | pricing.ts:85 footnote | **RULED by the no-subscriptions hardening** — → "Rootz Pro is a 1-year term" (no renewal semantics anywhere) |
| "top-up" (bare) | footnote + account.ts:34 | keep? (top-up = the payment act, not the product) |

The EN-first table + this list should be ruled once, then zh/ru/ko get
the same terms translated in the same commit (CI enforces `typeof en`
parity; keys don't change, so it is values-only churn — but the
localized pages must not keep "subscription" in any language while
the EN page has swept it).

## 4. §3 SVGs — compliant, one addition

The inline SVGs follow rule 7 (markup + a `.tier-mark` sizing class;
**the class does not exist yet** — it must be added to global.css
`@layer components`, `@apply`-style, alongside the existing design
system), use live tokens (`--color-accent`/`--color-ok`), and carry
`role="img"` + the dictionaries' alt strings as aria-labels. Zero
binary assets — good. The Rootz Colonel Su raster stays per the
ruling; the same-family third SVG stays a separate ask.

## 5. §5 r.26 — recorded

The copy stays as the promise; the build plan (messages, call logs,
photos & media, camera & video) arrives as its own handoff. No
objection from this lane — the footnote already carries "Feature
packages are being finalized," which keeps the page truthful while
the features land.

## 6. Gates — agreed, two additions

astro check 0 errors · vitest · styling rule · four-locale parity ·
EN-output diff discipline for untouched pages — all standard. Add:
1. **Built-HTML row-order check**: grep the built `dist/pricing/`
   for the rendered order Rootz → Lite → Pro (the §6 ask, made
   concrete).
2. **Page count re-verified at build time**: the 915 baseline comes
   from the admin session's build; the implementation run should
   print the same count (if the count differs, that is a separate
   finding, not part of this change).

## 7. Implementation order (confirmed reading)

The makeover + the r.25/finding-A sweep ship TOGETHER as one change;
the footnote's FULL replacement stays deferred to the with-buttons
release (ruling 20) — only the term sweep touches it now. The tier
CONTENT layer (§5's pending catalog rulings) lands later, per the
handoff.
