/**
 * apps/android/__tests__/themes.test.ts — the theme registry's pure gate
 * (owner order 2026-12-31: the THEME SELECTOR screen; DEFAULT = Cyberpunk;
 * switch back to Classic Droid; prepared for more themes — the next will
 * be Rosé). Pins: the default, the names (no "2077"), the availability
 * flags, the full token maps for both themes × both OS schemes, the CSS
 * variable key parity (switching a theme never leaves a stale token), and
 * the i18n keys the selector screen speaks.
 *
 * @format
 */

import {
  DEFAULT_THEME_ID,
  PREF_THEME,
  THEME_LIST,
  isThemeId,
  themeMeta,
  themeSwatch,
  themeTokens,
  themeVars,
} from '../themes';
import { setI18nLocaleForTests, t } from '../i18n';
import { en } from '../i18n/en';
import { es } from '../i18n/es';
import { ar } from '../i18n/ar';
import { de } from '../i18n/de';
import { ko } from '../i18n/ko';
import { ru } from '../i18n/ru';
import { zh } from '../i18n/zh';

describe('the theme registry (owner order 2026-12-31)', () => {
  it('defaults to Cyberpunk', () => {
    expect(DEFAULT_THEME_ID).toBe('cyberpunk');
    expect(THEME_LIST[0].id).toBe('cyberpunk');
    expect(themeMeta('cyberpunk').name).toBe('Cyberpunk');
  });

  it('lists Cyberpunk, Classic Droid and Rosé — all selectable', () => {
    expect(THEME_LIST.map((e) => e.name)).toEqual(['Cyberpunk', 'Classic Droid', 'Rosé']);
    expect(THEME_LIST.map((e) => e.available)).toEqual([true, true, true]);
  });

  it('never carries the old trademarked name in any theme name or description', () => {
    for (const entry of THEME_LIST) {
      expect(entry.name).not.toContain('2077');
      expect(en[entry.descKey]).not.toContain('2077');
    }
  });

  it('validates persisted theme ids (Cyberpunk, Classic Droid, Rosé)', () => {
    expect(isThemeId('cyberpunk')).toBe(true);
    expect(isThemeId('classic')).toBe(true);
    expect(isThemeId('rose')).toBe(true);
    expect(isThemeId('')).toBe(false);
    expect(isThemeId(null)).toBe(false);
    expect(isThemeId(undefined)).toBe(false);
    expect(isThemeId('Cyberpunk')).toBe(false);
  });

  it('pins the pref key', () => {
    expect(PREF_THEME).toBe('app_theme');
  });

  it('Classic Droid keeps the previous M3 scheme (packages/shared m3Light/m3Dark)', () => {
    const light = themeTokens('classic', 'light');
    const dark = themeTokens('classic', 'dark');
    expect(light.m3.primary).toBe('#2E6A44');
    expect(light.m3.surface).toBe('#F6FBF3');
    expect(light.m3.onSurface).toBe('#181D18');
    expect(dark.m3.primary).toBe('#96D5A6');
    expect(dark.m3.surface).toBe('#101510');
    expect(dark.m3.onSurface).toBe('#DFE4DC');
    // no pattern, no cyberpunk ornaments, system face, scheme-following header
    expect(themeMeta('classic').pattern).toBe(false);
    expect(themeMeta('classic').decor).toBe(false);
    expect(themeMeta('classic').consoleHeader).toBe(false);
    expect(light.fonts.display).toBe('sans-serif');
    expect(dark.fonts.display).toBe('sans-serif');
  });

  it('Rosé is the floral rose-gold theme — light and dark, serif, no cyberpunk ornaments', () => {
    const light = themeTokens('rose', 'light');
    const dark = themeTokens('rose', 'dark');
    expect(light.m3.primary).toBe('#9c4a5b');
    expect(light.m3.surface).toBe('#fff8f7');
    expect(light.m3.onSurface).toBe('#3a1d22');
    expect(light.m3.tertiary).toBe('#8a6a4f');
    expect(dark.m3.primary).toBe('#f2b3bf');
    expect(dark.m3.surface).toBe('#1c1215');
    expect(dark.m3.onSurface).toBe('#f6e4e6');
    expect(dark.m3.tertiary).toBe('#d9b892');
    // the accent trio follows the rose-gold/gold palette
    expect(light.neon.yellow).toBe('#9c4a5b');
    expect(light.neon.cyan).toBe('#8a6a4f');
    expect(dark.neon.yellow).toBe('#f2b3bf');
    expect(dark.neon.cyan).toBe('#d9b892');
    // no pattern, no cyberpunk ornaments, scheme-following header, serif face
    expect(themeMeta('rose').pattern).toBe(false);
    expect(themeMeta('rose').decor).toBe(false);
    expect(themeMeta('rose').consoleHeader).toBe(false);
    expect(themeMeta('rose').name).toBe('Rosé');
    expect(light.fonts.display).toBe('serif');
    expect(dark.fonts.display).toBe('serif');
  });

  it('Cyberpunk keeps the web console ladder fixed in both OS schemes', () => {
    const light = themeTokens('cyberpunk', 'light');
    const dark = themeTokens('cyberpunk', 'dark');
    expect(light.m3.primary).toBe('#96d5a6');
    expect(dark.m3.primary).toBe('#96d5a6');
    expect(light.m3.tertiary).toBe('#00f0ff');
    expect(light.console.page).toBe('#05070a');
    expect(dark.console.page).toBe('#05070a');
    expect(light.neon.yellow).toBe('#fcee0a');
    expect(dark.neon.cyan).toBe('#00f0ff');
    // the page tokens still follow the OS scheme
    expect(light.page.page).toBe('#f6fbf3');
    expect(dark.page.page).toBe('#101510');
    expect(light.fonts.display).toBe('Orbitron-Black');
    expect(themeMeta('cyberpunk').pattern).toBe(true);
    expect(themeMeta('cyberpunk').decor).toBe(true);
    expect(themeMeta('cyberpunk').consoleHeader).toBe(true);
  });

  it('themeVars binds the exact CSS custom properties the classes consume', () => {
    const cv = themeVars('cyberpunk', 'light');
    expect(cv['--m3-primary']).toBe('#96d5a6');
    expect(cv['--console-page']).toBe('#05070a');
    expect(cv['--cyber-yellow']).toBe('#fcee0a');
    expect(cv['--page-page']).toBe('#f6fbf3');
    expect(cv['--page-ink']).toBe('#181d18');
    expect(cv['--font-display']).toBe('Orbitron-Black');
    expect(cv['--font-display-bold']).toBe('Orbitron-Bold');
    expect(cv['--font-mono']).toBe('mono');

    const cd = themeVars('cyberpunk', 'dark');
    expect(cd['--page-page']).toBe('#101510');
    expect(cd['--page-ink']).toBe('#dfe4dc');

    const kl = themeVars('classic', 'light');
    expect(kl['--m3-primary']).toBe('#2E6A44');
    expect(kl['--m3-surface']).toBe('#F6FBF3');
    expect(kl['--m3-onSurface']).toBe('#181D18');
    expect(kl['--page-page']).toBe('#F6FBF3');
    expect(kl['--console-page']).toBe('#F6FBF3');
    expect(kl['--console-inset']).toBe('#FFFFFF');
    expect(kl['--console-line']).toBe('#C1C9BF');
    expect(kl['--cyber-yellow']).toBe('#2E6A44');
    expect(kl['--cyber-cyan']).toBe('#3A646F');
    expect(kl['--cyber-magenta']).toBe('#BA1A1A');
    expect(kl['--font-display']).toBe('sans-serif');

    const kd = themeVars('classic', 'dark');
    expect(kd['--m3-primary']).toBe('#96D5A6');
    expect(kd['--m3-surface']).toBe('#101510');
    expect(kd['--page-page']).toBe('#101510');
    expect(kd['--console-page']).toBe('#101510');
    expect(kd['--console-inset']).toBe('#0A0F0B');
    expect(kd['--cyber-yellow']).toBe('#96D5A6');
    expect(kd['--cyber-cyan']).toBe('#A2CEDA');

    const rl = themeVars('rose', 'light');
    expect(rl['--m3-primary']).toBe('#9c4a5b');
    expect(rl['--page-page']).toBe('#fff8f7');
    expect(rl['--console-page']).toBe('#fff8f7');
    expect(rl['--cyber-yellow']).toBe('#9c4a5b');
    expect(rl['--font-display']).toBe('serif');

    const rd = themeVars('rose', 'dark');
    expect(rd['--m3-primary']).toBe('#f2b3bf');
    expect(rd['--page-page']).toBe('#1c1215');
    expect(rd['--console-page']).toBe('#1c1215');
    expect(rd['--cyber-yellow']).toBe('#f2b3bf');
  });

  it('every theme × scheme binds the same complete CSS variable key set', () => {
    const keys = Object.keys(themeVars('cyberpunk', 'light')).sort();
    expect(keys.length).toBeGreaterThan(60);
    for (const id of ['cyberpunk', 'classic', 'rose'] as const) {
      for (const scheme of ['light', 'dark'] as const) {
        expect(Object.keys(themeVars(id, scheme)).sort()).toEqual(keys);
      }
    }
    // no empty values anywhere
    for (const id of ['cyberpunk', 'classic', 'rose'] as const) {
      for (const scheme of ['light', 'dark'] as const) {
        for (const v of Object.values(themeVars(id, scheme))) {
          expect(typeof v).toBe('string');
          expect(v.length).toBeGreaterThan(0);
        }
      }
    }
  });

  it('themeSwatch previews the real palette of each theme', () => {
    expect(themeSwatch('cyberpunk', 'dark')).toEqual({
      bg: '#05070a',
      panel: '#080d11',
      accent: '#fcee0a',
      accent2: '#00f0ff',
    });
    expect(themeSwatch('classic', 'light')).toEqual({
      bg: '#F6FBF3',
      panel: '#F0F5ED',
      accent: '#2E6A44',
      accent2: '#3A646F',
    });
    expect(themeSwatch('rose', 'light')).toEqual({
      bg: '#fff8f7',
      panel: '#fff0f1',
      accent: '#9c4a5b',
      accent2: '#8a6a4f',
    });
    expect(themeSwatch('rose', 'dark')).toEqual({
      bg: '#1c1215',
      panel: '#261a1d',
      accent: '#f2b3bf',
      accent2: '#d9b892',
    });
  });
});

describe('the theme selector dictionary keys (×7 locales)', () => {
  afterEach(() => {
    setI18nLocaleForTests();
  });

  it('carries the selector keys in English', () => {
    expect(t('theme_panel_title')).toBe('Appearance');
    expect(t('theme_row_label')).toBe('Theme');
    expect(t('theme_screen_title')).toBe('Theme');
    expect(t('theme_screen_intro')).toBe('Customize the appearance of Root My Android.');
    expect(t('theme_active_badge')).toBe('Active');
    expect(t('theme_coming_soon')).toBe('Coming soon');
    expect(t('theme_a11y_select', { name: 'Classic Droid' })).toBe('Select Classic Droid theme');
    expect(t('theme_desc_cyberpunk').length).toBeGreaterThan(0);
    expect(t('theme_desc_classic').length).toBeGreaterThan(0);
    expect(t('theme_desc_rose').length).toBeGreaterThan(0);
  });

  it('every locale carries the theme keys non-empty', () => {
    const keys = [
      'theme_panel_title',
      'theme_row_label',
      'theme_screen_title',
      'theme_screen_intro',
      'theme_active_badge',
      'theme_coming_soon',
      'theme_a11y_select',
      'theme_desc_cyberpunk',
      'theme_desc_classic',
      'theme_desc_rose',
    ] as const;
    for (const dict of [en, es, ar, de, ko, ru, zh]) {
      for (const k of keys) {
        expect(typeof dict[k]).toBe('string');
        expect(dict[k].length).toBeGreaterThan(0);
      }
    }
  });
});
