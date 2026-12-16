// src/i18n/en/account.ts — English (default locale) account-page dictionary.
// Contract for zh/ru/ko (typed `typeof en`). Account numbers, voucher codes,
// and product names (Root My Android, Guardian Angel, Rootz, Rootz Pro) are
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
  devFupMid: ' lists the managed phones and when each was paired; on-device settings stay in the app. ',
  devLinkTerminal: 'Terminal',
  devFupEnd: ' opens an end-to-end encrypted shell on a paired Rootz device.',
  timeH2: 'Add time',
  timeNoteA:
    'Guardian Angel and Rootz Pro are top-up subscriptions: add time whenever you like — no auto-renew, no stored card. See ',
  timeLinkPricing: 'Pricing',
  timeNoteB: ' for the current lineup. Checkout on this page returns soon.',
  redeemH2: 'Redeem a code',
  redeemNote:
    'Have a voucher code? Enter it here to credit its plan time to the account number above.',
  redeemPlaceholder: 'XXXX-XXXX-XXXX-XXXX',
  redeemBtn: 'Redeem',
  auditH2: 'Device audit',
  auditNote:
    'Scan any device in real time — and see which apps on an Android device are actually covered by backup, and which are one lost phone away from gone.',
  auditBtn: 'Open Device Audit',
  msgSaved: 'Save this number — it is the only way to access your account.',
  msgCreateFail: 'Could not create an account. Please try again.',
  msgNetwork: 'Network error. Is the API reachable?',
  msgNotFound: 'Account not found. Check the number and try again.',
  msgInvalidNumber: 'That does not look like a valid 16-digit account number.',
  msgLookupFail: 'Lookup failed.',
  msgRedeemed: 'Code redeemed — plan time added to your account.',
  msgAlreadyRedeemed: 'That code has already been redeemed.',
  msgCodeInvalid: 'That code is not valid. Check it and try again.',
  msgInvalidCode: 'That does not look like a valid code.',
  msgRedeemFail: 'Redemption failed.',
  msgPaid: 'Payment received — your balance will update shortly.',
  msgCancelled: 'Checkout cancelled. No charge was made.',
}

export default account
