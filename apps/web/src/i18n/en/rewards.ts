// src/i18n/en/rewards.ts — /rewards referral-tracking page, English
// dictionary (the typed contract for every other locale's rewards.ts).
export const rewards = {
  title: 'Referral Rewards',
  description:
    'Track your invite code, your referral rewards, and every friend milestone as it credits your GURU balance.',
  h2: 'Track your referral rewards',
  accountLine: 'Your rewards follow the account you signed in with on the account page.',
  noAccountPre: 'No account yet — create one or look yours up on the account page.',
  noAccountLink: 'Go to the account page',
  codeLabel: 'Your invite code',
  earnedLabel: 'Referral rewards earned:',
  earnedUnit: 'GURU',
  noCode: 'This account has no invite code yet.',
  copyBtn: 'Copy invite link',
  msgClipboard: 'Clipboard unavailable — the link is shown below.',
  msgCopied: 'Invite link copied.',
  msgNotFound: 'Account not found. Check the number and try again.',
  msgLookupFail: 'Lookup failed.',
  msgNetwork: 'Network error. Is the API reachable?',
  historyH2: 'Your referrals',
  historyNote: 'Friends who linked your invite code — and the milestones that credited rewards.',
  historyPending: 'Per-friend tracking is on its way — your total above is live.',
  historyEmpty: 'No referrals yet — share your invite link.',
  mScan: 'First scan',
  mMonthly: 'Monthly plan',
  mGuardianPro: 'Guardian Pro plan',
  mRootzPro: 'Rootz Pro plan',
  mRootzLite: 'Rootz Lite plan',
  mPending: 'credit pending',
  boundLabel: 'linked',
  howH2: 'How it works',
  howItems: [
    'Share your invite link — a friend links your code to their account. One invite per account, lifetime.',
    'As their milestones complete (first scan, plan upgrades), referral rewards credit BOTH accounts.',
    'Rewards land in your GURU balance — the same balance that powers the Resident Gurus.',
  ],
}
export type Rewards = typeof rewards

export default rewards
