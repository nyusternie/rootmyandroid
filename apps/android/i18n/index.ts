/**
 * apps/android/i18n/index.ts — the app's string lookup (the localization
 * scaffold, owner order 2026-12-21; plan:
 * docs/HANDOFF-2026-12-21-localization-robust.md, our reply:
 * docs/HANDOFF-2026-12-21-REPLY-localization-plan.md §2.5 — typed JS
 * dictionaries mirroring the web's law: every future locale file is
 * typed `typeof en`, so parity is compiler-enforced and a locale ships
 * only when complete).
 *
 * PURE by design — this module imports NO react-native surface, so jest
 * covers it whole. The DEVICE locale is read exactly once at App.tsx
 * boot via the verified RN 0.88 surface
 * (I18nManager.getConstants().localeIdentifier — types_generated/
 * Libraries/ReactNative/I18nManager.d.ts; e.g. 'es-ES') and handed to
 * initI18n; every t() call thereafter resolves against the active
 * dictionary. Before initI18n (and under jest), English answers.
 *
 * Per-key FALLBACK to English is runtime-only: a registered locale is
 * complete by construction (tsc parity gate), so a missing key can only
 * mean a runtime drift — the English source of truth answers rather
 * than an empty string.
 *
 * @format
 */

import { en } from './en';
import { es } from './es';
import { ar } from './ar';
import { de } from './de';
import { ko } from './ko';
import { ru } from './ru';
import { zh } from './zh';

export type Dict = typeof en;
export type I18nKey = keyof Dict;

/** Registered dictionaries. A locale registers HERE and only here; the
 *  Android system locale (e.g. 'es-ES' → 'es') resolves against these
 *  keys — unknown languages fall back to English. es registered
 *  2026-12-21 evening (owner order: see it on the Pixel 5) — the first
 *  wave-1+2-complete locale, machine best-effort per the no-native-
 *  review ruling; the contributor's review is invited in issue #21.
 *  ar registered same evening (owner order: "I WANT TO SEE RTL IN A
 *  LANGUAGE THAT USES IT") — the first RTL locale; machine MSA.
 *  de/ko/ru/zh registered 2026-12-26 (the platform-consistency wave:
 *  every approved language on every platform — the owner's standing
 *  law; machine best-effort per the no-native-review ruling). */
const dicts: Record<string, Dict> = { en, es, ar, de, ko, ru, zh };

/** Pure: 'es-ES'/'es_MX' → 'es'; unknown/empty/undefined → 'en'. */
export function resolveLocale(localeIdentifier?: string | null): string {
  const lang = String(localeIdentifier ?? '')
    .split(/[-_]/)[0]
    ?.toLowerCase();
  return lang && dicts[lang] ? lang : 'en';
}

/** The active dictionary — English until initI18n says otherwise. */
let active: Dict = en;
/** The active language KEY ('en' until initI18n says otherwise) — read
 * by the telemetry dimension getter (telemetry.ts appDims); never a
 * device identifier, just which dictionary is rendering. */
let activeKey = 'en';

/**
 * Wire the device locale ONCE at boot (App.tsx module scope). Returns
 * the resolved language key (handy for tests + diagnostics).
 */
export function initI18n(localeIdentifier?: string | null): string {
  const lang = resolveLocale(localeIdentifier);
  active = dicts[lang] ?? en;
  activeKey = dicts[lang] ? lang : 'en';
  return lang;
}

/** Pure: replace every {token} with its param; unknown tokens are left
 *  verbatim (a typo'd token must be VISIBLE, not swallowed). */
export function interpolate(
  template: string,
  params?: Record<string, string | number>,
): string {
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (m, k: string) =>
    k in params ? String(params[k]) : m,
  );
}

/** The lookup: every user-facing string in the app resolves through
 *  here. t('key') → the active locale's string; t('key', {p}) →
 *  interpolated. */
export function t(key: I18nKey, params?: Record<string, string | number>): string {
  return interpolate(active[key] ?? en[key], params);
}

/** RTL direction glyphs (the 2026-12-21 glyph audit, ruled before the
 *  RTL release could ship): PURE — the caller passes I18nManager.isRTL
 *  so this module stays react-native-free. Layout mirroring is RN's
 *  (allowRTL + Yoga direction); these helpers make the GLYPHS agree
 *  with it: a forward chevron must point where the row opens.
 *  chevronFor — row forward affordance: '›' in LTR, '‹' in RTL.
 *  backMarkFor — the back-row marker: '‹' in LTR, '›' in RTL.
 *  dirMarkFor — the Files directory triangle: '▸' in LTR, '◂' in RTL. */
export function chevronFor(isRTL: boolean): string {
  return isRTL ? '‹' : '›';
}

export function backMarkFor(isRTL: boolean): string {
  return isRTL ? '›' : '‹';
}

export function dirMarkFor(isRTL: boolean): string {
  return isRTL ? '◂' : '▸';
}

/** Test hook ONLY (never call from app code): force the active
 *  dictionary — an unregistered name resets to English. */
export function setI18nLocaleForTests(locale?: string): void {
  active = locale && dicts[locale] ? dicts[locale] : en;
  activeKey = locale && dicts[locale] ? locale : 'en';
}

/** The active language key ('en' | 'es' | 'ar') — the telemetry locale
 * dimension reads this; the server stores it under cleanLang. */
export function activeLocale(): string {
  return activeKey;
}
