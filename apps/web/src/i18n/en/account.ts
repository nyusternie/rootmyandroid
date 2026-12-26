// src/i18n/en/account.ts — English (default locale) account-page dictionary.
// Contract for zh/ru/ko (typed `typeof en`). Account numbers
// and product names (Root My Android, Guardian Angel, Rootz, Rootz PRO) are
// never translated (AGENTS.md glossary). Keys with split segments
// (leadPre/Is/Post, devFup*, timeNote*) exist because inline links and the
// <em> stay in the markup — the same split-key pattern as home.ts.
// msg* keys are the /account script's runtime messages (src/scripts/
// account.ts reads them from data-msg-* attributes on non-English locales).
const account = {
  metaTitle: 'Account',
  metaDescription:
    'Your Root My Android account: create an account number and add time. No email, no password.',
  h1: 'Your account',
  leadPre: 'No email. No password. Your 16-digit account number ',
  leadIs: 'is',
  leadPost: ' your account — keep it safe.',
  numH2: 'Account number',
  numPlaceholder: '1234 5678 9012 3456',
  lookupBtn: 'Look up',
  createBtn: 'Generate new account',
  balanceLabel: 'Balance',
  daysUnit: 'days',
  devicesH2: 'Your devices',
  devicesNote:
    'The phones this account is paired with. Both pages ask for the same 16-digit number — the account number is the credential, and nothing is stored here.',
  devicesGuardian: 'Guardian Angel devices',
  devicesRootz: 'Rootz Terminal',
  devLinkGuardian: 'Guardian Angel',
  devFupMid: ' opens an end-to-end encrypted shell on a paired Rootz device. ',
  devLinkTerminal: 'Terminal',
  devFupEnd: ' lists the managed phones and when each was paired; on-device settings stay in the app.',
  timeH2: 'Add Time To Your Plan',
  timeNoteA:
    'Every plan is a term-limited upgrade: add time whenever you like — no auto-renew, no stored card. See ',
  timeLinkPricing: 'Pricing',
  timeNoteB: ' for the current lineup. Checkout below — card payments run through PayPal.',
  planLabel: 'Choose a plan',
  plans: [
    { id: 'rootz_lite', name: 'Rootz LITE', sub: '$2.00 · 30 days' },
    { id: 'rootz_pro', name: 'Rootz PRO', sub: '$15.00 · 365 days' },
    { id: 'monthly', name: 'Guardian Angel LITE', sub: '$5.00 · 30 days' },
    { id: 'guardian_pro', name: 'Guardian Angel PRO', sub: '$30.00 · 365 days' },
  ],
  refundKicker: 'Refund Policy',
  cardNote: 'Pay with PayPal or a credit/debit card — no PayPal account needed for cards.',
  payeeNote: 'Payments received by House of SDOT, LLC',
  refundLink: 'Refund Policy',
  refundNote: 'PayPal purchases carry our 14-day money-back guarantee; crypto payments are final with narrow exceptions — see the ',
  checkoutNote:
    'The exact plan amount and term are set server-side when the order is created — card details never touch our servers.',
  errNoAccountCheckout: 'Enter your account number above first — then pick a plan.',
  errCheckoutStart: 'Could not start checkout. Please try again in a moment.',
  errCapture: 'Payment approved but the capture failed — your account is credited automatically by the payment processor; nothing to retry.',
  errSdkLoad: 'The card checkout could not load. Please try again in a moment.',
  errCheckoutWorking: 'Opening PayPal…',
  errCancelledCheckout: 'Checkout cancelled. No charge was made.',
  payUnavailable: 'Card checkout is unavailable on this account right now.',
  msgCaptured: 'Payment confirmed — plan time added to your account.',
  auditH2: 'Device audit',
  auditNote:
    'Scan any device in real time — and see which apps on an Android device are actually covered by backup, and which are one lost phone away from gone.',
  auditBtn: 'Open Device Audit',
  inviteH2: 'Invite a friend',
  inviteNote:
    'Share your invite link — when a friend links your code, referral rewards credit both of you as their milestones complete (first scan, plan upgrades).',
  inviteCodeLabel: 'Your invite code',
  inviteEarnedLabel: 'Referral rewards earned:',
  inviteEarnedUnit: 'GURU',
  inviteTrackBtn: 'Track rewards',
  inviteCopyBtn: 'Copy invite link',
  msgInviteLinked: 'Invite linked — rewards will credit both accounts as milestones complete.',
  msgInviteBad: 'This invite code is not recognized — it did not link.',
  msgInviteSelf: 'This invite code belongs to this account already.',
  msgInviteTaken: 'This account is already linked to an invite — one invite per account, lifetime.',
  msgInviteFail: 'Could not link the invite. Please try again in a moment.',
  msgInviteCopied: 'Invite link copied.',
  cryptoNote:
    'Pay by crypto — BTC, LTC, XRP, TON and 14 more coins. Pick a plan, then pick a coin; the exact amount is set server-side.',
  coinChips: [
    { ticker: 'btc', label: 'Bitcoin (BTC)' },
    { ticker: 'xmr', label: 'Monero (XMR)' },
    { ticker: 'zec', label: 'Zcash (ZEC)' },
    { ticker: 'bch', label: 'Bitcoin Cash (BCH)' },
    { ticker: 'ltc', label: 'Litecoin (LTC)' },
  ],
  coinPlaceholder: 'search another coin, e.g. usdttrc20',
  coinSearchLabel: 'Search for another coin',
  cryptoBtn: 'Pay with crypto',
  errNoPlan: 'Pick a plan first — tap one of the plan cards above (the ✓ marks your choice), then pay with PayPal or a card.',
  errCryptoPickPlan: 'Pick a plan first — tap one of the plan cards above (the ✓ marks your choice), then choose a coin below.',
  errCryptoCoin: 'Enter a coin ticker, e.g. btc or usdttrc20.',
  errCryptoWorking: 'Creating the payment…',
  errCryptoInvalid: 'Check the plan and the coin ticker — e.g. btc or usdttrc20.',
  errCryptoDown: 'Crypto checkout is unavailable right now. Please try again in a moment.',
  errCryptoFail: 'Could not create the payment — that coin may be temporarily unavailable. Try another coin.',
  msgCryptoCredited: 'Payment received — plan time has been added to your account.',
  msgSaved: 'Save this number — it is the only way to access your account.',
  msgCreateFail: 'Could not create an account. Please try again.',
  msgNetwork: 'Network error. Is the API reachable?',
  msgNotFound: 'Account not found. Check the number and try again.',
  msgInvalidNumber: 'That does not look like a valid 16-digit account number.',
  msgLookupFail: 'Lookup failed.',
  msgPaid: 'Payment received — your balance will update shortly.',
  msgPaidConfirming: 'Confirming your payment…',
  msgCancelled: 'Checkout cancelled. No charge was made.',
}

export default account
