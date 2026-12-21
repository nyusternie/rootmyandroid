/**
 * apps/android/i18n/en.ts — the English dictionary, the app's string
 * source of truth (the localization scaffold, owner order 2026-12-21:
 * the robust localization plan, admin handoff
 * docs/HANDOFF-2026-12-21-localization-robust.md — our reply:
 * docs/HANDOFF-2026-12-21-REPLY-localization-plan.md).
 *
 * THE PARITY LAW (mirrors the web dictionaries' `typeof en` gate): every
 * future locale file (es.ts, de.ts, …) is typed `typeof en`, so an
 * incomplete or over-complete dictionary FAILS tsc — a locale ships only
 * when complete; per-key fallback to English is runtime-only and never
 * masks a missing key at build time.
 *
 * COPY LAWS that ride every locale (the QA gates): LITE/PRO ALL CAPS;
 * money with EXPLICIT decimals ($5.00, never $5); prices keep the
 * numbers, formatting may localize; the brand glossary is
 * do-not-translate (GURU · Rootz · Guardian Angel · Sage · The Elder ·
 * tool names); no model family names; the dead words stay dead
 * (discount/subscription/Nitro); no future-tense teases.
 *
 * Wave 1 (this file) covers the funnel surface: shared.tsx (the M3
 * design system + hooks), App.tsx (the shell + account modal), the
 * Account screens and the Scan screen. The ten Device-hub screens ride
 * wave 2; scan.ts's four jest-pinned rules-engine literals
 * ('Unlocked'/'Locked'/'Unknown'/… — asserted by __tests__/scan.test.ts)
 * are the wave-2 decision point, not silently moved here.
 *
 * No `as const` — `typeof en` must widen to `{ key: string }` so locale
 * files can satisfy it with any string.
 *
 * @format
 */

export const en = {
  // ── shared.tsx: the plan catalog (display only — purchases live on the
  //    web at rootmyandroid.com/account; r.14/r.15: the app never ships
  //    billing or tappable payment links) ─────────────────────────────
  plan_guardian_lite_label: 'Guardian Angel LITE',
  plan_guardian_lite_price: '$5.00',
  plan_guardian_lite_period: '30 days',
  plan_guardian_lite_f1: 'Read installed apps',
  plan_guardian_lite_f2: 'Read messages',
  plan_guardian_lite_f3: '72-hour encrypted cloud backups (5 GB)',
  plan_guardian_lite_f4: 'Cover up to 2 devices',
  plan_guardian_pro_label: 'Guardian Angel PRO',
  plan_guardian_pro_price: '$30.00',
  plan_guardian_pro_period: '365 days',
  plan_guardian_pro_f1: 'Everything in LITE',
  plan_guardian_pro_f2: 'Read call logs',
  plan_guardian_pro_f3: 'View photos & media',
  plan_guardian_pro_f4: 'View camera / video',
  plan_guardian_pro_f5: 'Permanent encrypted cloud backups (5 GB)',
  plan_guardian_pro_f6: 'Cover up to 5 devices',
  plan_rootz_pro_label: 'Rootz PRO',
  plan_rootz_pro_price: '$15.00',
  plan_rootz_pro_period: '365 days',
  plan_rootz_pro_f1: 'Terminal Editor',
  plan_rootz_pro_f2: 'Log Analysis',

  // ── shared.tsx: TelemetryConsentSheet (posture A — both boxes
  //    unchecked, consent at first crash) ────────────────────────────
  consent_title: 'The app closed unexpectedly',
  consent_body:
    'Help us fix it? Both are anonymous, off by default, and can be changed anytime in Settings.',
  consent_crash: 'Send anonymous crash reports.',
  consent_usage: 'Send anonymous usage statistics.',
  consent_privacy: 'Privacy policy',
  consent_need: 'Select at least one option — or tap Not now.',
  consent_not_now: 'Not now',
  consent_enable: 'Enable',
  consent_a11y_dismiss: 'Dismiss telemetry consent',
  consent_a11y_privacy: 'Open the privacy policy on the website',
  consent_a11y_not_now: 'Not now',
  consent_a11y_enable: 'Enable selected telemetry',

  // ── shared.tsx: ShareSheet (one-shot, after a completed scan) ────
  share_sheet_title: 'Root My Android',
  share_title: 'Enjoying Root My Android?',
  share_body: 'Give us a share — it helps other Android owners find us.',
  share_no_thanks: 'No thanks',
  share_share: 'Share',
  share_a11y_dismiss: 'Dismiss share prompt',
  share_a11y_no_thanks: 'No thanks',
  share_a11y_share: 'Share Root My Android',

  // ── shared.tsx: ConfirmSheet + Badge + BackRow ────────────────────
  confirm_cancel: 'Cancel',
  confirm_a11y_dismiss: 'Dismiss confirmation',
  confirm_a11y_cancel: 'Cancel confirmation',
  badge_pro: 'PRO',
  back_a11y: 'Back to {label}',

  // ── shared.tsx: useTrackers + useRootzInstaller ───────────────────
  trackers_db_failed: 'Could not load the tracker database. Check your connection and try again.',
  trackers_scan_failed: 'The scan failed.',
  installer_unavailable: 'The Rootz installer is not available in this build.',
  installer_start_failed: 'Could not start the Rootz install.',
  installer_not_installed: 'Rootz is not installed yet.',

  // ── App.tsx: UpdateSheet (consent-first in-app update) ────────────
  update_a11y_dismiss: 'Dismiss update notice',
  update_title: 'Update available',
  update_version: 'Version {version}',
  update_version_mb: ' — {mb} MB',
  update_scanner_pre_warn:
    "Your phone's security scanner may show a warning screen for installs outside app stores — even \"This app may be harmful.\" That screen is expected; if it appears, tap \"Install anyway\" to continue.",
  update_downloading: 'Downloading the update…',
  update_installer_opened: 'Installer opened — confirm the install on the phone.',
  update_skip: 'Skip this version',
  update_a11y_skip: 'Skip this version',
  update_downloading_short: 'Downloading…',
  update_upgrade_now: 'Upgrade Now',
  update_a11y_upgrade: 'Upgrade Now',

  // ── App.tsx: shell (tabs, header, account modal, About) ───────────
  tab_scan: 'Scan',
  tab_device: 'Device',
  tab_files: 'Files',
  account_title: 'Account',
  account_done: 'Done',
  a11y_qr: 'Scan QR to sync with web',
  a11y_account: 'Account',
  about_title: 'About',
  about_check_updates: 'Check for updates',
  about_version_dash: 'Version —',
  about_version: 'Version {version}',
  about_checking: 'Checking…',
  about_up_to_date: 'Up to date ({version})',

  // ── App.tsx: the QR scanner modal ─────────────────────────────────
  qr_pair_title: 'Pair a device',
  qr_scan_title: 'Scan to sync with web',
  qr_close: 'Close',
  qr_scanned: 'Scanned',
  qr_save: 'Save as paired device',
  qr_saved_note: 'The device is stored on this phone. Nothing is uploaded.',
  qr_decode_note:
    'Decoded on-device. Use Account → Pair a new device to save a code as a paired device.',
  qr_hint: 'Point the camera at the QR code shown by the web client.',

  // ── ScanScreen: titles, panels, rows ───────────────────────────────
  scan_title: 'Device scan',
  scan_intro: 'Analyze this device to plan a root or upgrade. Scanning is free.',
  scan_device_panel: 'Device',
  scan_model: 'Model',
  scan_android: 'Android',
  scan_build: 'Build',
  scan_bootloader: 'Bootloader',
  scan_no_bootloader_props: 'no bootloader props exposed',
  scan_root_panel: 'Root status',
  scan_rooted: 'Rooted',
  scan_yes: 'Yes',
  scan_no: 'No',
  scan_integrity: 'Integrity',
  scan_integrity_note:
    'Integrity is derived from bootloader state on-device — not a Play Integrity verdict.',
  scan_details_panel: 'Build details',
  scan_manufacturer: 'Manufacturer',
  scan_codename: 'Codename',
  scan_brand: 'Brand',
  scan_hardware: 'Hardware',
  scan_abi: 'ABI',
  scan_build_tags: 'Build tags',
  scan_security_patch: 'Security patch',
  scan_fingerprint: 'Fingerprint',
  scan_age_unknown: 'age unknown',
  scan_age_days: '{days} days old',
  scan_unknown: 'unknown',

  // ── ScanScreen: the scan action + properties list ─────────────────
  scan_run: 'Run scan',
  scan_scanning: 'Scanning…',
  scan_runs_note: 'Scanning runs on-device. Nothing is sent until you choose to back up.',
  scan_failed: 'Scan failed on this device.',
  scan_props_all: 'Device properties ({total})',
  scan_props_filtered: 'Device properties ({shown} of {total})',
  scan_filter_ph: 'Filter properties…',
  scan_no_props: 'No matching properties.',
  scan_props_note: 'Full getprop dump, read-only from the device. Nothing here leaves the phone.',

  // ── ScanScreen: the backup audit + sync ───────────────────────────
  scan_audit_panel: 'Backup audit',
  scan_audit_intro:
    'Which installed apps are covered by Android backup, and which opted out entirely. Read live from the OS — no root required.',
  scan_run_audit: 'Run backup audit',
  scan_auditing: 'Auditing…',
  scan_audit_failed: 'Backup audit failed on this device.',
  scan_participating: 'Participating in backup',
  scan_not_covered: 'Not covered at all',
  scan_user_apps: 'Third-party apps installed',
  scan_opted_out: 'Opted out of backup: {labels}',
  scan_opted_more: ' +{n} more',
  scan_sync_intro: 'Sync this audit to your account number to see it at rootmyandroid.com/audit.',
  scan_account_ph: '1234 5678 9012 3456',
  scan_sync: 'Sync audit to account',
  scan_syncing: 'Syncing…',
  scan_enter_account: 'Enter the 16-digit account number.',
  scan_synced: 'Synced. The audit is on your account — view it at rootmyandroid.com/audit.',
  scan_sync_404: 'Account not found. Check the number and try again.',
  scan_sync_400: 'That does not look like a valid 16-digit account number.',
  scan_sync_generic: 'Could not sync the audit. Please try again.',
  scan_sync_network: 'Network error. Is the device online?',

  // ── AccountScreens: PlanSheet + the plan rows ──────────────────────
  plan_price_term: '{price} / {period}',
  plan_a11y_details: '{label} details',
  plan_sheet_no_renew: 'No auto-renewal — stack top-ups anytime.',
  plan_sheet_buy: 'To buy: visit https://rootmyandroid.com/account',
  plan_sheet_close: 'Close',
  plan_sheet_a11y_dismiss: 'Dismiss plan details',
  plan_sheet_a11y_close: 'Close plan details',

  // ── AccountScreens: AccountPanels ──────────────────────────────────
  acc_intro: 'A 16-digit account number — no email, no password, no personal data.',
  acc_your_panel: 'Your account',
  acc_number: 'Account number',
  acc_entry_ph_saved: 'Enter a different 16-digit number',
  acc_entry_ph: '1234 5678 9012 3456',
  acc_switch_btn: 'Switch to this account',
  acc_use_btn: 'Use this account',
  acc_note_saved: 'This number is the only credential — it cannot be recovered. It stays on this device.',
  acc_note_none: 'No account connected yet. Paste an existing 16-digit number above, or create one below.',
  acc_created: 'Account created. Write the number down — it cannot be recovered.',
  acc_create_failed: 'Could not create an account. Try again.',
  acc_network: 'Network error. Is the device online?',
  acc_invalid_16: 'That does not look like a valid 16-digit account number.',
  acc_connected: 'Account connected.',
  acc_guru_panel: 'GURU balance',
  acc_guru_balance: 'GURU balance',
  acc_guru_units: '{balance} GURU',
  acc_guru_value: 'Value',
  acc_guru_spent_label: 'Spent on',
  acc_guru_spent: 'AI agent turns — Sage & The Elder (1 GURU = $1)',
  acc_guru_note: 'No auto-renewal, no auto-charge — top up anytime at https://rootmyandroid.com/guru',
  acc_plan_panel: 'Plan time',
  acc_current_plan: 'Current plan',
  acc_time_remaining: 'Time remaining',
  acc_active_plans: 'Active plans',
  acc_none_yet: 'None yet',
  acc_plan_time_note: 'Prepaid time — stack top-ups anytime, never auto-renews.',
  acc_plans_panel: 'Plans',
  acc_pricing_note: 'Compare plans and features: https://rootmyandroid.com/pricing',
  acc_create_new: 'Create new account',
  acc_creating: 'Creating…',
  acc_topup_note:
    'Top up on the web: visit https://rootmyandroid.com/account — plans are term-limited upgrades, add time whenever you like, no auto-renewal, no stored card. Your account number is the only credential. Keep it safe — it cannot be recovered.',

  // ── AccountScreens: Diagnostics (telemetry posture A) ───────────────
  diag_panel: 'Diagnostics',
  diag_crash: 'Crash reports',
  diag_usage: 'Usage statistics',
  diag_on: 'On',
  diag_off: 'Off',
  diag_a11y_crash: 'Toggle anonymous crash reports',
  diag_a11y_usage: 'Toggle anonymous usage statistics',
  diag_note_a:
    'Both are anonymous, off by default, and never include account numbers or device identifiers. See the ',
  diag_privacy_link: 'privacy policy',
  diag_note_b: ' for what is collected and how long it is kept.',

  // ── AccountScreens: account-switch / create-new ConfirmSheets ──────
  acc_switch_title: 'Switch account?',
  acc_switch_msg:
    'This switches this device from {from} to the new number. Your current account is NOT deleted — its plans, GURU balance, and devices stay on our servers, and you can switch back anytime by entering its number here again.',
  acc_switch_confirm: 'Switch account',
  acc_replace_title: 'Replace this account?',
  acc_replace_msg_saved:
    'Creating a new account replaces the number stored on this device. Your current account {tail} — with its plans, GURU balance, and devices — is NOT deleted, but this device can no longer reach it unless you write the number down first.',
  acc_replace_msg_fresh:
    'A fresh 16-digit account number will be created and stored on this device. Write it down — it cannot be recovered.',
  acc_replace_confirm: 'Create new account',

  // ── AccountScreens: BackupsPanels ─────────────────────────────────
  backups_intro:
    "Encrypted on this device with a key only you hold. We can't read or recover them. Open source under the MIT License — anyone can review the encryption at github.com/nyusternie/rootmyandroid.",
  backups_storage_panel: 'Device storage',
  backups_used: 'Used',
  backups_free: 'Free',
  backups_total: 'Total',
  backups_panel: 'Backups ({n})',
  backups_account_storage: 'Account storage',
  backups_used_of: '{used} of {limit}',
  backups_empty:
    "No backups yet. Tap “New backup” to encrypt this device's audit snapshot and store it on your account.",
  backups_this_device: 'This device',
  backups_meta_size: '{size} · encrypted',
  backups_meta_date: ' · {date}',
  backups_meta_expiry: ' · expires in {h}h — keep it forever with Guardian PRO',
  backups_limit: 'Storage limit reached for this account.',
  backups_upload_failed: 'Backup upload failed.',
  backups_failed: 'Backup failed on this device.',
  backups_stored: 'Backup stored — encrypted on this device before upload.',
  backups_need_account: 'Create or enter an account number first (Account → Create new account).',
  backups_new: 'New backup',
  backups_encrypting: 'Encrypting…',

  // ── AccountScreens: InvitePanel (r.38/r.79 referral card) ──────────
  invite_panel: 'Invite a friend',
  invite_code: 'Your invite code',
  invite_earned: 'Rewards earned',
  invite_earned_units: '{earned} GURU',
  invite_note:
    'When a friend links your code, referral rewards credit both of you as their milestones complete (first scan, plan upgrades).',
  invite_share: 'Share invite link',
  invite_share_msg: 'My Root My Android invite code: {code} — {link}',

  // ── AccountScreens: DevicesPanels ──────────────────────────────────
  devices_intro:
    'Devices paired on this phone. A pairing code is scanned with the camera and stored on the device — nothing is uploaded.',
  devices_panel: 'Paired devices ({n})',
  devices_empty:
    'No devices paired yet. Tap “Pair a new device” and scan the code shown by the device or web client.',
  devices_paired_at: 'paired {date}',
  devices_remove: 'Remove',
  devices_pair_new: 'Pair a new device',
  devices_note: 'Pairing stores the scanned code in this app only. Remove a device to forget it.',
};
