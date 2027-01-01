// src/i18n/en/common.ts — English (default locale) chrome dictionary:
// header, footer, language switcher, sitewide default meta. This file's
// shape is the contract for all other locales (typed `typeof en` there).
// GLOSSARY — never translate: brand & product names (Root My Android,
// Guardian Angel, Rootz, Gurus), plan names (Free / LITE / PRO),
// third-party names (Magisk, TWRP, GrapheneOS…), technical commands/paths,
// and all prices ($5.00 / $15.00 — AGENTS.md pricing table). Link anchor texts
// and feature descriptions DO get translated.
const common = {
  // Sitewide fallback <meta name="description"> (Base.astro default).
  metaDescription:
    'Root My Android — scan your Android device and get a rooting / upgrade plan. No email, no password. Simple term-limited upgrades.',
  // Header nav.
  navGuides: 'Guides',
  navRoms: 'ROMs',
  navGurus: 'Gurus',
  navPricing: 'Pricing',
  modalDismiss: 'Got it',
  modalWarn: 'Hold on',
  modalOk: 'Confirmed',
  navScan: 'Scan NOW!',
  navAccount: 'My Account',
  // aria-label of the language switcher (header + footer).
  langLabel: 'Language',
  // Footer.
  footerTagline:
    'Scan your Android device and get a rooting / upgrade plan. No email, no password.',
  navExplore: 'Explore',
  footerAbout: 'About',
  themeLight: 'Light',
  themeDark: 'Dark',
  themeSystem: 'System',
  footerProduct: 'Product',
  footerResources: 'Resources',
  footerModels: 'Models',
  footerLegal: 'Legal',
  footerAccount: 'My Account',
  footerScan: 'Scan',
  footerGuides: 'Guides',
  footerCommandGuard: 'CommandGuard',
  footerMasterKey: 'Master Key',
  footerWhy: 'Why Root?',
  footerRoms: 'ROMs',
  footerDevices: 'Devices',
  footerKernels: 'Kernels',
  footerRootz: 'Rootz',
  footerGa: 'Guardian Angel',
  footerGurus: 'Gurus',
  footerPricing: 'Pricing',
  footerHarness: 'Harness',
  footerParents: 'For Parents',
  footerAgents: 'For Agents',
  footerMcp: 'MCP',
  footerTerms: 'Terms',
  footerPrivacy: 'Privacy',
  footerRefunds: 'Refunds',
  // Keep Android Open campaign banner (Base.astro `banner` prop — rendered
  // ONLY on the JS-shipping pages: /, /account, /audit, /pay, /scan; owner
  // ruling 2026-11-08). Dismissal persists via localStorage (inline head
  // script) with a no-JS checkbox fallback. Campaign name + URL are never
  // translated (glossary); the descriptive sentence IS. Claim verified
  // against Google's announcement (android-developers.googleblog.com
  // 2025-08: apps on certified Android devices must be registered by a
  // verified developer — global rollout "2027 and beyond"); the closing
  // hook echoes keepandroidopen.org's own meta description.
  bannerText:
    'Google will require every app on certified Android devices to come from a Google-verified developer — global rollout starts 2027. Your phone is about to stop being yours.',
  bannerDismiss: 'Dismiss banner',
  // The countdown clock (owner order 2026-12-24 — "we should make the
  // keepandroidopen.org banner a COUNTDOWN CLOCK"; admin handoff
  // HANDOFF-2026-12-24-web-kao-countdown-banner.md). bannerCountdown is
  // the JS-swapped template; {n} = whole days remaining to the fixed UTC
  // epoch 2027-01-01T00:00:00Z (their banner.js parses visitor-local
  // midnight; UTC picked for determinism — both defensible per the
  // handoff). We NEVER vendor their banner.js (GPL-3.0-only — a trivial
  // date difference is original code; dates are facts). bannerText above
  // STAYS as the no-JS static fallback (zero regression). bannerPostDeadline
  // is the zero-state: after the epoch the counter NEVER renders a negative
  // number. Copy keeps the campaign's own framing — the countdown counts to
  // the START of the January 2027 rollout window (their FAQ: F-Droid itself
  // is NOT in the initial activation list; do not overclaim).
  bannerCountdown:
    '<strong>{n}</strong> days until the app lockdown — global rollout starts 2027. Your phone is about to stop being yours.',
  bannerPostDeadline: 'The app lockdown rollout has begun — keep Android open.',
  // The plans-vs-GURU plain-English box (owner ruling 2026-12-26,
  // verbatim): plans lead, GURU is the secondary purchase — the
  // two-currency system legible in one read.
  plansBox: 'Plans buy tool time. GURU buys AI thinking. Both prepaid, neither renews.',

  // The "Shipped in the open" trust strip (owner ruling 2026-12-26, the
  // marketing review): the four VERIFIABLE trust facts at every money
  // moment — facts only; testimonials are never quoted without a source.
  trustStripTitle: 'Shipped in the open',
  trustOpen: 'Open source',
  trustOpenSub: 'The full app and this site — code public on GitHub',
  trustFdroid: 'F-Droid listed',
  trustFdroidSub: 'Verified, reproducible builds in the F-Droid repo',
  trustNoTrack: 'No third-party trackers',
  trustNoTrackSub: 'First-party only, consent-first — nothing phones home by default',
  trustRefund: '14-day money-back',
  trustRefundSub: 'On PayPal Plan Purchases — FULL value returned, NO reason needed',

}

export default common
