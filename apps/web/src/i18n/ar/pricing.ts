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
// حقل badge (يُتجاهل لبطاقات Guardian؛ يعرضه Colonel Su لـ Rootz).
import type en from '../en/pricing'

const pricing: typeof en = {
  metaTitle: 'الأسعار',
  metaDescription:
    'مراقبة Guardian Angel (LITE بـ $5.00/شهر، PRO بـ $30.00/سنة) وRootz — الـ Android AI Harness (LITE بـ $2.00/شهر، PRO بـ $15.00/سنة). ترقيات بمدة محددة — بلا بريد، بلا كلمة مرور، بلا تجديد تلقائي.',
  h1Before: 'منتجان. ',
  h1Highlight: 'ترقيات بمدة محددة.',
  lede:
    'يرعى Guardian Angel أجهزتك بمدد مراقبة شهرية وسنوية. وRootz — الـ Android AI Harness، بنماذج مفتوحة وعلى الجهاز — يفتح الأدوات الاحترافية بمدة LITE شهرية ومدة PRO سنوية. كلاهما يعمل على الحساب نفسه الذي يحترم خصوصيتك — بلا بريد، بلا كلمة مرور، رقم حسابك فقط. أضف الوقت بترقية متى شئت — بلا تجديد تلقائي، بلا بطاقة مخزنة.',
  freeH2Name: 'Free',
  freeH2PriceSuffix: ' للأبد',
  freeText:
    'فحص الجهاز من المتصفح (ADB للقراءة فقط)، وكشف حالة الـ bootloader وإمكانية فتح القفل، واختيار طريقة التجذير، ومكتبة الأدلة الكاملة — بلا حساب.',
  freeCta: 'ابدأ مجانًا',
  guardianTiers: [
    {
      badge: '/img/badge-guardian-lite.webp',
      alt: 'Guardian Angel LITE — درع بهالة واحدة',
      name: 'Guardian Angel',
      level: 'LITE',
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
      badge: '/img/badge-guardian-pro.webp',
      alt: 'Guardian Angel PRO — درع بهالتين',
      name: 'Guardian Angel PRO',
      level: 'PRO',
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
      badge: '/img/brand/colonel-su-staff.webp',
      alt: 'Colonel Su — روبوت android حكيم مُسنّ يحمل عصا تحمل شعار SU',
      name: 'Rootz — الـ Android AI Harness',
      level: 'LITE',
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
      badge: '/img/brand/colonel-su-staff.webp',
      alt: 'Colonel Su — روبوت android حكيم مُسنّ يحمل عصا تحمل شعار SU',
      name: 'Rootz — الـ Android AI Harness',
      level: 'PRO',
      price: '$15.00',
      per: 'سنة',
      features: [
        'Log Analysis',
        'ذكاء اصطناعي على الجهاز — الـ Harness (مشمول، ليس GURU أبدًا)',
        'مدة مستقلة لسنة واحدة',
        'يجتمع مع أي خطة Guardian Angel — أو يعمل وحده',
      ],
      ctaLabel: 'ترقية',
      tag: null as string | null,
      featured: false,
    },
  ],
  offerSuffix:
    'ترقية لمرة واحدة بمدة محددة — بلا تجديد تلقائي، بلا بطاقة مخزنة.',
  footnote:
    'كل الترقيات بمدة محددة: أضف الوقت متى شئت — بلا تجديد تلقائي، بلا بطاقة مخزنة. يستطيع مستخدمو Guardian Angel التبديل بين LITE وPRO متى شاءوا؛ ويعمل Rootz PRO بمدة سنة واحدة مع أي خطة Guardian Angel أو بدونها. تُدار عمليات الدفع بالبطاقة للخطط عبر PayPal من صفحة الحساب. GURU هو وحدة الاستدلال فقط: 1.00 GURU = $1.00، يُنفق حسب الاستخدام على الـ Gurus وعلى وقت الخطط أبدًا. حِزم الميزات قيد الصياغة النهائية — التشكيلة أعلاه هي العرض الحالي.',
}

export default pricing
