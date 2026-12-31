// apps/android/tailwind.config.js
// NativeWind theme — the Cyberpunk console token system (owner order
// 2026-12-30: "the NEW web theme is what i want in the mobile app as well
// ... be sure to AVOID the OLD themes") — now the DEFAULT theme of the
// THEME SELECTOR (owner order 2026-12-31: Cyberpunk / Classic Droid /
// upcoming Rosé; themes.ts + theme-context.tsx bind the active theme's
// variables at the root via vars()). Tokens resolve through CSS custom
// properties (global.css carries the Cyberpunk defaults):
//   • the --m3-* role names are bound to the web CYBERPUNK CONSOLE
//     block (fixed dark neon ladder in BOTH OS themes) — every component
//     className already speaks these names;
//   • the --page-* names carry the web @theme / light block (the page
//     background + page-level text follow the OS light/dark setting);
//   • the --console-* + --cyber-* names carry the console ladder's extra
//     roles + the neon trio (#fcee0a / #00f0ff / #ff2a6d);
//   • the --font-* names carry the display faces (Cyberpunk = Orbitron,
//     Classic Droid = the platform face).
// Hex sources of truth: apps/web/src/styles/global.css (@theme :48-176,
// light :352-419, console :478-556); the JS-side twins live in
// apps/android/cyber-theme.ts + apps/android/themes.ts; keep all in sync
// (this config is CJS and cannot import the TS source).
//
// Display face: Orbitron (SIL OFL, variable 400-900 latin — the same face
// the web's --font-display ships; static instances bundled under
// android/app/src/main/assets/fonts/: Orbitron-Bold.ttf + Orbitron-Black.ttf).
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
        // Console ladder (fixed dark neon, both themes) — the existing
        // --m3-* role names.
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
        warnContainer: 'var(--m3-warnContainer)',
        onWarnContainer: 'var(--m3-onWarnContainer)',
        infoInk: 'var(--m3-infoInk)',
        warnInk: 'var(--m3-warnInk)',
        okInk: 'var(--m3-okInk)',
        dangerInk: 'var(--m3-dangerInk)',
        // Console ladder extras (web --color-page/raise/inset/line/ink/
        // body/dim/faint/accent-hover rebound in the console block).
        consolePage: 'var(--console-page)',
        consoleRaise: 'var(--console-raise)',
        consoleInset: 'var(--console-inset)',
        consoleLine: 'var(--console-line)',
        consoleInk: 'var(--console-ink)',
        consoleBody: 'var(--console-body)',
        consoleDim: 'var(--console-dim)',
        consoleFaint: 'var(--console-faint)',
        consoleAccentHover: 'var(--console-accent-hover)',
        // The Cyberpunk neon trio.
        cyberYellow: 'var(--cyber-yellow)',
        cyberCyan: 'var(--cyber-cyan)',
        cyberMagenta: 'var(--cyber-magenta)',
        // Page tokens (OS light/dark — the web @theme + light block).
        pPage: 'var(--page-page)',
        pRaise: 'var(--page-raise)',
        pInset: 'var(--page-inset)',
        pLine: 'var(--page-line)',
        pInk: 'var(--page-ink)',
        pBody: 'var(--page-body)',
        pDim: 'var(--page-dim)',
        pFaint: 'var(--page-faint)',
        pAccent: 'var(--page-accent)',
        pAccentDim: 'var(--page-accent-dim)',
        pAccentHover: 'var(--page-accent-hover)',
        pOnAccent: 'var(--page-on-accent)',
        pOk: 'var(--page-ok)',
        pDanger: 'var(--page-danger)',
        pWarn: 'var(--page-warn)',
        pWarnContainer: 'var(--page-warn-container)',
        pOnWarnContainer: 'var(--page-on-warn-container)',
        pInfoInk: 'var(--page-info-ink)',
        pWarnInk: 'var(--page-warn-ink)',
        pOkInk: 'var(--page-ok-ink)',
        pDangerInk: 'var(--page-danger-ink)',
      },
      fontFamily: {
        // Runtime-resolved through the theme vars (themes.ts themeVars →
        // ThemeProvider vars() at the app root; global.css carries the
        // Cyberpunk defaults): Cyberpunk = the web --font-display face
        // (Orbitron, OFL — static instances bundled in
        // android/app/src/main/assets/fonts/); Classic Droid = the
        // platform face (sans-serif).
        display: 'var(--font-display)',
        displayBold: 'var(--font-display-bold)',
        // The mono labels: Cyberpunk = the Android system mono face
        // (the NativeWind preset default); Classic Droid = the platform
        // face.
        mono: 'var(--font-mono)',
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
