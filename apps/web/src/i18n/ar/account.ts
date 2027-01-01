// src/i18n/ar/account.ts — قاموس صفحة الحساب بالعربية. العقد:
// en/account.ts. أرقام الحسابات وأسماء المنتجات (Root My Android،
// Guardian Angel، Rootz، Rootz PRO) لا تُترجم (مسرد AGENTS.md).
// المفاتيح ذات المقاطع المقسومة (leadPre/Is/Post وdevFup* وtimeNote*)
// موجودة لأن الروابط المضمّنة و<em> تبقى في الـ markup — نمط المفاتيح
// المقسومة نفسه المستخدم في home.ts. مفاتيح msg* هي رسائل وقت
// التشغيل لسكربت /account (يقرؤها src/scripts/account.ts من خصائص
// data-msg-*).
import type en from '../en/account'

const account: typeof en = {
  metaTitle: 'الحساب',
  metaDescription:
    'حسابك في Root My Android: أنشئ رقم حساب وأضف وقتًا. بلا بريد إلكتروني، بلا كلمة مرور.',
  h1: 'حسابك',
  leadPre: 'بلا بريد. بلا كلمة مرور. رقم حسابك المكوّن من 16 رقمًا ',
  leadIs: 'هو',
  leadPost: ' حسابك — احفظه في مكان آمن.',
  numH2: 'رقم الحساب',
  numPlaceholder: '1234 5678 9012 3456',
  lookupBtn: 'بحث',
  createBtn: 'إنشاء حساب جديد',
  balanceLabel: 'الرصيد',
  daysUnit: 'يومًا',
  actH: 'نشاط GURU الأخير',
  actTopup: 'شحن GURU',
  actSage: 'دور Sage',
  actElder: 'دور The Elder',
  actReferral: 'مكافأة إحالة',
  actVoucher: 'قسيمة مستبدلة',
  actOther: 'نشاط GURU',
  actAfter: 'الرصيد {balance}',
  devicesH2: 'أجهزتك',
  devicesNote:
    'الهواتف المقترنة بهذا الحساب. كلتا الصفحتين تطلبان الرقم المكوّن من 16 رقمًا نفسه — رقم الحساب هو بيانات الدخول، ولا يُخزَّن هنا شيء آخر.',
  devicesGuardian: 'أجهزة Guardian Angel',
  devicesRootz: 'طرفية Rootz',
  devLinkGuardian: 'Guardian Angel',
  devFupMid: ' تفتح واجهة shell مشفرة من الطرف إلى الطرف على جهاز Rootz مقترن. ',
  devLinkTerminal: 'الطرفية',
  devFupEnd: 'تعرض الهواتف المُدارة وموعد اقتران كل منها؛ وإعدادات الجهاز تبقى داخل التطبيق.',
  timeH2: 'أضف وقتًا إلى خطتك',
  timeNoteA:
    'كل خطة هي ترقية بمدة محددة: أضف الوقت متى شئت — بلا تجديد تلقائي، بلا بطاقة مخزنة. انظر ',
  timeLinkPricing: 'الأسعار',
  timeNoteB: ' للتشكيلة الحالية. الدفع أدناه — تُدار مدفوعات البطاقة عبر PayPal.',
  planLabel: 'اختر خطة',
  plans: [
    { id: 'rootz_lite', name: 'Rootz LITE', sub: '$2.00 · 30 يومًا' },
    { id: 'rootz_pro', name: 'Rootz PRO', sub: '$15.00 · 365 يومًا' },
    { id: 'guardian_lite', name: 'Guardian Angel LITE', sub: '$5.00 · 30 يومًا' },
    { id: 'guardian_pro', name: 'Guardian Angel PRO', sub: '$30.00 · 365 يومًا' },
  ],
  refundKicker: 'سياسة الاسترداد',
  cardNote: 'ادفع عبر PayPal أو ببطاقة ائتمان/خصم — لا تحتاج إلى حساب PayPal للدفع بالبطاقة.',
  payeeNote: 'تُستلم المدفوعات بواسطة House of SDOT, LLC',
  refundLink: 'سياسة الاسترداد',
  refundNote: 'مشتريات PayPal تشمل ضمان استرداد الأموال لمدة 14 يومًا؛ مدفوعات العملات الرقمية نهائية باستثناءات قليلة — راجع ',
  checkoutNote:
    'يُحدَّد مبلغ الخطة ومدتها من الخادم عند إنشاء الطلب — بيانات البطاقة لا تلمس خوادمنا أبدًا.',
  errNoAccountCheckout: 'أدخل رقم حسابك أعلاه أولًا — ثم اختر خطة.',
  errCheckoutStart: 'تعذّر بدء الدفع. حاول مرة أخرى بعد لحظات.',
  errCapture: 'تمت الموافقة على الدفعة لكن فشل الالتقاط — يُقيَّد حسابك تلقائيًا عبر معالج المدفوعات؛ لا شيء تحتاج لإعادة محاولته.',
  errSdkLoad: 'تعذّر تحميل الدفع بالبطاقة. حاول مرة أخرى بعد لحظات.',
  errCheckoutWorking: 'جارٍ فتح PayPal…',
  errCancelledCheckout: 'أُلغيت عملية الدفع. لم يُحصَّل أي مبلغ.',
  payUnavailable: 'الدفع بالبطاقة غير متاح على هذا الحساب حاليًا.',
  msgCaptured: 'تم تأكيد الدفعة — أُضيف وقت الخطة إلى حسابك.',
  auditH2: 'تدقيق الجهاز',
  auditNote:
    'افحص أي جهاز في الوقت الحقيقي — واعرف أي التطبيقات على جهاز Android مشمولة فعلًا بالنسخ الاحتياطي، وأيها يفقد كل شيء بفقدان هاتف واحد.',
  auditBtn: 'افتح تدقيق الجهاز',
  inviteH2: 'ادعُ صديقًا',
  inviteNote:
    'شارك رابط دعوتك — عندما يربط صديق رمزك، تُقيَّد مكافآت الإحالة لكما مع اكتمال محطاته (أول فحص، ترقيات الخطط).',
  inviteCodeLabel: 'رمز الدعوة الخاص بك',
  inviteEarnedLabel: 'مكافآت الإحالة المكتسبة:',
  inviteEarnedUnit: 'GURU',
  inviteTrackBtn: 'تتبَّع المكافآت',
  inviteCopyBtn: 'نسخ رابط الدعوة',
  msgInviteLinked: 'تم ربط الدعوة — ستُضاف المكافآت إلى الحسابَين مع اكتمال الإنجازات.',
  msgInviteBad: 'رمز الدعوة غير معروف — لم يتم الربط.',
  msgInviteSelf: 'رمز الدعوة هذا يخص هذا الحساب بالفعل.',
  msgInviteTaken: 'هذا الحساب مرتبط بدعوة بالفعل — دعوة واحدة لكل حساب، مدى الحياة.',
  msgInviteFail: 'تعذّر ربط الدعوة. حاول مجددًا بعد قليل.',
  msgInviteCopied: 'تم نسخ رابط الدعوة.',
  cryptoNote:
    'ادفع بالعملات الرقمية — BTC وLTC وXRP وTON و14 عملة أخرى. اختر خطة ثم عملة؛ يُحدَّد المبلغ بالضبط من الخادم.',
  coinChips: [
    { ticker: 'btc', label: 'Bitcoin (BTC)' },
    { ticker: 'xmr', label: 'Monero (XMR)' },
    { ticker: 'zec', label: 'Zcash (ZEC)' },
    { ticker: 'bch', label: 'Bitcoin Cash (BCH)' },
    { ticker: 'ltc', label: 'Litecoin (LTC)' },
  ],
  coinPlaceholder: 'ابحث عن عملة أخرى، مثل usdttrc20',
  coinSearchLabel: 'ابحث عن عملة أخرى',
  cryptoBtn: 'ادفع بالعملات الرقمية',
  errNoPlan: 'اختر خطة أولًا — انقر على إحدى بطاقات الخطط أعلاه (تشير ✓ إلى اختيارك)، ثم ادفع عبر PayPal أو ببطاقة.',
  errCryptoPickPlan: 'اختر خطة أولًا — انقر على إحدى بطاقات الخطط أعلاه (تشير ✓ إلى اختيارك)، ثم اختر عملة أدناه.',
  errCryptoCoin: 'أدخل رمز عملة، مثل btc أو usdttrc20.',
  errCryptoWorking: 'جارٍ إنشاء الدفعة…',
  errCryptoInvalid: 'تحقق من الخطة ورمز العملة — مثل btc أو usdttrc20.',
  errCryptoDown: 'الدفع بالعملات الرقمية غير متاح الآن. حاول مرة أخرى بعد لحظات.',
  errCryptoFail: 'تعذّر إنشاء الدفعة — قد تكون تلك العملة غير متاحة مؤقتًا. جرّب عملة أخرى.',
  msgCryptoCredited: 'وصلت الدفعة — أُضيف وقت الخطة إلى حسابك.',
  msgSaved: 'احفظ هذا الرقم — إنه الطريقة الوحيدة للوصول إلى حسابك.',
  msgCreateFail: 'تعذّر إنشاء الحساب. حاول مرة أخرى.',
  msgNetwork: 'خطأ في الشبكة. هل الـ API متاحة؟',
  msgNotFound: 'لم يُعثر على الحساب. تحقق من الرقم وحاول مرة أخرى.',
  msgInvalidNumber: 'هذا لا يبدو رقم حساب صالحًا من 16 رقمًا.',
  msgLookupFail: 'فشل البحث.',
  msgPaid: 'وصلت الدفعة — سيُحدَّث رصيدك قريبًا.',
  msgPaidConfirming: 'جارٍ تأكيد دفعتك…',
  msgCancelled: 'أُلغيت عملية الدفع. لم يُحصَّل أي مبلغ.',
}

export default account
