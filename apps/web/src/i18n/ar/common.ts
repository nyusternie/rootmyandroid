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
  navMenu: 'القائمة',
  langLabel: 'اللغة',
  footerTagline:
    'افحص جهاز Android واحصل على خطة تجذير / ترقية. بدون بريد إلكتروني وبدون كلمة مرور.',
  footerProduct: 'المنتج',
  footerResources: 'الموارد',
  footerModels: 'الطُرز',
  footerLegal: 'القانوني',
  footerAccount: 'حسابي',
  footerScan: 'الفحص',
  footerGuides: 'الأدلة',
  footerCommandGuard: 'CommandGuard',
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
}

export default common
