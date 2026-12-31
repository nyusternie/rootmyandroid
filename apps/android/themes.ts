/**
 * apps/android/themes.ts — the theme registry (owner order 2026-12-31: a
 * THEME SELECTOR screen reachable from the Profile/Account screen; the
 * DEFAULT theme is "Cyberpunk"; users can switch back to the previous
 * theme "Classic Droid"; prepared for more themes — the next will be
 * "Rosé" (inspired by florals and rose gold)).
 *
 * PURE by design (no react-native import) — jest covers it whole.
 *
 * The three shipped themes: Cyberpunk (default), Classic Droid (the
 * previous M3 theme) and Rosé (inspired by florals and rose gold). More
 * themes slot in by adding a token set + a THEME_LIST entry.
 *
 * Every theme defines the COMPLETE token set the app speaks:
 *   • m3      — the M3 role ladder (--m3-*, the JS-side useM3() values);
 *   • page    — the page-level tokens (--page-*: page background + the
 *               page-level text; the web @theme + light block);
 *   • console — the console ladder extras (--console-*: consolePage/
 *               consoleInset/consoleLine/consoleInk/consoleBody/
 *               consoleDim/consoleFaint/consoleAccentHover);
 *   • neon    — the accent trio (--cyber-*: yellow / cyan / magenta);
 *   • extra   — the custom M3-adjacent roles (warnContainer / infoInk /
 *               warnInk / okInk / dangerInk);
 *   • fonts   — the display faces (--font-display / --font-display-bold
 *               / --font-mono).
 *
 * The LIVE switch rides theme-context.tsx: ThemeProvider computes the
 * active (theme, OS scheme) token set, hands it to the app via React
 * context (useM3()/useTheme()) and binds the CSS custom properties at the
 * root with NativeWind's vars() — the className side resolves through the
 * same variables in global.css + tailwind.config.js.
 *
 * Theme ids + names are PRODUCT names — never translated (the dictionary
 * keys carry the localized DESCRIPTIONS; the names stay verbatim ×7).
 *
 * @format
 */

import type { M3Colors } from 'rootmyandroid-shared';
import { m3Dark, m3Light } from 'rootmyandroid-shared';
import { cyberColors, cyberNeon, consoleInk } from './cyber-theme';
import type { I18nKey } from './i18n';

/** The selectable (implemented) theme ids. The DEFAULT is Cyberpunk;
 *  Rosé (inspired by florals and rose gold) is the third theme. */
export type ThemeId = 'cyberpunk' | 'classic' | 'rose';

/** The registry listing id — kept as its own alias so a future
 *  coming-soon slot can be announced before it is selectable. */
export type ThemeListId = ThemeId;

export type ThemeScheme = 'light' | 'dark';

export type PageTokens = {
  page: string;
  raise: string;
  inset: string;
  line: string;
  ink: string;
  body: string;
  dim: string;
  faint: string;
  accent: string;
  accentDim: string;
  accentHover: string;
  onAccent: string;
  ok: string;
  danger: string;
  warn: string;
  warnContainer: string;
  onWarnContainer: string;
  infoInk: string;
  warnInk: string;
  okInk: string;
  dangerInk: string;
};

export type ConsoleTokens = {
  page: string;
  raise: string;
  inset: string;
  line: string;
  ink: string;
  body: string;
  dim: string;
  faint: string;
  accentHover: string;
};

export type NeonTokens = { yellow: string; cyan: string; magenta: string };

export type ExtraTokens = {
  warnContainer: string;
  onWarnContainer: string;
  infoInk: string;
  warnInk: string;
  okInk: string;
  dangerInk: string;
};

export type ThemeFonts = { display: string; displayBold: string; mono: string };

export type ThemeTokens = {
  m3: M3Colors;
  page: PageTokens;
  console: ConsoleTokens;
  neon: NeonTokens;
  extra: ExtraTokens;
  fonts: ThemeFonts;
};

export type ThemeMeta = {
  id: ThemeId;
  /** The theme's product name — never translated (×7 locales verbatim). */
  name: string;
  /** The localized one-line description (dictionary key). */
  descKey: I18nKey;
  /** The subtle background pattern tile (Cyberpunk's hex-dump field). */
  pattern: boolean;
  /** The Cyberpunk ornaments: neon hairlines, HUD corner brackets, the
   *  glitch title shadow. Classic Droid renders the plain M3 card. */
  decor: boolean;
  /** true = the header band is the dark console in BOTH OS schemes (the
   *  status bar rides light icons always). false = the header follows the
   *  OS scheme (classic M3 surface; status bar follows the scheme). */
  consoleHeader: boolean;
  /** Display faces: 'orbitron' = the bundled Orbitron instances (the web
   *  --font-display face); 'system' = the platform face (Classic Droid);
   *  'serif' = the platform serif face (Rosé). */
  fonts: 'orbitron' | 'system' | 'serif';
};

export type ThemeListEntry = {
  id: ThemeListId;
  name: string;
  descKey: I18nKey;
  /** false = the theme is announced (coming soon) but not selectable. */
  available: boolean;
};

export type Swatch = { bg: string; panel: string; accent: string; accent2: string };

/** Preference key (AuditModule SharedPreferences) — the selected theme id. */
export const PREF_THEME = 'app_theme';

/** The DEFAULT theme — Cyberpunk (owner order 2026-12-31). */
export const DEFAULT_THEME_ID: ThemeId = 'cyberpunk';

/** The registry listing, in selector order: the default first, then the
 *  previous theme, then the announced next theme. */
export const THEME_LIST: readonly ThemeListEntry[] = [
  { id: 'cyberpunk', name: 'Cyberpunk', descKey: 'theme_desc_cyberpunk', available: true },
  { id: 'classic', name: 'Classic Droid', descKey: 'theme_desc_classic', available: true },
  { id: 'rose', name: 'Rosé', descKey: 'theme_desc_rose', available: true },
];

/** Guard for persisted values (a pref written by an older/newer build is
 *  validated before it becomes the live theme). */
export function isThemeId(v: unknown): v is ThemeId {
  return v === 'cyberpunk' || v === 'classic' || v === 'rose';
}

export function themeMeta(id: ThemeId): ThemeMeta {
  const entry = THEME_LIST.find((e) => e.id === id) ?? THEME_LIST[0];
  return {
    id,
    name: entry.name,
    descKey: entry.descKey,
    pattern: id === 'cyberpunk',
    decor: id === 'cyberpunk',
    consoleHeader: id === 'cyberpunk',
    fonts: id === 'cyberpunk' ? 'orbitron' : id === 'rose' ? 'serif' : 'system',
  };
}

// ── The Cyberpunk token set (the web console block verbatim) ───────────
// Hex sources: apps/web/src/styles/global.css (@theme :48-176, the light
// block :352-419, the console block :478-556, the neon trio :40-45) and
// the existing apps/android/cyber-theme.ts twin — keep in sync.

export const cyberPageLight: PageTokens = {
  page: '#f6fbf3',
  raise: '#ebefe8',
  inset: '#ffffff',
  line: '#c1c9bf',
  ink: '#181d18',
  body: '#262d27',
  dim: '#414942',
  faint: '#5d645d',
  accent: '#2e6a44',
  accentDim: '#b1f1c1',
  accentHover: '#2a5b3c',
  onAccent: '#ffffff',
  ok: '#2e6a44',
  danger: '#ba1a1a',
  warn: '#7b580d',
  warnContainer: '#ffe08c',
  onWarnContainer: '#524100',
  infoInk: '#12512e',
  warnInk: '#7b580d',
  okInk: '#12512e',
  dangerInk: '#93000a',
};

export const cyberPageDark: PageTokens = {
  page: '#101510',
  raise: '#1c211c',
  inset: '#0a0f0b',
  line: '#414942',
  ink: '#dfe4dc',
  body: '#dce1d9',
  dim: '#d5dbd2',
  faint: '#cdd3ca',
  accent: '#96d5a6',
  accentDim: '#12512e',
  accentHover: '#a4deb2',
  onAccent: '#00391c',
  ok: '#96d5a6',
  danger: '#ffb4ab',
  warn: '#eebf6d',
  warnContainer: '#524100',
  onWarnContainer: '#ffe08c',
  infoInk: '#b1f1c1',
  warnInk: '#eebf6d',
  okInk: '#b1f1c1',
  dangerInk: '#ffdad6',
};

/** The Cyberpunk console ladder (fixed dark neon in BOTH OS schemes). */
export const cyberConsole: ConsoleTokens = {
  page: consoleInk.page,
  raise: consoleInk.raise,
  inset: consoleInk.inset,
  line: consoleInk.line,
  ink: consoleInk.ink,
  body: consoleInk.body,
  dim: consoleInk.dim,
  faint: consoleInk.faint,
  accentHover: consoleInk.accentHover,
};

export const cyberExtra: ExtraTokens = {
  warnContainer: consoleInk.warnContainer,
  onWarnContainer: consoleInk.onWarnContainer,
  infoInk: '#b1f1c1',
  warnInk: '#eebf6d',
  okInk: '#b1f1c1',
  dangerInk: '#ffdad6',
};

export const cyberNeonTokens: NeonTokens = {
  yellow: cyberNeon.yellow,
  cyan: cyberNeon.cyan,
  magenta: cyberNeon.magenta,
};

// ── The Classic Droid token set (the previous M3 theme) ────────────────
// The M3 role ladder is packages/shared/src/theme.ts (m3Light / m3Dark —
// the pre-makeover scheme seeded from #3DDC84); the page + console +
// accent ladders derive from the same M3 roles so every className the
// cyberpunk markup speaks reads as the classic Material 3 scheme:
//   • console.page/raise/inset/line = surface / surfaceContainerLow /
//     surfaceContainerLowest / outlineVariant (the old page + panel
//     surfaces); console ink/body = onSurface; dim = onSurfaceVariant;
//     faint = outline;
//   • the accent trio = primary (the classic green CTA), tertiary (the
//     classic blue-grey link/outline accent), error (danger).

export const classicPageLight: PageTokens = {
  page: m3Light.surface,
  raise: m3Light.surfaceContainerLow,
  inset: m3Light.surfaceContainerLowest,
  line: m3Light.outlineVariant,
  ink: m3Light.onSurface,
  body: m3Light.onSurface,
  dim: m3Light.onSurfaceVariant,
  faint: m3Light.outline,
  accent: m3Light.primary,
  accentDim: m3Light.primaryContainer,
  accentHover: m3Light.primary,
  onAccent: m3Light.onPrimary,
  ok: m3Light.primary,
  danger: m3Light.error,
  warn: m3Light.warn,
  warnContainer: '#ffe08c',
  onWarnContainer: '#524100',
  infoInk: m3Light.onPrimaryContainer,
  warnInk: m3Light.warn,
  okInk: m3Light.onPrimaryContainer,
  dangerInk: m3Light.onErrorContainer,
};

export const classicPageDark: PageTokens = {
  page: m3Dark.surface,
  raise: m3Dark.surfaceContainerLow,
  inset: m3Dark.surfaceContainerLowest,
  line: m3Dark.outlineVariant,
  ink: m3Dark.onSurface,
  body: m3Dark.onSurface,
  dim: m3Dark.onSurfaceVariant,
  faint: m3Dark.outline,
  accent: m3Dark.primary,
  accentDim: m3Dark.primaryContainer,
  accentHover: m3Dark.primary,
  onAccent: m3Dark.onPrimary,
  ok: m3Dark.primary,
  danger: m3Dark.error,
  warn: m3Dark.warn,
  warnContainer: '#524100',
  onWarnContainer: '#ffe08c',
  infoInk: m3Dark.onPrimaryContainer,
  warnInk: m3Dark.warn,
  okInk: m3Dark.onPrimaryContainer,
  dangerInk: m3Dark.onErrorContainer,
};

export const classicConsoleLight: ConsoleTokens = {
  page: m3Light.surface,
  raise: m3Light.surfaceContainerLow,
  inset: m3Light.surfaceContainerLowest,
  line: m3Light.outlineVariant,
  ink: m3Light.onSurface,
  body: m3Light.onSurface,
  dim: m3Light.onSurfaceVariant,
  faint: m3Light.outline,
  accentHover: m3Light.primary,
};

export const classicConsoleDark: ConsoleTokens = {
  page: m3Dark.surface,
  raise: m3Dark.surfaceContainerLow,
  inset: m3Dark.surfaceContainerLowest,
  line: m3Dark.outlineVariant,
  ink: m3Dark.onSurface,
  body: m3Dark.onSurface,
  dim: m3Dark.onSurfaceVariant,
  faint: m3Dark.outline,
  accentHover: m3Dark.primary,
};

export const classicNeonLight: NeonTokens = {
  yellow: m3Light.primary,
  cyan: m3Light.tertiary,
  magenta: m3Light.error,
};

export const classicNeonDark: NeonTokens = {
  yellow: m3Dark.primary,
  cyan: m3Dark.tertiary,
  magenta: m3Dark.error,
};

export const classicExtraLight: ExtraTokens = {
  warnContainer: '#ffe08c',
  onWarnContainer: '#524100',
  infoInk: m3Light.onPrimaryContainer,
  warnInk: m3Light.warn,
  okInk: m3Light.onPrimaryContainer,
  dangerInk: m3Light.onErrorContainer,
};

export const classicExtraDark: ExtraTokens = {
  warnContainer: '#524100',
  onWarnContainer: '#ffe08c',
  infoInk: m3Dark.onPrimaryContainer,
  warnInk: m3Dark.warn,
  okInk: m3Dark.onPrimaryContainer,
  dangerInk: m3Dark.onErrorContainer,
};

// ── The Rosé token set (owner order 2026-12-31 — the third theme,
// "inspired by florals and rose gold"): a blush/ivory floral palette with
// a deep rose-gold primary, an antique-gold tertiary, a sage success
// green and a deep-plum dark scheme. Follows the OS light/dark setting
// (page + M3 roles flip per scheme), no cyberpunk pattern or ornaments,
// the platform serif display face.

export const roseM3Light: M3Colors = {
  primary: '#9c4a5b',
  onPrimary: '#ffffff',
  primaryContainer: '#ffd9dd',
  onPrimaryContainer: '#5c1b2a',
  secondary: '#7c5260',
  onSecondary: '#ffffff',
  secondaryContainer: '#f9d9e3',
  onSecondaryContainer: '#4b2634',
  tertiary: '#8a6a4f',
  onTertiary: '#ffffff',
  tertiaryContainer: '#f7e2d0',
  onTertiaryContainer: '#4a3320',
  error: '#ba1a1a',
  onError: '#ffffff',
  errorContainer: '#ffdad6',
  onErrorContainer: '#93000a',
  background: '#fff8f7',
  onBackground: '#3a1d22',
  surface: '#fff8f7',
  onSurface: '#3a1d22',
  surfaceDim: '#f0d5d9',
  surfaceBright: '#fff8f7',
  surfaceContainerLowest: '#ffffff',
  surfaceContainerLow: '#fff0f1',
  surfaceContainer: '#fce7ea',
  surfaceContainerHigh: '#f7dfe2',
  surfaceContainerHighest: '#f2d7db',
  surfaceVariant: '#f5d9dd',
  onSurfaceVariant: '#6f4a50',
  inverseSurface: '#3a1d22',
  onInverseSurface: '#ffedee',
  inversePrimary: '#f2b3bf',
  outline: '#9a757b',
  outlineVariant: '#e0bfc4',
  scrim: '#000000',
  shadow: '#000000',
  warn: '#7b580d',
};

export const roseM3Dark: M3Colors = {
  primary: '#f2b3bf',
  onPrimary: '#4a1a25',
  primaryContainer: '#6b2c3c',
  onPrimaryContainer: '#ffd9dd',
  secondary: '#dbbcc4',
  onSecondary: '#3f2a30',
  secondaryContainer: '#574046',
  onSecondaryContainer: '#f9d9e3',
  tertiary: '#d9b892',
  onTertiary: '#3f2c18',
  tertiaryContainer: '#5a432b',
  onTertiaryContainer: '#f7e2d0',
  error: '#ffb4ab',
  onError: '#690005',
  errorContainer: '#93000a',
  onErrorContainer: '#ffdad6',
  background: '#1c1215',
  onBackground: '#f6e4e6',
  surface: '#1c1215',
  onSurface: '#f6e4e6',
  surfaceDim: '#1c1215',
  surfaceBright: '#463539',
  surfaceContainerLowest: '#140c0e',
  surfaceContainerLow: '#261a1d',
  surfaceContainer: '#2d2023',
  surfaceContainerHigh: '#38292d',
  surfaceContainerHighest: '#433338',
  surfaceVariant: '#524045',
  onSurfaceVariant: '#d9c0c4',
  inverseSurface: '#f6e4e6',
  onInverseSurface: '#3a1d22',
  inversePrimary: '#9c4a5b',
  outline: '#a38a8e',
  outlineVariant: '#524045',
  scrim: '#000000',
  shadow: '#000000',
  warn: '#eebf6d',
};

export const rosePageLight: PageTokens = {
  page: '#fff8f7',
  raise: '#fff0f1',
  inset: '#ffffff',
  line: '#e0bfc4',
  ink: '#3a1d22',
  body: '#4a2a30',
  dim: '#6f4a50',
  faint: '#9a757b',
  accent: '#9c4a5b',
  accentDim: '#ffd9dd',
  accentHover: '#8a3f4f',
  onAccent: '#ffffff',
  ok: '#3f6b4a',
  danger: '#ba1a1a',
  warn: '#7b580d',
  warnContainer: '#ffe08c',
  onWarnContainer: '#524100',
  infoInk: '#5c1b2a',
  warnInk: '#7b580d',
  okInk: '#1f4a2a',
  dangerInk: '#93000a',
};

export const rosePageDark: PageTokens = {
  page: '#1c1215',
  raise: '#261a1d',
  inset: '#140c0e',
  line: '#524045',
  ink: '#f6e4e6',
  body: '#ecd6d9',
  dim: '#d9c0c4',
  faint: '#a38a8e',
  accent: '#f2b3bf',
  accentDim: '#6b2c3c',
  accentHover: '#f7c5cf',
  onAccent: '#4a1a25',
  ok: '#9fc9a6',
  danger: '#ffb4ab',
  warn: '#eebf6d',
  warnContainer: '#524100',
  onWarnContainer: '#ffe08c',
  infoInk: '#ffd9dd',
  warnInk: '#eebf6d',
  okInk: '#b7e3bd',
  dangerInk: '#ffdad6',
};

export const roseConsoleLight: ConsoleTokens = {
  page: '#fff8f7',
  raise: '#fff0f1',
  inset: '#ffffff',
  line: '#e0bfc4',
  ink: '#3a1d22',
  body: '#4a2a30',
  dim: '#6f4a50',
  faint: '#9a757b',
  accentHover: '#9c4a5b',
};

export const roseConsoleDark: ConsoleTokens = {
  page: '#1c1215',
  raise: '#261a1d',
  inset: '#140c0e',
  line: '#524045',
  ink: '#f6e4e6',
  body: '#ecd6d9',
  dim: '#d9c0c4',
  faint: '#a38a8e',
  accentHover: '#f2b3bf',
};

export const roseNeonLight: NeonTokens = {
  yellow: '#9c4a5b',
  cyan: '#8a6a4f',
  magenta: '#ba1a1a',
};

export const roseNeonDark: NeonTokens = {
  yellow: '#f2b3bf',
  cyan: '#d9b892',
  magenta: '#ffb4ab',
};

export const roseExtraLight: ExtraTokens = {
  warnContainer: '#ffe08c',
  onWarnContainer: '#524100',
  infoInk: '#5c1b2a',
  warnInk: '#7b580d',
  okInk: '#1f4a2a',
  dangerInk: '#93000a',
};

export const roseExtraDark: ExtraTokens = {
  warnContainer: '#524100',
  onWarnContainer: '#ffe08c',
  infoInk: '#ffd9dd',
  warnInk: '#eebf6d',
  okInk: '#b7e3bd',
  dangerInk: '#ffdad6',
};

const ORBITRON_FONTS: ThemeFonts = {
  display: 'Orbitron-Black',
  displayBold: 'Orbitron-Bold',
  mono: 'mono',
};

const SYSTEM_FONTS: ThemeFonts = {
  display: 'sans-serif',
  displayBold: 'sans-serif',
  mono: 'sans-serif',
};

const SERIF_FONTS: ThemeFonts = {
  display: 'serif',
  displayBold: 'serif',
  mono: 'serif',
};

/** The full token set for a theme in an OS color scheme. */
export function themeTokens(id: ThemeId, scheme: ThemeScheme): ThemeTokens {
  if (id === 'classic') {
    return {
      m3: scheme === 'dark' ? m3Dark : m3Light,
      page: scheme === 'dark' ? classicPageDark : classicPageLight,
      console: scheme === 'dark' ? classicConsoleDark : classicConsoleLight,
      neon: scheme === 'dark' ? classicNeonDark : classicNeonLight,
      extra: scheme === 'dark' ? classicExtraDark : classicExtraLight,
      fonts: SYSTEM_FONTS,
    };
  }
  if (id === 'rose') {
    return {
      m3: scheme === 'dark' ? roseM3Dark : roseM3Light,
      page: scheme === 'dark' ? rosePageDark : rosePageLight,
      console: scheme === 'dark' ? roseConsoleDark : roseConsoleLight,
      neon: scheme === 'dark' ? roseNeonDark : roseNeonLight,
      extra: scheme === 'dark' ? roseExtraDark : roseExtraLight,
      fonts: SERIF_FONTS,
    };
  }
  // Cyberpunk (default): the console ladder is fixed dark neon in BOTH
  // OS schemes; only the page tokens follow the OS light/dark setting.
  return {
    m3: cyberColors,
    page: scheme === 'dark' ? cyberPageDark : cyberPageLight,
    console: cyberConsole,
    neon: cyberNeonTokens,
    extra: cyberExtra,
    fonts: ORBITRON_FONTS,
  };
}

/** The CSS custom-property map for the active theme — fed to NativeWind's
 *  vars() at the app root (theme-context.tsx) and mirrored by the static
 *  defaults in global.css (the default Cyberpunk light block). The names
 *  are the EXACT variables global.css + tailwind.config.js consume. */
export function themeVars(id: ThemeId, scheme: ThemeScheme): Record<string, string> {
  const t = themeTokens(id, scheme);
  return {
    // page tokens
    '--page-page': t.page.page,
    '--page-raise': t.page.raise,
    '--page-inset': t.page.inset,
    '--page-line': t.page.line,
    '--page-ink': t.page.ink,
    '--page-body': t.page.body,
    '--page-dim': t.page.dim,
    '--page-faint': t.page.faint,
    '--page-accent': t.page.accent,
    '--page-accent-dim': t.page.accentDim,
    '--page-accent-hover': t.page.accentHover,
    '--page-on-accent': t.page.onAccent,
    '--page-ok': t.page.ok,
    '--page-danger': t.page.danger,
    '--page-warn': t.page.warn,
    '--page-warn-container': t.page.warnContainer,
    '--page-on-warn-container': t.page.onWarnContainer,
    '--page-info-ink': t.page.infoInk,
    '--page-warn-ink': t.page.warnInk,
    '--page-ok-ink': t.page.okInk,
    '--page-danger-ink': t.page.dangerInk,
    // M3 roles (--m3-*)
    '--m3-primary': t.m3.primary,
    '--m3-onPrimary': t.m3.onPrimary,
    '--m3-primaryContainer': t.m3.primaryContainer,
    '--m3-onPrimaryContainer': t.m3.onPrimaryContainer,
    '--m3-secondary': t.m3.secondary,
    '--m3-onSecondary': t.m3.onSecondary,
    '--m3-secondaryContainer': t.m3.secondaryContainer,
    '--m3-onSecondaryContainer': t.m3.onSecondaryContainer,
    '--m3-tertiary': t.m3.tertiary,
    '--m3-onTertiary': t.m3.onTertiary,
    '--m3-tertiaryContainer': t.m3.tertiaryContainer,
    '--m3-onTertiaryContainer': t.m3.onTertiaryContainer,
    '--m3-error': t.m3.error,
    '--m3-onError': t.m3.onError,
    '--m3-errorContainer': t.m3.errorContainer,
    '--m3-onErrorContainer': t.m3.onErrorContainer,
    '--m3-background': t.m3.background,
    '--m3-onBackground': t.m3.onBackground,
    '--m3-surface': t.m3.surface,
    '--m3-onSurface': t.m3.onSurface,
    '--m3-surfaceDim': t.m3.surfaceDim,
    '--m3-surfaceBright': t.m3.surfaceBright,
    '--m3-surfaceContainerLowest': t.m3.surfaceContainerLowest,
    '--m3-surfaceContainerLow': t.m3.surfaceContainerLow,
    '--m3-surfaceContainer': t.m3.surfaceContainer,
    '--m3-surfaceContainerHigh': t.m3.surfaceContainerHigh,
    '--m3-surfaceContainerHighest': t.m3.surfaceContainerHighest,
    '--m3-surfaceVariant': t.m3.surfaceVariant,
    '--m3-onSurfaceVariant': t.m3.onSurfaceVariant,
    '--m3-inverseSurface': t.m3.inverseSurface,
    '--m3-onInverseSurface': t.m3.onInverseSurface,
    '--m3-inversePrimary': t.m3.inversePrimary,
    '--m3-outline': t.m3.outline,
    '--m3-outlineVariant': t.m3.outlineVariant,
    '--m3-scrim': t.m3.scrim,
    '--m3-shadow': t.m3.shadow,
    '--m3-warn': t.m3.warn,
    // the custom M3-adjacent roles
    '--m3-warnContainer': t.extra.warnContainer,
    '--m3-onWarnContainer': t.extra.onWarnContainer,
    '--m3-infoInk': t.extra.infoInk,
    '--m3-warnInk': t.extra.warnInk,
    '--m3-okInk': t.extra.okInk,
    '--m3-dangerInk': t.extra.dangerInk,
    // console ladder extras (--console-*)
    '--console-page': t.console.page,
    '--console-raise': t.console.raise,
    '--console-inset': t.console.inset,
    '--console-line': t.console.line,
    '--console-ink': t.console.ink,
    '--console-body': t.console.body,
    '--console-dim': t.console.dim,
    '--console-faint': t.console.faint,
    '--console-accent-hover': t.console.accentHover,
    // the accent trio (--cyber-*)
    '--cyber-yellow': t.neon.yellow,
    '--cyber-cyan': t.neon.cyan,
    '--cyber-magenta': t.neon.magenta,
    // display faces (--font-*)
    '--font-display': t.fonts.display,
    '--font-display-bold': t.fonts.displayBold,
    '--font-mono': t.fonts.mono,
  };
}

/** The preview swatch for a selector card. Implemented themes derive it
 *  from their own tokens (so the card previews the real palette); the
 *  upcoming Rosé slot carries its announced rose-gold/floral palette. */
export function themeSwatch(id: ThemeListId, scheme: ThemeScheme): Swatch {
  const t = themeTokens(id, scheme);
  if (id === 'cyberpunk') {
    return {
      bg: t.console.page,
      panel: t.m3.surfaceContainerLow,
      accent: t.neon.yellow,
      accent2: t.neon.cyan,
    };
  }
  return {
    bg: t.m3.surface,
    panel: t.m3.surfaceContainerLow,
    accent: t.m3.primary,
    accent2: t.m3.tertiary,
  };
}
