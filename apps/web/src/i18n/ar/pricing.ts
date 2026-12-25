// src/i18n/ar/pricing.ts — قاموس صفحة الأسعار بالعربية. العقد:
// en/pricing.ts. يُطبق مسرد en/common.ts: أسماء المنتجات والخطط
// (Guardian Angel LITE / PRO، Rootz LITE / PRO) والأسعار لا تُترجم —
// يبقى السعر '$5.00'/'$15.00'/'$30.00'/'$2.00' مع priceCurrency USD
// في كل لغة (جدول AGENTS.md؛ الخصومات لا تُثبَّت في العملاء أبدًا).
// أوامر المالك 2026-12-21: إعادة تسعير Rootz LITE من $2.50 إلى
// $2.00 (تعديل على كتالوج r.41)؛ صيغة المبالغ بكسور صريحة ($2.00،
// لا $2 أبدًا)؛ أسماء الفئات بأحرف كبيرة (LITE/PRO)؛ يقدَّم Rootz
// أولًا وقبل كل شيء باعتباره Android AI Harness (ذكاء اصطناعي بنماذج
// مفتوحة وعلى الجهاز — بلا أسماء عائلات نماذج). تبديل الكتالوج r.41
// (2026-12-19): أصبح Guardian Angel Pro بـ $30/365 يومًا (كان
// $15/30 يومًا) — الإطار LITE شهري، PRO سنوي. جرف r.25 للغة: كلمتا
// "اشتراك"/"اشترك" محظورتان — هذه "ترقيات بمدة محددة" وزر الإجراء
// "ترقية". نصوص alt لفئات Guardian هي aria-labels لعلامات SVG؛ يبقى
// حقل badge (يُتجاهل لبطاقات Guardian؛ يعرضه Colonel Soo لـ Rootz).
import type en from '../en/pricing'

const pricing: typeof en = {
  metaTitle: 'الأسعار',
  metaDescription:
    'مراقبة Guardian Angel (LITE بـ $5.00/شهر، PRO بـ $30.00/سنة) وRootz — الـ Android AI Harness (LITE بـ $2.00/شهر، PRO بـ $15.00/سنة). ترقيات بمدة محددة — بلا بريد، بلا كلمة مرور، بلا تجديد تلقائي.',
  h1Before: 'منتجان. ',
  h1Highlight: 'ترقيات بمدة محددة.',
  ledeLines: [
    'يرعى Guardian Angel أجهزتك — مدد مراقبة شهرية وسنوية.',
    'Rootz — Android AI Harness، نماذج مفتوحة وكل شيء على الجهاز — يفتح الأدوات الاحترافية بمدة LITE شهرية ومدة PRO سنوية.',
    'كلاهما يعمل على الحساب نفسه القائم على الخصوصية: بلا بريد إلكتروني، بلا كلمة مرور — رقم حسابك فقط. أضف الوقت متى شئت — بلا تجديد تلقائي، بلا بطاقة محفوظة.',
  ],
  freeH2Name: 'Free',
  freeH2PriceSuffix: ' للأبد',
  freeText:
    'فحص الجهاز من المتصفح (ADB للقراءة فقط)، وكشف حالة الـ bootloader وإمكانية فتح القفل، واختيار طريقة التجذير، ومكتبة الأدلة الكاملة — بلا حساب.',
  freeCta: 'ابدأ مجانًا',
  guardianTiers: [
    {
      badge: 'https://media.rootmyandroid.com/img/brand/guardian-card-lite.webp',
      alt: 'Guardian Angel LITE — روبوت أخضر بهالة ذهبية واحدة',
      name: 'Guardian Angel LITE',
      price: '$5.00',
      per: 'شهر',
      features: [
        'قراءة التطبيقات المثبتة',
        'قراءة الرسائل',
        'نسخ احتياطية مشفرة إلى السحابة لمدة 72 ساعة (5 GB)',
        'تغطية حتى جهازين',
        'مدة 30 يومًا — أضف الوقت متى شئت',
      ],
      ctaLabel: 'ترقية',
      tag: null as string | null,
      featured: false,
    },
    {
      badge: 'https://media.rootmyandroid.com/img/brand/guardian-card-pro.webp',
      alt: 'Guardian Angel PRO — روبوت أخضر بهالتين ذهبيتين',
      name: 'Guardian Angel PRO',
      price: '$30.00',
      per: 'سنة',
      features: [
        'كل ما في Guardian Angel LITE',
        'قراءة سجل المكالمات',
        'عرض الصور والوسائط',
        'عرض الكاميرا والفيديو',
        'نسخ احتياطية مشفرة دائمة في السحابة (5 GB)',
        'مدة 365 يومًا — أضف الوقت متى شئت',
        'التبديل بين LITE وPRO متى شئت',
      ],
      ctaLabel: 'ترقية',
      tag: 'موصى به' as string | null,
      featured: true,
    },
  ],
  rootzTiers: [
    {
      badge: 'https://media.rootmyandroid.com/img/brand/colonel-soo-staff.webp',
      alt: 'Colonel Soo — روبوت android حكيم مُسنّ يحمل عصا تحمل شعار SU',
      name: 'Rootz LITE',
      price: '$2.00',
      per: 'شهر',
      features: [
        'Log Analysis بحد استخدام',
        'فحص صحة الجذر',
        'ذكاء اصطناعي على الجهاز — الـ Harness (مشمول، ليس GURU أبدًا)',
        'مدة 30 يومًا — أضف الوقت متى شئت',
      ],
      ctaLabel: 'ترقية',
      tag: null as string | null,
      featured: false,
    },
    {
      badge: 'https://media.rootmyandroid.com/img/brand/colonel-soo-staff.webp',
      alt: 'Colonel Soo — روبوت android حكيم مُسنّ يحمل عصا تحمل شعار SU',
      name: 'Rootz PRO',
      price: '$15.00',
      per: 'سنة',
      features: [
        'Log Analysis',
        'ذكاء اصطناعي على الجهاز — الـ Harness (مشمول، ليس GURU أبدًا)',
        'مدة مستقلة لسنة واحدة',
        'يجتمع مع أي خطة Guardian Angel — أو يعمل وحده',
      ],
      ctaLabel: 'ترقية',
      tag: 'موصى به' as string | null,
      featured: true,
    },
  ],
  offerSuffix:
    'ترقية لمرة واحدة بمدة محددة — بلا تجديد تلقائي، بلا بطاقة مخزنة.',
  footnotePoints: [
    'جميع الترقيات محدودة المدة — أضف الوقت متى شئت. لا تجديد تلقائي، لا بطاقة محفوظة.',
    'يمكن لمستخدمي Guardian Angel التبديل بين LITE وPRO في أي وقت؛ يعمل Rootz PRO لمدة عام ولا يتطلب خطة Guardian Angel.',
    'ادفع عبر PayPal (البطاقات) أو العملات المشفرة — تتم عملية الدفع في صفحات Rootz وGuardian Angel والحساب.',
    'GURU هو وحدة الاستدلال فقط: 1.00 GURU = $1.00، يُستهلك حسب الاستخدام في Gurus ولا يُستخدم أبداً لوقت الخطط.',
    'حزم الميزات قيد الإقرار النهائي — التشكيلة أعلاه هي العرض الحالي.',
  ],
  refundKicker: 'سياسة الاسترداد',
  refundNote: 'مشتريات PayPal تشمل ضمان استرداد الأموال لمدة 14 يومًا؛ مدفوعات العملات الرقمية نهائية باستثناءات قليلة — راجع ',
  refundLink: 'سياسة الاسترداد',
}

export default pricing
