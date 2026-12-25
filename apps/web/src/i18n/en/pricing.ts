// src/i18n/en/pricing.ts — English (default locale) pricing-page dictionary.
// Contract for zh/ru/ko (typed `typeof en` there). Glossary from
// en/common.ts applies: product & plan names (Guardian Angel LITE / PRO,
// Rootz LITE / PRO) and PRICES are never translated — price stays
// '$5.00'/'$15.00'/'$30.00'/'$2.00' with priceCurrency USD in every locale
// (AGENTS.md pricing table; discounts are never hard-coded in clients).
// 2026-12-21 owner rulings: Rootz LITE repriced $2.50 → $2.00 (amends the
// r.41 catalog); money format is explicit decimals ($2.00, never $2); tier
// names are ALL CAPS (LITE/PRO); Rootz presents first and foremost as the
// Android AI Harness (open-model, on-device AI — no model family names).
// 2026-12-19 r.41 catalog swap (live in the api): Guardian Angel Pro is now
// $30/365 days (was $15/30 days) — the LITE=monthly, PRO=yearly frame.
// 2026-12-19 FULL MAKEOVER (r.24/r.30): four cards in one grid, Rootz
// first, Lite→Pro within each pair; the per-product h2 suffixes are GONE
// (the sections collapsed). r.25 language sweep: the words
// "subscription"/"Subscribe" are BANNED — these are "upgrades with term
// limits" and the CTA reads "Upgrade". The Guardian tiers' alt strings are
// the SVG marks' aria-labels (shield + halos — the raster robot badges are
// retired); the badge field stays (ignored for Guardian cards, Colonel Soo
// renders it for Rootz).
const pricing = {
  metaTitle: 'Pricing',
  metaDescription:
    'Guardian Angel monitoring (LITE $5.00/mo, PRO $30.00/yr) and Rootz — the Android AI Harness (LITE $2.00/mo, PRO $15.00/yr). Term-limited upgrades — no email, no password, no auto-renew.',
  h1Before: 'Two products. ',
  h1Highlight: 'Upgrades with term limits.',
  ledeLines: [
    'Guardian Angel watches over your devices — monthly and yearly monitoring terms.',
    'Rootz — the Android AI Harness, open-model and on-device — unlocks professional tooling with a monthly LITE term and a yearly PRO term.',
    'Both run on the same privacy-first account: no email, no password, just your account number. Add time whenever you like — no auto-renew, no stored card.',
  ],
  freeH2Name: 'Free',
  // Rendered after the literal '$0' amount in the component.
  freeH2PriceSuffix: ' forever',
  // Also used verbatim as the Free Offer's schema description.
  freeText:
    'Browser device scan (read-only ADB), bootloader & unlock detection, root-method selection, and the full guides library — no account needed.',
  freeCta: 'Start free',
  guardianTiers: [
    {
      badge: 'https://media.rootmyandroid.com/img/brand/guardian-card-lite.webp',
      alt: 'Guardian Angel LITE — green robot with one golden halo',
      name: 'Guardian Angel LITE',
      price: '$5.00',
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
      badge: 'https://media.rootmyandroid.com/img/brand/guardian-card-pro.webp',
      alt: 'Guardian Angel PRO — green robot with two golden halos',
      name: 'Guardian Angel PRO',
      price: '$30.00',
      per: 'year',
      features: [
        'Everything in Guardian Angel LITE',
        'Read call logs',
        'View photos & media',
        'View camera & video',
        'Permanent encrypted cloud backups (5 GB)',
        '365-day term — add time anytime',
        'Switch between LITE and PRO anytime',
      ],
      ctaLabel: 'Upgrade',
      tag: 'Recommended' as string | null,
      featured: true,
    },
  ],
  rootzTiers: [
    {
      badge: 'https://media.rootmyandroid.com/img/brand/colonel-soo-staff.webp',
      alt: 'Colonel Soo — wise old android robot, staff bearing the SU emblem',
      name: 'Rootz LITE',
      price: '$2.00',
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
      badge: 'https://media.rootmyandroid.com/img/brand/colonel-soo-staff.webp',
      alt: 'Colonel Soo — wise old android robot, staff bearing the SU emblem',
      name: 'Rootz PRO',
      price: '$15.00',
      per: 'year',
      features: [
        'Log Analysis',
        'On-device AI — the Harness (included, never GURU)',
        'Independent 1-year term',
        'Combines with any Guardian Angel plan — or stands alone',
      ],
      ctaLabel: 'Upgrade',
      tag: 'Recommended' as string | null,
      featured: true,
    },
  ],
  // Appended to every Offer's schema description (mirrors the footnote).
  offerSuffix:
    'One-time upgrade with a term limit — no auto-renew, no stored card.',
  footnotePoints: [
    'All upgrades are term-limited — add time whenever you like. No auto-renew, no stored card.',
    'Guardian Angel users can switch between LITE and PRO anytime; Rootz PRO runs on a 1-year term and works with or without a Guardian Angel plan.',
    'Pay with PayPal (cards) or crypto — checkout runs on the Rootz, Guardian Angel, and account pages.',
    'GURU is the inference unit only: 1.00 GURU = $1.00, spent pay-per-use on the Gurus and never on plan time.',
    'Feature packages are being finalized — the lineup above is the current offer.',
  ],
  refundKicker: 'Refund Policy',
  refundNote: 'PayPal purchases carry our 14-day money-back guarantee; crypto payments are final with narrow exceptions — see the ',
  refundLink: 'Refund Policy',
}

export default pricing
