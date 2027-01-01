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
  // The mobile Plans screen details mirrored on /pricing (owner
  // order 2027-01-01): the prepaid line, the guarantee wording and
  // the payment note.
  prepaidLine: 'ALL Plans Are Prepaid - ADD time whenever you like, NO auto-renewal, NO stored billing info.',
  guaranteeTitle: '14-Day Money-Back Guarantee',
  guaranteeNote: 'On PayPal Plan Purchases — FULL value returned, NO reason needed.',
  payNote: 'Pay with PayPal or a credit/debit card — NO PayPal account needed for bank/debit cards.',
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
        'Cover up to 2 devices',
        '30-day term — add time anytime',
      ],
      ctaLabel: 'Upgrade to LITE',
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
        'Cover up to 5 devices',
        '365-day term — add time anytime',
        'Switch between LITE and PRO anytime',
      ],
      ctaLabel: 'Upgrade to PRO',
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
        'On-device AI — the AI Harness (included, never GURU)',
        'Relay tunnel + remote terminal — end-to-end encrypted',
        'Secure-sync clients — approve every new client on the phone',
        'Metered Log Analysis — 10 runs per rolling 30 days',
        'Root health check',
        'Encrypted cloud backups — 72-hour ephemeral, 5 GB',
        '30-day term — add time anytime',
      ],
      ctaLabel: 'Upgrade to LITE',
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
        'Everything in Rootz LITE',
        'Unmetered Log Analysis',
        'Terminal Editor',
        'Bring Your Own AI Provider',
        'Encrypted cloud backups — 365-day retention, 5 GB',
        'Independent 1-year term',
        'Combines with any Guardian Angel plan — or stands alone',
      ],
      ctaLabel: 'Upgrade to PRO',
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
    'Pay with PayPal or a credit/debit card — NO PayPal account needed for bank/debit cards.',
    'GURU is the inference unit only: 1.00 GURU = $1.00 USD, spent pay-per-use on the Gurus and never on plan time.',
    'Feature packages are being finalized — the lineup above is the current offer.',
  ],
  refundKicker: 'Refund Policy',
  refundNote: 'PayPal purchases carry our 14-day money-back guarantee; crypto payments are final with narrow exceptions — see the ',
  refundLink: 'Refund Policy',
  // THE PRICING FAQ (admin handoff 2026-12-26, every answer from the ruled
  // record — r.46 free scans, r.105/77/78 backup retention, r.120 dynamic
  // crypto minimums, the GURU no-packs ruling, the live Refund Policy
  // (2026-12-23), r.43 no-discounts). The FAQPage schema builds from
  // THIS array — never drift. THE RETENTION CLOCK (owner ruling
  // 2026-12-26, OPTION A): it runs from the backup's CREATION, always —
  // plan active or not; post-lapse nothing changes, backups age out on
  // their normal schedule.
  faqTitle: 'Pricing questions',
  faq: [
    {
      q: "What's free forever?",
      a: 'Scans — web and device — are free forever. The rooting guides are free too, and human support stays free.',
    },
    {
      q: 'What happens when my plan lapses?',
      a: 'Rooting done with Rootz stays done — only the gated services stop. Backups keep aging out on their normal schedule: Rootz LITE keeps each backup 72 hours, Rootz PRO keeps 365 days — counted from the backup\'s creation, plan active or not.',
    },
    {
      q: "What's the minimum crypto payment?",
      a: '$1.00 is the product minimum — accepted on BTC, LTC, XRP, TON and more. Per-coin minimums are set by the payment processor and re-checked at checkout.',
    },
    {
      q: 'Can I pay with PayPal?',
      a: 'Yes — PayPal is live on the account, Rootz, and Guardian Angel pages, side by side with crypto.',
    },
    {
      q: 'How does GURU billing work?',
      a: 'GURU is the inference unit only: open top-up, any amount, minimum 1.00 GURU = $1.00 USD — no packs. Inference is billed once per turn, and GURU never buys plan time.',
    },
    {
      q: "What's the refund policy?",
      a: 'PayPal purchases carry our 14-day money-back guarantee — full price, no reason required, one per purchase. Crypto payments are final with narrow make-it-right exceptions, and GURU energy is non-refundable. The full policy is on our Refund Policy page.',
    },
    {
      q: 'Do discounts exist?',
      a: 'No. Prices are the prices.',
    },
  ],
}

export default pricing
