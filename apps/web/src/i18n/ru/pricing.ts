// src/i18n/ru/pricing.ts — русская версия страницы цен. Контракт и
// глоссарий — en/pricing.ts: названия продуктов и тарифов (Guardian Angel
// LITE / PRO, Rootz LITE / PRO) и цены ($5.00/$15.00/$30.00/$2.00, USD) не
// переводятся.
// 2026-12-19 замена каталога r.41 (api в проде): Guardian Angel Pro теперь
// $30/365 дней. 2026-12-19 ПОЛНЫЙ РЕДЕСТАЙЛ (r.24/r.30): четыре карточки в
// один ряд, Rootz первым, внутри пары Lite→Pro; r.25 — слова
// «подписка»/«Подписаться» под запретом: это «обновления с ограниченным
// сроком», кнопка — «Обновить».
import type en from '../en/pricing'

const pricing: typeof en = {
  metaTitle: 'Тарифы',
  metaDescription:
    'Мониторинг Guardian Angel (LITE $5.00/мес, PRO $30.00/год) и Rootz — the Android AI Harness (LITE $2.00/мес, PRO $15.00/год). Обновления с ограниченным сроком — без email, без пароля, без автопродления.',
  h1Before: 'Два продукта. ',
  h1Highlight: 'Обновления с ограниченным сроком.',
  ledeLines: [
    'Guardian Angel присматривает за вашими устройствами — сроки мониторинга на месяц и на год.',
    'Rootz — Android AI Harness: открытые модели, всё на самом устройстве — открывает профессиональные инструменты с месячным сроком LITE и годовым PRO.',
    'Оба работают на одном приватном аккаунте: без email, без пароля — только номер аккаунта. Добавляйте время когда угодно — без автопродления и сохранённых карт.',
  ],
  freeH2Name: 'Бесплатно',
  freeH2PriceSuffix: ' навсегда',
  freeText:
    'Сканирование устройства в браузере (только чтение по ADB), определение bootloader и разблокировки, выбор метода рутирования и полная библиотека гайдов — аккаунт не нужен.',
  freeCta: 'Начать бесплатно',
  guardianTiers: [
    {
      badge: 'https://media.rootmyandroid.com/img/brand/guardian-card-lite.webp',
      alt: 'Guardian Angel LITE — зелёный робот с одним золотым нимбом',
      name: 'Guardian Angel LITE',
      price: '$5.00',
      per: 'мес',
      features: [
        'Чтение установленных приложений',
        'Чтение сообщений',
        'Зашифрованные облачные резервные копии на 72 часа (5 ГБ)',
        'До 2 устройств',
        'Срок 30 дней — добавляйте время когда угодно',
      ],
      ctaLabel: 'Обновить',
      tag: null,
      featured: false,
    },
    {
      badge: 'https://media.rootmyandroid.com/img/brand/guardian-card-pro.webp',
      alt: 'Guardian Angel PRO — зелёный робот с двумя золотыми нимбами',
      name: 'Guardian Angel PRO',
      price: '$30.00',
      per: 'год',
      features: [
        'Всё из Guardian Angel LITE',
        'Чтение журналов вызовов',
        'Просмотр фото и медиа',
        'Просмотр камеры и видео',
        'Постоянные зашифрованные облачные резервные копии (5 ГБ)',
        'Срок 365 дней — добавляйте время когда угодно',
        'Переключение между LITE и PRO в любой момент',
      ],
      ctaLabel: 'Обновить',
      tag: 'Рекомендуем',
      featured: true,
    },
  ],
  rootzTiers: [
    {
      badge: 'https://media.rootmyandroid.com/img/brand/colonel-su-staff.webp',
      alt: 'Colonel Su — мудрый старый робот Android с посохом с эмблемой SU',
      name: 'Rootz LITE',
      price: '$2.00',
      per: 'мес',
      features: [
        'Лог-анализ по счётчику',
        'Проверка здоровья root',
        'ИИ на устройстве — Harness (включено, никогда не тратит GURU)',
        'Срок 30 дней — добавляйте время когда угодно',
      ],
      ctaLabel: 'Обновить',
      tag: null,
      featured: false,
    },
    {
      badge: 'https://media.rootmyandroid.com/img/brand/colonel-su-staff.webp',
      alt: 'Colonel Su — мудрый старый робот Android с посохом с эмблемой SU',
      name: 'Rootz PRO',
      price: '$15.00',
      per: 'год',
      features: [
        'Лог-анализ',
        'ИИ на устройстве — Harness (включено, никогда не тратит GURU)',
        'Независимый срок 1 год',
        'Сочетается с любым планом Guardian Angel — или работает сам по себе',
      ],
      ctaLabel: 'Обновить',
      tag: 'Рекомендуем',
      featured: true,
    },
  ],
  offerSuffix: 'Однократное обновление с ограниченным сроком — без автопродления, без сохранённой карты.',
  footnotePoints: [
    'Все апгрейды ограничены сроком — добавляйте время когда угодно. Без автопродления, без сохранённых карт.',
    'Пользователи Guardian Angel могут переключаться между LITE и PRO в любой момент; Rootz PRO работает год и не требует плана Guardian Angel.',
    'Оплата PayPal (карты) или криптой — оформление на страницах Rootz, Guardian Angel и аккаунта.',
    'GURU — только единица оплаты за вывод: 1.00 GURU = $1.00, списывается за запросы к Gurus и никогда за время плана.',
    'Наборы функций ещё финализируются — выше текущий состав.',
  ],
}

export default pricing
