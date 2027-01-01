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
| Guardian Angel PRO card | `https://media.rootmyandroid.com/img/brand/guardian-card-pro.webp` | 32,684 | `4b82e252718d7c0240b84e231d4f9c78` | 512×512 webp q92 (v2) |

- The art: Colonel Soo = the modern green robot as the wise old Rootz Pro
  tools robot — white beard, round eyeglasses, dark charcoal monk robe
  `#1A1D24` with terminal-green trim, NO cape, NO halo, staff topped with
  the yellow diamond SU emblem (red "SU"); Guardian LITE = the modern
  green robot, NO cape, NO chest shield, ONE golden halo ring `#EDA537`;
  Guardian PRO = the same with TWO stacked golden halo rings PLUS the v2
  upgrade (owner order 2027-01-01: "PRO has 2 rings, but 0 lightning
  bolt — please make PRO the more attractive option, visually"): a bold
  glowing golden lightning bolt emblem at the center of the chest,
  golden energy arcs + sparkles around the two stacked halo rings, and
  warm golden rim lighting. Background corners read `(16–17, 17–18,
  21–22)` ≈ `#0E0F13`.
- Manifest ledger: `images.count` **216**, `images.bytes` **79,442,806**
  (md5 `98d748ee9edfb0071d1771e63998d70f`).

## 3. Sources + generator (media repo)

- Sources: `tools/assets/modern-makeover-{colonel-soo-staff,guardian-card-lite}-v1.png`
  + `tools/assets/modern-makeover-guardian-card-pro-v2-v1.png` (PRO v2:
  2048×2048 RGB, 4,946,117 B, md5 `03de5002eec627c29c46e595678e4fe0`;
  v1 stays banked as `modern-makeover-guardian-card-pro-v1.png`).
- Prompts: `tools/assets/{colonel-soo-staff,guardian-card-lite}-makeover-v1.txt`
  + `tools/assets/guardian-card-pro-makeover-v2.txt` (PRO v1 prompt stays
  banked as `guardian-card-pro-makeover-v1.txt`).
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
- 3 samples total: `$0.162911`; balance after: `$0.07018097`.
- PRO v2 sample: `$0.054358` (pre-charge echo `$0.07018097`; post-charge
  balance `$0.01582297`, verified via `check-balance`).

## 5. Commits + deploys

- Media commit `8bc3573` (assets + sources + prompts + generator +
  manifest) → deploy `781efc6b`; alias byte-verified, by-URL purge (the
  three webps + `manifest.json`), live 200 + CORS `*` + immutable + md5
  verified.
- PRO v2: media commit `205f072` (pro webp + manifest + prompt +
  source) → deploy `e18012f6`; alias byte-verified, by-URL purge (pro
  webp + `manifest.json`), live 200 + CORS `*` + immutable + md5
  verified.
- Docs commits: media (this doc + AGENTS §18) and the monorepo branch
  `modern-makeovers-docs` (`f442cd4` + PRO v2 update:
  `.agents/skills/brand-image/SKILL.md` canon + asset table + this doc
  mirror, based on origin/master `1d58ee9`) — docs-only, no CI.

## 6. Monorepo status — NO CLIENT CHANGE NEEDED

- The web pricing cards (`apps/web/src/i18n/*/pricing.ts`) and the
  `UpgradeRails.astro:141` / `Account.astro:195` / `Download.astro:64`
  references already point at the same three URLs.
- No Android reference to these URLs exists (grep verified).
- Canon updated in `.agents/skills/brand-image/SKILL.md` (Colonel Soo
  source + the guardian-card asset row now name the modern makeover
  sources/prompts; PRO v2 source = `modern-makeover-guardian-card-pro-v2-v1.png`
  + prompt `guardian-card-pro-makeover-v2.txt`) — on branch
  `modern-makeovers-docs` (`f442cd4` + PRO v2 update), ready to merge.
