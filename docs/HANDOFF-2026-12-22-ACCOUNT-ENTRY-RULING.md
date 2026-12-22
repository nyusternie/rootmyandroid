# HANDOFF 2026-12-22 — the ACCOUNT-ENTRY ruling: /account is the ONLY
# account-number input, everywhere else displays (owner ruling + two
# same-day clarifications)

**The ruling, verbatim in effect:** "ONLY the /accounts page should
support an Account number input. NO WHERE ELSE. ALL other locations can
display the value, but ZERO input accepted/processed."
**Clarification 1:** "if you use a text input to display the Account
on e.g. the /scan page then it should be pre-populated and fail-proof."
**Clarification 2:** "…and *DISABLED by default."

## The pattern (every future page follows it)

- `/account` is the single sign-in surface (r.67 unchanged): the create/
  lookup input lives there and ONLY there; it writes the shared store
  `rma.guardian.account` (bare 16 digits).
- Every other page that shows the account renders a
  **`<input readonly disabled aria-readonly="true">`**, **pre-populated
  from the store** on load. The code only ever WRITES `.value`; every
  flow reads the STORE, never the field — typed entry is impossible.
- **Legacy keys** (`rma.terminal.account`, `rma.harness.account`) remain
  **read-only fallbacks** so pre-ruling visitors keep their display;
  they are never written again.
- **No store + account-dependent action** → the honest
  "Create an account (or look yours up) on the account page —
  rootmyandroid.com/account" line; the action never fetches.

## Converted (commit b79214b, Web CI 50989208297 green)

| page | what changed |
|---|---|
| `/rewards` | the lookup form is GONE — the page self-loads from the store (no store → the sign-in line, zero fetch) |
| `/scan` save panel | the field is display-only; the **account MINT died with the ruling** (creating accounts on /scan was account-entry) — no store → the /account note |
| `/audit` save panel | same — the save reads the store |
| `/guardian` | input display-only; the typed-debounce auto-load died; the boot auto-load + Refresh button remain; the post-load store write removed |
| `/harness` | same + legacy-key fallback |
| `/terminal` | same + legacy-key fallback; connect reads the store |
| `/r/{code}` | **the bind form is GONE entirely** — the CTA carries the code to `/account?invite=<code>`; the landing never calls the API |

## The referral bind moved to /account

`/account?invite=CODE` (from the /r CTA): account.ts reads `?invite`,
**strips it from the URL** (history.replaceState), and **binds right
after the sanctioned sign-in** — create or lookup — with
`source: 'redirect'`. Five honest outcomes, localized ×6:
linked / unrecognized / self-referral / already-linked (one per account,
lifetime) / could-not-link. The `/r` landing itself stays noindex and
takes zero input.

## The live-wire alignment (commit e26b9f9, CI 50990148708 green)

The API lane shipped `GET /v1/referrals/{n}` at our proposed contract
(their ff0ff44, deployed 06:07Z; their as-built:
`docs/HANDOFF-2026-12-22-api-referral-history-route.md` in the api
repo). Their rule-3 answer changed the slate: the real milestone keys
are the **r.79 FINAL reward table** — `scan` / `monthly` /
`guardian_pro` / `rootz_pro` / `rootz_lite` (never the
`first_scan`/`plan_upgrade` guess). /rewards now maps those to localized
labels and renders the **three-state null semantics** honestly:

- `at: null` → not reached → the quiet "—"
- `at` set + `credited_micro_guru: null` → **reached but "credit
  pending"** (their T+24h scan review window, or capped rows — never a
  promise of a payout)
- credited → the GURU amount + date

Unknown keys still render verbatim (they never add unlisted keys without
a handoff). Rewards (each side, per their table): scan $0.50 (T+24h
review), monthly $1.00, guardian_pro $6.00, rootz_pro $3.00,
rootz_lite $0.50 — `total_micro_guru` is RELEASED credits only, always
consistent with the lifetime `referral_earned`.

## Gates

Tests 337/337 (store-driven rewrites across all seven suites; the new
?invite bind coverage; the real-slate + three-state tests), astro check
0, styling OK, build 942 pages. Live-verified: the disabled+readonly
fields in the deployed HTML, the /r CTA, the account bundle's bind, the
rewards bundle's real slate + "credit pending", the AR labels via
data-msg attrs.
