/**
 * apps/android/__tests__/i18n.test.ts — the localization scaffold's pure
 * gate (owner order 2026-12-21): resolveLocale, interpolate, the t()
 * fallback, and the dictionary's own sanity (every key a non-empty
 * string; the copy laws ride review, the SHAPE is what CI can pin).
 *
 * @format
 */

import { backMarkFor, chevronFor, dirMarkFor, initI18n, interpolate, resolveLocale, setI18nLocaleForTests, t } from '../i18n';
import { ar } from '../i18n/ar';
import { de } from '../i18n/de';
import { en } from '../i18n/en';
import { es } from '../i18n/es';
import { ko } from '../i18n/ko';
import { ru } from '../i18n/ru';
import { zh } from '../i18n/zh';
import { planCatalog } from '../shared';

describe('resolveLocale', () => {
  it('maps regional identifiers to the language key', () => {
    expect(resolveLocale('es-ES')).toBe('es'); // registered 2026-12-21 evening
    expect(resolveLocale('es_MX')).toBe('es');
    expect(resolveLocale('en-US')).toBe('en');
    expect(resolveLocale('de-DE')).toBe('de'); // registered 2026-12-26 — the platform-consistency wave
    expect(resolveLocale('ko-KR')).toBe('ko');
    expect(resolveLocale('ru-RU')).toBe('ru');
    expect(resolveLocale('zh-CN')).toBe('zh');
    expect(resolveLocale('zh_TW')).toBe('zh');
    expect(resolveLocale('xx-YY')).toBe('en'); // still unknown — English
  });

  it('falls back to English for unknown, empty and undefined identifiers', () => {
    expect(resolveLocale('xx-YY')).toBe('en');
    expect(resolveLocale('')).toBe('en');
    expect(resolveLocale(null)).toBe('en');
    expect(resolveLocale(undefined)).toBe('en');
  });
});

describe('initI18n + t', () => {
  afterEach(() => {
    setI18nLocaleForTests();
  });

  it('resolves English by default (pre-init state included)', () => {
    expect(t('tab_scan')).toBe('Health Scan');
  });

  it('initI18n returns the resolved language and the locale answers', () => {
    expect(initI18n('es-ES')).toBe('es');
    expect(t('tab_scan')).toBe('Escaneo de Salud');
    expect(t('about_version', { version: '26.12.22' })).toBe('Versión 26.12.22');
  });

  it('interpolates params into the active string', () => {
    expect(t('about_version', { version: '26.12.22' })).toBe('Version 26.12.22');
    expect(t('plan_price_term', { price: '$5.00', period: '30 days' })).toBe('$5.00 / 30 days');
  });
});

describe('interpolate (pure)', () => {
  it('replaces every known token and leaves unknown tokens verbatim', () => {
    expect(interpolate('{a} and {b}', { a: 1, b: 'two' })).toBe('1 and two');
    expect(interpolate('{a} {missing}', { a: 'x' })).toBe('x {missing}');
  });

  it('is a no-op without params', () => {
    expect(interpolate('plain')).toBe('plain');
    expect(interpolate('{a}', undefined)).toBe('{a}');
  });
});

describe('the en dictionary (shape gate)', () => {
  it('every key maps to a non-empty string', () => {
    for (const [, v] of Object.entries(en)) {
      expect(typeof v).toBe('string');
      expect((v as string).length).toBeGreaterThan(0);
    }
  });

  it('every placeholder token in a template is a word token ({name} form)', () => {
    for (const v of Object.values(en)) {
      const tokens = (v as string).match(/\{[^}]*\}/g) ?? [];
      for (const tok of tokens) {
        expect(tok).toMatch(/^\{\w+\}$/);
      }
    }
  });

  it('the USB role labels read exactly HOST / CLIENT / NOT AVAILABLE (owner ruling 2026-12-29)', () => {
    expect(t('rootdevice_role_host')).toBe('HOST');
    expect(t('rootdevice_role_device')).toBe('CLIENT');
    expect(t('rootdevice_role_nolink')).toBe('NOT AVAILABLE');
  });

  it('carries the force-host keys (handoff 2026-12-29-app-force-host)', () => {
    expect(t('rootdevice_force_host')).toBe('Switch to host role');
    expect(t('rootdevice_force_root_needed')).toContain('Requires root');
    expect(t('rootdevice_nonroot_tell')).toContain('Charging connected device via USB');
    expect(t('rootdevice_nonroot_tell')).toContain('Charging this device via USB');
  });

  it('carries the funnel keys the screens wire (spot-pins)', () => {
    expect(t('update_scanner_pre_warn')).toContain('Install anyway');
    expect(t('acc_guru_spent')).toBe('Resident Guru turns — Sage & The Elder\n1.00 GURU = $1.00 USD'); // owner orders 2026-12-27/28: line-broken; peg never parenthesized, explicit USD
    expect(t('backups_meta_expiry')).toContain('keep it forever with Guardian PRO');
  });
});

describe('the locale dictionaries (shape + parity gates, every registered locale)', () => {
  afterEach(() => {
    setI18nLocaleForTests();
  });
  it('es: key-complete against en (the typeof gate, re-proven at runtime)', () => {
    expect(Object.keys(es).sort()).toEqual(Object.keys(en).sort());
  });
  it('ar: key-complete against en (the typeof gate, re-proven at runtime)', () => {
    expect(Object.keys(ar).sort()).toEqual(Object.keys(en).sort());
  });
  it('de: key-complete against en (the typeof gate, re-proven at runtime)', () => {
    expect(Object.keys(de).sort()).toEqual(Object.keys(en).sort());
  });
  it('ko: key-complete against en (the typeof gate, re-proven at runtime)', () => {
    expect(Object.keys(ko).sort()).toEqual(Object.keys(en).sort());
  });
  it('ru: key-complete against en (the typeof gate, re-proven at runtime)', () => {
    expect(Object.keys(ru).sort()).toEqual(Object.keys(en).sort());
  });
  it('zh: key-complete against en (the typeof gate, re-proven at runtime)', () => {
    expect(Object.keys(zh).sort()).toEqual(Object.keys(en).sort());
  });

  it.each([
    ['es', es],
    ['ar', ar],
    ['de', de],
    ['ko', ko],
    ['ru', ru],
    ['zh', zh],
  ])('%s: every key a non-empty string, every token a word token', (_name, dict) => {
    for (const [, v] of Object.entries(dict)) {
      expect(typeof v).toBe('string');
      expect((v as string).length).toBeGreaterThan(0);
      for (const tok of (v as string).match(/\{[^}]*\}/g) ?? []) {
        expect(tok).toMatch(/^\{\w+\}$/);
      }
    }
  });

  it.each([
    ['es', es],
    ['ar', ar],
    ['de', de],
    ['ko', ko],
    ['ru', ru],
    ['zh', zh],
  ])('%s: every en token set survives verbatim (interpolation parity)', (_name, dict) => {
    const tok = (s: string) => (s.match(/\{(\w+)\}/g) ?? []).sort().join(',');
    for (const [k, v] of Object.entries(en)) {
      expect(tok(v as string)).toBe(tok(dict[k as keyof typeof dict] as string));
    }
  });

  it('carries the copy laws (spot-pins, Spanish arm)', () => {
    setI18nLocaleForTests('es');
    expect(t('update_scanner_pre_warn')).toContain('Instalar de todos modos');
    expect(t('acc_guru_spent')).toBe('Turnos de Gurús Residentes — Sage y The Elder\n1.00 GURU = $1.00 USD');
    expect(t('backups_meta_expiry')).toContain('consérvala para siempre con Guardian PRO');
  });

  it('carries the copy laws (spot-pins, Arabic arm)', () => {
    setI18nLocaleForTests('ar');
    expect(t('update_scanner_pre_warn')).toContain('التثبيت على أي حال');
    expect(t('acc_guru_spent')).toContain('Sage وThe Elder\n1.00 GURU = $1.00 USD');
    expect(t('backups_meta_expiry')).toContain('احتفظ بها للأبد مع Guardian PRO');
  });

  it('carries the copy laws (spot-pins, German arm)', () => {
    setI18nLocaleForTests('de');
    expect(t('update_scanner_pre_warn')).toContain('Trotzdem installieren');
    expect(t('acc_guru_spent')).toContain('Sage & The Elder\n1.00 GURU = $1.00 USD');
    expect(t('backups_meta_expiry')).toContain('Guardian PRO');
  });

  it('carries the copy laws (spot-pins, Korean arm)', () => {
    setI18nLocaleForTests('ko');
    expect(t('update_scanner_pre_warn')).toContain('그래도 설치');
    expect(t('acc_guru_spent')).toContain('Sage & The Elder\n1.00 GURU = $1.00 USD');
    expect(t('backups_meta_expiry')).toContain('Guardian PRO');
  });

  it('carries the copy laws (spot-pins, Russian arm)', () => {
    setI18nLocaleForTests('ru');
    expect(t('update_scanner_pre_warn')).toContain('Всё равно установить');
    expect(t('acc_guru_spent')).toContain('Sage и The Elder\n1.00 GURU = $1.00 USD');
    expect(t('backups_meta_expiry')).toContain('Guardian PRO');
  });

  it('carries the copy laws (spot-pins, Chinese arm)', () => {
    setI18nLocaleForTests('zh');
    expect(t('update_scanner_pre_warn')).toContain('仍要安装');
    expect(t('acc_guru_spent')).toContain('Sage 与 The Elder\n1.00 GURU = $1.00 USD');
    expect(t('backups_meta_expiry')).toContain('Guardian PRO');
  });

  it('keeps the money law under every locale: plan prices stay USD with explicit decimals', () => {
    for (const name of ['es', 'ar']) {
      setI18nLocaleForTests(name);
      for (const plan of planCatalog()) {
        expect(plan.price).toMatch(/^\$\d+\.\d{2}$/);
      }
      expect(planCatalog()[0].label).toBe('Rootz LITE'); // glossary — never translated
    }
    setI18nLocaleForTests('es');
    expect(planCatalog()[0].period).toBe('30 días');
    setI18nLocaleForTests('ar');
    expect(planCatalog()[0].period).toBe('30 يومًا');
  });
});

describe('planCatalog() (the plan rows build from the dictionary)', () => {
  it('carries the four catalog plans with the money law intact — Rootz first (owner order 2026-12-25; Rootz LITE added same day, owner YES)', () => {
    const plans = planCatalog();
    expect(plans).toHaveLength(4);
    expect(plans[0]).toMatchObject({
      id: 'rootz-lite',
      label: 'Rootz LITE',
      price: '$2.00',
      period: '30 days',
    });
    expect(plans[1]).toMatchObject({ id: 'rootz-pro', label: 'Rootz PRO', price: '$15.00', period: '365 days' });
    expect(plans[2]).toMatchObject({ id: 'guardian-lite', price: '$5.00', period: '30 days' });
    expect(plans[3]).toMatchObject({ id: 'guardian-pro', price: '$30.00', period: '365 days' });
  });

  it('every plan field and feature is a non-empty dictionary-backed string', () => {
    for (const plan of planCatalog()) {
      expect(plan.label.length).toBeGreaterThan(0);
      expect(plan.price).toMatch(/^\$\d+\.\d{2}$/); // explicit decimals — the money law
      expect(plan.features.length).toBeGreaterThan(0);
      for (const f of plan.features) expect(f.length).toBeGreaterThan(0);
    }
  });
});

describe('direction glyphs (the 2026-12-21 glyph audit — chevronFor/backMarkFor/dirMarkFor)', () => {
  it('the forward chevron points WITH the row-open direction', () => {
    expect(chevronFor(false)).toBe('›');
    expect(chevronFor(true)).toBe('‹');
  });

  it('the back-row marker points to the back direction', () => {
    expect(backMarkFor(false)).toBe('‹');
    expect(backMarkFor(true)).toBe('›');
  });

  it('the Files directory triangle points with the row-open direction', () => {
    expect(dirMarkFor(false)).toBe('▸');
    expect(dirMarkFor(true)).toBe('◂');
  });

  it('no glyph is the same character in both directions', () => {
    expect(chevronFor(true)).not.toBe(chevronFor(false));
    expect(backMarkFor(true)).not.toBe(backMarkFor(false));
    expect(dirMarkFor(true)).not.toBe(dirMarkFor(false));
  });
});
