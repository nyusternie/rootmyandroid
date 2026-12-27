/**
 * apps/android/i18n/de.ts — the German dictionary (the 2026-12-26
 * platform-consistency wave: every approved language on every platform).
 *
 * THE PARITY LAW: typed `typeof en` — completeness and exact key-set are
 * COMPILER-ENFORCED; a missing or extra key fails tsc. Every {token} in
 * a template MUST survive translation verbatim (jest token-parity gate).
 *
 * COPY LAWS carried: LITE/PRO ALL CAPS; money with EXPLICIT decimals
 * ($5.00, nie $5); the GURU rate line verbatim (1.00 GURU = $1.00); the
 * brand glossary do-not-translate (GURU · Rootz · Guardian Angel · Sage ·
 * The Elder · rootzd · CorpseFinder · Terminal Editor · Log Analysis ·
 * Root My Android); kein „Abo"/„Abonnement" (r.25 dead word); informal du
 * (the web DE ruling); no future-tense teases.
 *
 * Wave-2 v1 boundary HOLDS (documented in en.ts): pure-module pinned
 * literals stay English, deliberately.
 *
 * @format
 */

import { en } from './en';

export const de: typeof en = {
  // ── shared.tsx: the plan catalog ──────────────────────────────────
  plan_guardian_lite_label: 'Guardian Angel LITE',
  plan_guardian_lite_price: '$5.00',
  plan_guardian_lite_period: '30 Tage',
  plan_guardian_lite_f1: 'Installierte Apps lesen',
  plan_guardian_lite_f2: 'Nachrichten lesen',
  plan_guardian_lite_f3: '72-Stunden-verschlüsselte Cloud-Backups (5 GB)',
  plan_guardian_lite_f4: 'Bis zu 2 Geräte abdecken',
  plan_guardian_pro_label: 'Guardian Angel PRO',
  plan_guardian_pro_price: '$30.00',
  plan_guardian_pro_period: '365 Tage',
  plan_guardian_pro_f1: 'Alles aus LITE',
  plan_guardian_pro_f2: 'Anruflisten lesen',
  plan_guardian_pro_f3: 'Fotos & Medien ansehen',
  plan_guardian_pro_f4: 'Kamera / Video ansehen',
  plan_guardian_pro_f5: 'Dauerhafte verschlüsselte Cloud-Backups (5 GB)',
  plan_guardian_pro_f6: 'Bis zu 5 Geräte abdecken',
  plan_rootz_lite_label: 'Rootz LITE',
  plan_rootz_lite_price: '$2.00',
  plan_rootz_lite_period: '30 Tage',
  plan_rootz_lite_f1: 'Metered Log Analysis',
  plan_rootz_lite_f2: 'Root-Zustandsprüfung',
  plan_rootz_pro_label: 'Rootz PRO',
  plan_rootz_pro_price: '$15.00',
  plan_rootz_pro_period: '365 Tage',
  plan_rootz_pro_f1: 'Terminal Editor',
  plan_rootz_pro_f2: 'Log Analysis',

  // ── shared.tsx: TelemetryConsentSheet ────────────────────────────
  consent_title: 'Die App wurde unerwartet beendet',
  consent_body:
    'Hilf uns bei der Fehlerbehebung? Beides ist anonym, standardmäßig aus und jederzeit in den Einstellungen änderbar.',
  consent_crash: 'Anonyme Absturzberichte senden.',
  consent_usage: 'Anonyme Nutzungsstatistiken senden.',
  consent_privacy: 'Datenschutzerklärung',
  consent_need: 'Wähle mindestens eine Option — oder tippe auf „Jetzt nicht".',
  consent_not_now: 'Jetzt nicht',
  consent_enable: 'Aktivieren',
  consent_a11y_dismiss: 'Telemetrie-Einwilligung schließen',
  consent_a11y_privacy: 'Datenschutzerklärung auf der Website öffnen',
  consent_a11y_not_now: 'Jetzt nicht',
  consent_a11y_enable: 'Ausgewählte Telemetrie aktivieren',

  // ── shared.tsx: ShareSheet ────────────────────────────────────────
  share_sheet_title: 'Root My Android',
  share_title: 'Gefällt dir Root My Android?',
  share_body: 'Teile uns — so finden andere Android-Besitzer zu uns.',
  share_no_thanks: 'Nein danke',
  share_share: 'Teilen',
  share_a11y_dismiss: 'Teilen-Hinweis schließen',
  share_a11y_no_thanks: 'Nein danke',
  share_a11y_share: 'Root My Android teilen',
  chip_guru_setup: 'Einrichten',

  // ── shared.tsx: ConfirmSheet + Badge + BackRow ────────────────────
  confirm_cancel: 'Abbrechen',
  learn_more: 'Mehr erfahren',
  acc_topup_title: 'Aufladen',
  backups_sheet_title: 'Verschlüsselte Backups',
  a11y_learn_more: 'Mehr zu {label}',
  acc_topup_short: 'Im Web aufladen: https://rootmyandroid.com/account',
  confirm_a11y_dismiss: 'Bestätigung schließen',
  confirm_a11y_cancel: 'Bestätigung abbrechen',
  badge_pro: 'PRO',
  back_a11y: 'Zurück zu {label}',

  // ── shared.tsx: useTrackers + useRootzInstaller ───────────────────
  trackers_db_failed: 'Die Tracker-Datenbank konnte nicht geladen werden. Prüfe deine Verbindung und versuche es erneut.',
  trackers_scan_failed: 'Der Scan ist fehlgeschlagen.',
  installer_unavailable: 'Der Rootz-Installer ist in diesem Build nicht verfügbar.',
  installer_start_failed: 'Die Rootz-Installation konnte nicht gestartet werden.',
  installer_not_installed: 'Rootz ist noch nicht installiert.',

  // ── App.tsx: UpdateSheet ─────────────────────────────────────────
  update_a11y_dismiss: 'Update-Hinweis schließen',
  update_title: 'Update verfügbar',
  update_version: 'Version {version}',
  update_version_mb: ' — {mb} MB',
  update_scanner_pre_warn:
    'Der Sicherheits-Scanner deines Telefons kann bei Installationen außerhalb von App-Stores eine Warnung zeigen — sogar „Diese App kann schädlich sein." Dieser Bildschirm ist erwartet; tippe in dem Fall auf „Trotzdem installieren", um fortzufahren.',
  update_downloading: 'Update wird heruntergeladen…',
  update_installer_opened: 'Installer geöffnet — bestätige die Installation am Telefon.',
  update_skip: 'Diese Version überspringen',
  update_a11y_skip: 'Diese Version überspringen',
  update_downloading_short: 'Wird heruntergeladen…',
  update_upgrade_now: 'Jetzt aktualisieren',
  update_a11y_upgrade: 'Jetzt aktualisieren',

  // ── App.tsx: shell ───────────────────────────────────────────────
  tab_scan: 'Scan',
  tab_device: 'Gerät',
  tab_files: 'Dateien',
  account_title: 'Konto',
  account_done: 'Fertig',
  a11y_qr: 'QR scannen, um mit dem Web zu syncen',
  a11y_account: 'Konto',
  about_title: 'Über',
  about_opensource: 'Open Source (MIT)',
  about_website: 'Website',
  about_community: 'Community',
  about_check_updates: 'Nach Updates suchen',
  about_version_dash: 'Version —',
  about_version: 'Version {version}',
  about_checking: 'Suche…',
  about_up_to_date: 'Aktuell ({version})',

  // ── App.tsx: the QR scanner modal ─────────────────────────────────
  qr_pair_title: 'Gerät koppeln',
  qr_scan_title: 'Scannen, um mit dem Web zu syncen',
  qr_close: 'Schließen',
  qr_scanned: 'Gescannt',
  qr_save: 'Als gekoppeltes Gerät speichern',
  qr_saved_note: 'Das Gerät wird auf diesem Telefon gespeichert. Nichts wird hochgeladen.',
  qr_decode_note:
    'Auf dem Gerät dekodiert. Nutze Konto → Neues Gerät koppeln, um einen Code als gekoppeltes Gerät zu speichern.',
  qr_hint: 'Halte die Kamera auf den QR-Code, den der Web-Client zeigt.',

  // ── ScanScreen ────────────────────────────────────────────────────
  scan_title: 'Gerätescan',
  scan_intro: 'Analysiere dieses Gerät, um Root oder ein Upgrade zu planen.\nDer Scan ist KOSTENLOS!',
  scan_device_panel: 'Gerät',
  scan_model: 'Modell',
  scan_android: 'Android',
  scan_build: 'Build',
  scan_bootloader: 'Bootloader',
  scan_no_bootloader_props: 'keine Bootloader-Eigenschaften sichtbar',
  scan_root_panel: 'Root-Status',
  scan_rooted: 'Gerootet',
  scan_yes: 'Ja',
  scan_no: 'Nein',
  scan_integrity: 'Integrität',
  scan_integrity_note:
    'Die Integrität wird auf dem Gerät aus dem Bootloader-Zustand abgeleitet — kein Play-Integrity-Urteil.',
  scan_details_panel: 'Build-Details',
  scan_manufacturer: 'Hersteller',
  scan_codename: 'Codename',
  scan_brand: 'Marke',
  scan_hardware: 'Hardware',
  scan_abi: 'ABI',
  scan_build_tags: 'Build-Tags',
  scan_security_patch: 'Sicherheitspatch',
  scan_fingerprint: 'Fingerprint',
  scan_age_unknown: 'Alter unbekannt',
  scan_age_days: '{days} Tage alt',
  scan_unknown: 'unbekannt',

  // ── ScanScreen: the scan action + properties list ─────────────────
  scan_run: 'Scan starten',
  scan_scanning: 'Scanne…',
  scan_runs_note: 'Der Scan läuft auf dem Gerät.\nNichts wird gesendet, bis du ein Backup wählst.',
  scan_failed: 'Der Scan ist auf diesem Gerät fehlgeschlagen.',
  scan_props_all: 'Geräteeigenschaften ({total})',
  scan_props_filtered: 'Geräteeigenschaften ({shown} von {total})',
  scan_filter_ph: 'Eigenschaften filtern…',
  scan_no_props: 'Keine passenden Eigenschaften.',
  scan_props_note: 'Voller getprop-Dump, schreibgeschützt vom Gerät. Nichts hier verlässt das Telefon.',

  // ── ScanScreen: the backup audit + sync ───────────────────────────
  scan_audit_panel: 'Backup-Audit',
  scan_audit_intro:
    'Welche installierten Apps vom Android-Backup abgedeckt sind und welche sich komplett abgemeldet haben. Live vom Betriebssystem gelesen — kein Root nötig.',
  scan_run_audit: 'Backup-Audit starten',
  scan_auditing: 'Prüfe…',
  scan_audit_failed: 'Das Backup-Audit ist auf diesem Gerät fehlgeschlagen.',
  scan_participating: 'Nimmt am Backup teil',
  scan_not_covered: 'Überhaupt nicht abgedeckt',
  scan_user_apps: 'Installierte Drittanbieter-Apps',
  scan_opted_out: 'Vom Backup abgemeldet: {labels}',
  scan_opted_more: ' +{n} weitere',
  scan_sync_intro: 'Synce dieses Audit mit deiner Kontonummer, um es unter rootmyandroid.com/audit zu sehen.',
  scan_account_ph: '1234 5678 9012 3456',
  scan_sync: 'Audit mit Konto syncen',
  scan_syncing: 'Synchronisiere…',
  scan_enter_account: 'Gib die 16-stellige Kontonummer ein.',
  scan_synced: 'Synchronisiert. Das Audit ist auf deinem Konto — sieh es dir unter rootmyandroid.com/audit an.',
  scan_sync_404: 'Konto nicht gefunden. Prüfe die Nummer und versuche es erneut.',
  scan_sync_400: 'Das sieht nicht nach einer gültigen 16-stelligen Kontonummer aus.',
  scan_sync_generic: 'Das Audit konnte nicht gesendet werden. Bitte erneut versuchen.',
  scan_sync_network: 'Netzwerkfehler. Ist das Gerät online?',

  // ── AccountScreens: PlanSheet + the plan rows ──────────────────────
  plan_price_term: '{price} / {period}',
  plan_a11y_details: '{label}-Details',
  plan_sheet_no_renew: 'Keine automatische Verlängerung — Guthaben jederzeit stapeln.',
  plan_sheet_buy: 'Zum Kauf: https://rootmyandroid.com/account besuchen',
  plan_sheet_close: 'Schließen',
  plan_sheet_a11y_dismiss: 'Plan-Details schließen',
  plan_sheet_a11y_close: 'Plan-Details schließen',

  // ── AccountScreens: AccountPanels ──────────────────────────────────
  acc_intro: 'Eine 16-stellige Kontonummer — keine E-Mail, kein Passwort, keine persönlichen Daten.',
  acc_your_panel: 'Dein Konto',
  acc_number: 'Kontonummer',
  acc_entry_ph_saved: 'Andere 16-stellige Nummer eingeben',
  acc_entry_ph: '1234 5678 9012 3456',
  acc_switch_btn: 'Zu diesem Konto wechseln',
  acc_use_btn: 'Dieses Konto verwenden',
  acc_switch_open: 'Konto wechseln',
  acc_note_saved: 'Diese Nummer ist der einzige Zugang — sie ist nicht wiederherstellbar. Sie bleibt auf diesem Gerät.',
  acc_note_none: 'Noch kein Konto verbunden. Füge oben eine bestehende 16-stellige Nummer ein oder erstelle unten eines.',
  acc_created: 'Konto erstellt. Schreib dir die Nummer auf — sie ist nicht wiederherstellbar.',
  acc_create_failed: 'Konto konnte nicht erstellt werden. Erneut versuchen.',
  acc_network: 'Netzwerkfehler. Ist das Gerät online?',
  acc_invalid_16: 'Das sieht nicht nach einer gültigen 16-stelligen Kontonummer aus.',
  acc_connected: 'Konto verbunden.',
  acc_guru_panel: 'GURU-Energie',
  acc_guru_balance: 'Mein GURU',
  acc_guru_units: '{balance} GURU',
  acc_guru_value: 'USD-Wert',
  acc_guru_spent_label: 'Ausgegeben für',
  acc_guru_spent: 'KI-Agenten-Runden — Sage & The Elder\n(1.00 GURU = $1.00)',
  acc_guru_note: 'Keine automatische Verlängerung, keine automatische Abbuchung — jederzeit aufladen unter https://rootmyandroid.com/guru',
  acc_plan_panel: 'Plan-Zeit',
  acc_current_plan: 'Aktueller Plan',
  acc_time_remaining: 'Verbleibende Zeit',
  acc_active_plans: 'Aktive Pläne',
  acc_none_yet: 'Noch keine',
  acc_plan_time_note: 'Vorausbezahlte Zeit — Guthaben jederzeit stapeln, nie automatisch verlängert.',
  acc_plans_panel: 'Pläne',
  acc_pricing_note: 'Vergleiche Pläne und Funktionen:\nhttps://rootmyandroid.com/pricing',
  acc_create_new: 'Neues Konto erstellen',
  acc_creating: 'Erstelle…',
  acc_topup_note:
    'Aufladen im Web: https://rootmyandroid.com/account besuchen — Pläne sind befristete Upgrades, füge jederzeit Zeit hinzu, keine automatische Verlängerung, keine gespeicherte Karte. Deine Kontonummer ist der einzige Zugang. Bewahre sie sicher auf — sie ist nicht wiederherstellbar.',

  // ── AccountScreens: Diagnostics ────────────────────────────────────
  diag_panel: 'Diagnose',
  diag_crash: 'Absturzberichte',
  diag_usage: 'Nutzungsstatistiken',
  diag_on: 'Ein',
  diag_off: 'Aus',
  diag_a11y_crash: 'Anonyme Absturzberichte umschalten',
  diag_a11y_usage: 'Anonyme Nutzungsstatistiken umschalten',
  diag_note_a:
    'Beides ist anonym, standardmäßig aus und enthält niemals Kontonummern oder Gerätekennungen. Siehe die ',
  diag_privacy_link: 'Datenschutzerklärung',
  diag_note_b: ' dafür, was gesammelt wird und wie lange es aufbewahrt wird.',

  // ── AccountScreens: account-switch / create-new ConfirmSheets ──────
  acc_switch_title: 'Konto wechseln?',
  acc_switch_msg:
    'Das wechselt dieses Gerät von {from} zur neuen Nummer. Dein aktuelles Konto wird NICHT gelöscht — seine Pläne, dein GURU-Guthaben und deine Geräte bleiben auf unseren Servern, und du kannst jederzeit zurückwechseln, indem du die Nummer hier erneut eingibst.',
  acc_switch_confirm: 'Konto wechseln',
  acc_replace_title: 'Dieses Konto ersetzen?',
  acc_replace_msg_saved:
    'Ein neues Konto zu erstellen ersetzt die auf diesem Gerät gespeicherte Nummer. Dein aktuelles Konto {tail} — mit seinen Plänen, deinem GURU-Guthaben und deinen Geräten — wird NICHT gelöscht, aber dieses Gerät kann es nicht mehr erreichen, außer du schreibst dir die Nummer vorher auf.',
  acc_replace_msg_fresh:
    'Eine frische 16-stellige Kontonummer wird erstellt und auf diesem Gerät gespeichert. Schreib sie dir auf — sie ist nicht wiederherstellbar.',
  acc_replace_confirm: 'Neues Konto erstellen',

  // ── AccountScreens: BackupsPanels ─────────────────────────────────
  backups_intro:
    'Auf diesem Gerät verschlüsselt mit einem Schlüssel, den nur du hast. Wir können sie nicht lesen oder wiederherstellen. Open Source unter der MIT-Lizenz — jeder kann die Verschlüsselung unter github.com/nyusternie/rootmyandroid prüfen.',
  backups_storage_panel: 'Gerätespeicher',
  backups_used: 'Belegt',
  backups_free: 'Frei',
  backups_total: 'Gesamt',
  backups_panel: 'Backups ({n})',
  backups_account_storage: 'Kontospeicher',
  backups_used_of: '{used} von {limit}',
  backups_empty:
    'Noch keine Backups. Tippe auf „Neues Backup", um den Audit-Snapshot dieses Geräts zu verschlüsseln und auf deinem Konto zu speichern.',
  backups_this_device: 'Dieses Gerät',
  backups_meta_size: '{size} · verschlüsselt',
  backups_meta_date: ' · {date}',
  backups_meta_expiry: ' · läuft in {h}h — für immer behalten mit Guardian PRO',
  backups_limit: 'Speicherlimit für dieses Konto erreicht.',
  backups_upload_failed: 'Backup-Upload fehlgeschlagen.',
  backups_failed: 'Backup auf diesem Gerät fehlgeschlagen.',
  backups_stored: 'Backup gespeichert — auf diesem Gerät verschlüsselt vor dem Upload.',
  backups_need_account: 'Erstelle oder gib zuerst eine Kontonummer ein (Konto → Neues Konto erstellen).',
  backups_new: 'Neues Backup',
  backups_encrypting: 'Verschlüssele…',

  // ── AccountScreens: InvitePanel ────────────────────────────────────
  invite_panel: 'Freund einladen',
  invite_code: 'Dein Einladungscode',
  invite_earned: 'Verdiente Belohnungen',
  invite_earned_units: '{earned} GURU',
  invite_note:
    'Wenn ein Freund deinen Code verknüpft, werden Empfehlungs-Belohnungen euch beiden gutgeschrieben, sobald seine Meilensteine vollständig sind (erster Scan, Plan-Upgrades).',
  invite_share: 'Einladungslink teilen',
  invite_share_msg: 'Mein Root My Android Einladungscode: {code} — {link}',

  // ── AccountScreens: DevicesPanels ──────────────────────────────────
  devices_intro:
    'Auf diesem Telefon gekoppelte Geräte. Ein Kopplungscode wird mit der Kamera gescannt und auf dem Gerät gespeichert — nichts wird hochgeladen.',
  devices_panel: 'Gekoppelte Geräte ({n})',
  devices_empty:
    'Noch keine Geräte gekoppelt. Tippe auf „Neues Gerät koppeln" und scanne den Code, den das Gerät oder der Web-Client zeigt.',
  devices_paired_at: 'gekoppelt {date}',
  devices_remove: 'Entfernen',
  devices_pair_new: 'Neues Gerät koppeln',
  devices_note: 'Die Kopplung speichert den gescannten Code nur in dieser App.\nEntferne ein Gerät, um es zu vergessen.',

  // ── WAVE 2 — the ten Device-hub screens ───────────────────────────

  common_working: 'Wird ausgeführt…',
  common_done: 'Fertig',
  common_unknown: 'unbekannt',

  // Device hub
  hub_title: 'Gerät',
  hub_intro:
    'Alles über Apps, Speicher und Steuerung dieses Telefons — schreibgeschützte Fakten, Root-Werkzeuge, wo es sie gibt.',
  hub_badge_apps: '{n} Apps',
  hub_badge_root: 'Root über rootzd',
  hub_badge_no_rootzd: 'kein rootzd',
  hub_badge_vpn: 'VPN-Firewall an',
  hub_badge_free: '{size} frei',
  hub_badge_battery: 'Akku {n}%',
  hub_lanes_title: 'Relay-Lanes',
  hub_lanes_app_account: 'Dein App-Konto',
  hub_lanes_not_set: 'nicht gesetzt',
  hub_lanes_rootzd: 'rootzd-Identität',
  hub_lanes_married_to: 'verbunden mit {acct}',
  hub_lanes_not_paired: 'mit keinem Konto gekoppelt',
  hub_lanes_device: 'rootzd-Gerät',
  hub_lanes_mismatch:
    'rootzd ist mit einem anderen Konto verbunden als dein App-Konto — seine Relay-Lane bleibt unten, bis du sie wechselst.',
  hub_switch_invalid: 'die Kontonummer muss genau 16 Ziffern haben',
  hub_switch_failed: 'Wechsel fehlgeschlagen',
  hub_switch_placeholder: 'Neue 16-stellige Kontonummer',
  hub_switch_button: 'rootzd-Konto wechseln',
  hub_panel_apps: 'Apps',
  hub_panel_storage: 'Speicher',
  hub_panel_device: 'Gerät',
  hub_apps_name: 'App Manager',
  hub_apps_desc_ready:
    'Jedes installierte Paket — {user} Nutzer-, {system} System-Apps — mit Größen, Berechtigungen, Netzwerk- und Paketsteuerung.',
  hub_apps_desc:
    'Jedes installierte Paket, schreibgeschützt, mit Größen, Berechtigungen, Netzwerk- und Paketsteuerung.',
  hub_comps_name: 'Komponenten',
  hub_comps_desc:
    'Activities, Services, Receiver und Provider pro App mit ihrem Aktiviert-Status — ein/aus auf der Root-Ebene.',
  hub_fw_name: 'Firewall & Paketsteuerung',
  hub_fw_desc:
    'Sieh, was gerade vom Netzwerk blockiert ist — auf der Root-Ebene oder der lokalen VPN-Ebene.',
  hub_trackers_name: 'Tracker-Scan',
  hub_trackers_desc:
    'Finde die Analyse- und Werbe-SDKs in deinen installierten Apps (Exodus-Privacy-Datenbank).',
  hub_cleanup_name: 'Speicherbereinigung',
  hub_cleanup_desc: 'Freigabefähiger Cache pro App — nur cache-seitig, nie App-Daten.',
  hub_corpses_name: 'CorpseFinder',
  hub_corpses_desc: 'Übrig gebliebene Daten deinstallierter Apps, mit Größe. Schreibgeschützt.',
  hub_privacy_name: 'Privacy Lockdown',
  hub_privacy_desc:
    'Funk und Sensoren aus bei Sperre, an bei Entsperren — plus manuelle Kamera/Mikrofon-Schalter.',
  hub_rootrom_name: 'Root & ROM',
  hub_rootrom_desc: 'Root- und ROM-Fakten, Anleitungen, Gerätezustand und der Rootz-Installer.',
  hub_scan_name: 'Integritäts-Audit',
  hub_scan_desc: 'Bootloader-Zustand, Root-Vorhandensein und die abgeleitete Integritätsnote.',
  hub_switch_sheet_title: 'rootzd zu einem anderen Konto wechseln?',
  hub_switch_sheet_married:
    'Der Daemon wechselt von {from} zu {to}: Er koppelt zuerst (nichts ändert sich, außer das neue Konto akzeptiert), archiviert die alte Identität und startet seine Relay-Lane neu. Die Änderung wird audit-protokolliert.',
  hub_switch_sheet_fresh:
    'Der Daemon erstellt eine FRISCHE Geräte-Identität für die Nummer oben: Er koppelt zuerst (nichts ändert sich, außer das neue Konto akzeptiert), archiviert die alte Identität und startet seine Relay-Lane neu. Die Änderung wird audit-protokolliert.',
  hub_switch_to_fallback: 'die Nummer oben',
  hub_switch_sheet_confirm: 'Wechseln',

  // Root & ROM
  rootrom_title: 'Root & ROM',
  rootrom_intro: 'Erweiterte Funktionen. PRO-Werkzeuge brauchen Zeitguthaben auf deinem Konto.',
  rootrom_scan_name: 'Integritäts-Audit',
  rootrom_scan_desc: 'Bootloader-Zustand, Root-Vorhandensein und die abgeleitete Integritätsnote prüfen.',
  rootrom_rooting_name: 'Rooting-Anleitung',
  rootrom_rooting_desc: 'Was Rooting bewirkt und was es dich kostet.',
  rootrom_boot_name: 'Bootloader-Anleitung',
  rootrom_boot_desc: 'Wie du den Bootloader-Status deines Geräts liest.',
  rootrom_logcat_name: 'Logcat-Anleitung',
  rootrom_logcat_desc: 'Was logcat ist und wann du es liest.',
  rootrom_health_panel: 'Gerätezustand',
  rootrom_health_name: 'Zustandsmonitor',
  rootrom_health_ready: 'Akku {pct}% · {temp}°C · {state}',
  rootrom_health_no_temp: 'Akku {pct}% · {state}',
  rootrom_health_reading: 'Lese Akkuzustand…',
  rootrom_storage_name: 'Speichermanager',
  rootrom_storage_ready: '{used} von {total} auf diesem Gerät belegt.',
  rootrom_storage_reading: 'Lese Gerätespeicher…',
  rootrom_rootz_panel: 'Rootz',
  rootrom_rootz_installed_name: 'Rootz installiert',
  rootrom_rootz_install_name: 'Rootz installieren',
  rootrom_rootz_installed_desc: 'Version {version} ist auf diesem Telefon installiert.',
  rootrom_rootz_unknown: 'unbekannt',
  rootrom_rootz_install_desc: 'Die Rootz-Relay-App herunterladen und installieren (separat signiertes APK).',
  rootrom_rootz_downloading: 'Rootz-APK wird heruntergeladen…',
  rootrom_rootz_allow:
    'Erlaube „Unbekannte Apps installieren" für Root My Android, wenn gefragt, dann tippe erneut.',
  rootrom_rootz_open_name: 'Rootz öffnen',
  rootrom_rootz_open_desc: 'Öffne die Relay-Daemon-App auf diesem Telefon.',

  // CorpseFinder
  corpses_title: 'CorpseFinder',
  corpses_intro: 'Zurückgelassene Verzeichnisse deinstallierter Apps — mit Größe, schreibgeschützt.',
  corpses_retry: 'Rest-Scan mit Root erneut versuchen (rootzd)',
  corpses_panel: 'CorpseFinder',
  corpses_row: 'Überbleibsel, deinstallierte Apps',
  corpses_scope_data: 'App-Daten',
  corpses_scope_de: 'geräteverschlüsselte Daten',
  corpses_scope_app: 'APK-Staging',
  corpses_scope_extdata: 'externe Daten',
  corpses_scope_obb: 'OBB-Erweiterungen',
  corpses_none: 'Keine Überbleibsel — dieses Telefon ist sauber.',
  corpses_note:
    'Verzeichnisse, die von Apps hinterlassen wurden, die nicht mehr installiert sind (App-Daten, geräteverschlüsselte Daten, APK-Staging, extern). Das ist vorerst ein schreibgeschützter Bericht — nichts wird hier je gelöscht.',
  corpses_need_root:
    'Um Überbleibsel deinstallierter Apps zu finden, wird Root mit dem rootzd-Modul benötigt. Ohne Root kann eine App die privaten Speicher anderer Apps oder die App-Staging-Verzeichnisse nicht sehen.',

  // Disk cleanup
  cleanup_title: 'Speicherbereinigung',
  cleanup_intro:
    'Freigabefähiger Cache auf diesem Telefon — pro App bereinigt über die rootzd-Operation (Root), nur cache-seitig.',
  cleanup_retry: 'Cache-Zustand mit Root erneut laden (rootzd)',
  cleanup_panel: 'Speicherbereinigung',
  cleanup_row_all: 'Cache, alle Apps',
  cleanup_clearing: 'Bereinige…',
  cleanup_note:
    'Nur die Inhalte der Cache- und Code-Cache-Verzeichnisse einer App werden je gelöscht — App-Daten, Einstellungen, Konten und Dateien werden nie berührt (nie `pm clear`). Die App baut ihren Cache beim Lauf wieder auf. Tippe auf eine Zeile, um den Cache dieser App zu leeren.',
  cleanup_need_root:
    'Pro-App-Cache-Bereinigung braucht Root mit dem rootzd-Modul. Ohne Root kann eine App den Cache einer anderen App nicht leeren; Androids eigener Weg ist App-Info → Speicher → Cache leeren.',
  cleanup_confirm_title: 'Cache von {label} leeren?',
  cleanup_confirm_msg:
    'Gibt {size} frei, indem nur die Inhalte der Cache- und Code-Cache-Verzeichnisse der App gelöscht werden. App-Daten, Einstellungen, Konten und Dateien werden nie berührt — die Cache/Daten-Grenze wird von der rootzd-Operation selbst durchgesetzt, und die App baut ihren Cache beim Lauf wieder auf.',
  cleanup_confirm_label: 'Cache leeren',
  cleanup_freed: '{size} von {label} freigegeben.',
  cleanup_failed: 'Cache-Leeren für {label} fehlgeschlagen — ist Root gewährt?',
  cleanup_a11y: 'Cache für {label} leeren',

  // Tracker scan
  trackers_title: 'Tracker-Scan',
  trackers_intro:
    'Finde die Analyse- und Werbe-SDKs in deinen installierten Apps, abgeglichen mit der öffentlichen Exodus-Privacy-Datenbank. Der Scan läuft auf dem Gerät — nichts wird hochgeladen.',
  trackers_db_panel: 'Tracker-Datenbank',
  trackers_db_signatures: 'Signaturen',
  trackers_db_source: 'Quelle',
  trackers_db_source_default: 'Exodus Privacy',
  trackers_db_license: 'Lizenz',
  trackers_db_version: 'Version',
  trackers_db_status: 'Status',
  trackers_status_loading: 'Lädt…',
  trackers_status_failed: 'Konnte nicht laden — Verbindung prüfen',
  trackers_status_not_loaded: 'Nicht geladen',
  trackers_retry: 'Erneut versuchen',
  trackers_scan_panel: 'Scan',
  trackers_scan_btn: 'Nutzer-Apps scannen',
  trackers_scanning: 'Scanne…',
  trackers_scan_note: 'Scannt den Code jeder installierten Nutzer-App (keine System-Apps).',
  trackers_scan_note_busy: 'Lese den Code jeder installierten Nutzer-App — das kann eine Minute dauern.',
  trackers_scanned: 'Gescannte Apps',
  trackers_with: 'Mit Trackern',
  trackers_clean: 'Sauber',
  trackers_unreadable: 'Nicht lesbar',
  trackers_none_found: 'Keine bekannten Tracker-Signaturen in einer gescannten App gefunden.',
  trackers_found_one: 'Tracker gefunden (1 App)',
  trackers_found_panel: 'Tracker gefunden ({n} Apps)',
  trackers_this_app: ' (diese App)',
  trackers_count_one: '{n} Tracker',
  trackers_count: '{n} Tracker',
  trackers_footer: 'Tracker-Datenbank: Exodus Privacy (AGPL-3.0) · exodus-privacy.eu.org',

  // Firewall
  firewall_title: 'Firewall',
  firewall_intro:
    'Netzwerksteuerung pro App — Root (rootzd) oder die lokale VPN-Ebene ohne Root, je nachdem, was dieses Telefon hat.',
  firewall_status_panel: 'Status',
  firewall_tier: 'Ebene',
  firewall_tier_root: 'Root — rootzd (übersteht Neustarts)',
  firewall_tier_vpn: 'lokales VPN (ohne Root)',
  firewall_tier_vpn_off: 'lokales VPN (nicht aktiv)',
  firewall_active_network: 'Aktives Netzwerk',
  firewall_net_wifi: 'WLAN',
  firewall_net_cell: 'Mobilfunk',
  firewall_net_other: 'Andere / keine',
  firewall_blocked_now: 'Gerade blockiert',
  firewall_blocked_one: '1 App',
  firewall_blocked_count: '{n} Apps',
  firewall_root_note:
    'Ein uid-bezogenes REJECT auf IPv4 und IPv6, geschrieben von der eigens gebauten rootzd-Operation — nie eine rohe iptables-Zeile. Blocken gilt pro Linux-User-ID: Apps, die sich eine UID teilen, teilen ein Urteil (de1984-Review-Lektion).',
  firewall_vpn_note:
    'Kein Root mit rootzd — die Ebene ohne Root betreibt ein lokales VPN auf diesem Telefon (blockierter Traffic wird in den Tunnel dieser App geroutet und dort verworfen). Android zeigt einen VPN-Schlüssel, solange blockiert wird.',
  firewall_vpn_active_one: 'VPN-Lane aktiv: {blocked} blockiert, {packets} Paket verworfen.',
  firewall_vpn_active: 'VPN-Lane aktiv: {blocked} blockiert, {packets} Pakete verworfen.',
  firewall_vpn_armed:
    'Die Blockliste ist scharf, aber das VPN setzt nicht durch — erteile die VPN-Berechtigung im Systemdialog und blocke dann eine App erneut über ihr App-Manager-Panel.',
  firewall_scoped_note:
    'Bereichsregeln folgen dem Telefon über Netzwerke hinweg — das VPN wartet scharf, solange das aktive Netzwerk keine Bereichsregel hat.',
  firewall_lockdown_note:
    'Wenn Androids VPN-Einstellungen „Verbindungen ohne VPN blockieren" (Lockdown) für diese App zeigen, schalte es AUS: Dieses VPN routet nur blockierte Apps durch den Tunnel, und Lockdown würde stattdessen jede erlaubte App abschneiden.',
  firewall_retry: 'Firewall-Zustand mit Root erneut laden (rootzd)',
  firewall_blocked_panel: 'Blockierte Apps ({n})',
  firewall_blocked_empty:
    'Nichts ist blockiert. Öffne das Panel einer App im App Manager und nutze das Netzwerk-Panel zum Blocken.',
  firewall_scope_any: 'alle Netzwerke',
  firewall_scope_wifi: 'nur WLAN',
  firewall_scope_cell: 'nur Mobilfunk',
  firewall_unblock: 'Entblocken',
  firewall_a11y_remove: 'Netzwerkblock für {label} entfernen',

  // Components
  comp_title: 'Komponenten',
  comp_intro:
    'Jede Activity, jeder Service, Receiver und Provider jeder installierten App, mit Aktiviert-Status. Durchsuchen ist frei; Umschalten braucht die Root-Ebene.',
  comp_search: 'Apps suchen…',
  comp_refresh: 'Aktualisieren',
  comp_refresh_a11y: 'App-Liste aktualisieren',
  comp_reading_apps: 'Lese installierte Apps…',
  comp_no_match: 'Keine Apps passen.',
  comp_apps_a11y: 'Komponenten von {label}',
  comp_back_hub: 'Geräte-Hub',
  comp_back_all: 'Alle Apps',
  comp_kind_activities: 'Activities',
  comp_kind_services: 'Services',
  comp_kind_receivers: 'Receiver',
  comp_kind_providers: 'Provider',
  comp_need_root:
    'Komponenten umzuschalten braucht Root mit dem rootzd-Modul — Durchsuchen geht auch ohne.',
  comp_reason_enable:
    'pm enable über die rootzd-Operation — der Wiederherstellungspfad, nie verweigert. Die Komponente läuft wieder.',
  comp_reason_disable:
    'pm disable über die rootzd-Operation — die Komponente stoppt, bis sie wieder aktiviert wird.',
  comp_failed: 'rootzd fehlgeschlagen: {error}',
  comp_reading: 'Lese Komponenten…',
  comp_unreadable: 'Komponenten dieser App konnten nicht gelesen werden.',
  comp_kind_a11y: 'Komponente {name}, {state}',
  comp_sheet_disable: 'Diese Komponente deaktivieren?',
  comp_sheet_enable: 'Diese Komponente wieder aktivieren?',
  comp_sheet_disable_btn: 'Deaktivieren',
  comp_sheet_enable_btn: 'Wieder aktivieren',

  // Privacy Lockdown
  privacy_title: 'Privacy Lockdown',
  privacy_intro:
    'Funk und Sensoren aus, wenn der Bildschirm sperrt, wieder an beim Entsperren — und du kannst jede davon jederzeit selbst umschalten.',
  privacy_panel_now: 'Gerade jetzt',
  privacy_reading: 'Lese Zustände…',
  privacy_saver_charging_note:
    'Der Energiesparmodus greift nur im Akkubetrieb — beim Laden lässt sich der Schalter nicht aktivieren (auf diesem Android-Build gemessen).',
  privacy_panel_manual: 'Manuelle Schalter',
  privacy_manual_note:
    'Lokale Schreibvorgänge brauchen rootzd (Root-Ebene). Ohne Root laufen dieselben Schalter über die Relay-Lane — jeder einzelne von dir auf diesem Telefon bestätigt.',
  privacy_manual_standing: 'Manueller Dauerschalter — nie Teil der Sperr-Automatisierung.',
  privacy_toggle_a11y: '{label} umschalten',
  privacy_panel_automation: 'Sperr-Automatisierung',
  privacy_automation_note:
    'Wenn der Bildschirm sperrt, geht jeder ausgewählte Schalter aus (der Energiesparmodus geht an); beim Entsperren kehren sie zurück (Sparer aus). Kamera- und Mikrofon-Datenschutz sind ausgenommen — sie können sich bei gesperrtem Bildschirm auf diesem Android-Build nicht ändern (gemessen).',
  privacy_automation_a11y: 'Automatisierung {label}',
  privacy_at_lock: '✓ bei Sperre',
  privacy_off: 'aus',
  privacy_on: 'an',
  privacy_override_confirmed: 'Direkte Überschreibung bestätigt.',
  privacy_save_a11y: 'Automatisierungsprofil speichern',
  privacy_save: 'Automatisierungsprofil speichern',
  privacy_saved: 'Automatisierungsprofil gespeichert',
  privacy_saved_override: 'Automatisierungsprofil mit der Relay-Cut-Überschreibung gespeichert',
  privacy_save_failed: 'Konnte nicht speichern: {error}',
  privacy_notice: '{label} {state}',
  privacy_write_failed: 'Konnte {label} nicht schreiben: {error}',
  privacy_last_run: 'Letzter Lauf: {mode} — {applied}{failed}',
  privacy_mode_locked: 'gesperrt',
  privacy_mode_unlocked: 'entsperrt',
  privacy_nothing: 'nichts anzuwenden',
  privacy_failed_suffix: ' (fehlgeschlagen: {list})',
  privacy_confirm_title: '{label} {state}',
  privacy_confirm_msg: '{desc} Fortfahren?',
  privacy_confirm_label: '{state} schalten',
  privacy_cut_title: 'Relay-Cut-Überschreibung',
  privacy_cut_msg: '{warning} Dieses Profil trotzdem speichern?',
  privacy_cut_confirm: 'Überschreiben und speichern',

  // Files
  files_title: 'Dateien',
  files_intro:
    'Durchsuche dieses Telefon — Root-Ebene mit vollen Datei-Fakten oder der Speicherbaum, den du gewährst. Schreibgeschützt: nichts wird je bearbeitet oder gelöscht.',
  files_lane_root_a11y: 'Mit Root durchsuchen',
  files_lane_saf_a11y: 'Deinen Speicher durchsuchen',
  files_lane_root_label: 'System (Root)',
  files_lane_root_off: 'System — braucht rootzd',
  files_lane_saf_label: 'Dein Speicher (ohne Root)',
  files_root_needed:
    'Die Root-Ebene braucht Root mit dem rootzd-Modul. Ohne Root kann eine App Systempfade oder die privaten Speicher anderer Apps nicht lesen — nutze stattdessen die Speicher-Ebene.',
  files_saf_pick_intro:
    'Wähle den Speicher zum Durchsuchen — Android öffnet seinen eigenen Picker und merkt sich deine Wahl. Nur dieser Baum ist je sichtbar; widerrufe ihn jederzeit in den Systemeinstellungen.',
  files_saf_choose: 'Ordner wählen',
  files_saf_picking: 'Öffne Picker…',
  files_saf_choose_a11y: 'Ordner im System-Picker wählen',
  files_saf_browsing:
    'Du durchsuchst den Baum, den du im System-Picker gewährt hast. Widerrufe oder ändere ihn unter Android-Einstellungen → Apps → Root My Android.',
  files_go_to: 'Zu {label}',
  files_up: '↑ Hoch',
  files_up_a11y: 'Zum übergeordneten Ordner',
  files_list_error: '{error} Zum erneuten Versuchen tippen.',
  files_retry_a11y: 'Auflistung erneut versuchen',
  files_list_failed: 'Auflistung fehlgeschlagen — der Pfad konnte nicht gelesen werden.',
  files_list_failed_short: 'Auflistung fehlgeschlagen.',
  files_reading_path: 'Lese {path}…',
  files_nothing: 'Noch nichts geladen.',
  files_empty: 'Dieser Ordner ist leer.',
  files_open_folder_a11y: 'Ordner {name} öffnen',
  files_details_a11y: 'Details für {name}',
  files_unknown_target: 'unbekanntes Ziel',
  files_footer:
    'Schreibgeschützter Explorer: ansehen und prüfen, nie verändern. Vorschauen lesen die ersten 256 KiB einer Datei. Nichts hier wird je zu einem anderen Gerät übertragen oder bearbeitet.',
  files_panel_file: 'Datei',
  files_path: 'Pfad',
  files_type: 'Typ',
  files_size: 'Größe',
  files_modified: 'Geändert',
  files_mode: 'Modus',
  files_owner: 'Besitzer',
  files_type_folder: 'Ordner',
  files_type_file: 'Datei',
  files_type_symlink: 'Symlink → {target}',
  files_preview_a11y: '{name} als Text ansehen',
  files_preview_btn: 'Textvorschau (erste 256 KiB)',
  files_reading: 'Lese…',
  files_large_note:
    'Diese Datei ist {size} — nur die ersten 256 KiB werden gelesen, und große Vorschauen können einen Moment dauern.',
  files_preview_meta:
    'Auf diesem Gerät als UTF-8 dekodiert; ungültige Sequenzen erscheinen als �. Die Bytes verlassen das Telefon nie.',
  files_binary: 'Binärdatei — keine Textvorschau (ein NUL-Byte wurde in den ersten 512 Bytes gefunden).',
  files_preview_failed: 'Die Vorschau konnte auf diesem Gerät nicht gelesen werden.',
  files_symlink_note:
    'Symlinks werden aufgelistet, aber in v1 nie verfolgt oder gelesen — das oben gezeigte Ziel ist der Ort, wohin sie zeigen.',

  // App Manager
  am_title: 'App Manager',
  am_intro: 'Jede installierte App auf diesem Telefon, schreibgeschützt.',
  am_sizes_ok: 'App-Datengrößen werden einmalig über rootzd gelesen (Root).',
  am_sizes_need_root: 'Pro-App-Datengrößen brauchen Root mit dem rootzd-Modul.',
  am_badge_installed: '{n} installiert',
  am_badge_user: '{n} Nutzer',
  am_badge_system: '{n} System',
  am_badge_updated: '{n} aktualisiert System',
  am_retry: 'Datengrößen und Firewall-Zustand mit Root erneut laden (rootzd)',
  am_search: 'Apps suchen…',
  am_list_failed: 'Installierte Apps konnten auf diesem Gerät nicht gelesen werden.',
  am_reading: 'Lese installierte Apps…',
  am_details_a11y: 'Details für {label}',
  am_blocked: 'blockiert',
  am_no_match: 'Keine Apps passen zu „{query}".',
  am_reading_details: 'Lese App-Details…',
  am_panel_package: 'Paket',
  am_row_package: 'Paket',
  am_row_version: 'Version',
  am_row_installed: 'Installiert',
  am_row_updated: 'Aktualisiert',
  am_row_installer: 'Installer',
  am_installer_unknown: 'gesideloaded / unbekannt',
  am_row_target_sdk: 'Target SDK',
  am_row_flags: 'Flags',
  am_flag_updated_system: 'aktualisiertes System',
  am_flag_system: 'System',
  am_flag_user: 'Nutzer',
  am_flag_disabled: 'deaktiviert',
  am_flag_this_app: 'diese App',
  am_panel_sizes: 'Größen',
  am_row_apk: 'APK',
  am_row_data: 'App-Daten',
  am_row_cache: 'Cache',
  am_row_code_cache: 'Code-Cache',
  am_unknown_no_root: 'unbekannt (ohne Root)',
  am_none: 'keine',
  am_clear_cache_frees: 'Cache leeren (gibt {size} frei)',
  am_cache_note:
    'Löscht nur die Inhalte der Cache- und Code-Cache-Verzeichnisse dieser App (rootzd-Operation) — App-Daten, Einstellungen, Konten und Dateien werden nie berührt. Die App baut ihren Cache beim Lauf wieder auf.',
  am_sizes_need_root_note:
    'Daten-, Cache- und Code-Cache-Größen werden über das rootzd-Modul gelesen (Root). Ohne Root kann eine App den privaten Speicher einer anderen App nicht sehen — das OS bietet keine API dafür, also bleiben diese Felder unbekannt statt geschätzt. Androids eigener Cache-Leer-Pfad ohne Root: App-Info → Speicher → Cache leeren.',
  am_panel_network: 'Netzwerk',
  am_row_blocked: 'Blockiert ({scope})',
  am_yes_blocked: 'ja (IPv4 + IPv6)',
  am_no: 'nein',
  am_family_note:
    'Die Root-My-Android-App-Familie ist nie blockierbar — sie zu blockieren würde dieser App ihre eigenen API-, Backup- und Relay-Routen kappen (Self-Lockout-Invariante; auf jeder Ebene durchgesetzt, nicht nur hier versteckt).',
  am_scope_all_word: 'alle-Netzwerke',
  am_all_access: 'voller Netzwerkzugriff',
  am_scope_a11y: 'Netzwerkbereich {scope}',
  am_scope_all_short: 'Alle',
  am_remove_block_a11y: '{scope}-Netzwerkblock für {label} entfernen',
  am_block_a11y: '{scope} für {label} blockieren',
  am_remove_block: 'Netzwerkblock entfernen',
  am_remove_block_scoped: 'Nur-{net}-Block entfernen',
  am_block_all: 'Allen Netzwerkzugriff blockieren',
  am_block_scoped: 'Nur bei {net} blockieren',
  am_fw_root_note:
    'Führt die eigens gebaute rootzd-Firewall-Operation aus (Root): ein uid-bezogenes REJECT auf IPv4 und IPv6. Der Block übersteht Neustarts.',
  am_fw_vpn_note:
    'Betreibt ein lokales VPN auf diesem Telefon (ohne Root): der Traffic blockierter Apps wird in den Tunnel dieser App geroutet und dort verworfen. Android zeigt einen VPN-Schlüssel, solange blockiert wird; das erste Blocken fragt nach der VPN-Berechtigung in einem Systemdialog.',
  am_uid_note:
    'Blocken gilt pro Linux-User-ID — Apps, die sich eine UID teilen, teilen ein Urteil (de1984-Review-Lektion).',
  am_vpn_armed:
    'Die Blockliste ist scharf, aber das VPN setzt nicht durch — erteile die VPN-Berechtigung im Systemdialog und tippe dann erneut auf Blockieren.',
  am_scoped_follow:
    'WLAN- und Mobilfunk-Bereichsregeln folgen dem Telefon über Netzwerke (jetzt aktiv: {net}); das VPN wartet scharf, wenn das aktive Netzwerk keine Bereichsregel hat.',
  am_net_other: 'andere',
  am_panel_perms: 'Deklarierte Berechtigungen ({n})',
  am_no_perms: 'Keine Berechtigungen deklariert.',
  am_perms_note:
    'Nur Manifest-deklariert — ob einer App eine Berechtigung tatsächlich gewährt wurde, kann eine andere App nicht lesen.',
  am_open_app_info: 'System-App-Info öffnen',
  am_reenable: 'Diese App wieder aktivieren',
  am_reenable_a11y: '{label} wieder aktivieren',
  am_reenable_note: 'pm enable über die rootzd-Operation — der Wiederherstellungspfad wird nie verweigert.',
  am_disable: 'Diese App deaktivieren…',
  am_disable_a11y: '{label} deaktivieren',
  am_disable_note:
    'pm disable-user über die rootzd-Operation, mit deinem Tipp hier als Bestätigung. Die Root-My-Android-Familie, der aktuelle Launcher und Kern-Systemkomponenten sind nie deaktivierbar.',
  am_never_family: 'Die Root-My-Android-App-Familie ist nie deaktivierbar.',
  am_never_core: 'Kern-Systemkomponenten (Framework, System UI, Telefonie) sind nie deaktivierbar.',
  am_never_launcher: 'Der aktuelle Standard-Launcher ist nie deaktivierbar.',
  am_pkg_control_need_root: 'Paketsteuerung (deaktivieren/aktivieren) braucht Root mit dem rootzd-Modul.',
  am_force_stop: 'Erzwungen beenden',
  am_force_stop_a11y: '{label} erzwungen beenden',
  am_force_stop_note:
    'am force-stop über die rootzd-Operation — beendet die App sofort (ungespeicherter Zustand in ihr geht verloren); sie startet frisch beim nächsten Öffnen. Die Root-My-Android-Familie, der aktuelle Launcher und Kern-Systemkomponenten sind nie erzwungen beendbar.',
  am_confirm_disable_title: '{label} deaktivieren?',
  am_confirm_disable_msg:
    'Die App verschwindet aus dem Launcher und läuft nicht mehr. Funktionen, Benachrichtigungen und damit verbundene Konten funktionieren nicht mehr. Du kannst sie jederzeit über diesen Bildschirm wieder aktivieren.',
  am_confirm_disable_label: 'Deaktivieren',
  am_confirm_stop_title: '{label} erzwungen beenden?',
  am_confirm_stop_msg:
    'Die App wird sofort beendet — jeder ungespeicherte Zustand in ihr geht verloren. Sie startet normal beim nächsten Öffnen; nichts auf dem Datenträger wird berührt.',
  am_confirm_stop_label: 'Erzwungen beenden',
  am_uninstall: 'Deinstallieren…',
  am_uninstall_a11y: '{label} deinstallieren',
  am_uninstall_note:
    'Öffnet den Deinstallationsdialog des Systems — du bestätigst (oder brichst ab). Diese App entfernt nie selbst ein Paket.',
  am_own_app: 'Das ist die Root-My-Android-App selbst.',
  am_system_no_uninstall:
    'System-Apps können von hier nicht deinstalliert werden; „System-App-Info öffnen" zeigt jede Option, die das OS anbietet.',
  hub_clients_name: 'Sync-Clients',
  hub_clients_desc:
    'Jeden Client, der mit diesem Gerät syncen will, hier genehmigen oder ablehnen — die Entscheidung fällt auf dem Telefon.',
  clients_title: 'Sync-Clients',
  clients_intro:
    'Jeder Client, der mit diesem Gerät syncen will, fragt zuerst hier. Nichts wird ohne deine Zustimmung auf diesem Telefon überbrückt.',
  clients_unavailable_title: 'rootzd nicht erreichbar',
  clients_state: 'Status',
  clients_loading: 'Lese die Client-Liste von rootzd…',
  clients_unavailable:
    'rootzd hat nicht geantwortet. Läuft der Daemon und ist Root aktiviert?',
  clients_pending_title: 'Warten auf deine Zustimmung',
  clients_pending_empty: 'Gerade wartet kein Client.',
  clients_known_title: 'Genehmigte Clients',
  clients_known_empty: 'Noch keine Clients genehmigt.',
  clients_name: 'Client',
  clients_type: 'Typ',
  clients_id: 'Schlüssel-ID',
  clients_left: 'Du hast',
  clients_left_val: '{n}s zum Entscheiden (danach schließt es fehl)',
  clients_approve: 'Genehmigen',
  clients_deny: 'Ablehnen',
  clients_working: 'Wird ausgeführt…',
  clients_prompt_every: 'Bei jeder Verbindung nachfragen',
  clients_prompt_every_desc:
    'Standard: nur NEUE Clients fragen nach — genehmigte verbinden sich still. Aktiviert: jede Verbindung fragt dich erneut, auch bei genehmigten Clients.',
  clients_on: 'AN',
  clients_off: 'AUS',
  clients_prompt_arm: 'Zustimmung bei jeder Verbindung verlangen',
  clients_prompt_restore: 'Standard wiederherstellen (nur neue Clients)',
  clients_forget: 'Alle Clients vergessen',
  clients_approve_sheet_title: 'Diesen Client genehmigen?',
  clients_approve_sheet_msg:
    'Genehmigen lässt diesen Client ohne erneutes Nachfragen syncen — bis du alle Clients vergisst. Ablehnen schließt nur diese Anfrage; nach kurzer Abkühlzeit kann er erneut fragen.',
  clients_forget_sheet_title: 'Jeden genehmigten Client vergessen?',
  clients_forget_sheet_msg:
    'Jeder genehmigte Client wird gelöscht und jede wartende Anfrage abgelehnt. Jeder Client muss bei seiner nächsten Verbindung erneut genehmigt werden.',
};
