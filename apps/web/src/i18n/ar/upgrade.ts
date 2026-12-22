// src/i18n/ar/upgrade.ts — the shared product-page rails copy (owner
// order 2026-12-22 #5). Typed 1:1 against the English contract; the
// rails' own strings reuse the account dictionary (ar) verbatim.
// ar = formal MSA with Latin tech terms, Western digits (per-locale
// ruling); RTL rides Base.astro's dir="rtl".
const upgrade = {
  h2: 'قم بالترقية في ثوانٍ',
  accountLabel: 'الحساب',
  noAccountPre: 'تحتاج إلى حساب للدفع — أنشئ واحدًا في ثوانٍ في ',
  noAccountLink: 'صفحة الحساب',
  noAccountPost: '. بدون بريد إلكتروني، بدون كلمة مرور.',
  errNoAccount: 'تحتاج إلى حساب أولاً — أنشئ حسابًا أو سجّل الدخول في صفحة الحساب، ثم اختر خطة.',
}

export default upgrade
