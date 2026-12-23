// src/i18n/en/guru.ts — English (default locale) dictionary for the /guru
// inference-credits page (r.69): what GURU is, the OPEN TOP-UP (owner
// ruling 2026-12-21: NO packs — any amount, minimum 1.00 GURU / $1.00),
// and the wired purchase — CRYPTO ONLY (owner ruling 2026-12-19): the
// whitelabel deposit rail (/v1/billing/guru/payment) renders address + QR
// via the shared DepositPanel. The hosted NOWPayments invoice page is
// never surfaced (white-label ruling); NOWPayments is crypto-only — the
// only card rail anywhere is PayPal on /account.
// Contract for zh/ru/ko (typed `typeof en`). Glossary: GURU is never
// translated; prices are never translated; "stablecoin" is banned (the peg
// is a fixed conversion rate, not redeemability — /resident-gurus + /terms carry
// the non-refundable language this page must not contradict).
const guru = {
  metaTitle: 'GURU tokens',
  metaDescription:
    'Top up your GURU energy — an open top-up: add any amount, minimum 1.00 GURU ($1.00), no auto-renewal, credited automatically.',
  h1: 'GURU tokens',
  heroImgAlt: 'The Root My Android robot mascot in a red cape, holding a crackling yellow lightning bolt aloft — GURU energy.',
  lead:
    'GURU is the pay-per-use energy that powers Root My Android AI agents. Every agent turn is quoted before it runs — an estimated charge you approve — and settled from this balance with an itemized receipt.',
  pegNote:
    'The rate is fixed: 1.00 GURU = $1.00. GURU is an open top-up — add any amount, minimum 1.00 GURU ($1.00). No tiers, no discounts, no auto-renewal. Inference is billed once per turn.',
  scopeNote:
    'GURU buys AI agent turns only. It never buys plan time and never converts into plan days.',
  nonRefundableNote:
    'GURU energy top-ups are non-refundable. Quoted charges are estimates — the receipt shows the actual charge.',
  topUpH2: 'Choose your amount',
  amountLabel: 'Top-up amount (USD)',
  amountHint:
    'Any amount, minimum $1.00 — you get 1.00 GURU for every $1.00. USD and GURU are 1:1.',
  amountPlaceholder: '1.00',
  payH2: 'Pay with crypto',
  payNote:
    'GURU is bought with crypto from your own wallet — the deposit address and QR render right here, and nothing is charged until the network confirms. (Owner ruling 2026-12-19: crypto is the only way to buy GURU.)',
  coinLabel: 'Coin',
  coinChips: [
    { ticker: 'btc', label: 'Bitcoin (BTC)' },
    { ticker: 'xmr', label: 'Monero (XMR)' },
    { ticker: 'zec', label: 'Zcash (ZEC)' },
    { ticker: 'bch', label: 'Bitcoin Cash (BCH)' },
    { ticker: 'ltc', label: 'Litecoin (LTC)' },
  ],
  coinHint: 'The ticker of the coin you will send, e.g. ltc.',
  onRampCashApp: 'Cash App',
  onRampRobinhood: 'Robinhood',
  onRampH2: 'New to crypto?',
  onRampBody: 'US apps like these let you buy crypto with a card or bank transfer — then send it to the deposit address shown here.',
  onRampFine: 'We are not affiliated with them; any exchange you trust works.',
  refundKicker: 'Refund Policy',
  refundLink: 'Refund Policy',
  refundNote: 'Cryptocurrency payments are final by design — our narrow exceptions and the 14-day PayPal guarantee live in our ',
  buyBtn: 'Continue',
  buyBtnBusy: 'Working…',
  signInLead: 'Your GURU energy is tied to an account number.',
  signInCta: 'Sign in on the account page first — then come back to top up.',
  signInLink: 'Open your account',
  errNoAccount: 'No account number found on this device. Sign in on the account page first.',
  errAmount: 'Enter a top-up amount of at least $1.00 (e.g. 2.50).',
  errCoin: 'Enter the coin you will send, e.g. ltc.',
  errPayment:
    'Could not create the deposit request. Check the coin ticker and try again in a moment.',
  errNetwork: 'Network error. Is the API reachable?',
  back: 'Back to the AI agents',
}

export default guru
