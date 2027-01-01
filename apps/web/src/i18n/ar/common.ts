// src/i18n/ar/common.ts — قاموس الواجهة العامة بالعربية (الرأس،
// التذييل، مبدّل اللغة، الميتا الافتراضية). العقد: en/common.ts
// (كل ملف غير إنجليزي يُكتب بنمط `typeof en`). المسرد — لا يُترجم
// أبدًا: أسماء العلامات والمنتجات (Root My Android، Guardian Angel،
// Rootz، Gurus)، أسماء الخطط (Free / LITE / PRO)، أسماء الأطراف
// الثالثة (Magisk، TWRP، GrapheneOS…)، الأوامر والمسارات التقنية،
// وكل الأسعار ($5.00 / $15.00 — جدول الأسعار في AGENTS.md). نصوص
// الروابط وأوصاف الميزات تُترجم.
import type en from '../en/common'

const common: typeof en = {
  metaDescription:
    'Root My Android — افحص جهاز Android واحصل على خطة تجذير / ترقية. بدون بريد إلكتروني وبدون كلمة مرور. ترقيات بمدة محددة، ببساطة.',
  navGuides: 'الأدلة',
  navRoms: 'الرومات',
  navGurus: 'الـ Gurus',
  navPricing: 'الأسعار',
  modalDismiss: 'حسنًا',
  modalWarn: 'انتظر',
  modalOk: 'تم التأكيد',
  navScan: 'افحص الآن!',
  navAccount: 'حسابي',
  langLabel: 'اللغة',
  footerTagline:
    'افحص جهاز Android واحصل على خطة تجذير / ترقية. بدون بريد إلكتروني وبدون كلمة مرور.',
  navExplore: 'استكشف',
  footerAbout: 'عن الموقع',
  themeLight: 'فاتح',
  themeDark: 'داكن',
  themeSystem: 'النظام',
  footerProduct: 'المنتج',
  footerResources: 'الموارد',
  footerModels: 'الطُرز',
  footerLegal: 'القانوني',
  footerAccount: 'حسابي',
  footerScan: 'الفحص',
  footerGuides: 'الأدلة',
  footerCommandGuard: 'CommandGuard',
  footerMasterKey: 'Master Key',
  footerWhy: 'لماذا التجذير؟',
  footerRoms: 'الرومات',
  footerDevices: 'الأجهزة',
  footerKernels: 'Kernels',
  footerRootz: 'Rootz',
  footerGa: 'Guardian Angel',
  footerGurus: 'الـ Gurus',
  footerPricing: 'الأسعار',
  footerHarness: 'Harness',
  footerParents: 'للأهل',
  footerAgents: 'للوكلاء',
  footerMcp: 'MCP',
  footerTerms: 'الشروط',
  footerPrivacy: 'الخصوصية',
  footerRefunds: 'المبالغ المستردة',
  bannerText:
    'ستطلب Google أن تأتي كل تطبيق على أجهزة Android المعتمدة من مطوّر موثّق من Google — يبدأ الطرح العالمي في 2027. هاتفك على وشك أن يتوقف عن كونه هاتفك.',
  bannerDismiss: 'إخفاء اللافتة',
  bannerCountdown:
    'باقي <strong>{n}</strong> يومًا حتى قفل التطبيقات — يبدأ الطرح العالمي في 2027. هاتفك على وشك أن يتوقف عن كونه هاتفك.',
  bannerPostDeadline: 'بدأ الطرح العالمي لقفل التطبيقات — أبقِ Android مفتوحًا.',
  // The plans-vs-GURU plain-English box (owner ruling 2026-12-26,
  // verbatim): plans lead, GURU is the secondary purchase — the
  // two-currency system legible in one read.
  plansBox: 'الخطط تشتري وقت الأدوات. GURU يشتري تفكير الذكاء الاصطناعي. كلاهما مسبق الدفع، ولا يتجدد أي منهما.',

  // The "Shipped in the open" trust strip (owner ruling 2026-12-26, the
  // marketing review): the four VERIFIABLE trust facts at every money
  // moment — facts only; testimonials are never quoted without a source.
  trustStripTitle: 'نُشر بانفتاح كامل',
  trustOpen: 'مصدر مفتوح',
  trustOpenSub: 'التطبيق كاملًا وهذا الموقع — الكود معلن على GitHub',
  trustFdroid: 'مُدرج في F-Droid',
  trustFdroidSub: 'بناءات موثوقة قابلة لإعادة الإنتاج في مستودع F-Droid',
  trustNoTrack: 'بلا متتبعات خارجية',
  trustNoTrackSub: 'طرف أول فقط، وبموافقتك فقط — لا شيء يتصل خفيةً افتراضيًا',
  trustRefund: 'استرداد خلال 14 يومًا',
  trustRefundSub: 'على مشتريات الخطط عبر PayPal — يُعاد كامل المبلغ، دون أسئلة',

}

export default common
