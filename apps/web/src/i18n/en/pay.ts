// src/i18n/en/pay.ts — English (default locale) payment-page dictionary,
// covering the /pay shell (also served at /account/payment/<id> via the
// Pages rewrite) and the DepositPanel markup it renders. Contract for
// zh/ru/ko (typed `typeof en`). HTML entities (&hellip;, &#8599;) stay in
// the markup — dict values carry words only. st*/step*/msg* keys are the
// deposit script's runtime strings (src/scripts/deposit.ts reads them from
// data-* attributes on non-English locales); err* keys are payment.ts's.
const pay = {
  metaTitle: 'Payment',
  metaDescription:
    'Complete your Root My Android payment: deposit address, QR code, and live confirmation status.',
  h1: 'Payment',
  lead: 'Send the exact amount to the address below. Your payment is credited automatically once the network confirms.',
  loading: 'Loading payment',
  back: 'Back to your account',
  panelH2: 'Complete your payment',
  refundKicker: 'Refund Policy',
  refundLink: 'Refund Policy',
  refundNote: 'Cryptocurrency payments are final by design — our narrow exceptions and the 14-day PayPal guarantee live in our ',
  copyBtn: 'Copy',
  copied: 'Copied',
  qrAlt: 'Payment QR code',
  statusWaiting: 'Waiting for payment',
  checkNow: 'Check now',
  explorer: 'View address on block explorer',
  close: 'Close',
  stWaiting:
    'Waiting for your transaction to reach the network — once broadcast, detection usually takes a couple of minutes.',
  stConfirming: 'Payment detected on the network — waiting for confirmations…',
  stPartiallyPaid: 'Partial payment received — send the remaining amount to the same address.',
  stSending: 'Confirmed — crediting your account…',
  step1: 'Step 1 of 3 — waiting to detect your transaction',
  step2: 'Step 2 of 3 — transaction detected, confirming',
  step3: 'Step 3 of 3 — complete',
  msgConfirmed: 'Payment confirmed — credited to your account.',
  msgCredited: 'Payment received — your balance has been credited.',
  errNoId: 'No payment id in this link. Start a new checkout from your account page.',
  errInvalidId: 'That does not look like a valid payment id.',
  errExpired: 'Could not load that payment. It may have expired.',
  errNetwork: 'Network error. Is the API reachable?',
}

export default pay
