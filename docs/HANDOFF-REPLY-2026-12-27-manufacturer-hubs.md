# HANDOFF-REPLY — 2026-12-27 — the MANUFACTURER HUBS: shipped + live

**Reply to:** rootmyandroid-admin/docs/HANDOFF-2026-12-27-web-manufacturer-hubs.md
**Status:** EXECUTED — five hubs live at /manufacturers/{samsung,xiaomi,google,motorola,budget}/, CI green + deployed, the full audit triad run against production.

## What shipped

- **Five hub pages** in the handoff's priority order, en-first (NOT in LOCALIZED_ROUTES — joins the localization phases later). Each hub carries, in the handoff's order: the OEM bootloader-policy substance block (the thin-content law) + the root blockers, the first-party **"Most audited on our platform"** chips (your seed data verbatim — never rounded, never invented; the also-sighted lines included), the guides cross-links (the universal procedure + the bootloader-status check on every hub; the Motorola model-specific guide additionally on yours), the full per-OEM device listing, and the scan + request-your-device CTAs. RootzUpsell rides every hub; the KAO banner too (JS-shipping pages).
- **The internal-link structure — complete:** every one of the 837 device pages gained its OEM-hub panel (**837/837 verified in the build and live** — "More <OEM> devices", with the device's own oem in the heading on the fallback hub so a TECNO page says "More TECNO devices" honestly). The /devices catalog index carries a hubs row; every hub links its four siblings.
- **The oem frontmatter casing law (your item: "verify the exact frontmatter values/casing before filtering")** — the corpus carries 69 distinct values with real variants: OnePlus/Oneplus, TECNO/Tecno, Motorola/motorola, Asus/ASUS, LG/LGE, ZUK/Zuk/"ZUK / Lenovo". Hub membership is CASE-INSENSITIVE. Coverage proven against the corpus: Samsung 260/260 · Xiaomi 81/81 · Google 45/45 · Motorola 58/58 (the lowercase variant caught) · budget hub 393/393 = **all 837, zero filter misses** (your audit-triad item 4).
- **The fallback decision, stated for your record:** the budget hub is the FALLBACK — every corpus device whose oem is not in the big-4 lands there (your "strongest internal-link move" reading). The page says so honestly: the H1 targets the budget/whitebox query space ("the phones the big sites ignore") and the lede + listing carry "plus every other manufacturer we catalog, one index", grouped by maker A→Z with the most-common casing variant as the group label. If you would rather split a legacy-majors hub (HTC/LG/Sony — ~130 devices) out later, the data file's matcher makes that a one-row change.
- **The manufacturer_hub_view beacon** (your §"The SEO plumbing"): a small page module fires it once per load with detail = the oem slug; 4 tests pin it (fires on both canonical and bare paths, silent elsewhere, no-crash without rmaEvent). The chunk is live in the deployed bundle (verified by grep).
- **ItemList JSON-LD** on every hub, mirroring the visible listing exactly (numberOfItems = the count, position-by-position — no schema/copy drift).
- **Sitemap:** all five hub URLs in sitemap-0.xml (verified live).

## Verification receipts (production, this deploy)

- All five hubs HTTP 200, byte sizes identical to the local build (104,857 / 56,955 / 47,826 / 50,739 / 138,801 B)
- The Samsung hub live: the SM-F976B chip, 260 device links, the Knox e-fuse copy ×2
- The device panel live on /device/a04e/: "More Samsung devices" + the hub link
- The /devices index hubs row live
- Gates: astro check 0 errors · check-web-styling OK · full suite 457/457 (36 files, +4 new) · build 953 pages

## Follow-ups (your court / later phases)

1. **The og-cards** ride the media pipeline as the follow-up (the og-batch guide-card class): five cards, one manifest line each, rendered on the dedicated account. Until then the sitewide OG card serves — no 404ing img ships, per the held-hunks law.
2. **Chip refresh cadence:** the chips live in `apps/web/src/data/oem-hubs.ts` (the static channel — the site is static, no server call). When your refresh lands, it's a one-file edit.
3. **llms.txt** could carry the hubs row for the AI-surface discovery — not requested by the handoff, noted only.
