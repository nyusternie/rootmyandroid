/**
 * apps/android/i18n/ar.ts — the Arabic dictionary, the FIRST RTL locale
 * (owner order 2026-12-21 evening: "I WANT TO SEE RTL IN A LANGUAGE
 * THAT USES IT"). Machine best-effort MSA per the no-native-review
 * ruling; native review invited publicly once the platform wave lands.
 *
 * THE PARITY LAW: typed `typeof en` — completeness and exact key-set
 * are COMPILER-ENFORCED. Every {token} MUST survive translation
 * verbatim (the runtime interpolates; a lost token renders literal).
 *
 * COPY LAWS carried: LITE/PRO ALL CAPS; money with EXPLICIT decimals
 * ($5.00 verbatim — USD amounts not reformatted); the GURU rate line
 * verbatim 1.00 GURU = $1.00 USD; the brand glossary do-not-translate
 * (GURU · Rootz · Guardian Angel · Sage · The Elder · rootzd ·
 * CorpseFinder · Terminal Editor · Log Analysis · Root My Android);
 * no "اشتراك" (the r.25 dead word, Arabic arm); tech terms the Arabic
 * Android community keeps Latin stay Latin (root · bootloader · APK ·
 * QR · VPN · Wi-Fi · SDK · ABI · OBB · getprop · logcat · shell
 * command names); Western digits (runtime-interpolated values are
 * Western — the dictionary stays consistent with them).
 *
 * RTL notes: with allowRTL wired (commit 30db693) an ar system locale
 * mirrors the layout AND renders these strings right-to-left. This
 * file is the TEXT half of the RTL/AR phase; the glyph audit LANDED
 * 2026-12-21 before the RTL release shipped: chevrons/back-marks/
 * directory triangles are direction-aware via chevronFor/backMarkFor/
 * dirMarkFor (i18n/index.ts), '↑ Up' stays as-is (vertical glyph —
 * no horizontal direction to mirror), and the copy arrows follow each
 * locale's reading order (en/es menu paths use '→', Arabic uses '←').
 *
 * @format
 */

import { en } from './en';

export const ar: typeof en = {
  // ── shared.tsx: the plan catalog ──────────────────────────────────
  plan_guardian_lite_label: 'Guardian Angel LITE',
  plan_guardian_lite_price: '$5.00',
  plan_guardian_lite_period: '30 يومًا',
  plan_guardian_lite_f1: 'قراءة التطبيقات المثبتة',
  plan_guardian_lite_f2: 'قراءة الرسائل',
  plan_guardian_lite_f3: 'نسخ احتياطية سحابية مشفّرة لمدة 72 ساعة (5 GB)',
  plan_guardian_lite_f4: 'تغطية حتى جهازين',
  plan_guardian_pro_label: 'Guardian Angel PRO',
  plan_guardian_pro_price: '$30.00',
  plan_guardian_pro_period: '365 يومًا',
  plan_guardian_pro_f1: 'كل ما في LITE',
  plan_guardian_pro_f2: 'قراءة سجل المكالمات',
  plan_guardian_pro_f3: 'عرض الصور والوسائط',
  plan_guardian_pro_f4: 'عرض الكاميرا / الفيديو',
  plan_guardian_pro_f5: 'نسخ احتياطية سحابية مشفّرة دائمة (5 GB)',
  plan_guardian_pro_f6: 'تغطية حتى 5 أجهزة',
  plan_rootz_lite_label: 'Rootz LITE',
  plan_rootz_lite_price: '$2.00',
  plan_rootz_lite_period: '30 يومًا',
  plan_rootz_lite_f1: 'Metered Log Analysis',
  plan_rootz_lite_f2: 'Root health check',
  plan_rootz_pro_label: 'Rootz PRO',
  plan_rootz_pro_price: '$15.00',
  plan_rootz_pro_period: '365 يومًا',
  plan_rootz_pro_f1: 'Terminal Editor',
  plan_rootz_pro_f2: 'Log Analysis',

  // ── shared.tsx: TelemetryConsentSheet (posture A) ─────────────────
  consent_title: 'أغلق التطبيق بشكل غير متوقع',
  consent_body:
    'ساعدنا في إصلاح ذلك؟ كلا الخيارين مجهول، ومعطّل افتراضيًا، ويمكن تغييره في أي وقت من الإعدادات.',
  consent_crash: 'إرسال تقارير الأعطال المجهولة.',
  consent_usage: 'إرسال إحصاءات الاستخدام المجهولة.',
  consent_privacy: 'سياسة الخصوصية',
  consent_need: 'اختر خيارًا واحدًا على الأقل — أو انقر «ليس الآن».',
  consent_not_now: 'ليس الآن',
  consent_enable: 'تمكين',
  consent_a11y_dismiss: 'إغلاق طلب موافقة القياس عن بُعد',
  consent_a11y_privacy: 'فتح سياسة الخصوصية على الموقع',
  consent_a11y_not_now: 'ليس الآن',
  consent_a11y_enable: 'تمكين القياس عن بُعد المختار',

  // ── shared.tsx: ShareSheet ────────────────────────────────────────
  share_sheet_title: 'Root My Android',
  share_title: 'مستمتع بـ Root My Android؟',
  share_body: 'شاركنا — هذا يساعد أصحاب Android الآخرين على إيجادنا.',
  share_no_thanks: 'لا، شكرًا',
  share_share: 'مشاركة',
  share_a11y_dismiss: 'إغلاق اقتراح المشاركة',
  share_a11y_no_thanks: 'لا، شكرًا',
  share_a11y_share: 'مشاركة Root My Android',
  chip_guru_setup: 'إعداد',

  // ── shared.tsx: ConfirmSheet + Badge + BackRow ────────────────────
  confirm_cancel: 'إلغاء',
  learn_more: 'اعرف المزيد',
  acc_topup_title: 'الشحن',
  backups_sheet_title: 'النسخ المشفّرة',
  a11y_learn_more: 'المزيد عن {label}',
  acc_topup_short: 'اشحن على الويب: https://rootmyandroid.com/account',
  confirm_a11y_dismiss: 'إغلاق نافذة التأكيد',
  confirm_a11y_cancel: 'إلغاء التأكيد',
  badge_pro: 'PRO',
  back_a11y: 'العودة إلى {label}',

  // ── shared.tsx: useTrackers + useRootzInstaller ───────────────────
  trackers_db_failed: 'تعذّر تحميل قاعدة بيانات المتعقّبات. تحقق من اتصالك وحاول مجددًا.',
  trackers_scan_failed: 'فشل الفحص.',
  installer_unavailable: 'مثبّت Rootz غير متوفر في هذه النسخة.',
  installer_start_failed: 'تعذّر بدء تثبيت Rootz.',
  installer_not_installed: 'Rootz غير مثبّت بعد.',

  // ── App.tsx: UpdateSheet ──────────────────────────────────────────
  update_a11y_dismiss: 'إغلاق إشعار التحديث',
  update_title: 'يتوفر تحديث',
  update_version: 'الإصدار {version}',
  update_version_mb: ' — {mb} MB',
  update_scanner_pre_warn:
    'قد يعرض فاحص الأمان على هاتفك شاشة تحذير للتثبيت من خارج متاجر التطبيقات — حتى «قد يكون هذا التطبيق ضارًا». هذه الشاشة متوقعة؛ إذا ظهرت، انقر «التثبيت على أي حال» للمتابعة.',
  update_downloading: 'جارٍ تنزيل التحديث…',
  update_installer_opened: 'فُتح المثبّت — أكِّد التثبيت على الهاتف.',
  update_skip: 'تخطَّ هذا الإصدار',
  update_a11y_skip: 'تخطَّ هذا الإصدار',
  update_downloading_short: 'جارٍ التنزيل…',
  update_upgrade_now: 'التحديث الآن',
  update_a11y_upgrade: 'التحديث الآن',

  // ── App.tsx: shell ────────────────────────────────────────────────
  tab_scan: 'فحص',
  tab_device: 'الجهاز',
  tab_files: 'الملفات',
  account_title: 'الحساب',
  account_done: 'تم',
  a11y_qr: 'امسح رمز QR للمزامنة مع الويب',
  a11y_account: 'الحساب',
  about_title: 'حول',
  about_opensource: 'مفتوح المصدر (MIT)',
  about_website: 'الموقع',
  about_community: 'المجتمع',
  about_check_updates: 'التحقق من وجود تحديثات',
  about_version_dash: 'الإصدار —',
  about_version: 'الإصدار {version}',
  about_checking: 'جارٍ التحقق…',
  about_up_to_date: 'محدَّث ({version})',

  // ── App.tsx: the QR scanner modal ──────────────────────────────────
  qr_pair_title: 'إقران جهاز',
  qr_scan_title: 'امسح للمزامنة مع الويب',
  qr_close: 'إغلاق',
  qr_scanned: 'تم المسح',
  qr_save: 'حفظ كجهاز مقترن',
  qr_saved_note: 'يُخزَّن الجهاز على هذا الهاتف. لا يُرفع أي شيء.',
  qr_decode_note:
    'يُفكَّ الترميز على الجهاز. استخدم الحساب ← إقران جهاز جديد لحفظ الرمز كجهاز مقترن.',
  qr_hint: 'وجّه الكاميرا نحو رمز QR الذي يعرضه عميل الويب.',

  // ── ScanScreen ─────────────────────────────────────────────────────
  scan_title: 'فحص الجهاز',
  scan_intro: 'حلّل هذا الجهاز للتخطيط للـ root أو الترقية.\nالفحص مجاني!',
  scan_device_panel: 'الجهاز',
  scan_model: 'الطراز',
  scan_android: 'Android',
  scan_build: 'نسخة البناء',
  scan_bootloader: 'الـ Bootloader',
  scan_no_bootloader_props: 'لا يعرض الـ bootloader أي خصائص',
  scan_root_panel: 'حالة الـ root',
  scan_rooted: 'معروت',
  scan_yes: 'نعم',
  scan_no: 'لا',
  scan_integrity: 'السلامة',
  scan_integrity_note:
    'تُشتق السلامة من حالة الـ bootloader على الجهاز — وليست حكم Play Integrity.',
  scan_details_panel: 'تفاصيل البناء',
  scan_manufacturer: 'الشركة المصنّعة',
  scan_codename: 'الاسم الرمزي',
  scan_brand: 'العلامة التجارية',
  scan_hardware: 'العتاد',
  scan_abi: 'ABI',
  scan_build_tags: 'وسوم البناء',
  scan_security_patch: 'رقعة الأمان',
  scan_fingerprint: 'بصمة البناء',
  scan_age_unknown: 'العمر غير معروف',
  scan_age_days: 'عمره {days} يومًا',
  scan_unknown: 'غير معروف',

  // ── ScanScreen: the scan action + properties list ────────────────
  scan_run: 'تشغيل الفحص',
  scan_scanning: 'جارٍ الفحص…',
  scan_runs_note: 'يعمل الفحص على الجهاز.\nلا يُرسَل أي شيء قبل أن تختار النسخ الاحتياطي.',
  scan_failed: 'فشل الفحص على هذا الجهاز.',
  scan_props_all: 'خصائص الجهاز ({total})',
  scan_props_filtered: 'خصائص الجهاز ({shown} من {total})',
  scan_filter_ph: 'تصفية الخصائص…',
  scan_no_props: 'لا خصائص مطابقة.',
  scan_props_note: 'تفريغ getprop كامل، للقراءة فقط من الجهاز. لا شيء هنا يغادر الهاتف.',

  // ── ScanScreen: the backup audit + sync ───────────────────────────
  scan_audit_panel: 'تدقيق النسخ الاحتياطي',
  scan_audit_intro:
    'أي التطبيقات المثبتة يغطّيها النسخ الاحتياطي في Android، وأيّها انسحب كليًا. يُقرأ مباشرة من النظام — بلا root.',
  scan_run_audit: 'تشغيل تدقيق النسخ',
  scan_auditing: 'جارٍ التدقيق…',
  scan_audit_failed: 'فشل تدقيق النسخ الاحتياطي على هذا الجهاز.',
  scan_participating: 'مشاركة في النسخ الاحتياطي',
  scan_not_covered: 'غير مغطى إطلاقًا',
  scan_user_apps: 'تطبيقات طرف ثالث مثبتة',
  scan_opted_out: 'منسحبة من النسخ: {labels}',
  scan_opted_more: ' +{n} أخرى',
  scan_sync_intro: 'زامِن هذا التدقيق مع رقم حسابك لتشاهده في rootmyandroid.com/audit.',
  scan_account_ph: '1234 5678 9012 3456',
  scan_sync: 'مزامنة التدقيق مع الحساب',
  scan_syncing: 'جارٍت المزامنة…',
  scan_enter_account: 'أدخل رقم الحساب المكوّن من 16 رقمًا.',
  scan_synced: 'تمت المزامنة. التدقيق في حسابك — شاهده في rootmyandroid.com/audit.',
  scan_sync_404: 'الحساب غير موجود. تحقق من الرقم وحاول مجددًا.',
  scan_sync_400: 'هذا لا يبدو رقم حساب صالحًا من 16 رقمًا.',
  scan_sync_generic: 'تعذّرت مزامنة التدقيق. حاول مجددًا.',
  scan_sync_network: 'خطأ في الشبكة. هل الجهاز متصل؟',

  // ── AccountScreens: PlanSheet + the plan rows ─────────────────────
  plan_price_term: '{price} / {period}',
  plan_a11y_details: 'تفاصيل {label}',
  plan_sheet_no_renew: 'لا تجديد تلقائي — أضف الرصيد متى شئت.',
  plan_sheet_buy: 'للشراء: زُر https://rootmyandroid.com/account',
  plan_sheet_close: 'إغلاق',
  plan_sheet_a11y_dismiss: 'إغلاق تفاصيل الخطة',
  plan_sheet_a11y_close: 'إغلاق تفاصيل الخطة',

  // ── AccountScreens: AccountPanels ─────────────────────────────────
  acc_intro: 'رقم حساب من 16 رقمًا — بلا بريد، بلا كلمة مرور، بلا بيانات شخصية.',
  acc_your_panel: 'حسابك',
  acc_number: 'رقم الحساب',
  acc_entry_ph_saved: 'أدخل رقمًا آخر من 16 رقمًا',
  acc_entry_ph: '1234 5678 9012 3456',
  acc_switch_btn: 'التبديل إلى هذا الحساب',
  acc_use_btn: 'استخدام هذا الحساب',
  acc_switch_open: 'تغيير الحساب',
  acc_note_saved: 'هذا الرقم هو الاعتماد الوحيد — لا يمكن استعادته. يبقى على هذا الجهاز.',
  acc_note_none: 'لا حساب متصلًا بعد. الصق أعلاه رقمًا قائمًا من 16 رقمًا، أو أنشئ واحدًا أدناه.',
  acc_created: 'أُنشئ الحساب. دوِّن الرقم — لا يمكن استعادته.',
  acc_create_failed: 'تعذّر إنشاء الحساب. حاول مجددًا.',
  acc_network: 'خطأ في الشبكة. هل الجهاز متصل؟',
  acc_invalid_16: 'هذا لا يبدو رقم حساب صالحًا من 16 رقمًا.',
  acc_connected: 'تم اتصال الحساب.',
  acc_guru_panel: 'طاقة GURU',
  acc_guru_balance: 'GURU الخاص بي',
  acc_guru_units: '{balance} GURU',
  acc_guru_value: 'القيمة بالدولار',
  acc_guru_spent_label: 'أُنفِق على',
  acc_guru_spent: 'جولات الغورو المقيمين — Sage وThe Elder\n1.00 GURU = $1.00 USD',
  acc_guru_note: 'لا تجديد تلقائي ولا خصم تلقائي — اشحن متى شئت عبر https://rootmyandroid.com/guru',
  acc_plan_panel: 'وقت الخطة',
  acc_current_plan: 'الخطة الحالية',
  acc_time_remaining: 'الوقت المتبقي',
  acc_active_plans: 'الخطط النشطة',
  acc_none_yet: 'لا شيء بعد',
  acc_plan_time_note: 'وقت مسبق الدفع — أضف متى شئت، ولا يتجدد تلقائيًا أبدًا.',
  acc_plans_panel: 'الخطط',
  acc_pricing_note: 'قارن الخطط والميزات:\nhttps://rootmyandroid.com/pricing',
  acc_create_new: 'إنشاء حساب جديد',
  acc_creating: 'جارٍ الإنشاء…',
  acc_topup_note:
    'اشحن رصيدك على الويب: زُر https://rootmyandroid.com/account — الخطط ترقيات بمدة محددة، أضف الوقت متى شئت، بلا تجديد تلقائي وبلا بطاقة محفوظة. رقم حسابك هو الاعتماد الوحيد. احتفظ به — لا يمكن استعادته.',

  // ── AccountScreens: Diagnostics ────────────────────────────────────
  diag_panel: 'التشخيص',
  diag_crash: 'تقارير الأعطال',
  diag_usage: 'إحصاءات الاستخدام',
  diag_on: 'مفعّل',
  diag_off: 'معطّل',
  diag_a11y_crash: 'تبديل تقارير الأعطال المجهولة',
  diag_a11y_usage: 'تبديل إحصاءات الاستخدام المجهولة',
  diag_note_a:
    'كلاهما مجهول، ومعطّل افتراضيًا، ولا يتضمن أبدًا أرقام حسابات أو معرّفات جهاز. طالع ',
  diag_privacy_link: 'سياسة الخصوصية',
  diag_note_b: ' لمعرفة ما يُجمَع ومدة الاحتفاظ به.',

  // ── AccountScreens: account-switch / create-new ConfirmSheets ──────
  acc_switch_title: 'تبديل الحساب؟',
  acc_switch_msg:
    'يحوّل هذا جهازك من {from} إلى الرقم الجديد. حسابك الحالي لا يُحذف — خططه ورصيد GURU وأجهزته تبقى على خوادمنا، ويمكنك العودة إليه متى شئت بإدخال رقمه هنا مجددًا.',
  acc_switch_confirm: 'تبديل الحساب',
  acc_replace_title: 'استبدال هذا الحساب؟',
  acc_replace_msg_saved:
    'إنشاء حساب جديد يستبدل الرقم المخزَّن على هذا الجهاز. حسابك الحالي {tail} — بخططه ورصيد GURU وأجهزته — لا يُحذف، لكن هذا الجهاز لن يستطيع الوصول إليه ما لم تدوِّن الرقم أولًا.',
  acc_replace_msg_fresh:
    'سيُنشأ رقم حساب جديد من 16 رقمًا ويُخزَّن على هذا الجهاز. دوِّنه — لا يمكن استعادته.',
  acc_replace_confirm: 'إنشاء حساب جديد',

  // ── AccountScreens: BackupsPanels ──────────────────────────────────
  backups_intro:
    'مشفّرة على هذا الجهاز بمفتاح تملكه وحدك. لا نستطيع قراءتها أو استعادتها. مصدر مفتوح برخصة MIT — يمكن لأي أحد مراجعة التشفير في github.com/nyusternie/rootmyandroid.',
  backups_storage_panel: 'تخزين الجهاز',
  backups_used: 'المستخدَم',
  backups_free: 'المتاح',
  backups_total: 'الإجمالي',
  backups_panel: 'النسخ الاحتياطية ({n})',
  backups_account_storage: 'تخزين الحساب',
  backups_used_of: '{used} من {limit}',
  backups_empty:
    'لا نسخ احتياطية بعد. انقر «نسخة احتياطية جديدة» لتشفير لقطة تدقيق هذا الجهاز وحفظها في حسابك.',
  backups_this_device: 'هذا الجهاز',
  backups_meta_size: '{size} · مشفّرة',
  backups_meta_date: ' · {date}',
  backups_meta_expiry: ' · تنتهي خلال {h} ساعة — احتفظ بها للأبد مع Guardian PRO',
  backups_limit: 'بلغ الحساب حد التخزين.',
  backups_upload_failed: 'فشل رفع النسخة الاحتياطية.',
  backups_failed: 'فشلت النسخة الاحتياطية على هذا الجهاز.',
  backups_stored: 'حُفظت النسخة — مشفّرة على هذا الجهاز قبل الرفع.',
  backups_need_account: 'أنشئ أو أدخل رقم حساب أولًا (الحساب ← إنشاء حساب جديد).',
  backups_new: 'نسخة احتياطية جديدة',
  backups_encrypting: 'جارٍ التشفير…',

  // ── AccountScreens: InvitePanel ───────────────────────────────────
  invite_panel: 'ادعُ صديقًا',
  invite_code: 'رمز الدعوة الخاص بك',
  invite_earned: 'المكافآت المكتسبة',
  invite_earned_units: '{earned} GURU',
  invite_note:
    'عندما يربط صديقك رمزك، تُقيَّد مكافآت الإحالة لكما معًا مع اكتمال محطاته (أول فحص، ترقيات الخطط).',
  invite_share: 'مشاركة رابط الدعوة',
  invite_share_msg: 'رمز دعوتي في Root My Android: {code} — {link}',

  // ── AccountScreens: DevicesPanels ──────────────────────────────────
  devices_intro:
    'أجهزة مقترنة على هذا الهاتف. يُمسح رمز الإقران بالكاميرا ويُخزَّن على الجهاز — لا يُرفع أي شيء.',
  devices_panel: 'الأجهزة المقترنة ({n})',
  devices_empty:
    'لا أجهزة مقترنة بعد. انقر «إقران جهاز جديد» وامسح الرمز الذي يعرضه الجهاز أو عميل الويب.',
  devices_paired_at: 'أُقرن في {date}',
  devices_remove: 'إزالة',
  devices_pair_new: 'إقران جهاز جديد',
  devices_note: 'يخزّن الإقران الرمز الممسوح في هذا التطبيق فقط.\nأزِل جهازًا لنسيانه.',

  // ── Shared generic (wave-2 screens) ────────────────────────────────
  common_working: 'جارٍ العمل…',
  common_done: 'تم',
  common_unknown: 'غير معروف',

  // ── Device hub (DeviceHubScreen) ──────────────────────────────────
  hub_title: 'الجهاز',
  hub_intro:
    'كل شيء عن تطبيقات هذا الهاتف وتخزينه وتحكمه — حقائق للقراءة فقط، وأدوات بـ root حيث تتوفر.',
  hub_badge_apps: '{n} تطبيقًا',
  hub_badge_root: 'root عبر rootzd',
  hub_badge_no_rootzd: 'لا rootzd',
  hub_badge_vpn: 'جدار حماية VPN مفعّل',
  hub_badge_free: '{size} متاحة',
  hub_badge_battery: 'البطارية {n}%',
  hub_lanes_title: 'مسارات الـ relay',
  hub_lanes_app_account: 'حسابك في التطبيق',
  hub_lanes_not_set: 'غير مضبوط',
  hub_lanes_rootzd: 'هوية rootzd',
  hub_lanes_married_to: 'مرتبطة بـ {acct}',
  hub_lanes_not_paired: 'غير مقترنة بأي حساب',
  hub_lanes_device: 'جهاز rootzd',
  hub_lanes_mismatch:
    'rootzd مرتبطة بحساب مختلف عن حساب تطبيقك — يبقى مسار الـ relay متوقفًا حتى تبدّله.',
  hub_switch_invalid: 'يجب أن يكون رقم الحساب 16 رقمًا بالضبط',
  hub_switch_failed: 'فشل التبديل',
  hub_switch_placeholder: 'رقم حساب جديد من 16 رقمًا',
  hub_switch_button: 'تبديل حساب rootzd',
  hub_panel_apps: 'التطبيقات',
  hub_panel_storage: 'التخزين',
  hub_panel_device: 'الجهاز',
  hub_apps_name: 'مدير التطبيقات',
  hub_apps_desc_ready:
    'كل حزمة مثبتة — {user} للمستخدم و{system} للنظام — مع الأحجام والأذونات والتحكم بالشبكة والتحكم بالحزم.',
  hub_apps_desc:
    'كل حزمة مثبتة، للقراءة فقط، مع الأحجام والأذونات والتحكم بالشبكة والتحكم بالحزم.',
  hub_comps_name: 'المكوّنات',
  hub_comps_desc:
    'الأنشطة والخدمات والمستقبلات والمزوّدات لكل تطبيق، مع حالة التفعيل — التفعيل والتعطيل في مستوى الـ root.',
  hub_fw_name: 'جدار الحماية والتحكم بالحزم',
  hub_fw_desc:
    'اعرف ما هو محجوب عن الشبكة الآن، في مستوى الـ root أو مستوى الـ VPN المحلي.',
  hub_trackers_name: 'فحص المتعقّبات',
  hub_trackers_desc:
    'اكتشف حِزم SDK للتحليلات والإعلانات المدمجة في تطبيقاتك المثبتة (قاعدة بيانات Exodus Privacy).',
  hub_cleanup_name: 'تنظيف القرص',
  hub_cleanup_desc: 'ذاكرة تخزين مؤقت قابلة للاستعادة لكل تطبيق — يُنظَّف جانب الكاش فقط، لا بيانات التطبيق أبدًا.',
  hub_corpses_name: 'CorpseFinder',
  hub_corpses_desc: 'بيانات متبقية من تطبيقات أزلتها، مع أحجامها. للقراءة فقط.',
  hub_privacy_name: 'إقفال الخصوصية',
  hub_privacy_desc:
    'الأجهزة اللاسلكية والمستشعرات تُطفأ عند قفل الشاشة وتعود عند إلغاء القفل — مع مفاتيح يدوية لخصوصية الكاميرا والميكروفون.',
  hub_rootrom_name: 'Root وROM',
  hub_rootrom_desc: 'حقائق الـ root والـ ROM، والأدلة، وصحة الجهاز، ومثبّت Rootz.',
  hub_scan_name: 'مدقّق السلامة',
  hub_scan_desc: 'حالة الـ bootloader، ووجود الـ root، ودرجة السلامة المشتقة.',
  hub_switch_sheet_title: 'تبديل rootzd إلى حساب آخر؟',
  hub_switch_sheet_married:
    'يعيد الـ daemon الارتباط من {from} إلى {to}: يقترن أولًا (لا شيء يتغير ما لم يقبل الحساب الجديد)، ويؤرشف الهوية القديمة، ويعيد تشغيل مسار الـ relay. يُسجَّل التغيير في سجل التدقيق.',
  hub_switch_sheet_fresh:
    'ينشئ الـ daemon هوية جهاز جديدة تمامًا للرقم أعلاه: يقترن أولًا (لا شيء يتغير ما لم يقبل الحساب الجديد)، ويؤرشف الهوية القديمة، ويعيد تشغيل مسار الـ relay. يُسجَّل التغيير في سجل التدقيق.',
  hub_switch_to_fallback: 'الرقم أعلاه',
  hub_switch_sheet_confirm: 'تبديل',

  // ── Root & ROM (RootRomScreen) ────────────────────────────────────
  rootrom_title: 'Root وROM',
  rootrom_intro: 'ميزات متقدمة. أدوات PRO تتطلب رصيد وقت في حسابك.',
  rootrom_scan_name: 'مدقّق السلامة',
  rootrom_scan_desc: 'تدقيق حالة الـ bootloader، ووجود الـ root، ودرجة السلامة المشتقة.',
  rootrom_rooting_name: 'دليل الروت',
  rootrom_rooting_desc: 'ماذا يفعل الـ root، وماذا يكلّفك.',
  rootrom_boot_name: 'دليل الـ Bootloader',
  rootrom_boot_desc: 'كيف تقرأ حالة الـ bootloader في جهازك.',
  rootrom_logcat_name: 'دليل logcat',
  rootrom_logcat_desc: 'ما هو logcat ومتى تقرأه.',
  rootrom_health_panel: 'صحة الجهاز',
  rootrom_health_name: 'مراقب الصحة',
  rootrom_health_ready: 'البطارية {pct}% · {temp}°C · {state}',
  rootrom_health_no_temp: 'البطارية {pct}% · {state}',
  rootrom_health_reading: 'جارٍ قراءة حالة البطارية…',
  rootrom_storage_name: 'مدير التخزين',
  rootrom_storage_ready: '{used} مستخدَمة من {total} على هذا الجهاز.',
  rootrom_storage_reading: 'جارٍ قراءة تخزين الجهاز…',
  rootrom_rootz_panel: 'Rootz',
  rootrom_rootz_installed_name: 'Rootz مثبّت',
  rootrom_rootz_install_name: 'تثبيت Rootz',
  rootrom_rootz_installed_desc: 'الإصدار {version} مثبّت على هذا الهاتف.',
  rootrom_rootz_unknown: 'غير معروف',
  rootrom_rootz_install_desc: 'نزّل وثبّت تطبيق relay الخاص بـ Rootz (APK موقّع منفصل).',
  rootrom_rootz_downloading: 'جارٍ تنزيل APK الخاص بـ Rootz…',
  rootrom_rootz_allow:
    'اسمح بـ «تثبيت التطبيقات غير المعروفة» لـ Root My Android عند ظهور الطلب، ثم انقر مجددًا.',
  rootrom_rootz_open_name: 'فتح Rootz',
  rootrom_rootz_open_desc: 'افتح تطبيق daemon الـ relay على هذا الهاتف.',

  // ── CorpseFinder (CorpseFinderScreen) ─────────────────────────────
  corpses_title: 'CorpseFinder',
  corpses_intro: 'مجلدات خلّفتها تطبيقات أزلتها — مع أحجامها، للقراءة فقط.',
  corpses_retry: 'إعادة محاولة فحص المتبقيات بـ root (rootzd)',
  corpses_panel: 'CorpseFinder',
  corpses_row: 'متبقيات، تطبيقات مزالة',
  corpses_scope_data: 'بيانات التطبيق',
  corpses_scope_de: 'بيانات مشفّرة على مستوى الجهاز',
  corpses_scope_app: 'تجهيز APK',
  corpses_scope_extdata: 'بيانات خارجية',
  corpses_scope_obb: 'توسعات OBB',
  corpses_none: 'لا متبقيات — هذا الهاتف نظيف.',
  corpses_note:
    'مجلدات خلّفتها تطبيقات لم تعد مثبتة (بيانات التطبيق، بيانات مشفّرة على مستوى الجهاز، تجهيز APK، خارجية). هذا تقرير للقراءة فقط حاليًا — لا يُحذف أي شيء من هنا أبدًا.',
  corpses_need_root:
    'البحث عن بيانات تطبيقات أزيلها يتطلب root مع وحدة rootzd مثبتة. بلا root لا يمكن لتطبيق أن يرى التخزين الخاص لتطبيقات أخرى أو مجلدات التجهيز.',

  // ── Disk cleanup (CleanupScreen) ───────────────────────────────────
  cleanup_title: 'تنظيف القرص',
  cleanup_intro:
    'كاش قابل للاستعادة على هذا الهاتف — تنظيف لكل تطبيق عبر عملية rootzd (root)، جانب الكاش فقط.',
  cleanup_retry: 'إعادة محاولة قراءة حالة الكاش بـ root (rootzd)',
  cleanup_panel: 'تنظيف القرص',
  cleanup_row_all: 'الكاش، كل التطبيقات',
  cleanup_clearing: 'جارٍ التنظيف…',
  cleanup_note:
    'لا يُحذف إلا محتوى مجلدات الكاش وكاش الكود لتطبيق ما — بيانات التطبيق وإعداداته وحساباته وملفاته لا تُمس أبدًا (أبدًا `pm clear`). يعيد التطبيق بناء كاشه أثناء التشغيل. انقر أي صف لتنظيف كاش ذلك التطبيق.',
  cleanup_need_root:
    'تنظيف الكاش لكل تطبيق يتطلب root مع وحدة rootzd مثبتة. بلا root لا يمكن لتطبيق أن ينظّف كاش تطبيق آخر؛ ومسار Android نفسه: معلومات التطبيق ← التخزين ← مسح الكاش.',
  cleanup_confirm_title: 'مسح كاش {label}؟',
  cleanup_confirm_msg:
    'يحرّر {size} بحذف محتوى مجلدات الكاش وكاش الكود للتطبيق فقط. بيانات التطبيق وإعداداته وحساباته وملفاته لا تُمس أبدًا — خط الكاش/البيانات تفرضه عملية rootzd نفسها، ويعيد التطبيق بناء كاشه أثناء التشغيل.',
  cleanup_confirm_label: 'مسح الكاش',
  cleanup_freed: 'حُرِّر {size} من {label}.',
  cleanup_failed: 'فشل مسح الكاش لـ {label} — هل مُنح الـ root؟',
  cleanup_a11y: 'مسح الكاش لـ {label}',

  // ── Tracker scan (TrackersScreen) ───────────────────────────────────
  trackers_title: 'فحص المتعقّبات',
  trackers_intro:
    'اكتشف حِزم SDK للتحليلات والإعلانات المدمجة في تطبيقاتك المثبتة، بمطابقتها مع قاعدة بيانات Exodus Privacy العامة. يعمل الفحص على الجهاز — لا يُرفع أي شيء.',
  trackers_db_panel: 'قاعدة بيانات المتعقّبات',
  trackers_db_signatures: 'التواقيع',
  trackers_db_source: 'المصدر',
  trackers_db_source_default: 'Exodus Privacy',
  trackers_db_license: 'الرخصة',
  trackers_db_version: 'الإصدار',
  trackers_db_status: 'الحالة',
  trackers_status_loading: 'جارٍ التحميل…',
  trackers_status_failed: 'تعذّر التحميل — تحقق من اتصالك',
  trackers_status_not_loaded: 'غير محمّلة',
  trackers_retry: 'إعادة المحاولة',
  trackers_scan_panel: 'الفحص',
  trackers_scan_btn: 'فحص تطبيقات المستخدم',
  trackers_scanning: 'جارٍ الفحص…',
  trackers_scan_note: 'يفحص كود كل تطبيق مستخدم مثبت (لا تطبيقات النظام).',
  trackers_scan_note_busy: 'قراءة كود كل تطبيقات المستخدم المثبتة — قد يستغرق دقيقة.',
  trackers_scanned: 'تطبيقات مفحوصة',
  trackers_with: 'بها متعقّبات',
  trackers_clean: 'نظيفة',
  trackers_unreadable: 'تعذّرت قراءتها',
  trackers_none_found: 'لم تُعثر على تواقيع متعقّبات معروفة في أي تطبيق مفحوص.',
  trackers_found_one: 'متعقّبات معثور عليها (تطبيق واحد)',
  trackers_found_panel: 'متعقّبات معثور عليها ({n} تطبيقات)',
  trackers_this_app: ' (هذا التطبيق)',
  trackers_count_one: '{n} متعقّب',
  trackers_count: '{n} متعقّبات',
  trackers_footer: 'قاعدة بيانات المتعقّبات: Exodus Privacy (AGPL-3.0) · exodus-privacy.eu.org',

  // ── Firewall (FirewallScreen) ─────────────────────────────────────
  firewall_title: 'جدار الحماية',
  firewall_intro:
    'تحكم بالشبكة لكل تطبيق — root (rootzd) أو مستوى الـ VPN المحلي بلا root، أيهما يتوفر على هذا الهاتف.',
  firewall_status_panel: 'الحالة',
  firewall_tier: 'المستوى',
  firewall_tier_root: 'root — rootzd (يبقى بعد إعادة التشغيل)',
  firewall_tier_vpn: 'VPN محلي (بلا root)',
  firewall_tier_vpn_off: 'VPN محلي (غير مفروض)',
  firewall_active_network: 'الشبكة النشطة',
  firewall_net_wifi: 'Wi-Fi',
  firewall_net_cell: 'بيانات الجوال',
  firewall_net_other: 'أخرى / لا شيء',
  firewall_blocked_now: 'محجوب الآن',
  firewall_blocked_one: 'تطبيق واحد',
  firewall_blocked_count: '{n} تطبيقات',
  firewall_root_note:
    'قاعدة REJECT لكل uid على IPv4 وIPv6 معًا، تكتبها عملية rootzd المخصصة — لا سطر iptables خام أبدًا. تُطبَّق الحجوزات لكل معرّف مستخدم في Linux: التطبيقات التي تتشارك UID تتشارك الحكم نفسه.',
  firewall_vpn_note:
    'لا root مع rootzd — يشغّل المستوى الخالي من الـ root شبكة VPN محلية على هذا الهاتف (يوجَّه مرور التطبيقات المحجوبة إلى نفقي هذا التطبيق ويُهمل هناك). يعرض Android مفتاح VPN أثناء تفعيل الحجب.',
  firewall_vpn_active_one: 'مسار الـ VPN نشط: {blocked} محجوب، {packets} حزمة مُهمَلة.',
  firewall_vpn_active: 'مسار الـ VPN نشط: {blocked} محجوب، {packets} حزم مُهمَلة.',
  firewall_vpn_armed:
    'قائمة الحجب مسلّحة لكن الـ VPN لا يفرض — امنح إذن الـ VPN من نافذة النظام ثم احجب تطبيقًا مجددًا من صفحته في مدير التطبيقات.',
  firewall_scoped_note:
    'القواعد المحدودة تتبع الهاتف بين الشبكات — يبقى الـ VPN مسلّحًا في الخمول ما دامت الشبكة النشطة بلا قاعدة محدودة تُطبَّق.',
  firewall_lockdown_note:
    'إذا أظهرت إعدادات VPN في Android «حظر الاتصالات بلا VPN» (الإقفال) لهذا التطبيق، أوقفه: هذا الـ VPN يوجّه التطبيقات المحجوبة فقط عبر النفق، والإقفال يقطع كل التطبيقات المسموحة بدلًا من ذلك.',
  firewall_retry: 'إعادة محاولة قراءة حالة جدار الحماية بـ root (rootzd)',
  firewall_blocked_panel: 'التطبيقات المحجوبة ({n})',
  firewall_blocked_empty:
    'لا شيء محجوب. افتح صفحة تطبيق في مدير التطبيقات واستخدم لوحة الشبكة لحجبه.',
  firewall_scope_any: 'كل الشبكات',
  firewall_scope_wifi: 'Wi-Fi فقط',
  firewall_scope_cell: 'بيانات الجوال فقط',
  firewall_unblock: 'إلغاء الحجب',
  firewall_a11y_remove: 'إزالة حجب الشبكة عن {label}',

  // ── Components (ComponentsScreen) ────────────────────────────────
  comp_title: 'المكوّنات',
  comp_intro:
    'كل نشاط وخدمة ومستقبل ومزوّد لأي تطبيق مثبت، مع حالة تفعيله. التصفح مجاني؛ التبديل يتطلب مستوى الـ root.',
  comp_search: 'البحث في التطبيقات…',
  comp_refresh: 'تحديث',
  comp_refresh_a11y: 'تحديث قائمة التطبيقات',
  comp_reading_apps: 'جارٍ قراءة التطبيقات المثبتة…',
  comp_no_match: 'لا تطبيقات مطابقة.',
  comp_apps_a11y: 'مكوّنات {label}',
  comp_back_hub: 'لوحة الجهاز',
  comp_back_all: 'كل التطبيقات',
  comp_kind_activities: 'الأنشطة',
  comp_kind_services: 'الخدمات',
  comp_kind_receivers: 'المستقبلات',
  comp_kind_providers: 'المزوّدات',
  comp_need_root:
    'تبديل المكوّنات يتطلب root مع وحدة rootzd مثبتة — التصفح يعمل بدونه.',
  comp_reason_enable:
    'pm enable عبر عملية rootzd — مسار الاستعادة، لا يُرفض أبدًا. يعود المكوّن للعمل.',
  comp_reason_disable:
    'pm disable عبر عملية rootzd — يتوقف المكوّن عن العمل حتى يُعاد تفعيله.',
  comp_failed: 'فشل rootzd: {error}',
  comp_reading: 'جارٍ قراءة المكوّنات…',
  comp_unreadable: 'تعذّرت قراءة مكوّنات هذا التطبيق.',
  comp_kind_a11y: 'المكوّن {name}، {state}',
  comp_sheet_disable: 'تعطيل هذا المكوّن؟',
  comp_sheet_enable: 'إعادة تفعيل هذا المكوّن؟',
  comp_sheet_disable_btn: 'تعطيل',
  comp_sheet_enable_btn: 'إعادة التفعيل',

  // ── Privacy Lockdown (PrivacyLockdownScreen) ──────────────────────
  privacy_title: 'إقفال الخصوصية',
  privacy_intro:
    'أطفئ الأجهزة اللاسلكية والمستشعرات عند قفل الشاشة وأعدها عند إلغاء القفل — وبدّل أيًّا منها بنفسك في أي وقت.',
  privacy_panel_now: 'الآن',
  privacy_reading: 'جارٍ قراءة الحالات…',
  privacy_saver_charging_note:
    'يشتغل موفّر البطارية على البطارية فقط — أثناء الشحن لا يمكن للمفتاح الاشتغال (مُقاس على هذه النسخة من Android).',
  privacy_panel_manual: 'مفاتيح يدوية',
  privacy_manual_note:
    'الكتابة المحلية تتطلب rootzd (مستوى الـ root). بلا root، تسلك المفاتيح نفسها مسار الـ relay — يعتمدها أنت على هذا الهاتف واحدة واحدة.',
  privacy_manual_standing: 'مفتاح يدوي دائم — ليس جزءًا من أتمتة القفل أبدًا.',
  privacy_toggle_a11y: 'تبديل {label}',
  privacy_panel_automation: 'أتمتة القفل',
  privacy_automation_note:
    'عند قفل الشاشة يطفأ كل مفتاح مختار (ويشتغل موفّر البطارية)؛ وعند إلغاء القفل تعود (والموفّر يطفأ). خصوصية الكاميرا والميكروفون مستثناة — لا يمكن تغييرهما والشاشة مقفلة على هذه النسخة من Android (مُقاس).',
  privacy_automation_a11y: 'أتمتة {label}',
  privacy_at_lock: '✓ عند القفل',
  privacy_off: 'مطفأ',
  privacy_on: 'مشتغل',
  privacy_override_confirmed: 'تم تأكيد التجاوز المباشر.',
  privacy_save_a11y: 'حفظ ملف تعريف الأتمتة',
  privacy_save: 'حفظ ملف تعريف الأتمتة',
  privacy_saved: 'حُفظ ملف تعريف الأتمتة',
  privacy_saved_override: 'حُفظ ملف تعريف الأتمتة مع تجاوز قطع الـ relay',
  privacy_save_failed: 'تعذّر الحفظ: {error}',
  privacy_notice: '{label} {state}',
  privacy_write_failed: 'تعذّرت كتابة {label}: {error}',
  privacy_last_run: 'آخر تشغيل: {mode} — {applied}{failed}',
  privacy_mode_locked: 'قفل',
  privacy_mode_unlocked: 'إلغاء قفل',
  privacy_nothing: 'لا شيء لتطبيقه',
  privacy_failed_suffix: ' (فشلت: {list})',
  privacy_confirm_title: '{label} {state}',
  privacy_confirm_msg: '{desc} هل تريد المتابعة؟',
  privacy_confirm_label: 'إبقاء {state}',
  privacy_cut_title: 'تجاوز قطع الـ relay',
  privacy_cut_msg: '{warning} هل تريد حفظ هذا الملف التعريفي رغم ذلك؟',
  privacy_cut_confirm: 'تجاوز وحفظ',

  // ── Files (FilesScreen) ──────────────────────────────────────────
  files_title: 'الملفات',
  files_intro:
    'تصفّح هذا الهاتف — مستوى الـ root بكل حقائق الملفات، أو شجرة التخزين التي تمنحها. للقراءة فقط: لا يُعدَّل أو يُحذف شيء أبدًا.',
  files_lane_root_a11y: 'التصفح بـ root',
  files_lane_saf_a11y: 'تصفّح وحدة تخزينك',
  files_lane_root_label: 'النظام (root)',
  files_lane_root_off: 'النظام — يتطلب rootzd',
  files_lane_saf_label: 'وحدة تخزينك (بلا root)',
  files_root_needed:
    'يتطلب مستوى الـ root جهازًا معمورًا مع وحدة rootzd مثبتة. بلا root لا يمكن لتطبيق أن يقرأ مسارات النظام أو التخزين الخاص لتطبيقات أخرى — استخدم مسار التخزين.',
  files_saf_pick_intro:
    'اختر وحدة التخزين للتصفح — يفتح Android منتقيه الخاص ويتذكّر اختيارك. تلك الشجرة وحدها مرئية أبدًا؛ اسحبها متى شئت من إعدادات النظام.',
  files_saf_choose: 'اختيار مجلد',
  files_saf_picking: 'جارٍ فتح المنتقي…',
  files_saf_choose_a11y: 'اختيار مجلد في منتقي النظام',
  files_saf_browsing:
    'تصفّح الشجرة التي منحتها في منتقي النظام. اسحبها أو غيّرها في إعدادات Android ← التطبيقات ← Root My Android.',
  files_go_to: 'الانتقال إلى {label}',
  files_up: '↑ أعلى',
  files_up_a11y: 'الانتقال إلى المجلد الأعلى',
  files_list_error: '{error} انقر لإعادة المحاولة.',
  files_retry_a11y: 'إعادة محاولة القائمة',
  files_list_failed: 'فشل القائمة — تعذّرت قراءة المسار.',
  files_list_failed_short: 'فشل القائمة.',
  files_reading_path: 'جارٍ قراءة {path}…',
  files_nothing: 'لا شيء محمّلًا بعد.',
  files_empty: 'هذا المجلد فارغ.',
  files_open_folder_a11y: 'فتح المجلد {name}',
  files_details_a11y: 'تفاصيل {name}',
  files_unknown_target: 'هدف غير معروف',
  files_footer:
    'مستكشف للقراءة فقط: تصفّح وافحص، ولا تعدّل أبدًا. تعرض المعاينات أول 256 KiB من الملف. لا شيء هنا يُمرَّر إلى جهاز آخر أو يُعدَّل أبدًا.',
  files_panel_file: 'ملف',
  files_path: 'المسار',
  files_type: 'النوع',
  files_size: 'الحجم',
  files_modified: 'آخر تعديل',
  files_mode: 'النمط',
  files_owner: 'المالك',
  files_type_folder: 'مجلد',
  files_type_file: 'ملف',
  files_type_symlink: 'رابط رمزي → {target}',
  files_preview_a11y: 'معاينة {name} كنص',
  files_preview_btn: 'معاينة نصية (أول 256 KiB)',
  files_reading: 'جارٍ القراءة…',
  files_large_note:
    'حجم هذا الملف {size} — تُقرأ أول 256 KiB فقط، وقد تستغرق المعاينات الكبيرة لحظة.',
  files_preview_meta:
    'يُفكَّ الترميز UTF-8 على هذا الجهاز؛ تُعرض المتتاليات غير الصالحة كـ �. لا تغادر البايتات الهاتف أبدًا.',
  files_binary: 'ملف ثنائي — لا معاينة نصية (عُثر على بايت NUL في أول 512 بايت).',
  files_preview_failed: 'تعذّرت قراءة المعاينة على هذا الجهاز.',
  files_symlink_note:
    'تُدرَج الروابط الرمزية لكن لا يُتبَع أي منها ولا يُقرأ في v1 — الهدف المعروض أعلاه هو ما تشير إليه.',

  // ── App Manager (AppManagerScreen) ───────────────────────────────
  am_title: 'مدير التطبيقات',
  am_intro: 'كل تطبيق مثبت على هذا الهاتف، للقراءة فقط.',
  am_sizes_ok: 'تُقرأ أحجام بيانات التطبيقات مرة واحدة عبر rootzd (root).',
  am_sizes_need_root: 'أحجام البيانات لكل تطبيق تتطلب root مع وحدة rootzd مثبتة.',
  am_badge_installed: '{n} مثبتة',
  am_badge_user: '{n} للمستخدم',
  am_badge_system: '{n} للنظام',
  am_badge_updated: '{n} نظام محدّثة',
  am_retry: 'إعادة محاولة قراءة الأحجام وحالة جدار الحماية بـ root (rootzd)',
  am_search: 'البحث في التطبيقات…',
  am_list_failed: 'تعذّرت قراءة التطبيقات المثبتة على هذا الجهاز.',
  am_reading: 'جارٍ قراءة التطبيقات المثبتة…',
  am_details_a11y: 'تفاصيل {label}',
  am_blocked: 'محجوب',
  am_no_match: 'لا تطبيقات تطابق «{query}».',
  am_reading_details: 'جارٍ قراءة تفاصيل التطبيق…',
  am_panel_package: 'الحزمة',
  am_row_package: 'الحزمة',
  am_row_version: 'الإصدار',
  am_row_installed: 'تاريخ التثبيت',
  am_row_updated: 'تاريخ التحديث',
  am_row_installer: 'المثبّت',
  am_installer_unknown: 'تثبيت جانبي / غير معروف',
  am_row_target_sdk: 'SDK الهدف',
  am_row_flags: 'الأعلام',
  am_flag_updated_system: 'نظام محدّث',
  am_flag_system: 'نظام',
  am_flag_user: 'مستخدم',
  am_flag_disabled: 'معطّل',
  am_flag_this_app: 'هذا التطبيق',
  am_panel_sizes: 'الأحجام',
  am_row_apk: 'APK',
  am_row_data: 'بيانات التطبيق',
  am_row_cache: 'الكاش',
  am_row_code_cache: 'كاش الكود',
  am_unknown_no_root: 'غير معروف (بلا root)',
  am_none: 'لا شيء',
  am_clear_cache_frees: 'مسح الكاش (يحرّر {size})',
  am_cache_note:
    'يحذف محتوى مجلدات الكاش وكاش الكود لهذا التطبيق فقط (عملية rootzd) — بيانات التطبيق وإعداداته وحساباته وملفاته لا تُمس أبدًا. يعيد التطبيق بناء كاشه أثناء التشغيل.',
  am_sizes_need_root_note:
    'تُقرأ أحجام البيانات والكاش وكاش الكود عبر وحدة rootzd (root). بلا root لا يمكن لتطبيق أن يرى التخزين الخاص لتطبيق آخر — لا يتيح النظام أي API لذلك، فتبقى هذه الحقول غير معروفة بدل تخمينها. مسار Android نفسه لمسح الكاش بلا root: معلومات التطبيق ← التخزين ← مسح الكاش.',
  am_panel_network: 'الشبكة',
  am_row_blocked: 'محجوب ({scope})',
  am_yes_blocked: 'نعم (IPv4 + IPv6)',
  am_no: 'لا',
  am_family_note:
    'عائلة تطبيقات Root My Android لا يمكن حجبها أبدًا — حجبها يقطع مسارات API والنسخ والـ relay للتطبيق نفسه (ثابتة منع الانحباس؛ مفروضة في كل مستوى، لا مخفية هنا فقط).',
  am_scope_all_word: 'كل الشبكات',
  am_all_access: 'كل الوصول إلى الشبكة',
  am_scope_a11y: 'نطاق الشبكة {scope}',
  am_scope_all_short: 'الكل',
  am_remove_block_a11y: 'إزالة حجب الشبكة {scope} عن {label}',
  am_block_a11y: 'حجب {scope} لـ {label}',
  am_remove_block: 'إزالة حجب الشبكة',
  am_remove_block_scoped: 'إزالة حجب {net} فقط',
  am_block_all: 'حجب كل الوصول إلى الشبكة',
  am_block_scoped: 'الحجب على {net} فقط',
  am_fw_root_note:
    'يشغّل عملية جدار حماية rootzd (root): قاعدة REJECT لكل uid على IPv4 وIPv6. يبقى الحجب بعد إعادة التشغيل.',
  am_fw_vpn_note:
    'يشغّل VPN محليًا على هذا الهاتف (بلا root): يوجَّه مرور التطبيقات المحجوبة إلى نفق هذا التطبيق ويُهمل هناك. يعرض Android مفتاح VPN أثناء تفعيل الحجب؛ وطلب الحجب الأول إذن الـ VPN من نافذة النظام.',
  am_uid_note: 'تُطبَّق الحجوزات لكل معرّف مستخدم في Linux — التطبيقات التي تتشارك UID تتشارك الحكم نفسه.',
  am_vpn_armed:
    'قائمة الحجب مسلّحة لكن الـ VPN لا يفرض — امنح إذن الـ VPN من نافذة النظام ثم انقر «حجب» مجددًا.',
  am_scoped_follow:
    'القواعد المحدودة لـ Wi-Fi أو بيانات الجوال تتبع الهاتف بين الشبكات (النشطة الآن: {net})؛ ويبقى الـ VPN مسلّحًا في الخمول عندما لا قاعدة محدودة على الشبكة النشطة.',
  am_net_other: 'أخرى',
  am_panel_perms: 'الأذونات المصرَّح بها ({n})',
  am_no_perms: 'لا أذونات مصرَّح بها.',
  am_perms_note:
    'المصرَّح بها في الـ manifest فقط — ما إذا كان قد مُنح تطبيقٌ إذنًا فعليًا لا يمكن لتطبيق آخر قراءته.',
  am_open_app_info: 'فتح معلومات التطبيق في النظام',
  am_reenable: 'إعادة تفعيل هذا التطبيق',
  am_reenable_a11y: 'إعادة تفعيل {label}',
  am_reenable_note: 'pm enable عبر عملية rootzd — مسار الاستعادة لا يُرفض أبدًا.',
  am_disable: 'تعطيل هذا التطبيق…',
  am_disable_a11y: 'تعطيل {label}',
  am_disable_note:
    'pm disable-user عبر عملية rootzd، ونقرتك هنا هي التأكيد. عائلة Root My Android والمشغّل الحالي ومكوّنات النظام الجوهرية لا يمكن تعطيلها أبدًا.',
  am_never_family: 'عائلة تطبيقات Root My Android لا يمكن تعطيلها أبدًا.',
  am_never_core: 'مكوّنات النظام الجوهرية (الإطار وSystem UI والهاتفية) لا يمكن تعطيلها أبدًا.',
  am_never_launcher: 'المشغّل الافتراضي الحالي لا يمكن تعطيله أبدًا.',
  am_pkg_control_need_root: 'التحكم بالحزم (تعطيل/تفعيل) يتطلب root مع وحدة rootzd مثبتة.',
  am_force_stop: 'إيقاف قسري',
  am_force_stop_a11y: 'إيقاف {label} قسريًا',
  am_force_stop_note:
    'am force-stop عبر عملية rootzd — يقتل التطبيق فورًا (يضيع ما لم يُحفظ فيه)؛ ويبدأ من جديد عند فتحه التالي. عائلة Root My Android والمشغّل الحالي ومكوّنات النظام الجوهرية لا يمكن إيقافها قسرًا أبدًا.',
  am_confirm_disable_title: 'تعطيل {label}؟',
  am_confirm_disable_msg:
    'يختفي التطبيق من المشغّل ويتوقف عن العمل. ميزاته وإشعاراته وحساباته المرتبطة به تتوقف. يمكنك إعادة تفعيله من هذه الشاشة في أي وقت.',
  am_confirm_disable_label: 'تعطيل',
  am_confirm_stop_title: 'إيقاف {label} قسرًا؟',
  am_confirm_stop_msg:
    'يُقتل التطبيق فورًا — يضيع أي حالة غير محفوظة فيه. يبدأ كالمعتاد في المرة التالية التي تفتحه فيها؛ لا يُمس أي شيء على القرص.',
  am_confirm_stop_label: 'إيقاف قسري',
  am_uninstall: 'إزالة التثبيت…',
  am_uninstall_a11y: 'إزالة تثبيت {label}',
  am_uninstall_note:
    'يفتح نافذة إزالة التثبيت الخاصة بالنظام — أنت من يؤكد (أو يلغي) هناك. لا يزيل هذا التطبيق أي حزمة بنفسه أبدًا.',
  am_own_app: 'هذا هو تطبيق Root My Android نفسه.',
  am_system_no_uninstall:
    'تطبيقات النظام لا يمكن إزالتها من هنا؛ «فتح معلومات التطبيق» يعرض كل الخيارات التي يتيحها النظام.',
  hub_clients_name: 'عملاء المزامنة',
  hub_clients_desc:
    'وافق أو ارفض كل عميل يريد المزامنة مع هذا الجهاز — القرار يُتخذ هنا، على الهاتف.',
  clients_title: 'عملاء المزامنة',
  clients_intro:
    'كل عميل يريد المزامنة مع هذا الجهاز يطلب الإذن هنا أولًا. لا شيء يتصل دون موافقتك على هذا الهاتف.',
  clients_unavailable_title: 'rootzd غير متاح',
  clients_state: 'الحالة',
  clients_loading: 'قراءة قائمة العملاء من rootzd…',
  clients_unavailable:
    'لم يستجب rootzd. هل البرنامج الخفي يعمل وهل الجذر مفعّل؟',
  clients_pending_title: 'بانتظار موافقتك',
  clients_pending_empty: 'لا يوجد عملاء ينتظرون الآن.',
  clients_known_title: 'العملاء المعتمدون',
  clients_known_empty: 'لم يُعتمد أي عميل بعد.',
  clients_name: 'العميل',
  clients_type: 'النوع',
  clients_id: 'معرّف المفتاح',
  clients_left: 'لديك',
  clients_left_val: '{n} ثانية للبتّ (ثم يُغلق الطلب)',
  clients_approve: 'موافقة',
  clients_deny: 'رفض',
  clients_working: 'جارٍ العمل…',
  clients_prompt_every: 'السؤال عند كل اتصال',
  clients_prompt_every_desc:
    'الافتراضي: العملاء الجدد فقط يسألون — المعتمدون يعيدون الاتصال بصمت. عند التفعيل: كل اتصال يسألك مجددًا، حتى العملاء المعتمدون.',
  clients_on: 'مفعّل',
  clients_off: 'معطّل',
  clients_prompt_arm: 'اشتراط الموافقة عند كل اتصال',
  clients_prompt_restore: 'استعادة الافتراضي (العملاء الجدد فقط)',
  clients_forget: 'نسيان كل العملاء',
  clients_approve_sheet_title: 'الموافقة على هذا العميل؟',
  clients_approve_sheet_msg:
    'الموافقة تتيح لهذا العميل المزامنة دون سؤال مرة أخرى — حتى تنسى كل العملاء. الرفض يغلق هذا الطلب فقط؛ يمكنه الطلب مجددًا بعد فترة قصيرة.',
  clients_forget_sheet_title: 'نسيان كل العملاء المعتمدين؟',
  clients_forget_sheet_msg:
    'سيُمسح كل عميل معتمد ويُرفض كل طلب معلّق. سيحتاج كل عميل إلى موافقة جديدة عند اتصاله التالي.',

  // ── ConciergeScreen: تبويب الرصيف الرابع (أمر المالك 2026-12-28 —
  //    عميل الدردشة في لوحة الويب الجانبية، منقول 1:1) ───────────
  tab_concierge: 'الكونسيرج',
  concierge_push_title: 'رد جديد في الكونسيرج',
  concierge_push_body: 'ردّ فريق Root My Android — افتح الكونسيرج لقراءته.',

  concierge_status_anonymous: 'لا حاجة لتسجيل الدخول',
  concierge_status_signed_in: 'مسجّل الدخول — يحاسب الـ Gurus حسابك',
  concierge_status_balance: 'طاقة GURU ⚡ {balance}',
  concierge_status_closed_suffix: ' · مغلق',
  concierge_threads: 'المحادثات',
  concierge_thread_new: 'محادثة جديدة',
  concierge_ago_now: 'الآن',
  concierge_ago_min: 'قبل {n} د',
  concierge_ago_hour: 'قبل {n} س',
  concierge_ago_day: 'قبل {n} يوم',
  concierge_thread_title_fresh: 'محادثة جديدة',
  concierge_thread_title_resumed: 'محادثة مستأنفة',
  concierge_a11y_threads: 'تبديل المحادثة',
  concierge_greeting:
    'مرحبًا! اسألنا عن أي شيء يخص الروت أو حسابك أو المدفوعات — بلا تسجيل، بلا بريد. Hazel، وكيلة الدعم المجانية لدينا، تجيب هنا فورًا.',
  concierge_resume: 'استئناف محادثة سابقة',
  concierge_recovery_text: 'الصق الرمز الذي حفظته من تلك المحادثة — أو رمز رسالة الرد من بريدنا:',
  concierge_recovery_ph: 'الصق رمزك',
  concierge_recovery_resume: 'استئناف المحادثة',
  concierge_recovery_cancel: 'إلغاء',
  concierge_recovery_bad: 'هذا الرمز لا يبدو صحيحًا — انسخه مجددًا ككتلة واحدة.',
  concierge_recovery_notfound: 'لم نعثر على تلك المحادثة — تحقق من الرمز أو ابدأ محادثة جديدة.',
  concierge_recovery_offline: 'تعذّر الوصول إلى الخادم — حاول مجددًا.',
  concierge_a11y_recovery_input: 'رمز الاستئناف',
  concierge_save_code: 'تم حفظ المحادثة — أعد فتحها على أي جهاز بالرمز أدناه.',
  concierge_code_row: 'أعد فتح هذه المحادثة في أي مكان:',
  concierge_copy_code: 'نسخ الرمز',
  concierge_a11y_share_code: 'نسخ رمز الاستئناف لهذه المحادثة',
  concierge_input_ph: 'اختر Guru ثم اكتب سؤالك…',
  concierge_input_ph_free: 'اسأل عن روت هاتفك…',
  concierge_a11y_input: 'سؤالك',
  concierge_a11y_send: 'إرسال الرسالة',
  concierge_ask_sage: 'اسأل Sage',
  concierge_ask_elder: 'اسأل The Elder',
  concierge_ask_hazel: 'اسأل Hazel',
  concierge_guru_free: 'مجاني',
  concierge_guru_standard: 'قياسي',
  concierge_guru_premium: 'متميّز',
  concierge_pick_sage_a11y: 'اختيار Sage',
  concierge_pick_elder_a11y: 'اختيار The Elder',
  concierge_pick_hazel_a11y: 'اختيار Hazel',
  concierge_signin_note:
    'يجيب هنا الغورو المقيمون — كل دور يُحاسب من طاقة GURU لديك. سجّل الدخول برقم حسابك ثم اختر Guru.',
  concierge_signin_btn: 'تسجيل الدخول برقم حسابك',
  concierge_pick_hint: 'اختر Sage أو The Elder لتصلك الإجابة — سؤالك محفوظ في هذه المحادثة.',
  concierge_unavailable: 'الغورو المقيمون غير متاحين الآن.',
  concierge_zero_note:
    'طاقة GURU لديك فارغة — اشحنها على الموقع ثم اسأل الـ Gurus هنا. تُحفظ أسئلتك في هذه المحادثة إلى أن ذلك.',
  concierge_automated_note:
    'خطتك تغطي أدوار الوكلاء — ينفّذها Sage نيابةً عنك، ولا تُخصم أي طاقة GURU.',
  concierge_went_to_team:
    'حُفظ سؤالك في هذه المحادثة — دون أي حساب. اسأل الغورو المقيمين متى شئت لإجابات فورية.',
  concierge_topup_line: 'اشحن على الويب: https://rootmyandroid.com/guru',
  concierge_scan_chip: 'شغّل الفحص المجاني',
  concierge_root_chip: 'ساعدني في الروت',
  concierge_root_question: 'أريد عمل روت لهاتفي — من أين أبدأ؟',
  concierge_harness_chip: 'إعداد الـ AI Harness الخاص بي',
  concierge_harness_question: 'كيف أجهّز الـ AI Harness الخاص بي مع Rootz؟',
  concierge_closed_note: 'هذه المحادثة مغلقة.',
  concierge_new_chat: 'ابدأ محادثة جديدة',
  concierge_rate_note: 'تمهّل قليلًا — لم تُرسل الرسالة. حاول مجددًا بعد دقيقة.',
  concierge_down_note:
    'دردشة الدعم غير متاحة الآن — راسلنا على hello@rootmyandroid.com بدلًا من ذلك.',
  concierge_stale_note: 'انتهت صلاحية جلسة هذه المحادثة.',
  concierge_send_failed: 'تعذّر الإرسال — حاول مجددًا.',
  concierge_nudge_text:
    'الفريق مشغول الآن — رسالتك سُلّمت والردود تصل هنا. أتريدها في بريدك أيضًا؟ اترك عنوانك وسنرسل لك رمز تأكيد.',
  concierge_nudge_ph: 'you@example.com',
  concierge_nudge_save: 'حفظ',
  concierge_nudge_skip: 'ليس الآن',
  concierge_email_invalid: 'أدخل عنوان بريد صحيحًا.',
  concierge_nudge_rate: 'أُرسل رمز حديثًا — تحقق من بريدك أو حاول مجددًا خلال الساعة.',
  concierge_nudge_save_failed: 'تعذّر الحفظ — حاول مجددًا.',
  concierge_verify_text: 'أرسلنا رمزًا إلى {email} — الصقه أدناه ليصل رد الفريق إلى بريدك أيضًا.',
  concierge_verify_ph: 'رمز التحقق',
  concierge_verify_confirm: 'تأكيد',
  concierge_verify_invalid: 'هذا الرمز غير مطابق — تحقق من البريد الذي أرسلناه لك.',
  concierge_verify_expired: 'انتهت صلاحية جلسة المحادثة — ابدأ محادثة جديدة للوصول إلى الفريق.',
  concierge_verify_failed: 'تعذّر التأكيد — حاول مجددًا.',
  concierge_email_confirmed: 'تم تأكيد {email} — سيصل رد الفريق إلى بريدك.',
  concierge_a11y_nudge_input: 'عنوان البريد (اختياري)',
  concierge_a11y_verify_input: 'رمز التحقق',
  concierge_consent_text:
    'هذه الرسالة {chars} حرفًا. ستُنشر في سلسلة الدعم الخاصة بك. لا يُرفق أي حساب أو بريد.',
  concierge_consent_send: 'إرسال إلى الفريق',
  concierge_err_account: 'لم يُعثر على الحساب — تحقق من رقم الـ 16 خانة وحاول مجددًا. لم يُخصم أي مبلغ.',
  concierge_err_insufficient:
    'طاقة GURU غير كافية — تُقدّر تكلفة هذا الدور بـ {required} USD؛ وطاقتك {balance} USD.',
  concierge_err_pending: 'هناك دور Guru يعمل بالفعل في هذه المحادثة.',
  concierge_err_closed: 'هذه المحادثة مغلقة.',
  concierge_err_generic: 'تعذّر الوصول إلى الـ Guru — حاول مجددًا.',
  concierge_failed_sage: 'لم يستطع Sage الإجابة في ذلك الدور.',
  concierge_failed_elder: 'لم يستطع The Elder الإجابة في ذلك الدور — لم يُحاسب عليك شيء.',
  concierge_failed_hazel: 'لم تستطع Hazel الإجابة — حاول مجددًا.',
  concierge_retry_sage: 'إعادة المحاولة مع Sage',
  concierge_retry_elder: 'إعادة المحاولة مع The Elder',
  concierge_retry_hazel: 'إعادة المحاولة مع Hazel',
  concierge_receipt: 'خُصم {amount} USD من طاقة GURU',
  concierge_transparency: 'Sage هو غورو مقيم — يشرح ويوجّه؛ ولا ينفّذ أوامر على جهازك أبدًا.',
  concierge_thinking: '{name} يفكر…',
  concierge_thinking_slow: ' — السجلات الكبيرة قد تستغرق دقيقتين',
  concierge_web_title: 'افتحه على الموقع',
  concierge_web_body: 'هذا الجزء موجود على موقعنا — افتحه في أي متصفح:',
  concierge_web_close: 'إغلاق',
  concierge_a11y_web_close: 'إغلاق إرشاد الموقع',

  // ── GuruStatementScreen: كشف حساب GURU من رقاقة الترويسة ───────
  statement_title: 'سجل GURU',
  statement_recent: 'النشاط الأخير',
  statement_row_topup: 'شحن GURU',
  statement_row_sage: 'دور Sage',
  statement_row_elder: 'دور The Elder',
  statement_row_referral: 'مكافأة إحالة',
  statement_row_voucher: 'قسيمة مستبدلة',
  statement_row_other: 'نشاط GURU',
  statement_balance_after: 'الرصيد {balance}',
  statement_cap_note: 'تُعرض آخر 20 حركة لك.',
  statement_empty: 'لا يوجد نشاط GURU بعد.',
  statement_load_failed: 'تعذّر تحميل السجل. تحقق من اتصالك وحاول مجددًا.',
  statement_retry: 'إعادة المحاولة',
  statement_a11y_close: 'إغلاق سجل GURU',

  // ── RootDeviceScreen: مسار الهاتفين، المرحلة أ (قراءة فقط: الاتصال،
  //    الهوية، حالة أداة الإقلاع) ─────────────────────────────────────
  rootdevice_title: 'عمل روت لجهاز آخر',
  rootdevice_intro:
    'استخدم هذا الهاتف كمضيف USB لتوجيه هاتف ثانٍ. اوصله بكابل USB-C للبيانات، وفعّل تصحيح USB في ذلك الهاتف، ثم اتبع الخطوات. هذه المرحلة تقرأ بيانات الجهاز فقط — لا يتغيّر شيء في أيّ من الهاتفين.',
  rootdevice_unavailable_title: 'غير متاح في هذا الإصدار',
  rootdevice_unavailable_body:
    'محرك مضيف USB غير متاح في هذا الإصدار. حدّث التطبيق وحاول مجددًا.',
  rootdevice_connect_title: 'اوصل الهاتف الثاني',
  rootdevice_connect_body:
    'وصّل الهاتف الآخر بهذا الهاتف بكابل USB-C للبيانات ثم اضغط اتصال. إذا لم يظهر شيء، تأكد أن الكابل ينقل البيانات — كابلات الشحن وحدها لا تصلح.',
  rootdevice_connect_button: 'اتصال',
  rootdevice_connecting_title: 'جارٍ الاتصال',
  rootdevice_connecting_body:
    'راقب الهاتف الآخر: سيعرض رسالة «السماح بتصحيح USB» أثناء اتصالنا. اضغط «السماح» على ذلك الهاتف.',
  rootdevice_working: 'جارٍ العمل…',
  rootdevice_error_notarget:
    'لم يُعثر على أي هاتف Android على كابل USB. تأكد أن الكابل للبيانات وأن تصحيح USB مفعّل في الهاتف الآخر.',
  rootdevice_role_host: 'المضيف',
  rootdevice_role_device: 'العميل',
  rootdevice_role_nolink: 'غير متاح',
  rootdevice_error_role: 'تم تحديد دور المضيف بشكل خاطئ في هذا التوصيل. افصل وأعد توصيل الطرفين، ثم اضغط على اتصال مرة أخرى.',
  rootdevice_force_host: 'التبديل إلى دور المضيف',
  rootdevice_force_working: 'جارٍ التبديل إلى المضيف…',
  rootdevice_force_root_needed: 'يتطلب روت. اضغط لمنح وصول الروت — يسأل الهاتف مرة واحدة.',
  rootdevice_force_failed: 'تعذّر تبديل دور USB. افصل وأعد توصيل الطرفين.',
  rootdevice_nonroot_tell: 'تحقق من إشعار USB في Android على هذا الهاتف: «شحن جهاز موصول عبر USB» = هذا الهاتف هو المضيف؛ «شحن هذا الجهاز عبر USB» = ليس المضيف — افصل وأعد التوصيل.',
  rootdevice_error_permission:
    'لم يُمنح إذن USB. يجب قبول نافذة النظام للتواصل مع الهاتف الآخر.',
  rootdevice_error_detached:
    'انفصل الهاتف الآخر. أعد وصله وحاول من جديد.',
  rootdevice_error_auth: 'تعذّر الاتصال: {detail}',
  rootdevice_error_unknown: 'خطأ غير معروف',
  rootdevice_error_fastboot_notfound:
    'لم يُعثر على هاتف في وضع أداة الإقلاع. تأكد أن الهاتف الآخر يعرض شاشة أداة الإقلاع ثم حاول مجددًا.',
  rootdevice_error_fastboot: 'فشل الاتصال بأداة الإقلاع: {detail}',
  rootdevice_identity_title: 'هوية الجهاز',
  rootdevice_id_model: 'الطراز',
  rootdevice_id_codename: 'الاسم الرمزي',
  rootdevice_id_manufacturer: 'المُصنّع',
  rootdevice_id_android: 'أندرويد',
  rootdevice_id_build: 'الإصدار البرمجي',
  rootdevice_bootloader_button: 'فحص حالة أداة الإقلاع',
  rootdevice_reboot_sheet_title: 'إعادة تشغيل إلى أداة الإقلاع',
  rootdevice_reboot_sheet_body:
    'سيعاد تشغيل الهاتف الآخر الآن إلى أداة إقلاعه. هذا لا يغيّر شيئًا فيه — تُخرَج أداة الإقلاع بزر الطاقة. هل تريد المتابعة؟',
  rootdevice_reboot_sheet_confirm: 'أعد تشغيله',
  rootdevice_bootwait_title: 'بانتظار أداة الإقلاع',
  rootdevice_bootwait_body:
    'الهاتف الآخر يعيد التشغيل. عندما تظهر شاشة أداة الإقلاع، اضغط الزر أدناه — سيظهر الهاتف كجهاز USB جديد ويطلب الإذن مرة أخرى.',
  rootdevice_bootwait_button: 'تعرض أداة الإقلاع الآن',
  rootdevice_start_over: 'البدء من جديد',
  rootdevice_preflight_title: 'بيانات أداة الإقلاع',
  rootdevice_fb_product: 'المنتج',
  rootdevice_fb_unlocked: 'مفتوح',
  rootdevice_fb_secure: 'حالة الأمان',
  rootdevice_fb_bootloader: 'أداة الإقلاع',
  rootdevice_fb_serial: 'الرقم التسلسلي',
  rootdevice_preflight_note:
    'هذه البيانات فحوصات قراءة فقط لأداة الإقلاع. لم يُرسل شيء إلى الهاتف.',
  hub_rootdevice_name: 'عمل روت لجهاز آخر',
  hub_rootdevice_desc: 'وجّه هاتفًا ثانيًا من هذا الهاتف',
};
