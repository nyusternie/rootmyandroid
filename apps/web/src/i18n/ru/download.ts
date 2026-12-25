// src/i18n/ru/download.ts — русский словарь страницы загрузки. Контракт —
// en/download.ts. Имена APK-файлов, имена пакетов, URL, названия магазинов
// и версии не переводятся.
import type en from '../en/download'

const download: typeof en = {
  metaTitle: 'Скачать приложения',
  metaDescription:
    'Скачайте Root My Android — избранный клиент, прямой APK. Apple App Store и Google Play — скоро. APK Rootz и Guardian Angel остаются доступны.',
  h1: 'Скачать приложения',
  tagline: 'Прямые загрузки APK — каждая сборка устанавливается прямо с этой страницы.',
  heroCta: 'Скачать последнюю сборку',
  heroInstall: 'Как установить',
  heroArtAlt:
    'Супергерой SU из Root My Android — зелёный Android-робот в красном плаще держит светящийся жёлтый ромб, вокруг парят три плитки приложений',
  trustAndroid: 'Android 7.0+',
  trustSigned: 'APK подписаны',
  trustFree: 'Бесплатное ядро сканирования, без аккаунта',
  featuredEyebrow: 'Избранный клиент',
  featuredStatus: 'Скользящая сборка из master — свежий APK в каждом запуске CI',
  featuredArtAlt:
    'Супергерой SU из Root My Android — зелёный Android-робот с красным плащом и жёлтым щитом SU на груди',
  appStoreName: 'Apple App Store',
  playStoreName: 'Google Play',
  comingSoon: 'Скоро',
  appsH2: 'Три приложения, одна страница загрузки',
  appsNote: 'Каждый APK устанавливается напрямую — аккаунт магазина не нужен.',
  downloadCta: 'Скачать',
  packageLabel: 'Пакет',
  featuredBadge: 'Последняя сборка',
  rootzBadge: 'Скользящая предварительная сборка',
  guardianBadge: 'Скользящая сборка',
  featuredPoint1: 'Сканирование устройства через ADB только для чтения',
  featuredPoint2: 'Зашифрованные резервные копии в ваш аккаунт',
  featuredPoint3: 'Сопряжённые устройства Guardian и инструменты',
  rootzPoint1: 'Сопряжение и shell по беспроводному ADB',
  rootzPoint2: 'Демон-ретранслятор на телефонах без root',
  rootzPoint3: 'Редактор терминала и анализ журналов (Pro)',
  guardianPoint1: 'Статистика использования и блокировка рекламы',
  guardianPoint2: 'Мониторинг сообщений и журнала вызовов',
  guardianPoint3: '2 устройства на Lite, 5 на Pro',
  rootzH2: 'Rootz',
  rootzArtAlt:
    'Полковник Су — пожилой зелёный Android-робот с белой бородой, круглыми очками и тёмно-серой мантией, держит посох с жёлтым ромбом SU',
  guardianH2: 'Guardian Angel',
  guardianArtAlt: 'Guardian Angel — зелёный Android-робот с тонким золотым нимбом',
  startH2: 'Не знаете, какую сборку выбрать?',
  startP: 'Начните с бесплатного сканирования в браузере — без установки и аккаунта.',
  startCta: 'Открыть бесплатное сканирование',
  installH2: 'Установка',
  installStep1: 'Скачайте APK на ваше Android-устройство.',
  installStep2Before: 'Откройте его и разрешите ',
  installStep2Strong: 'установку неизвестных приложений',
  installStep2After: ' для вашего браузера, когда Android предложит это.',
  installStep3Before: 'Нажмите ',
  installStep3Strong: 'Установить',
  installStep3After: '.',
  scanH3: 'Проверка безопасности Google',
  scanP:
    'При установке APK Google Play Protect предлагает проверить приложение. Это обычное предложение для любого приложения, установленного не из Play Маркета: нажмите «Send this time», и Play Protect подтвердит, что сборка чистая.',
  scanStep1: 'Нажмите «Send this time», когда Play Protect спросит.',
  scanStep2: 'Play Protect сообщает «No harmful apps found».',
  scanStep1Alt:
    'Диалог Google Play Protect: «Send app for a security check?» с кнопкой Send this time',
  scanStep2Alt: 'Экран результата Play Protect: «No harmful apps found»',
  verifyH3: 'Проверьте то, что скачиваете',
  verifyP:
    'Избранная сборка и Guardian Angel подписаны нашим текущим ключом загрузки. Предварительная сборка Rootz подписана публичным отладочным ключом — только для ознакомления.',
  verifyCurrent: 'Текущий ключ загрузки (SHA-256)',
  verifyNote: 'Сравните сертификат подписи с этим отпечатком с помощью apksigner или файлового менеджера.',
  requiresBefore:
    'Требуется Android 7.0 (API 24) или новее. Сравните избранную сборку и Guardian Angel с отпечатком выше или откройте ',
  requiresLink: 'заметки о релизе',
  requiresAfter: '.',
  previewNote:
    'Это предварительные сборки — функции продукта выкатываются. Бесплатный уровень покрывает базовое сканирование и документацию.',
  sideloadTitle: 'Перед установкой',
  sideloadApp: 'Загружается',
  sideloadStep1: 'Нажмите «Продолжить загрузку» — APK сохранится в папку «Загрузки».',
  sideloadStep2: 'Android спросит про неизвестные приложения: разрешите установку для вашего браузера (один раз).',
  sideloadStep3: 'Откройте APK из уведомления или приложения «Загрузки» и нажмите «Установить».',
  sideloadNote:
    'Избранный APK и Guardian Angel подписаны нашим текущим ключом загрузки; предварительная сборка Rootz подписана отладочным ключом. Android отклоняет обновления при смене подписи — сначала удалите старую сборку.',
  sideloadContinue: 'Продолжить загрузку',
  sideloadCancel: 'Отмена',
  kernelH2: 'Ядра',
  kernelBlurb: 'бесплатное скачивание, встроенный KernelSU root, поддерживаем мы.',
  kernelCta: 'Наши ядра',
}

export default download
