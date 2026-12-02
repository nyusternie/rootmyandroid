// apps/guardian-angel/tailwind.config.js
// NativeWind theme — Material 3 (m3.material.io) hand-rolled token
// system (owner order 2026-12-01: match the Root My Android main app's
// M3 makeover — fixed DARK: the night-sky backdrop is this app's
// identity, so the token set is the m3Dark hexes only; no
// prefers-color-scheme flip). Colors resolve through CSS custom
// properties in global.css; hex source of truth: packages/shared/src/
// theme.ts (m3Dark, generated from the Android-green seed #3DDC84).
//
// The M3 type scale (fontSize) and shape scale (borderRadius) follow the
// spec values at m3.material.io (px == dp on Android). Typography rides
// the scale one role up from the main app's compact usage, honoring the
// readability orders (2026-11-25: all text +30%): body 16sp (bodyLarge),
// card titles 22sp (titleLarge), buttons 14sp (labelLarge, M3 standard).
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./App.tsx', './src/**/*.{js,jsx,ts,tsx}'],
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
        m3lg: '16px', // large
        m3xl: '28px', // extraLarge — bottom sheets
      },
    },
  },
  plugins: [],
};
