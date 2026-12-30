/**
 * apps/android/cyber-theme.ts — the JS side of the Cyberpunk 2077 console
 * token system (owner order 2026-12-30: the NEW web theme in the mobile
 * app; the OLD themes retired). Hexes mirror apps/web/src/styles/global.css
 * (the console block :505-556 + the neon trio :40-45) and the CSS custom
 * properties in apps/android/global.css + apps/android/tailwind.config.js —
 * keep all three in sync.
 *
 * useM3() (shared.tsx) returns these values in BOTH OS themes — icon
 * strokes, tone colors, placeholder tints and the sheet/button JS-side
 * colors all ride the console ladder. packages/shared/src/theme.ts
 * (m3Light/m3Dark) stays untouched for guardian-angel + ios.
 *
 * @format
 */

import type { M3Colors } from 'rootmyandroid-shared';

/** The console ladder — every --m3-* role re-bound to the web console
 *  block's dark neon values (fixed in both themes). */
export const cyberColors: M3Colors = {
  primary: '#96d5a6',
  onPrimary: '#04140a',
  primaryContainer: '#12512e',
  onPrimaryContainer: '#b1f1c1',
  secondary: '#b6ccb8',
  onSecondary: '#223527',
  secondaryContainer: '#384b3c',
  onSecondaryContainer: '#d2e8d4',
  tertiary: '#00f0ff',
  onTertiary: '#023640',
  tertiaryContainer: '#214c57',
  onTertiaryContainer: '#beeaf6',
  error: '#ffb4ab',
  onError: '#690005',
  errorContainer: '#93000a',
  onErrorContainer: '#ffdad6',
  background: '#05070a',
  onBackground: '#eef6ef',
  surface: '#101510',
  onSurface: '#dfe4dc',
  surfaceDim: '#101510',
  surfaceBright: '#353a35',
  surfaceContainerLowest: '#030506',
  surfaceContainerLow: '#080d11',
  surfaceContainer: '#0d151a',
  surfaceContainerHigh: '#121d23',
  surfaceContainerHighest: '#17252c',
  surfaceVariant: '#414942',
  onSurfaceVariant: '#c1c9bf',
  inverseSurface: '#dfe4dc',
  onInverseSurface: '#2c322d',
  inversePrimary: '#2e6a44',
  outline: '#8b938a',
  outlineVariant: '#414942',
  scrim: '#000000',
  shadow: '#000000',
  warn: '#fcee0a',
};

/** The Cyberpunk 2077 neon trio (web :root --cyber-*). */
export const cyberNeon = {
  yellow: '#fcee0a',
  cyan: '#00f0ff',
  magenta: '#ff2a6d',
} as const;

/** The console ladder's own extra roles (web console block). */
export const consoleInk = {
  page: '#05070a',
  raise: '#0b1217',
  inset: '#030506',
  line: '#1e3038',
  ink: '#eef6ef',
  body: '#d9e6db',
  dim: '#b6c7ba',
  faint: '#8fa397',
  accentHover: '#a4deb2',
  warnContainer: '#524100',
  onWarnContainer: '#ffe08c',
} as const;
