// src/i18n/i18n.ts — locale registry + routing helpers. Build-time only
// (zero client JS — AGENTS.md rule 4). Single source of truth for:
//   - which locales exist (LOCALES) and their own-language display names
//   - which routes are localized (LOCALIZED_ROUTES) — a page is added only
//     when ALL of its zh/ru/ko translations ship, so hreflang alternates,
//     the language switcher, and localized links never point at an
//     untranslated page (structured data mirrors visible copy)
//   - path helpers (lp / defaultPath / alternateLinks)
// Dictionaries live per locale + section in ./<locale>/<section>.ts; every
// non-English section file is typed `typeof en` of its English counterpart,
// so `pnpm check` (CI gate) fails on any missing or extra key.
import enCommon from './en/common'
import zhCommon from './zh/common'
import ruCommon from './ru/common'
import koCommon from './ko/common'
import enHome from './en/home'
import enWhy from './en/why'
import zhHome from './zh/home'
import zhWhy from './zh/why'
import ruHome from './ru/home'
import ruWhy from './ru/why'
import koHome from './ko/home'
import koWhy from './ko/why'
import enPricing from './en/pricing'
import zhPricing from './zh/pricing'
import ruPricing from './ru/pricing'
import koPricing from './ko/pricing'
import enGuardian from './en/guardian'
import zhGuardian from './zh/guardian'
import ruGuardian from './ru/guardian'
import koGuardian from './ko/guardian'
import enRootz from './en/rootz'
import zhRootz from './zh/rootz'
import ruRootz from './ru/rootz'
import koRootz from './ko/rootz'
import enDownload from './en/download'
import zhDownload from './zh/download'
import ruDownload from './ru/download'
import koDownload from './ko/download'
import enAccount from './en/account'
import enRewards from './en/rewards'
import enUpgrade from './en/upgrade'
import zhAccount from './zh/account'
import zhRewards from './zh/rewards'
import zhUpgrade from './zh/upgrade'
import ruAccount from './ru/account'
import ruRewards from './ru/rewards'
import ruUpgrade from './ru/upgrade'
import koAccount from './ko/account'
import koRewards from './ko/rewards'
import koUpgrade from './ko/upgrade'
import enPay from './en/pay'
import zhPay from './zh/pay'
import ruPay from './ru/pay'
import koPay from './ko/pay'
import enGuru from './en/guru'
import zhGuru from './zh/guru'
import ruGuru from './ru/guru'
import koGuru from './ko/guru'
import esCommon from './es/common'
import esHome from './es/home'
import esWhy from './es/why'
import esPricing from './es/pricing'
import esGuardian from './es/guardian'
import esRootz from './es/rootz'
import esDownload from './es/download'
import esAccount from './es/account'
import esRewards from './es/rewards'
import esUpgrade from './es/upgrade'
import esPay from './es/pay'
import esGuru from './es/guru'
import arCommon from './ar/common'
import arHome from './ar/home'
import arWhy from './ar/why'
import arPricing from './ar/pricing'
import arGuardian from './ar/guardian'
import arRootz from './ar/rootz'
import arDownload from './ar/download'
import arAccount from './ar/account'
import arRewards from './ar/rewards'
import arUpgrade from './ar/upgrade'
import arPay from './ar/pay'
import arGuru from './ar/guru'
import deCommon from './de/common'
import deHome from './de/home'
import deWhy from './de/why'
import dePricing from './de/pricing'
import deGuardian from './de/guardian'
import deRootz from './de/rootz'
import deDownload from './de/download'
import deAccount from './de/account'
import deRewards from './de/rewards'
import deUpgrade from './de/upgrade'
import dePay from './de/pay'
import deGuru from './de/guru'

// es + ar registered 2026-12-22 (owner order: the app gained es/ar on
// 2026-12-21 — "the [web] selection still only shows 4"). es = generic
// Spanish, informal tú; ar = formal MSA with Latin tech terms and Western
// digits — the same per-locale rulings as the app dictionaries
// (apps/android/i18n). ar is the FIRST RTL web locale (Base.astro sets
// dir="rtl" on <html> for it).
// de registered 2026-12-26 (owner order: "if we DO NOT already have DE
// localization, that MUST BE CORRECTED IMMEDIATELY" — the measured top
// locale gap from the admin analytics review, machine best-effort per
// the no-native-review ruling, typed `typeof en`, informal du — the
// power-user register, mirroring the es-tú precedent).
export const LOCALES = ['en', 'zh', 'ru', 'ko', 'es', 'ar', 'de'] as const
export type Locale = (typeof LOCALES)[number]
export const DEFAULT_LOCALE: Locale = 'en'

// Display names — each locale named in its OWN language.
export const LOCALE_NAMES: Record<Locale, string> = {
  en: 'English',
  zh: '中文',
  ru: 'Русский',
  ko: '한국어',
  es: 'Español',
  ar: 'العربية',
  de: 'Deutsch',
}

// Flag emoji per locale — display-only, used by the language-switcher
// dropdown (LangSwitcher.astro). English matches the en_US og:locale. On
// platforms without color-flag emoji (Windows) these degrade to the
// readable two-letter codes (US / CN / RU / KO).
export const LOCALE_FLAGS: Record<Locale, string> = {
  en: '🇺🇸',
  zh: '🇨🇳',
  ru: '🇷🇺',
  ko: '🇰🇷',
  es: '🇪🇸',
  ar: '🇸🇦',
  de: '🇩🇪',
}

// Open Graph locale codes (og:locale uses the language_TERRITORY form).
export const OG_LOCALES: Record<Locale, string> = {
  en: 'en_US',
  zh: 'zh_CN',
  ru: 'ru_RU',
  ko: 'ko_KR',
  es: 'es_ES',
  ar: 'ar_AR',
  de: 'de_DE',
}

// Default-locale paths ('/' = homepage; no trailing slash) that exist in
// ALL locales. EMPTY until a page's translations actually ship.
// '/pay' REMOVED 2026-12-24 (owner: the bare page was "completely
// USELESS"): /pay is the whitelabel INVOICE SHELL — served via the
// _redirects 200 rewrite for /account/payment/<id> URLs (the crypto
// checkout deep link) and now 301'd for every bare visit; it is
// English-only, sitemap-excluded, and its per-locale dict entries stay
// (the shell renders d.pay; removing them would churn the dictFor type).
// /why + the 14 /why/<slug> solution pages localized 2026-12-29 (owner
// order: 100% localization for the Gallery of Solutions wave). The slugs
// come from the en dict so the route list can never drift from the cards.
export const LOCALIZED_ROUTES: readonly string[] = [
  '/',
  '/pricing',
  '/guardian-angel',
  '/rootz',
  '/downloads',
  '/account',
  '/guru',
  '/rewards',
  '/why',
  ...enWhy.solutions.map((s) => `/why/${s.slug}`),
]

const DICTS = {
  en: { common: enCommon, home: enHome, pricing: enPricing, guardian: enGuardian, rootz: enRootz, download: enDownload, account: enAccount, rewards: enRewards, upgrade: enUpgrade, pay: enPay, guru: enGuru, why: enWhy },
  zh: { common: zhCommon, home: zhHome, pricing: zhPricing, guardian: zhGuardian, rootz: zhRootz, download: zhDownload, account: zhAccount, rewards: zhRewards, upgrade: zhUpgrade, pay: zhPay, guru: zhGuru, why: zhWhy },
  ru: { common: ruCommon, home: ruHome, pricing: ruPricing, guardian: ruGuardian, rootz: ruRootz, download: ruDownload, account: ruAccount, rewards: ruRewards, upgrade: ruUpgrade, pay: ruPay, guru: ruGuru, why: ruWhy },
  ko: { common: koCommon, home: koHome, pricing: koPricing, guardian: koGuardian, rootz: koRootz, download: koDownload, account: koAccount, rewards: koRewards, upgrade: koUpgrade, pay: koPay, guru: koGuru, why: koWhy },
  es: { common: esCommon, home: esHome, pricing: esPricing, guardian: esGuardian, rootz: esRootz, download: esDownload, account: esAccount, rewards: esRewards, upgrade: esUpgrade, pay: esPay, guru: esGuru, why: esWhy },
  ar: { common: arCommon, home: arHome, pricing: arPricing, guardian: arGuardian, rootz: arRootz, download: arDownload, account: arAccount, rewards: arRewards, upgrade: arUpgrade, pay: arPay, guru: arGuru, why: arWhy },
  de: { common: deCommon, home: deHome, pricing: dePricing, guardian: deGuardian, rootz: deRootz, download: deDownload, account: deAccount, rewards: deRewards, upgrade: deUpgrade, pay: dePay, guru: deGuru, why: deWhy },
}

export function localeOf(currentLocale: string | undefined): Locale {
  return (LOCALES as readonly string[]).includes(currentLocale ?? '')
    ? (currentLocale as Locale)
    : DEFAULT_LOCALE
}

export function dictFor(currentLocale: string | undefined) {
  return DICTS[localeOf(currentLocale)]
}

// Strip the locale prefix from a URL path → the default-locale path
// ('/' for the homepage; no trailing slash elsewhere).
export function defaultPath(pathname: string): string {
  const p = pathname.length > 1 ? pathname.replace(/\/+$/, '') : pathname
  for (const l of LOCALES) {
    if (l === DEFAULT_LOCALE) continue
    if (p === `/${l}`) return '/'
    if (p.startsWith(`/${l}/`)) return p.slice(l.length + 1)
  }
  return p === '' ? '/' : p
}

// Locale-aware internal link. Localized routes get the locale prefix —
// except the default locale, which NEVER gets one (existing English URLs
// are canonical and keep working). Unlocalized routes always resolve to
// the English page (the only version that exists).
export function lp(locale: Locale, path: string): string {
  const bare = path === '' ? '/' : path.length > 1 ? path.replace(/\/+$/, '') : path
  if (!LOCALIZED_ROUTES.includes(bare)) return bare
  return locale === DEFAULT_LOCALE ? bare : `/${locale}${bare === '/' ? '' : bare}`
}

export interface AlternateLink {
  hreflang: string
  href: string
}

// hreflang <link> set for the current page: one per locale + x-default
// (→ the English URL). EMPTY for pages that are not localized: an
// alternate is never claimed for a page that has no translation. Hrefs
// use the trailing-slash form to match the canonical/sitemap URL style.
export function alternateLinks(site: URL | undefined, pathname: string): AlternateLink[] {
  const bare = defaultPath(pathname)
  if (!LOCALIZED_ROUTES.includes(bare)) return []
  const abs = (l: Locale) => {
    const p = lp(l, bare)
    return new URL(p === '/' || p.endsWith('/') ? p : `${p}/`, site).href
  }
  return [
    ...LOCALES.map((l) => ({ hreflang: l, href: abs(l) })),
    { hreflang: 'x-default', href: abs(DEFAULT_LOCALE) },
  ]
}
