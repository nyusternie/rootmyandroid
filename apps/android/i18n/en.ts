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
  plan_rootz_lite_label: 'Rootz LITE',
  plan_rootz_lite_price: '$2.00',
  plan_rootz_lite_period: '30 days',
  plan_rootz_lite_f1: 'Metered Log Analysis',
  plan_rootz_lite_f2: 'Root health check',
  plan_rootz_pro_label: 'Rootz PRO',
  plan_rootz_pro_price: '$15.00',
  plan_rootz_pro_period: '365 days',
  plan_rootz_pro_f1: 'Terminal Editor',
  plan_rootz_pro_f2: 'Log Analysis',

  // ── shared.tsx: TelemetryConsentSheet (posture A — both boxes
  //    unchecked, consent at first crash) ────────────────────────────
  consent_title: 'The App Closed Unexpectedly',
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
  chip_guru_setup: 'Set up',

  // ── shared.tsx: ConfirmSheet + Badge + BackRow ────────────────────
  confirm_cancel: 'Cancel',
  learn_more: 'Learn more',
  acc_topup_title: 'Top-Ups',
  backups_sheet_title: 'Encrypted Backups',
  a11y_learn_more: 'More about {label}',
  acc_topup_short: 'Top up on the web: https://rootmyandroid.com/account',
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
  update_title: 'Update Available',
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
  about_opensource: 'Open Source (MIT)',
  about_website: 'Website',
  about_why: 'Why Root?',
  about_community: 'Community',
  about_check_updates: 'Check for updates',
  about_version_dash: 'Version —',
  about_version: 'Version {version}',
  about_checking: 'Checking…',
  about_up_to_date: 'Up to date ({version})',

  // ── App.tsx: the QR scanner modal ─────────────────────────────────
  qr_pair_title: 'Pair a Device',
  qr_scan_title: 'Scan to Sync with Web',
  qr_close: 'Close',
  qr_scanned: 'Scanned',
  qr_save: 'Save as paired device',
  qr_saved_note: 'The device is stored on this phone. Nothing is uploaded.',
  qr_decode_note:
    'Decoded on-device. Use Account → Pair a new device to save a code as a paired device.',
  qr_hint: 'Point the camera at the QR code shown by the web client.',

  // ── ScanScreen: titles, panels, rows ───────────────────────────────
  scan_title: 'Device Scan',
  scan_intro: 'Analyze this device to plan a root or upgrade.\nScanning is FREE!',
  scan_device_panel: 'Device',
  scan_model: 'Model',
  scan_android: 'Android',
  scan_build: 'Build',
  scan_bootloader: 'Bootloader',
  scan_no_bootloader_props: 'no bootloader props exposed',
  scan_root_panel: 'Root Status',
  scan_rooted: 'Rooted',
  scan_yes: 'Yes',
  scan_no: 'No',
  scan_integrity: 'Integrity',
  scan_integrity_note:
    'Integrity is derived from bootloader state on-device — not a Play Integrity verdict.',
  scan_details_panel: 'Build Details',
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
  scan_runs_note: 'Scanning runs on-device.\nNothing is sent until you choose to back up.',
  scan_failed: 'Scan failed on this device.',
  scan_props_all: 'Device properties ({total})',
  scan_props_filtered: 'Device properties ({shown} of {total})',
  scan_filter_ph: 'Filter properties…',
  scan_no_props: 'No matching properties.',
  scan_props_note: 'Full getprop dump, read-only from the device. Nothing here leaves the phone.',

  // ── ScanScreen: the backup audit + sync ───────────────────────────
  scan_audit_panel: 'Backup Audit',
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
  acc_your_panel: 'Your Account',
  acc_number: 'Account number',
  acc_entry_ph_saved: 'Enter a different 16-digit number',
  acc_entry_ph: '1234 5678 9012 3456',
  acc_switch_btn: 'Switch to This Account',
  acc_use_btn: 'Use This Account',
  acc_switch_open: 'Switch Account',
  acc_note_saved: 'This number is the only credential — it cannot be recovered. It stays on this device.',
  acc_note_none: 'No account connected yet. Paste an existing 16-digit number above, or create one below.',
  acc_created: 'Account created. Write the number down — it cannot be recovered.',
  acc_create_failed: 'Could not create an account. Try again.',
  acc_network: 'Network error. Is the device online?',
  acc_invalid_16: 'That does not look like a valid 16-digit account number.',
  acc_connected: 'Account connected.',
  acc_guru_panel: 'GURU Energy',
  acc_guru_balance: 'My GURU',
  acc_guru_units: '{balance} GURU',
  acc_guru_value: 'USD Value',
  acc_guru_spent_label: 'Spent on',
  acc_guru_spent: 'Resident Guru turns — Sage & The Elder\n1.00 GURU = $1.00 USD',
  acc_guru_note: 'No auto-renewal, no auto-charge — top up anytime at https://rootmyandroid.com/guru',
  acc_plan_panel: 'Plan Time',
  acc_current_plan: 'Current plan',
  acc_time_remaining: 'Time remaining',
  acc_active_plans: 'Active plans',
  acc_none_yet: 'None yet',
  acc_plan_time_note: 'Prepaid time — stack top-ups anytime, never auto-renews.',
  acc_plans_panel: 'Plans',
  acc_pricing_note: 'Compare plans and features:\nhttps://rootmyandroid.com/pricing',
  acc_create_new: 'Create New Account',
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
  acc_switch_title: 'Switch Account?',
  acc_switch_msg:
    'This switches this device from {from} to the new number. Your current account is NOT deleted — its plans, GURU balance, and devices stay on our servers, and you can switch back anytime by entering its number here again.',
  acc_switch_confirm: 'Switch Account',
  acc_replace_title: 'Replace This Account?',
  acc_replace_msg_saved:
    'Creating a new account replaces the number stored on this device. Your current account {tail} — with its plans, GURU balance, and devices — is NOT deleted, but this device can no longer reach it unless you write the number down first.',
  acc_replace_msg_fresh:
    'A fresh 16-digit account number will be created and stored on this device. Write it down — it cannot be recovered.',
  acc_replace_confirm: 'Create New Account',

  // ── AccountScreens: BackupsPanels ─────────────────────────────────
  backups_intro:
    "Encrypted on this device with a key only you hold. We can't read or recover them. Open source under the MIT License — anyone can review the encryption at github.com/nyusternie/rootmyandroid.",
  backups_storage_panel: 'Device Storage',
  backups_used: 'Used',
  backups_free: 'Free',
  backups_total: 'Total',
  backups_panel: 'Backups ({n})',
  backups_account_storage: 'Account Storage',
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
  backups_new: 'New Backup',
  backups_encrypting: 'Encrypting…',

  // ── AccountScreens: InvitePanel (r.38/r.79 referral card) ──────────
  invite_panel: 'Invite a Friend',
  invite_code: 'Your invite code',
  invite_earned: 'Rewards earned',
  invite_earned_units: '{earned} GURU',
  invite_note:
    'When a friend links your code, referral rewards credit both of you as their milestones complete (first scan, plan upgrades).',
  invite_share: 'Share Invite Link',
  invite_share_msg: 'My Root My Android invite code: {code} — {link}',

  // ── AccountScreens: DevicesPanels ──────────────────────────────────
  devices_intro:
    'Devices paired on this phone. A pairing code is scanned with the camera and stored on the device — nothing is uploaded.',
  devices_panel: 'Paired Devices ({n})',
  devices_empty:
    'No devices paired yet. Tap “Pair a new device” and scan the code shown by the device or web client.',
  devices_paired_at: 'paired {date}',
  devices_remove: 'Remove',
  devices_pair_new: 'Pair a New Device',
  devices_note: 'Pairing stores the scanned code in this app only.\nRemove a device to forget it.',

  // ---------------------------------------------------------------------
  // WAVE 2 — the ten Device-hub screens (owner order 2026-12-21,
  // "GO! FOR EVERYTHING ELSE"). Every value byte-exact vs the pre-change
  // screens (multi-line JSX text collapses to single spaces — the parity
  // script normalizes and proves it). Pure-module pinned literals (scan.ts
  // status tokens, privacy.ts toggle labels/stateLabels, apps.ts
  // compStateLabel/shareSheetMessage/maskAccountTail) stay English in v1 by
  // the documented boundary — a locale that wants them moves them with
  // test updates, deliberately.
  // ---------------------------------------------------------------------

  // Shared generic (wave-2 screens)
  common_working: 'Working…',
  common_done: 'Done',
  common_unknown: 'unknown',

  // Device hub (DeviceHubScreen)
  hub_title: 'Device',
  hub_intro:
    "Everything about this phone's apps, storage and control — read-only facts, root-powered tools where they exist.",
  hub_badge_apps: '{n} apps',
  hub_badge_root: 'root via rootzd',
  hub_badge_no_rootzd: 'no rootzd',
  hub_badge_vpn: 'VPN firewall on',
  hub_badge_free: '{size} free',
  hub_badge_battery: 'battery {n}%',
  hub_lanes_title: 'Relay Lanes',
  hub_lanes_app_account: 'Your app account',
  hub_lanes_not_set: 'not set',
  hub_lanes_rootzd: 'rootzd identity',
  hub_lanes_married_to: 'married to {acct}',
  hub_lanes_not_paired: 'not paired to any account',
  hub_lanes_device: 'rootzd device',
  hub_lanes_mismatch:
    'rootzd is married to a different account than your app account — its relay lane stays down until you switch it.',
  hub_switch_invalid: 'the account number must be exactly 16 digits',
  hub_switch_failed: 'switch failed',
  hub_switch_placeholder: 'New 16-digit account number',
  hub_switch_button: 'Switch rootzd account',
  hub_panel_apps: 'Apps',
  hub_panel_storage: 'Storage',
  hub_panel_device: 'Device',
  hub_apps_name: 'App Manager',
  hub_apps_desc_ready:
    'Every installed package — {user} user, {system} system — with sizes, permissions, network control and package control.',
  hub_apps_desc:
    'Every installed package, read-only, with sizes, permissions, network control and package control.',
  hub_comps_name: 'Components',
  hub_comps_desc:
    'Activities, services, receivers and providers per app, with their enabled state — enable/disable on the root tier.',
  hub_fw_name: 'Firewall & Package Control',
  hub_fw_desc:
    'See what is blocked from the network right now, on the root tier or the local VPN tier.',
  hub_trackers_name: 'Tracker Scan',
  hub_trackers_desc:
    'Find the analytics and advertising SDKs embedded in your installed apps (Exodus Privacy database).',
  hub_cleanup_name: 'Disk Cleanup',
  hub_cleanup_desc: 'Reclaimable cache per app — cleared cache-side only, never app data.',
  hub_corpses_name: 'CorpseFinder',
  hub_corpses_desc: 'Leftover data from uninstalled apps, sized. Read-only.',
  hub_privacy_name: 'Privacy Lockdown',
  hub_privacy_desc:
    'Radios and sensors off at lock, back on at unlock — plus manual camera/mic privacy switches.',
  hub_rootrom_name: 'Root & ROM',
  hub_rootrom_desc: 'Root and ROM facts, guides, device health and the Rootz installer.',
  hub_scan_name: 'Integrity Auditor',
  hub_scan_desc: 'Bootloader state, root presence, and the derived integrity grade.',
  hub_switch_sheet_title: 'Switch rootzd to a different account?',
  hub_switch_sheet_married:
    'The daemon re-marries from {from} to {to}: it pairs first (nothing changes unless the new account accepts it), archives the old identity, and restarts its relay lane. The change is audit-logged.',
  hub_switch_sheet_fresh:
    'The daemon creates a FRESH device identity for the number above: it pairs first (nothing changes unless the new account accepts it), archives the old identity, and restarts its relay lane. The change is audit-logged.',
  hub_switch_to_fallback: 'the number above',
  hub_switch_sheet_confirm: 'Switch',

  // Root & ROM (RootRomScreen)
  rootrom_title: 'Root & ROM',
  rootrom_intro: 'Advanced features. PRO tools require time credit on your account.',
  rootrom_scan_name: 'Integrity Auditor',
  rootrom_scan_desc: 'Audit bootloader state, root presence, and the derived integrity grade.',
  rootrom_rooting_name: 'Rooting Guide',
  rootrom_rooting_desc: 'What rooting does, and what it costs you.',
  rootrom_boot_name: 'Bootloader Guide',
  rootrom_boot_desc: "How to read your device's bootloader status.",
  rootrom_logcat_name: 'Logcat Guide',
  rootrom_logcat_desc: 'What logcat is and when to read it.',
  rootrom_health_panel: 'Device Health',
  rootrom_health_name: 'Health Monitor',
  rootrom_health_ready: 'Battery {pct}% · {temp}°C · {state}',
  rootrom_health_no_temp: 'Battery {pct}% · {state}',
  rootrom_health_reading: 'Reading battery state…',
  rootrom_storage_name: 'Storage Manager',
  rootrom_storage_ready: '{used} used of {total} on this device.',
  rootrom_storage_reading: 'Reading device storage…',
  rootrom_rootz_panel: 'Rootz',
  rootrom_rootz_installed_name: 'Rootz Installed',
  rootrom_rootz_install_name: 'Install Rootz',
  rootrom_rootz_installed_desc: 'Version {version} is installed on this phone.',
  rootrom_rootz_unknown: 'unknown',
  rootrom_rootz_install_desc: 'Download and install the Rootz relay app (separate signed APK).',
  rootrom_rootz_downloading: 'Downloading the Rootz APK…',
  rootrom_rootz_allow:
    'Allow “Install unknown apps” for Root My Android when prompted, then tap again.',
  rootrom_rootz_open_name: 'Open Rootz',
  rootrom_rootz_open_desc: 'Open the relay daemon app on this phone.',

  // CorpseFinder (CorpseFinderScreen)
  corpses_title: 'CorpseFinder',
  corpses_intro: 'Directories left behind by apps you have uninstalled — sized, read-only.',
  corpses_retry: 'Retry the leftover scan with root (rootzd)',
  corpses_panel: 'CorpseFinder',
  corpses_row: 'Leftovers, uninstalled apps',
  corpses_scope_data: 'app data',
  corpses_scope_de: 'device-encrypted data',
  corpses_scope_app: 'APK staging',
  corpses_scope_extdata: 'external data',
  corpses_scope_obb: 'OBB expansions',
  corpses_none: 'No leftovers — this phone is clean.',
  corpses_note:
    "Directories left behind by apps that are no longer installed (app data, device-encrypted data, APK staging, external). This is a read-only report for now — nothing is ever deleted from here.",
  corpses_need_root:
    "Finding leftover data of uninstalled apps needs root with the rootzd module installed. Without root an app cannot see other apps' private storage or the app-staging directories.",

  // Disk cleanup (CleanupScreen + the App Manager sheet reuse)
  cleanup_title: 'Disk Cleanup',
  cleanup_intro:
    'Reclaimable cache on this phone — per-app clears with the rootzd operation (root), cache-side only.',
  cleanup_retry: 'Retry loading cache state with root (rootzd)',
  cleanup_panel: 'Disk Cleanup',
  cleanup_row_all: 'Cache, all apps',
  cleanup_clearing: 'Clearing…',
  cleanup_note:
    "Only the contents of an app's cache and code-cache directories are ever deleted — app data, settings, accounts and files are never touched (never `pm clear`). The app rebuilds its cache as it runs. Tap any row to clear that app's cache.",
  cleanup_need_root:
    "Per-app cache clearing needs root with the rootzd module installed. Without root an app cannot clear another app's cache; Android's own path is App Info → Storage → Clear cache.",
  cleanup_confirm_title: "Clear {label}'s cache?",
  cleanup_confirm_msg:
    "Frees {size} by deleting only the contents of the app's cache and code-cache directories. App data, settings, accounts and files are never touched — the cache/data line is enforced by the rootzd operation itself, and the app rebuilds its cache as it runs.",
  cleanup_confirm_label: 'Clear Cache',
  cleanup_freed: 'Freed {size} from {label}.',
  cleanup_failed: 'Cache clear for {label} failed — is root granted?',
  cleanup_a11y: 'Clear cache for {label}',

  // Tracker scan (TrackersScreen)
  trackers_title: 'Tracker Scan',
  trackers_intro:
    'Find the analytics and advertising SDKs embedded in your installed apps, matched against the public Exodus Privacy database. Scanning runs on-device — nothing is uploaded.',
  trackers_db_panel: 'Tracker Database',
  trackers_db_signatures: 'Signatures',
  trackers_db_source: 'Source',
  trackers_db_source_default: 'Exodus Privacy',
  trackers_db_license: 'License',
  trackers_db_version: 'Version',
  trackers_db_status: 'Status',
  trackers_status_loading: 'Loading…',
  trackers_status_failed: 'Could not load — check your connection',
  trackers_status_not_loaded: 'Not loaded',
  trackers_retry: 'Retry',
  trackers_scan_panel: 'Scan',
  trackers_scan_btn: 'Scan user apps',
  trackers_scanning: 'Scanning…',
  trackers_scan_note: 'Scans the code of every installed user app (not system apps).',
  trackers_scan_note_busy: "Reading every installed user app’s code — this can take a minute.",
  trackers_scanned: 'Apps scanned',
  trackers_with: 'With trackers',
  trackers_clean: 'Clean',
  trackers_unreadable: 'Could not read',
  trackers_none_found: 'No known tracker signatures found in any scanned app.',
  trackers_found_one: 'Trackers found (1 app)',
  trackers_found_panel: 'Trackers found ({n} apps)',
  trackers_this_app: ' (this app)',
  trackers_count_one: '{n} tracker',
  trackers_count: '{n} trackers',
  trackers_footer: 'Tracker database: Exodus Privacy (AGPL-3.0) · exodus-privacy.eu.org',

  // Firewall (FirewallScreen + App Manager sheet reuse)
  firewall_title: 'Firewall',
  firewall_intro:
    'Network control per app — root (rootzd) or the non-root local VPN tier, whichever this phone has.',
  firewall_status_panel: 'Status',
  firewall_tier: 'Tier',
  firewall_tier_root: 'root — rootzd (survives reboots)',
  firewall_tier_vpn: 'local VPN (no root)',
  firewall_tier_vpn_off: 'local VPN (not enforcing)',
  firewall_active_network: 'Active network',
  firewall_net_wifi: 'Wi-Fi',
  firewall_net_cell: 'Cellular',
  firewall_net_other: 'Other / none',
  firewall_blocked_now: 'Blocked right now',
  firewall_blocked_one: '1 app',
  firewall_blocked_count: '{n} apps',
  firewall_root_note:
    'A uid-scoped REJECT on both IPv4 and IPv6, written by the purpose-built rootzd operation — never a raw iptables line. Blocks apply per Linux user ID: apps that share a UID share one verdict (de1984 review lesson).',
  firewall_vpn_note:
    "No root with rootzd — the non-root tier runs a local VPN on this phone (blocked apps' traffic is routed into this app's tunnel and dropped there). Android shows a VPN key while blocking is on.",
  firewall_vpn_active_one: 'VPN lane active: {blocked} blocked, {packets} packet dropped.',
  firewall_vpn_active: 'VPN lane active: {blocked} blocked, {packets} packets dropped.',
  firewall_vpn_armed:
    "The blocked list is armed but the VPN is not enforcing — grant the VPN permission in the system dialog, then block an app again from its App Manager sheet.",
  firewall_scoped_note:
    'Scoped rules follow the phone across networks — the VPN idles armed while the active network has no scoped rule to apply.',
  firewall_lockdown_note:
    'If Android\'s VPN settings show "Block connections without VPN" (lockdown) for this app, turn it OFF: this VPN routes only blocked apps through the tunnel, and lockdown would cut every allowed app instead.',
  firewall_retry: 'Retry loading firewall state with root (rootzd)',
  firewall_blocked_panel: 'Blocked Apps ({n})',
  firewall_blocked_empty:
    "Nothing is blocked. Open an app's sheet in App Manager and use the Network panel to block it.",
  firewall_scope_any: 'all networks',
  firewall_scope_wifi: 'Wi-Fi only',
  firewall_scope_cell: 'cellular only',
  firewall_unblock: 'Unblock',
  firewall_a11y_remove: 'Remove network block for {label}',

  // Components (ComponentsScreen)
  comp_title: 'Components',
  comp_intro:
    'Every activity, service, receiver and provider of any installed app, with its enabled state. Browsing is free; toggling needs the root tier.',
  comp_search: 'Search apps…',
  comp_refresh: 'Refresh',
  comp_refresh_a11y: 'Refresh the app list',
  comp_reading_apps: 'Reading installed apps…',
  comp_no_match: 'No apps match.',
  comp_apps_a11y: 'Components of {label}',
  comp_back_hub: 'Device Hub',
  comp_back_all: 'All apps',
  comp_kind_activities: 'Activities',
  comp_kind_services: 'Services',
  comp_kind_receivers: 'Receivers',
  comp_kind_providers: 'Providers',
  comp_need_root:
    'Toggling components needs root with the rootzd module installed — browsing works without it.',
  comp_reason_enable:
    'pm enable through the rootzd operation — the recovery path, never refused. The component returns to running.',
  comp_reason_disable:
    'pm disable through the rootzd operation — the component stops running until it is re-enabled.',
  comp_failed: 'rootzd failed: {error}',
  comp_reading: 'Reading components…',
  comp_unreadable: 'Components could not be read for this app.',
  comp_kind_a11y: 'Component {name}, {state}',
  comp_sheet_disable: 'Disable this component?',
  comp_sheet_enable: 'Re-enable this component?',
  comp_sheet_disable_btn: 'Disable',
  comp_sheet_enable_btn: 'Re-enable',

  // Privacy Lockdown (PrivacyLockdownScreen)
  privacy_title: 'Privacy Lockdown',
  privacy_intro:
    'Turn radios and sensors off when the screen locks, back on when you unlock — and flip any of them yourself, any time.',
  privacy_panel_now: 'Right Now',
  privacy_reading: 'Reading states…',
  privacy_saver_charging_note:
    'Battery saver engages only on battery — while charging the switch cannot engage (measured on this Android build).',
  privacy_panel_manual: 'Manual Toggles',
  privacy_manual_note:
    'Local writes need rootzd (root tier). Without root, the same toggles ride the relay lane — each one approved by you on this phone.',
  privacy_manual_standing: 'Manual standing toggle — never part of lock automation.',
  privacy_toggle_a11y: 'Toggle {label}',
  privacy_panel_automation: 'Lock Automation',
  privacy_automation_note:
    'When the screen locks, every selected toggle turns off (battery saver turns on); unlocking turns them back on (saver off). Camera and microphone privacy are excluded — they cannot change while the screen is locked on this Android build (measured).',
  privacy_automation_a11y: 'Automation {label}',
  privacy_at_lock: '✓ at lock',
  privacy_off: 'off',
  privacy_on: 'on',
  privacy_override_confirmed: 'Direct override confirmed.',
  privacy_save_a11y: 'Save automation profile',
  privacy_save: 'Save automation profile',
  privacy_saved: 'Automation profile saved',
  privacy_saved_override: 'Automation profile saved with the relay-cut override',
  privacy_save_failed: 'Could not save: {error}',
  privacy_notice: '{label} {state}',
  privacy_write_failed: 'Could not write {label}: {error}',
  privacy_last_run: 'Last run: {mode} — {applied}{failed}',
  privacy_mode_locked: 'locked',
  privacy_mode_unlocked: 'unlocked',
  privacy_nothing: 'nothing to apply',
  privacy_failed_suffix: ' (failed: {list})',
  privacy_confirm_title: '{label} {state}',
  privacy_confirm_msg: '{desc} Continue?',
  privacy_confirm_label: 'Turn {state}',
  privacy_cut_title: 'Relay-cut override',
  privacy_cut_msg: '{warning} Save this profile anyway?',
  privacy_cut_confirm: 'Override and save',

  // Files (FilesScreen)
  files_title: 'Files',
  files_intro:
    'Browse this phone — root tier with full file facts, or the storage tree you grant. Read-only: nothing is ever edited or deleted.',
  files_lane_root_a11y: 'Browse with root',
  files_lane_saf_a11y: 'Browse your storage',
  files_lane_root_label: 'System (root)',
  files_lane_root_off: 'System — needs rootzd',
  files_lane_saf_label: 'Your storage (no root)',
  files_root_needed:
    "The root tier needs root with the rootzd module installed. Without root an app cannot read system paths or other apps' private storage — use the storage lane instead.",
  files_saf_pick_intro:
    'Pick the storage to browse — Android opens its own picker and remembers your choice. Only that tree is ever visible; revoke it anytime in system settings.',
  files_saf_choose: 'Choose folder',
  files_saf_picking: 'Opening picker…',
  files_saf_choose_a11y: 'Choose folder in system picker',
  files_saf_browsing:
    'Browsing the tree you granted in the system picker. Revoke or change it in Android Settings → Apps → Root My Android.',
  files_go_to: 'Go to {label}',
  files_up: '↑ Up',
  files_up_a11y: 'Go to parent folder',
  files_list_error: '{error} Tap to retry.',
  files_retry_a11y: 'Retry listing',
  files_list_failed: 'Listing failed — the path could not be read.',
  files_list_failed_short: 'Listing failed.',
  files_reading_path: 'Reading {path}…',
  files_nothing: 'Nothing loaded yet.',
  files_empty: 'This folder is empty.',
  files_open_folder_a11y: 'Open folder {name}',
  files_details_a11y: 'Details for {name}',
  files_unknown_target: 'unknown target',
  files_footer:
    'Read-only explorer: browse and inspect, never modify. Previews read the first 256 KiB of a file. Nothing here is ever relayed to another device or edited.',
  files_panel_file: 'File',
  files_path: 'Path',
  files_type: 'Type',
  files_size: 'Size',
  files_modified: 'Modified',
  files_mode: 'Mode',
  files_owner: 'Owner',
  files_type_folder: 'folder',
  files_type_file: 'file',
  files_type_symlink: 'symlink → {target}',
  files_preview_a11y: 'Preview {name} as text',
  files_preview_btn: 'Preview text (first 256 KiB)',
  files_reading: 'Reading…',
  files_large_note:
    'This file is {size} — only the first 256 KiB is read, and large previews can take a moment.',
  files_preview_meta:
    'Decoded as UTF-8 on this device; invalid sequences render as �. The bytes never leave the phone.',
  files_binary: 'Binary file — no text preview (a NUL byte was found in the first 512 bytes).',
  files_preview_failed: 'The preview could not be read on this device.',
  files_symlink_note:
    'Symlinks are listed but never followed or read in v1 — the target shown above is where they point.',

  // App Manager (AppManagerScreen)
  am_title: 'App Manager',
  am_intro: 'Every installed app on this phone, read-only.',
  am_sizes_ok: 'App data sizes are read once via rootzd (root).',
  am_sizes_need_root: 'Per-app data sizes need root with the rootzd module installed.',
  am_badge_installed: '{n} installed',
  am_badge_user: '{n} user',
  am_badge_system: '{n} system',
  am_badge_updated: '{n} updated system',
  am_retry: 'Retry loading data sizes and firewall state with root (rootzd)',
  am_search: 'Search apps…',
  am_list_failed: 'Installed apps could not be read on this device.',
  am_reading: 'Reading installed apps…',
  am_details_a11y: 'Details for {label}',
  am_blocked: 'blocked',
  am_no_match: 'No apps match “{query}”.',
  am_reading_details: 'Reading app details…',
  am_panel_package: 'Package',
  am_row_package: 'Package',
  am_row_version: 'Version',
  am_row_installed: 'Installed',
  am_row_updated: 'Updated',
  am_row_installer: 'Installer',
  am_installer_unknown: 'sideloaded / unknown',
  am_row_target_sdk: 'Target SDK',
  am_row_flags: 'Flags',
  am_flag_updated_system: 'updated system',
  am_flag_system: 'system',
  am_flag_user: 'user',
  am_flag_disabled: 'disabled',
  am_flag_this_app: 'this app',
  am_panel_sizes: 'Sizes',
  am_row_apk: 'APK',
  am_row_data: 'App data',
  am_row_cache: 'Cache',
  am_row_code_cache: 'Code cache',
  am_unknown_no_root: 'unknown (no root)',
  am_none: 'none',
  am_clear_cache_frees: 'Clear cache (frees {size})',
  am_cache_note:
    "Deletes only the contents of this app's cache and code-cache directories (rootzd operation) — app data, settings, accounts and files are never touched. The app rebuilds its cache as it runs.",
  am_sizes_need_root_note:
    "Data, cache and code-cache sizes are read through the rootzd module (root). Without root an app cannot see another app's private storage — the OS allows no API for it, so these fields stay unknown rather than estimated. Android's own cache-clear path on a phone without root: App Info → Storage → Clear cache.",
  am_panel_network: 'Network',
  am_row_blocked: 'Blocked ({scope})',
  am_yes_blocked: 'yes (IPv4 + IPv6)',
  am_no: 'no',
  am_family_note:
    "The Root My Android app family is never blockable — blocking it would cut this app's own API, backup and relay routes (self-lockout invariant; enforced in every tier, not just hidden here).",
  am_scope_all_word: 'all-network',
  am_all_access: 'all network access',
  am_scope_a11y: 'Network scope {scope}',
  am_scope_all_short: 'All',
  am_remove_block_a11y: 'Remove {scope} network block for {label}',
  am_block_a11y: 'Block {scope} for {label}',
  am_remove_block: 'Remove network block',
  am_remove_block_scoped: 'Remove {net}-only block',
  am_block_all: 'Block all network access',
  am_block_scoped: 'Block on {net} only',
  am_fw_root_note:
    'Runs the purpose-built rootzd firewall operation (root): a uid-scoped REJECT on both IPv4 and IPv6. The block survives reboots.',
  am_fw_vpn_note:
    "Runs a local VPN on this phone (no root needed): blocked apps traffic is routed into this app tunnel and dropped there. Android shows a VPN key while blocking is on; the first block asks for VPN permission in a system dialog.",
  am_uid_note:
    'Blocks apply per Linux user ID — apps that share a UID share one verdict (de1984 review lesson).',
  am_vpn_armed:
    'The blocked list is armed but the VPN is not enforcing — grant the VPN permission in the system dialog, then tap Block again.',
  am_scoped_follow:
    'Wi-Fi- and cellular-scoped rules follow the phone across networks (active now: {net}); the VPN idles armed when the active network has no scoped rule to apply.',
  am_net_other: 'other',
  am_panel_perms: 'Declared Permissions ({n})',
  am_no_perms: 'No permissions declared.',
  am_perms_note:
    'Manifest-declared only — whether an app was actually granted a permission is not readable by another app.',
  am_open_app_info: 'Open system App Info',
  am_reenable: 'Re-enable this app',
  am_reenable_a11y: 'Re-enable {label}',
  am_reenable_note: 'pm enable through the rootzd operation — the recovery path is never refused.',
  am_disable: 'Disable this app…',
  am_disable_a11y: 'Disable {label}',
  am_disable_note:
    'pm disable-user through the rootzd operation, with your tap here as the confirmation. The Root My Android family, the current launcher and core system components are never disableable.',
  am_never_family: 'The Root My Android app family is never disableable.',
  am_never_core: 'Core system components (framework, System UI, telephony) are never disableable.',
  am_never_launcher: 'The current default launcher is never disableable.',
  am_pkg_control_need_root: 'Package control (disable/enable) needs root with the rootzd module installed.',
  am_force_stop: 'Force stop',
  am_force_stop_a11y: 'Force stop {label}',
  am_force_stop_note:
    'am force-stop through the rootzd operation — kills the app now (unsaved state in it is lost); it starts fresh next time you open it. The Root My Android family, the current launcher and core system components are never force-stoppable.',
  am_confirm_disable_title: 'Disable {label}?',
  am_confirm_disable_msg:
    'The app disappears from the launcher and stops running. Features, notifications and accounts tied to it stop working. You can re-enable it from this screen at any time.',
  am_confirm_disable_label: 'Disable',
  am_confirm_stop_title: 'Force stop {label}?',
  am_confirm_stop_msg:
    'The app is killed immediately — any unsaved state in it is lost. It starts normally the next time you open it; nothing on disk is touched.',
  am_confirm_stop_label: 'Force stop',
  am_uninstall: 'Uninstall…',
  am_uninstall_a11y: 'Uninstall {label}',
  am_uninstall_note:
    "Opens the system's uninstall dialog — you confirm (or cancel) there. This app never removes a package by itself.",
  am_own_app: 'This is the Root My Android app itself.',
  am_system_no_uninstall:
    'System apps cannot be uninstalled from here; “Open system App Info” shows every option the OS offers.',
  hub_clients_name: 'Sync Clients',
  hub_clients_desc:
    'Approve or deny every client that wants to sync with this device — the decision is made here, on the phone.',
  clients_title: 'Sync Clients',
  clients_intro:
    'Every client that wants to sync with this device asks here first. Nothing bridges without your approval on this phone.',
  clients_unavailable_title: 'rootzd Unreachable',
  clients_state: 'State',
  clients_loading: 'Reading the client list from rootzd…',
  clients_unavailable:
    'rootzd did not answer. Is the daemon running and root enabled?',
  clients_pending_title: 'Waiting for Your Approval',
  clients_pending_empty: 'No clients are waiting right now.',
  clients_known_title: 'Approved Clients',
  clients_known_empty: 'No clients are approved yet.',
  clients_name: 'Client',
  clients_type: 'Type',
  clients_id: 'Key id',
  clients_left: 'You have',
  clients_left_val: '{n}s to decide (then it fails closed)',
  clients_approve: 'Approve',
  clients_deny: 'Deny',
  clients_working: 'Working…',
  clients_prompt_every: 'Prompt on every connect',
  clients_prompt_every_desc:
    'Default: only NEW clients prompt — approved ones reconnect silently. Armed: every connect asks you again, even approved clients.',
  clients_on: 'ON',
  clients_off: 'OFF',
  clients_prompt_arm: 'Require approval on every connect',
  clients_prompt_restore: 'Restore default (new clients only)',
  clients_forget: 'Forget all clients',
  clients_approve_sheet_title: 'Approve this client?',
  clients_approve_sheet_msg:
    'Approving lets this client sync without asking again — until you forget all clients. Deny just closes this ask; it can ask again after a short cooldown.',
  clients_forget_sheet_title: 'Forget every approved client?',
  clients_forget_sheet_msg:
    'Every approved client is wiped and every pending ask is denied. Each client will have to be approved again on its next connect.',

  // ── ConciergeScreen: the 4th dock tab (owner order 2026-12-28 — the
  //    web right-side panel's chat client, ported 1:1; en copy mirrors the
  //    widget's own strings, apps/web/src/scripts/support.ts) ────────
  tab_concierge: 'Concierge',
  concierge_status_anonymous: 'No sign-in needed',
  concierge_status_signed_in: 'Signed in — the Gurus bill your account',
  concierge_status_balance: 'GURU ⚡ energy {balance}',
  concierge_status_closed_suffix: ' · closed',
  concierge_threads: 'Conversations',
  concierge_thread_new: 'New conversation',
  concierge_ago_now: 'just now',
  concierge_ago_min: '{n}m ago',
  concierge_ago_hour: '{n}h ago',
  concierge_ago_day: '{n}d ago',
  concierge_thread_title_fresh: 'New conversation',
  concierge_thread_title_resumed: 'Resumed conversation',
  concierge_a11y_threads: 'Switch conversation',
  concierge_greeting:
    'Hi! Ask us anything about rooting, your account, or payments — no sign-in, no email needed. Hazel, our free support agent, answers here instantly.',
  concierge_resume: 'Resume a previous chat',
  concierge_recovery_text: 'Paste the code you saved from that chat — or the one from our reply email:',
  concierge_recovery_ph: 'Paste your code',
  concierge_recovery_resume: 'Resume chat',
  concierge_recovery_cancel: 'Cancel',
  concierge_recovery_bad: 'That code doesn’t look right — copy it again as one block.',
  concierge_recovery_notfound: 'We couldn’t find that chat — check the code, or start a new one.',
  concierge_recovery_offline: 'Could not reach the server — try again.',
  concierge_a11y_recovery_input: 'Resume code',
  concierge_save_code: 'Chat saved — reopen it on any device with the code below.',
  concierge_code_row: 'Reopen this chat anywhere:',
  concierge_copy_code: 'Copy code',
  concierge_a11y_share_code: 'Copy the resume code for this chat',
  concierge_input_ph: 'Pick a Guru, then type your question…',
  concierge_input_ph_free: 'Ask about rooting your phone…',
  concierge_a11y_input: 'Your question',
  concierge_a11y_send: 'Send message',
  concierge_ask_sage: 'Ask Sage',
  concierge_ask_elder: 'Ask The Elder',
  concierge_ask_hazel: 'Ask Hazel',
  concierge_guru_free: 'free',
  concierge_guru_standard: 'standard',
  concierge_guru_premium: 'premium',
  concierge_pick_sage_a11y: 'Pick Sage',
  concierge_pick_elder_a11y: 'Pick The Elder',
  concierge_pick_hazel_a11y: 'Pick Hazel',
  concierge_signin_note:
    'Resident Gurus answer here — every turn bills your GURU energy. Sign in with your account number, then pick a Guru.',
  concierge_signin_btn: 'Sign in with your account number',
  concierge_pick_hint: 'Pick Sage or The Elder to get your answer — your question is saved to this chat.',
  concierge_unavailable: 'The Resident Gurus are unavailable right now.',
  concierge_zero_note:
    'Your GURU energy is empty — top up on the web, then ask the Gurus here. Your questions are saved to this chat in the meantime.',
  concierge_automated_note:
    'Your plan covers agent turns — Sage runs them for you, and no GURU energy is charged.',
  concierge_went_to_team:
    'Your question was saved to this chat — no charge. Ask our Resident Gurus anytime for instant answers.',
  concierge_topup_line: 'Top up on the web: https://rootmyandroid.com/guru',
  concierge_scan_chip: 'Run the free scan',
  concierge_root_chip: 'Help me root',
  concierge_root_question: 'I want to root my phone — where do I start?',
  concierge_harness_chip: 'Setup my AI harness',
  concierge_harness_question: 'How do I set up my AI harness with Rootz?',
  concierge_closed_note: 'This conversation is closed.',
  concierge_new_chat: 'Start a new chat',
  concierge_rate_note: 'Slow down a little — message not sent. Try again in a minute.',
  concierge_down_note:
    'Support chat is unavailable right now — please email hello@rootmyandroid.com instead.',
  concierge_stale_note: 'This chat session expired.',
  concierge_send_failed: 'Could not send — try again.',
  concierge_nudge_text:
    'The team looks away right now — your message is delivered and replies land here. Want their reply by email too? Leave your address and we’ll send a code to confirm it.',
  concierge_nudge_ph: 'you@example.com',
  concierge_nudge_save: 'Save',
  concierge_nudge_skip: 'Not now',
  concierge_email_invalid: 'Enter a valid email address.',
  concierge_nudge_rate: 'A code was already sent recently — check your inbox, or try again within the hour.',
  concierge_nudge_save_failed: 'Could not save — try again.',
  concierge_verify_text: 'We sent a code to {email} — paste it below so the team’s reply can reach your inbox too.',
  concierge_verify_ph: 'Verification code',
  concierge_verify_confirm: 'Confirm',
  concierge_verify_invalid: 'That code doesn’t match — check the email we sent you.',
  concierge_verify_expired: 'This chat session expired — start a new chat to reach the team.',
  concierge_verify_failed: 'Could not confirm — try again.',
  concierge_email_confirmed: '{email} confirmed — the team’s reply will reach your inbox.',
  concierge_a11y_nudge_input: 'Email address (optional)',
  concierge_a11y_verify_input: 'Verification code',
  concierge_consent_text:
    'This message is {chars} characters. It will be posted to your support thread. No account or email is attached.',
  concierge_consent_send: 'Send to the team',
  concierge_err_account: 'Account not found — check the 16-digit number and try again. No charge was made.',
  concierge_err_insufficient:
    'Insufficient GURU energy — this turn is estimated at {required} USD; your energy is {balance} USD.',
  concierge_err_pending: 'A Guru turn is already running in this conversation.',
  concierge_err_closed: 'This conversation is closed.',
  concierge_err_generic: 'Could not reach the Guru — try again.',
  concierge_failed_sage: 'Sage could not answer that turn.',
  concierge_failed_elder: 'The Elder could not answer that turn — you were not charged.',
  concierge_failed_hazel: 'Hazel could not answer that one — try again.',
  concierge_retry_sage: 'Retry Sage',
  concierge_retry_elder: 'Retry The Elder',
  concierge_retry_hazel: 'Retry Hazel',
  concierge_receipt: 'Charged {amount} USD from GURU energy',
  concierge_transparency:
    'Sage is a Resident Guru — it explains and guides; it never runs device commands.',
  concierge_thinking: '{name} is thinking…',
  concierge_thinking_slow: ' — large logs can take a couple of minutes',
  concierge_web_title: 'Open on the Website',
  concierge_web_body: 'This part lives on our website — open it in any browser:',
  concierge_web_close: 'Close',
  concierge_a11y_web_close: 'Close the website guidance',

  // ── GuruStatementScreen: the header GURU chip’s statement (owner order
  //    2026-12-28 — the platform’s first ledger surface; reuses the
  //    account GURU panel keys for the balance block) ───────────────
  statement_title: 'GURU History',
  statement_recent: 'Recent Activity',
  statement_row_topup: 'GURU top-up',
  statement_row_sage: 'Sage turn',
  statement_row_elder: 'The Elder turn',
  statement_row_referral: 'Referral reward',
  statement_row_voucher: 'Voucher redeemed',
  statement_row_other: 'GURU activity',
  statement_balance_after: 'Balance {balance}',
  statement_cap_note: 'Showing your 20 most recent entries.',
  statement_empty: 'No GURU activity yet.',
  statement_load_failed: 'Could not load the history. Check your connection and try again.',
  statement_retry: 'Try again',
  statement_a11y_close: 'Close the GURU History',

  // ── RootDeviceScreen: the two-device flow, Phase A (read-only: connect,
  //    identity, bootloader state — the write surface ships as its own
  //    gated phase later; this screen never claims it can flash) ──────
  rootdevice_title: 'Root Another Device',
  rootdevice_intro:
    'Use this phone as the USB host to guide a second phone. Connect it with a DATA USB-C cable, enable USB debugging on it, and follow the steps. This phase reads device facts only — nothing is modified on either phone.',
  rootdevice_unavailable_title: 'Not available on this build',
  rootdevice_unavailable_body:
    'The USB host engine is not available in this build. Update the app and try again.',
  rootdevice_connect_title: 'Connect the second phone',
  rootdevice_connect_body:
    'Plug the other phone into this one with a data USB-C cable, then tap Connect. If nothing appears, check that the cable carries data — charge-only cables cannot.',
  rootdevice_connect_button: 'Connect',
  rootdevice_connecting_title: 'Connecting',
  rootdevice_connecting_body:
    'Watch the OTHER phone: it shows an “Allow USB debugging” prompt while we connect. Tap Allow on that phone.',
  rootdevice_working: 'Working…',
  rootdevice_error_notarget:
    'No Android device found on the USB cable. Check the cable is a data cable and that USB debugging is enabled on the other phone.',
  rootdevice_role_host: 'HOST',
  rootdevice_role_device: 'CLIENT',
  rootdevice_role_nolink: 'NOT AVAILABLE',
  rootdevice_error_role: 'The host role landed wrong on this plug. Unplug and replug both ends, then tap Connect again.',
  rootdevice_force_host: 'Switch to host role',
  rootdevice_force_working: 'Switching to host…',
  rootdevice_force_root_needed: 'Requires root. Tap to grant root access — the phone asks once.',
  rootdevice_force_failed: 'Could not switch the USB role. Unplug and replug both ends.',
  rootdevice_nonroot_tell: "Check Android's USB notification on this phone: \"Charging connected device via USB\" = this phone is the host; \"Charging this device via USB\" = not the host — unplug and replug.",
  rootdevice_error_permission:
    'USB permission was not granted. The system dialog must be accepted to talk to the other phone.',
  rootdevice_error_detached:
    'The other phone disconnected. Reconnect it and try again.',
  rootdevice_error_auth: 'Could not connect: {detail}',
  rootdevice_error_unknown: 'unknown error',
  rootdevice_error_fastboot_notfound:
    'No bootloader-mode device found. Make sure the other phone shows its bootloader screen, then try again.',
  rootdevice_error_fastboot: 'Bootloader connection failed: {detail}',
  rootdevice_identity_title: 'Device identity',
  rootdevice_id_model: 'Model',
  rootdevice_id_codename: 'Codename',
  rootdevice_id_manufacturer: 'Manufacturer',
  rootdevice_id_android: 'Android',
  rootdevice_id_build: 'Build',
  rootdevice_bootloader_button: 'Check bootloader state',
  rootdevice_reboot_sheet_title: 'Reboot to bootloader',
  rootdevice_reboot_sheet_body:
    'The other phone will reboot into its bootloader now. This changes nothing on it — the bootloader exits with its power button. Continue?',
  rootdevice_reboot_sheet_confirm: 'Reboot it',
  rootdevice_bootwait_title: 'Waiting for bootloader',
  rootdevice_bootwait_body:
    'The other phone is rebooting. When its bootloader screen appears, tap the button below — the phone shows up as a new USB device and asks for permission one more time.',
  rootdevice_bootwait_button: 'It shows the bootloader',
  rootdevice_start_over: 'Start over',
  rootdevice_preflight_title: 'Bootloader facts',
  rootdevice_fb_product: 'Product',
  rootdevice_fb_unlocked: 'Unlocked',
  rootdevice_fb_secure: 'Secure state',
  rootdevice_fb_bootloader: 'Bootloader',
  rootdevice_fb_serial: 'Serial',
  rootdevice_preflight_note:
    'These facts are read-only checks of the bootloader. Nothing was sent to the phone.',
  hub_rootdevice_name: 'Root Another Device',
  hub_rootdevice_desc: 'Guide a second phone from this one',

  // ── The scan-report funnel + Pricing screen + PayPal result sheets ──
  scan_upgrade_panel: 'Upgrade to Rootz',
  scan_upgrade_auto: 'Rootz LITE automates the rooting process for your device.',
  scan_upgrade_cta: 'See Plans & Upgrade',
  scan_why_cta: 'Why Root? — Learn the Benefits!',
  scan_manual_kicker: 'Free guide',
  scan_manual_title: 'Manual Root',
  scan_manual_desc: 'Do it yourself with our step-by-step guide.',
  scan_manual_cta: 'Read the guide',
  scan_assisted_kicker: 'Our Gurus',
  scan_assisted_title: 'Assisted Root',
  scan_assisted_desc: 'Our Resident Gurus guide you — see the plans.',
  scan_cert_kicker: 'Device Readiness Certificate',
  scan_cert_ready_title: 'READY TO ROOT!',
  scan_cert_ready_body: 'Bootloader unlocked — this device is ready to proceed.',
  scan_cert_rooted_title: 'ALREADY ROOTED!',
  scan_cert_rooted_body: 'A root environment is live on this device.',
  scan_cert_step_title: 'READY TO ROOT — ONE STEP FIRST',
  scan_cert_step_body: 'Unlock the bootloader first. Unlocking wipes the device — back up first.',
  scan_cert_switch_title: 'READY TO ROOT — AFTER ONE SWITCH',
  scan_cert_switch_body: 'Turn on OEM unlocking in Developer options, then unlock the bootloader.',
  scan_cert_unverified_title: 'READINESS NOT CONFIRMED',
  scan_cert_unverified_body: 'The bootloader state read unknown — we never guess.',
  scan_cert_stamp: 'SCAN VERIFIED',
  scan_account_creating: 'Creating your account…',
  scan_account_auto: 'Account created automatically — keep this number safe.',
  pricing_title: 'Plans',
  pricing_pay_title: 'Payment',
  pricing_intro: 'Prepaid plans — add time whenever you like, no auto-renewal, no stored card.',
  pricing_pay_note: 'Pay with PayPal or a credit/debit card — no PayPal account needed for cards.',
  pricing_payee_note: 'Payments received by House of SDOT, LLC',
  pricing_checkout_note: 'The exact plan amount and term are set server-side when the order is created — card details never touch our servers.',
  pricing_buy_btn: 'Upgrade to {label} — {price}',
  pricing_working: 'Opening PayPal…',
  pricing_no_account: 'Create an account to buy a plan — or run the free scan and we will create one for you.',
  pricing_create_account: 'Create Account',
  pricing_run_scan: 'Run the Free Scan',
  pricing_err_unavailable: 'Card checkout is unavailable right now. Please try again in a moment.',
  pricing_err_start: 'Could not start checkout. Please try again in a moment.',
  pricing_err_account: 'Account not found. Check the account number and try again.',
  pricing_err_network: 'Network error. Is the device online?',
  pay_sheet_confirmed_title: 'Upgrade Confirmed',
  pay_sheet_confirmed_msg: 'Your {plan} upgrade is active — {days} days credited.',
  pay_sheet_confirmed_msg_plain: 'Upgrade confirmed — plan time added to your account.',
  pay_sheet_pending_title: 'Upgrade Waiting',
  pay_sheet_pending_msg: 'Your upgrade is waiting — one tap finishes it.',
  pay_sheet_finish: 'Complete Upgrade',
  pay_sheet_dismiss: 'Dismiss',
  pay_sheet_error_title: 'Check Failed',
  pay_sheet_error: 'Could not check the upgrade status. Please try again in a moment.',
  pay_sheet_cancelled_title: 'Upgrade Cancelled',
  pay_sheet_cancelled_msg: 'Upgrade cancelled. No charge was made.',
  concierge_upgrade_chip: 'Upgrade to Rootz',
  // ── The Rewards screen — badges & stars (owner orders 2026-12-31) ──
  badges_title: 'Rewards',
  badges_panel_title: 'Rewards',
  badges_row_label: 'Badges & Stars',
  badges_row_desc: 'Earn stars and unlock badges — each unlock pays +1 GURU',
  badges_intro: 'Complete objectives to earn stars — max out a badge to unlock it and earn +1 GURU.',
  badges_load_failed: 'Could not load your badges.',
  badges_retry: 'Retry',
  badges_unlocked: 'Unlocked',
  badges_stars_label: '{n} of {max} stars',
  badges_follow_locked: 'Post your referral link to X to unlock this badge',
  badges_follow_need_code: 'Get your invite code first — share it on X to open this badge.',
  badges_follow_share: 'Share your referral link',
  badges_follow_handle_label: 'Enter your X handle',
  badges_follow_placeholder: '@yourhandle',
  badges_follow_verify: 'Verify',
  badges_follow_verified: 'Verified — badge unlocked!',
  badges_follow_err_no_post: 'No referral post found on that timeline.',
  badges_follow_err_not_following: 'Not following us yet.',
  badges_follow_err_invalid: 'Enter a valid X handle.',
  badges_follow_err_generic: 'Verification failed. Try again.',
  badges_follow_coming_soon: 'Coming soon — X verification is not enabled yet.',
};
