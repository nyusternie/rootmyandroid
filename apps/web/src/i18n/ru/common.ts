// src/i18n/ru/common.ts — русский chrome-словарь. Контракт и глоссарий —
// в en/common.ts (бренды, продукты, названия планов, сторонние названия,
// команды/пути и цены не переводятся).
import type en from '../en/common'

const common: typeof en = {
  metaDescription:
    'Root My Android — отсканируйте ваше Android-устройство и получите план рутирования / обновления. Без email, без пароля. Простые обновления с ограниченным сроком.',
  navGuides: 'Гайды',
  navRoms: 'Прошивки',
  navGurus: 'Gurus',
  navPricing: 'Цены',
  modalDismiss: 'Понятно',
  modalWarn: 'Стоп',
  modalOk: 'Подтверждено',
  navScan: 'Сканировать',
  navAccount: 'Мой аккаунт',
  langLabel: 'Язык',
  footerTagline:
    'Отсканируйте ваше Android-устройство и получите план рутирования / обновления. Без email, без пароля.',
  navExplore: 'Обзор',
  footerAbout: 'О проекте',
  themeLight: 'Светлая',
  themeDark: 'Тёмная',
  themeSystem: 'Системная',
  footerProduct: 'Продукт',
  footerResources: 'Ресурсы',
  footerModels: 'Модели',
  footerLegal: 'Правовая информация',
  footerAccount: 'Мой аккаунт',
  footerScan: 'Сканирование',
  footerGuides: 'Гайды',
  footerCommandGuard: 'CommandGuard',
  footerMasterKey: 'Master Key',
  footerWhy: 'Зачем рутировать?',
  footerRoms: 'Прошивки',
  footerDevices: 'Устройства',
  footerKernels: 'Kernels',
  footerRootz: 'Rootz',
  footerGa: 'Guardian Angel',
  footerGurus: 'Gurus',
  footerPricing: 'Цены',
  footerHarness: 'Harness',
  footerParents: 'Родителям',
  footerAgents: 'AI-агентам',
  footerMcp: 'MCP',
  footerTerms: 'Условия использования',
  footerPrivacy: 'Конфиденциальность',
  footerRefunds: 'Возвраты',
  // Баннер кампании Keep Android Open (источники фактов — в en/common.ts).
  bannerText:
    'Google потребует, чтобы каждое приложение на сертифицированном Android-устройстве было выпущено проверенным Google разработчиком — глобальное внедрение начнётся в 2027 году. Ваш телефон скоро перестанет быть вашим.',
  bannerDismiss: 'Скрыть баннер',
  bannerCountdown:
    'До блокировки приложений осталось <strong>{n}</strong> дн. — глобальное внедрение начнётся в 2027 году. Ваш телефон скоро перестанет быть вашим.',
  bannerPostDeadline: 'Глобальное внедрение блокировки приложений началось — держите Android открытым.',
  // The plans-vs-GURU plain-English box (owner ruling 2026-12-26,
  // verbatim): plans lead, GURU is the secondary purchase — the
  // two-currency system legible in one read.
  plansBox: 'Планы покупают время инструментов. GURU покупает мышление ИИ. Оба предоплачены, ничто не продлевается.',

  // The "Shipped in the open" trust strip (owner ruling 2026-12-26, the
  // marketing review): the four VERIFIABLE trust facts at every money
  // moment — facts only; testimonials are never quoted without a source.
  trustStripTitle: 'Работаем открыто',
  trustOpen: 'Открытый код',
  trustOpenSub: 'Полное приложение и этот сайт — код публичен на GitHub',
  trustFdroid: 'В F-Droid',
  trustFdroidSub: 'Проверяемые, воспроизводимые сборки в репозитории F-Droid',
  trustNoTrack: 'Без сторонних трекеров',
  trustNoTrackSub: 'Только свои данные, только с согласия — по умолчанию ничего «звонит домой»',
  trustRefund: 'Возврат 14 дней',
  trustRefundSub: 'На покупки планов через PayPal — ПОЛНАЯ сумма возвращается, БЕЗ объяснения причин',

}

export default common
