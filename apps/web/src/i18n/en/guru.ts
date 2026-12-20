// src/i18n/en/guru.ts — English (default locale) dictionary for the /guru
// inference-credits page (r.69): what GURU is, the three packs, and the
// wired purchase — CRYPTO ONLY (owner ruling 2026-12-19): the whitelabel
// deposit rail (/v1/billing/guru/payment) renders address + QR via the
// shared DepositPanel. The hosted NOWPayments invoice page is never
// surfaced (white-label ruling); NOWPayments is crypto-only — the only
// card rail anywhere is PayPal on /account.
// Contract for zh/ru/ko (typed `typeof en`). Glossary: GURU is never
// translated; prices are never translated; "stablecoin" is banned (the peg
// is a fixed conversion rate, not redeemability — /the-gurus + /terms carry the
// non-refundable language this page must not contradict).
const guru = {
  metaTitle: 'GURU credits',
  metaDescription:
    'Top up your GURU balance — the pay-per-use credit for Root My Android AI agents. Flat packs, no auto-renewal, credited automatically.',
  h1: 'GURU credits',
  lead:
    'GURU is the pay-per-use credit that powers Root My Android AI agents. Every agent turn is quoted before it runs — an estimated charge you approve — and settled from this balance with an itemized receipt.',
  pegNote:
    'The rate is fixed: 1 GURU = $1.00. Packs are flat prices — no tiers, no discounts, no auto-renewal.',
  scopeNote:
    'GURU buys AI agent turns only. It never buys plan time and never converts into plan days.',
  nonRefundableNote:
    'GURU balance top-ups are non-refundable. Quoted charges are estimates — the receipt shows the actual charge.',
  packsH2: 'Choose a pack',
  pack5: '5 GURU',
  pack20: '20 GURU',
  pack30: '30 GURU',
  pack5Sub: '$5.00',
  pack20Sub: '$20.00',
  pack30Sub: '$30.00',
  payH2: 'Pay with crypto',
  payNote:
    'GURU credits are bought with crypto from your own wallet — the deposit address and QR render right here, and nothing is charged until the network confirms. (Owner ruling 2026-12-19: crypto is the only way to buy GURU.)',
  coinLabel: 'Coin',
  coinHint: 'The ticker of the coin you will send, e.g. dash.',
  onRampPre: 'New to crypto? US apps like ',
  onRampCashApp: 'Cash App',
  onRampMid: ' and ',
  onRampRobinhood: 'Robinhood',
  onRampPost:
    ' let you buy crypto with a card or bank transfer — then send it to the deposit address shown here. We are not affiliated with them; any exchange you trust works.',
  buyBtn: 'Continue',
  buyBtnBusy: 'Working…',
  signInLead: 'GURU credits are tied to an account number.',
  signInCta: 'Sign in on the account page first — then come back to top up.',
  signInLink: 'Open your account',
  errNoAccount: 'No account number found on this device. Sign in on the account page first.',
  errPack: 'Choose a pack first.',
  errCoin: 'Enter the coin you will send, e.g. dash.',
  errPayment:
    'Could not create the deposit request. Check the coin ticker and try again in a moment.',
  errNetwork: 'Network error. Is the API reachable?',
  back: 'Back to the AI agents',
}

export default guru
