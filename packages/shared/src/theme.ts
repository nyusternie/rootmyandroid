// packages/shared/src/theme.ts — design tokens shared by the mobile apps.
// Values mirror the dark palette on rootmyandroid.com (apps/web). Keep the
// apps' visuals in lockstep with the site: change values here, not per-app.

export const colors = {
  page: '#0d0f12',
  raise: '#15181d',
  inset: '#0a0c0e',
  line: '#23282f',
  ink: '#e8eaed',
  dim: '#9aa3ad',
  faint: '#6b7280',
  accent: '#3d9df2',
  accentDim: '#1c5f9e',
  ok: '#3fb96b',
  warn: '#e0a13e',
  danger: '#e05e5e',
} as const;

export type ThemeColors = typeof colors;

/**
 * Rootz + Guardian palette (apps/android, apps/guardian-angel) — the mobile
 * apps' original dark theme with the blue accent. Values preserved 1:1
 * from the pre-shared inline palettes; do NOT "reconcile" with the site
 * palette above (they intentionally differ).
 */
export const rootzColors = {
  bg: '#0b0e11',
  panel: '#14181d',
  border: '#232a32',
  text: '#e6edf3',
  muted: '#8b98a5',
  faint: '#5b6670',
  accent: '#4c8dff',
  accentDim: '#2b4a7a',
  good: '#3fb950',
  warn: '#d29922',
  /** Guardian only: destructive actions (uninstall). */
  danger: '#e5534b',
} as const;

export type RootzColors = typeof rootzColors;

/**
 * Material 3 color roles (m3.material.io) — the Root My Android main app's
 * full M3 makeover token set (owner ruling 2026-12-01: hand-rolled M3
 * tokens, fixed scheme, NO react-native-paper — zero new dependencies).
 * Generated with Google's own @material/material-color-utilities@0.4.0
 * (SchemeTonalSpot — the Material You / Android 12+ default variant,
 * contrast level 0) from the Android-green brand seed #3DDC84. These are
 * the JS-side values (icon strokes, tone colors, placeholder colors);
 * the SAME hexes drive the CSS custom properties in apps/android/
 * global.css and the var() mapping in apps/android/tailwind.config.js —
 * keep all three in sync (they cannot import each other: css/cjs/ts).
 *
 * `warn` is the ONE custom role beyond the M3 spec: the app's legacy
 * amber warning hue #D29922 run through the same tonal-spot algorithm
 * so it sits in the same tonal family (M3 defines no warning role; the
 * `good` tone maps to primary — green IS this scheme's success color).
 */
export const m3Light = {
  primary: '#2E6A44',
  onPrimary: '#FFFFFF',
  primaryContainer: '#B1F1C1',
  onPrimaryContainer: '#12512E',
  secondary: '#4F6353',
  onSecondary: '#FFFFFF',
  secondaryContainer: '#D2E8D4',
  onSecondaryContainer: '#384B3C',
  tertiary: '#3A646F',
  onTertiary: '#FFFFFF',
  tertiaryContainer: '#BEEAF6',
  onTertiaryContainer: '#214C57',
  error: '#BA1A1A',
  onError: '#FFFFFF',
  errorContainer: '#FFDAD6',
  onErrorContainer: '#93000A',
  background: '#F6FBF3',
  onBackground: '#181D18',
  surface: '#F6FBF3',
  onSurface: '#181D18',
  surfaceDim: '#D7DBD4',
  surfaceBright: '#F6FBF3',
  surfaceContainerLowest: '#FFFFFF',
  surfaceContainerLow: '#F0F5ED',
  surfaceContainer: '#EBEFE8',
  surfaceContainerHigh: '#E5EAE2',
  surfaceContainerHighest: '#DFE4DC',
  surfaceVariant: '#DDE5DB',
  onSurfaceVariant: '#414942',
  inverseSurface: '#2C322D',
  onInverseSurface: '#EDF2EB',
  inversePrimary: '#96D5A6',
  outline: '#717971',
  outlineVariant: '#C1C9BF',
  scrim: '#000000',
  shadow: '#000000',
  warn: '#7B580D',
} as const;

/** Structural: the same keys as m3Light with plain string values — both
 * schemes type-assign (a `typeof m3Light` literal type would lock every
 * hex to the light value). */
export type M3Colors = { readonly [K in keyof typeof m3Light]: string };

export const m3Dark: M3Colors = {
  primary: '#96D5A6',
  onPrimary: '#00391C',
  primaryContainer: '#12512E',
  onPrimaryContainer: '#B1F1C1',
  secondary: '#B6CCB8',
  onSecondary: '#223527',
  secondaryContainer: '#384B3C',
  onSecondaryContainer: '#D2E8D4',
  tertiary: '#A2CEDA',
  onTertiary: '#023640',
  tertiaryContainer: '#214C57',
  onTertiaryContainer: '#BEEAF6',
  error: '#FFB4AB',
  onError: '#690005',
  errorContainer: '#93000A',
  onErrorContainer: '#FFDAD6',
  background: '#101510',
  onBackground: '#DFE4DC',
  surface: '#101510',
  onSurface: '#DFE4DC',
  surfaceDim: '#101510',
  surfaceBright: '#353A35',
  surfaceContainerLowest: '#0A0F0B',
  surfaceContainerLow: '#181D18',
  surfaceContainer: '#1C211C',
  surfaceContainerHigh: '#262B27',
  surfaceContainerHighest: '#313631',
  surfaceVariant: '#414942',
  onSurfaceVariant: '#C1C9BF',
  inverseSurface: '#DFE4DC',
  onInverseSurface: '#2C322D',
  inversePrimary: '#2E6A44',
  outline: '#8B938A',
  outlineVariant: '#414942',
  scrim: '#000000',
  shadow: '#000000',
  warn: '#EEBF6D',
};
