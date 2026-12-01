// apps/android/tailwind.config.js
// NativeWind theme — Material 3 (m3.material.io) hand-rolled token
// system (owner ruling 2026-12-01: full M3 makeover, fixed scheme seeded
// from the Android green #3DDC84, NO react-native-paper — zero new
// dependencies). Colors resolve through CSS custom properties defined in
// global.css (:root + the prefers-color-scheme: dark block — the scheme
// flips live with the OS setting); hex sources of truth: packages/shared/
// src/theme.ts (m3Light/m3Dark). Keep all three files in sync (this
// config is CJS and cannot import the TS source).
//
// `warn` is the one custom role beyond the M3 spec (the app's legacy
// amber warning hue, tonal-spot-toned); the old `good` tone maps to
// primary — green IS this scheme's success color.
//
// The M3 type scale (fontSize) and shape scale (borderRadius) follow the
// spec values published at m3.material.io/styles/typography/type-scale
// and m3.material.io/styles/shape/shape-scale (px == dp on Android).
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './App.tsx',
    './shared.tsx',
    './icons.tsx',
    './qr-scan-view.tsx',
    './screens/**/*.{ts,tsx}',
    './src/**/*.{js,jsx,ts,tsx}',
  ],
  presets: [require('nativewind/preset')],
  theme: {
    extend: {
      colors: {
        primary: 'var(--m3-primary)',
        onPrimary: 'var(--m3-onPrimary)',
        primaryContainer: 'var(--m3-primaryContainer)',
        onPrimaryContainer: 'var(--m3-onPrimaryContainer)',
        secondary: 'var(--m3-secondary)',
        onSecondary: 'var(--m3-onSecondary)',
        secondaryContainer: 'var(--m3-secondaryContainer)',
        onSecondaryContainer: 'var(--m3-onSecondaryContainer)',
        tertiary: 'var(--m3-tertiary)',
        onTertiary: 'var(--m3-onTertiary)',
        tertiaryContainer: 'var(--m3-tertiaryContainer)',
        onTertiaryContainer: 'var(--m3-onTertiaryContainer)',
        error: 'var(--m3-error)',
        onError: 'var(--m3-onError)',
        errorContainer: 'var(--m3-errorContainer)',
        onErrorContainer: 'var(--m3-onErrorContainer)',
        surface: 'var(--m3-surface)',
        onSurface: 'var(--m3-onSurface)',
        surfaceDim: 'var(--m3-surfaceDim)',
        surfaceBright: 'var(--m3-surfaceBright)',
        surfaceContainerLowest: 'var(--m3-surfaceContainerLowest)',
        surfaceContainerLow: 'var(--m3-surfaceContainerLow)',
        surfaceContainer: 'var(--m3-surfaceContainer)',
        surfaceContainerHigh: 'var(--m3-surfaceContainerHigh)',
        surfaceContainerHighest: 'var(--m3-surfaceContainerHighest)',
        surfaceVariant: 'var(--m3-surfaceVariant)',
        onSurfaceVariant: 'var(--m3-onSurfaceVariant)',
        inverseSurface: 'var(--m3-inverseSurface)',
        onInverseSurface: 'var(--m3-onInverseSurface)',
        inversePrimary: 'var(--m3-inversePrimary)',
        outline: 'var(--m3-outline)',
        outlineVariant: 'var(--m3-outlineVariant)',
        scrim: 'var(--m3-scrim)',
        warn: 'var(--m3-warn)',
      },
      fontSize: {
        displayLarge: ['57px', { lineHeight: '64px', letterSpacing: '-0.25px' }],
        displayMedium: ['45px', { lineHeight: '52px' }],
        displaySmall: ['36px', { lineHeight: '44px' }],
        headlineLarge: ['32px', { lineHeight: '40px' }],
        headlineMedium: ['28px', { lineHeight: '36px' }],
        headlineSmall: ['24px', { lineHeight: '32px' }],
        titleLarge: ['22px', { lineHeight: '28px' }],
        titleMedium: ['16px', { lineHeight: '24px', letterSpacing: '0.15px' }],
        titleSmall: ['14px', { lineHeight: '20px', letterSpacing: '0.1px' }],
        bodyLarge: ['16px', { lineHeight: '24px', letterSpacing: '0.5px' }],
        bodyMedium: ['14px', { lineHeight: '20px', letterSpacing: '0.25px' }],
        bodySmall: ['12px', { lineHeight: '16px', letterSpacing: '0.4px' }],
        labelLarge: ['14px', { lineHeight: '20px', letterSpacing: '0.1px' }],
        labelMedium: ['12px', { lineHeight: '16px', letterSpacing: '0.5px' }],
        labelSmall: ['11px', { lineHeight: '16px', letterSpacing: '0.5px' }],
      },
      borderRadius: {
        m3xs: '4px', // extraSmall — text fields
        m3sm: '8px', // small — chips
        m3md: '12px', // medium — cards
        m3lg: '16px', // large — FAB
        m3xl: '28px', // extraLarge — bottom sheets
      },
    },
  },
  plugins: [],
};
