/**
 * apps/android/__tests__/i18n.test.ts — the localization scaffold's pure
 * gate (owner order 2026-12-21): resolveLocale, interpolate, the t()
 * fallback, and the dictionary's own sanity (every key a non-empty
 * string; the copy laws ride review, the SHAPE is what CI can pin).
 *
 * @format
 */

import { initI18n, interpolate, resolveLocale, setI18nLocaleForTests, t } from '../i18n';
import { en } from '../i18n/en';
import { planCatalog } from '../shared';

describe('resolveLocale', () => {
  it('maps regional identifiers to the language key', () => {
    expect(resolveLocale('es-ES')).toBe('en'); // 'es' not registered yet — English until it lands
    expect(resolveLocale('es_MX')).toBe('en');
    expect(resolveLocale('en-US')).toBe('en');
    expect(resolveLocale('de-DE')).toBe('en');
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
    expect(t('tab_scan')).toBe('Scan');
  });

  it('initI18n returns the resolved language and keeps English answers', () => {
    expect(initI18n('es-ES')).toBe('en');
    expect(t('tab_scan')).toBe('Scan');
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

  it('carries the funnel keys the screens wire (spot-pins)', () => {
    expect(t('update_scanner_pre_warn')).toContain('Install anyway');
    expect(t('acc_guru_spent')).toBe('AI agent turns — Sage & The Elder (1.00 GURU = $1.00)');
    expect(t('backups_meta_expiry')).toContain('keep it forever with Guardian PRO');
  });
});

describe('planCatalog() (the plan rows build from the dictionary)', () => {
  it('carries the three catalog plans with the money law intact', () => {
    const plans = planCatalog();
    expect(plans).toHaveLength(3);
    expect(plans[0]).toMatchObject({
      id: 'guardian-lite',
      label: 'Guardian Angel LITE',
      price: '$5.00',
      period: '30 days',
    });
    expect(plans[1]).toMatchObject({ id: 'guardian-pro', price: '$30.00', period: '365 days' });
    expect(plans[2]).toMatchObject({ id: 'rootz-pro', label: 'Rootz PRO', price: '$15.00' });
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
