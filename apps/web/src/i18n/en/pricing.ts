// src/i18n/en/pricing.ts — English (default locale) pricing-page dictionary.
// Contract for zh/ru/ko (typed `typeof en` there). Glossary from
// en/common.ts applies: product & plan names (Guardian Angel Lite / Pro,
// Rootz Lite / Pro) and PRICES are never translated — price stays '$5'/'$15'/'$30'/'$2.50' with
// priceCurrency USD in every locale (AGENTS.md pricing table; discounts are
// never hard-coded in clients).
// 2026-12-19 r.41 catalog swap (live in the api): Guardian Angel Pro is now
// $30/365 days (was $15/30 days) — the LITE=monthly, PRO=yearly frame.
// 2026-12-19 FULL MAKEOVER (r.24/r.30): four cards in one grid, Rootz
// first, Lite→Pro within each pair; the per-product h2 suffixes are GONE
// (the sections collapsed). r.25 language sweep: the words
// "subscription"/"Subscribe" are BANNED — these are "upgrades with term
// limits" and the CTA reads "Upgrade". The Guardian tiers' alt strings are
// the SVG marks' aria-labels (shield + halos — the raster robot badges are
// retired); the badge field stays (ignored for Guardian cards, Colonel Su
// renders it for Rootz).
const pricing = {
  metaTitle: 'Pricing',
  metaDescription:
    'Guardian Angel monitoring (Lite $5/mo, Pro $30/yr) and Rootz tools (Lite $2.50/mo, Pro $15/yr). Term-limited upgrades — no email, no password, no auto-renew.',
  h1Before: 'Two products. ',
  h1Highlight: 'Upgrades with term limits.',
  lede:
    'Guardian Angel watches over your devices with monthly and yearly monitoring terms. Rootz unlocks professional tooling with a monthly Lite term and a yearly Pro term. Both run on the same privacy-first account — no email, no password, just your account number. Add time with an upgrade whenever you like — no auto-renew, no stored card.',
  freeH2Name: 'Free',
  // Rendered after the literal '$0' amount in the component.
  freeH2PriceSuffix: ' forever',
  // Also used verbatim as the Free Offer's schema description.
  freeText:
    'Browser device scan (read-only ADB), bootloader & unlock detection, root-method selection, and the full guides library — no account needed.',
  freeCta: 'Start free',
  guardianTiers: [
    {
      badge: '/img/badge-guardian-lite.webp',
      alt: 'Guardian Angel Lite — shield with one halo',
      name: 'Guardian Angel',
      level: 'Lite',
      price: '$5',
      per: 'month',
      features: [
        'Read installed apps',
        'Read messages',
        '72-hour encrypted cloud backups (5 GB)',
        'Cover up to 2 devices',
        '30-day term — add time anytime',
      ],
      ctaLabel: 'Upgrade',
      tag: null as string | null,
      featured: false,
    },
    {
      badge: '/img/badge-guardian-pro.webp',
      alt: 'Guardian Angel Pro — shield with two halos',
      name: 'Guardian Angel Pro',
      level: 'Pro',
      price: '$30',
      per: 'year',
      features: [
        'Everything in Guardian Angel Lite',
        'Read call logs',
        'View photos & media',
        'View camera & video',
        'Permanent encrypted cloud backups (5 GB)',
        '365-day term — add time anytime',
        'Switch between Lite and Pro anytime',
      ],
      ctaLabel: 'Upgrade',
      tag: 'Recommended' as string | null,
      featured: true,
    },
  ],
  rootzTiers: [
    {
      badge: '/img/brand/colonel-su-staff.webp',
      alt: 'Colonel Su — wise old android robot, staff bearing the SU emblem',
      name: 'Rootz',
      level: 'Lite',
      price: '$2.50',
      per: 'month',
      features: [
        'Metered Log Analysis',
        'Root health check',
        'On-device AI — the Harness (included, never GURU)',
        '30-day term — add time anytime',
      ],
      ctaLabel: 'Upgrade',
      tag: null as string | null,
      featured: false,
    },
    {
      badge: '/img/brand/colonel-su-staff.webp',
      alt: 'Colonel Su — wise old android robot, staff bearing the SU emblem',
      name: 'Rootz',
      level: 'Pro',
      price: '$15',
      per: 'year',
      features: [
        'Log Analysis',
        'On-device AI — the Harness (included, never GURU)',
        'Independent 1-year term',
        'Combines with any Guardian Angel plan — or stands alone',
      ],
      ctaLabel: 'Upgrade',
      tag: null as string | null,
      featured: false,
    },
  ],
  // Appended to every Offer's schema description (mirrors the footnote).
  offerSuffix:
    'One-time upgrade with a term limit — no auto-renew, no stored card.',
  footnote:
    'All upgrades are term-limited: add time whenever you like — no auto-renew, no stored card. Guardian Angel users can switch between Lite and Pro anytime; Rootz Pro runs on a 1-year term and works with or without a Guardian Angel plan. Card checkout for plans runs on the account page through PayPal. GURU is the inference unit only: 1 GURU = $1, spent pay-per-use on the Gurus and never on plan time. Feature packages are being finalized — the lineup above is the current offer.',
}

export default pricing
