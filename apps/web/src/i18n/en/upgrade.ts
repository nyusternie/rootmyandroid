// src/i18n/en/upgrade.ts — the SHARED rails copy (owner order 2026-12-22
// #5: "/rootz and /guardian must ALSO have the SAME upgrade rails —
// PayPal AND crypto — as the account page; a new shared component may
// make sense"). The rails themselves (plan cards, PayPal mount, coin
// chips, DepositPanel) reuse the ACCOUNT dictionary's strings verbatim
// (d.account.*) and the pay dictionary's DepositPanel copy — same rails,
// same copy, zero drift. This section carries ONLY the three strings
// that are new to the product pages: the panel heading, the account
// label, and the honest no-account line (the account-entry ruling
// 2026-12-22: /account is the ONLY account-number input sitewide —
// these pages DISPLAY the stored value; no store, the honest sign-in
// line instead).
const upgrade = {
  h2: 'Upgrade in seconds',
  accountLabel: 'Account',
  noAccountPre: 'You need an account to pay — create one in seconds on ',
  noAccountLink: 'the account page',
  noAccountPost: '. No email, no password.',
  errNoAccount: 'You need an account first — create or sign in on the account page, then pick a plan.',
}

export default upgrade
