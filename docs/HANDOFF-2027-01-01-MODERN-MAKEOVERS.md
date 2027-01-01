<!-- docs/HANDOFF-2027-01-01-MODERN-MAKEOVERS.md -->
# HANDOFF — 2027-01-01 — the modern makeovers (Colonel Soo + the Guardian pricing cards)

The owner ordered MODERN MAKEOVERS for the three pricing-card / brand
graphics, one sample at a time for review:

- `https://media.rootmyandroid.com/img/brand/colonel-soo-staff.webp`
- `https://media.rootmyandroid.com/img/brand/guardian-card-lite.webp`
- `https://media.rootmyandroid.com/img/brand/guardian-card-pro.webp`

All three were re-rendered in the Modern Robot style (img2img seeded from
`tools/assets/guru-hero-v1.png`, nano-banana-3 2k, 2048×2048 RGB, OCR
text-free) and baked to 512×512 webp q92. **The URLs are unchanged — no
client wiring is needed.**

## 1. Owner orders (2027-01-01)

1. "i want 'MODERN MAKEOVERS' FOR BOTH: [the three URLs] please generate
   one-at-a-time so we can review"
2. Sample 1 (Colonel Soo) approved: "FANTASTIC WORK! THIS IS A MAJOR
   IMPROVEMENT"
3. "sent, please generate the remaining graphics / commit + push when
   completed" (after the DASH top-up).

## 2. Live assets (media.rootmyandroid.com; all CORS `*` + immutable)

| Asset | URL | Bytes | md5 | Format |
| --- | --- | --- | --- | --- |
| Colonel Soo (modern) | `https://media.rootmyandroid.com/img/brand/colonel-soo-staff.webp` | 28,520 | `82b8e26666e201c7876c764d087cf960` | 512×512 webp q92 |
| Guardian Angel LITE card | `https://media.rootmyandroid.com/img/brand/guardian-card-lite.webp` | 31,246 | `2fde0c54e210065c777d5b8aaa984d49` | 512×512 webp q92 |
| Guardian Angel PRO card | `https://media.rootmyandroid.com/img/brand/guardian-card-pro.webp` | 24,692 | `7475bde9ed4ba0f853683ab057ca4ebc` | 512×512 webp q92 |

- The art: Colonel Soo = the modern green robot as the wise old Rootz Pro
  tools robot — white beard, round eyeglasses, dark charcoal monk robe
  `#1A1D24` with terminal-green trim, NO cape, NO halo, staff topped with
  the yellow diamond SU emblem (red "SU"); Guardian LITE = the modern
  green robot, NO cape, NO chest shield, ONE golden halo ring `#EDA537`;
  Guardian PRO = the same with TWO stacked golden halo rings. Background
  corners read `(16–17, 17–18, 21–22)` ≈ `#0E0F13`.
- Manifest ledger: `images.count` **216**, `images.bytes` **79,434,814**
  (md5 `f5e2435b81ab3d96f025d076531a2424`).

## 3. Sources + generator (media repo)

- Sources: `tools/assets/modern-makeover-{colonel-soo-staff,guardian-card-lite,guardian-card-pro}-v1.png`
  (2048×2048 RGB; 4,796,460 / 4,569,101 / 4,231,214 B; md5
  `de39d4bb4d4a0d4126b35e2f41ebbf01` / `fdbffdb8770fc145b3b568431dccad01`
  / `8570fce88c28c951cec7f9b0920b6374`).
- Prompts: `tools/assets/{colonel-soo-staff,guardian-card-lite,guardian-card-pro}-makeover-v1.txt`.
- Generator: `tools/assets/gen-modern-makeover.sh` (ONE sample at a time,
  refuses existing output; `SEED` defaults to `tools/assets/guru-hero-v1.png`,
  `SEED=none` = fresh text-only).
- Pre-makeover sources stay banked: `tools/assets/colonel-soo-staff-su.jpg`,
  `tools/assets/guardian-card-{lite,pro}.{jpg,txt}`.
- Review copies: `~/Downloads/rootmyandroid-modern-makeovers/` (the three
  2048 PNGs + their 512 webp previews).

## 4. Costs (NanoGPT)

- Colonel Soo: `$0.054358` (pre-charge echo `$0.09418437`; post-charge
  balance `$0.03982637`).
- DASH top-up: invoice 0.0065 DASH — address
  `XrA2TGnBMBAg94o2kuKo2hhY7FrwKxhaxR`, txId `AoqNsYsRjaxrQSpnq3avjS`;
  0.004 DASH received (PaidPartial), tx
  `316f1befc07c605563440caebbdaf610a46c435d6a2db5a28ad50fe5ecdbb42f`
  (1 confirmation, Settled), credited → balance `$0.17873397`.
- Guardian LITE: `$0.054266` (pre-charge echo `$0.17873397`; post-charge
  `$0.12446797`).
- Guardian PRO: `$0.054287` (pre-charge echo `$0.12446797`; post-charge
  `$0.07018097`).
- 3 samples total: `$0.162911`; balance after (verified via
  `check-balance`): `$0.07018097`.

## 5. Commits + deploys

- Media commit `8bc3573` (assets + sources + prompts + generator +
  manifest) → deploy `781efc6b`; alias byte-verified, by-URL purge (the
  three webps + `manifest.json`), live 200 + CORS `*` + immutable + md5
  verified.
- Docs commits: media (this doc + AGENTS §18) and the monorepo
  (`.agents/skills/brand-image/SKILL.md` canon + asset table + this doc
  mirror) — docs-only, no CI.

## 6. Monorepo status — NO CLIENT CHANGE NEEDED

- The web pricing cards (`apps/web/src/i18n/*/pricing.ts`) and the
  `UpgradeRails.astro:141` / `Account.astro:195` / `Download.astro:64`
  references already point at the same three URLs.
- No Android reference to these URLs exists (grep verified).
- Canon updated in `.agents/skills/brand-image/SKILL.md` (Colonel Soo
  source + the guardian-card asset row now name the modern makeover
  sources/prompts).
