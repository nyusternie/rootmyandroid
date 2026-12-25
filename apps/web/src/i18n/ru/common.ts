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
  navMenu: 'Меню',
  langLabel: 'Язык',
  footerTagline:
    'Отсканируйте ваше Android-устройство и получите план рутирования / обновления. Без email, без пароля.',
  footerProduct: 'Продукт',
  footerResources: 'Ресурсы',
  footerModels: 'Модели',
  footerLegal: 'Правовая информация',
  footerAccount: 'Мой аккаунт',
  footerScan: 'Сканирование',
  footerGuides: 'Гайды',
  footerCommandGuard: 'CommandGuard',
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
}

export default common
