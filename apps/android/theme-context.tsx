/**
 * apps/android/theme-context.tsx — the live theme provider (owner order
 * 2026-12-31: the THEME SELECTOR screen reachable from the Profile/Account
 * screen; DEFAULT = "Cyberpunk"; switch back to the previous theme
 * "Classic Droid"; prepared for more themes — the next will be "Rosé").
 *
 * Holds the selected theme id (persisted in AuditModule prefs under
 * PREF_THEME; validated on load — an unknown stored value falls back to
 * the default Cyberpunk), resolves the token set for the active OS color
 * scheme (useColorScheme), and binds the CSS custom properties at the app
 * root through NativeWind's vars() so every className in the tree
 * re-resolves live. The JS side (useM3(), icon strokes, tone colors)
 * reads the SAME context.
 *
 * The provider's wrapper View always carries the vars() style from the
 * first render (react-native-css-interop requires a component to set its
 * variables on the initial render or it remounts).
 *
 * @format
 */

import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { NativeModules, useColorScheme, View } from 'react-native';
import { vars } from 'nativewind';
import {
  DEFAULT_THEME_ID,
  PREF_THEME,
  isThemeId,
  themeMeta,
  themeTokens,
  themeVars,
  type ThemeId,
  type ThemeMeta,
  type ThemeScheme,
  type ThemeTokens,
} from './themes';

export type ThemeContextValue = {
  /** The active theme id (the DEFAULT is Cyberpunk). */
  id: ThemeId;
  /** The active OS color scheme ('light' | 'dark'). */
  scheme: ThemeScheme;
  /** The active theme's metadata (name, descKey, pattern/decor flags). */
  meta: ThemeMeta;
  /** The active theme's full token set (m3 / page / console / neon / extra). */
  tokens: ThemeTokens;
  /** Select + persist a theme (the selector screen calls this on tap). */
  selectTheme: (id: ThemeId) => void;
};

/** The static default context value (Cyberpunk, OS light) — used by any
 *  component rendered outside the provider (never in the shipped tree). */
const FALLBACK: ThemeContextValue = {
  id: DEFAULT_THEME_ID,
  scheme: 'light',
  meta: themeMeta(DEFAULT_THEME_ID),
  tokens: themeTokens(DEFAULT_THEME_ID, 'light'),
  selectTheme: () => {},
};

const ThemeContext = createContext<ThemeContextValue>(FALLBACK);

/** The AuditModule pref bridge (optional-chained — undefined under jest). */
type PrefModule = {
  getPref?: (key: string) => Promise<string | null>;
  setPref?: (key: string, value: string) => Promise<boolean>;
};
function auditPrefs(): PrefModule | undefined {
  return (NativeModules as { AuditModule?: PrefModule }).AuditModule;
}

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const scheme: ThemeScheme = useColorScheme() === 'dark' ? 'dark' : 'light';
  const [id, setId] = useState<ThemeId>(DEFAULT_THEME_ID);

  // Load the persisted theme once at boot; an unknown/absent value keeps
  // the default (Cyberpunk).
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const raw = await auditPrefs()?.getPref?.(PREF_THEME);
        if (alive && isThemeId(raw)) setId(raw);
      } catch {}
    })();
    return () => {
      alive = false;
    };
  }, []);

  const selectTheme = useCallback((next: ThemeId) => {
    if (!isThemeId(next)) return;
    setId(next);
    try {
      void auditPrefs()?.setPref?.(PREF_THEME, next);
    } catch {}
  }, []);

  const value = useMemo<ThemeContextValue>(
    () => ({
      id,
      scheme,
      meta: themeMeta(id),
      tokens: themeTokens(id, scheme),
      selectTheme,
    }),
    [id, scheme, selectTheme]
  );

  // The CSS custom properties for the active (theme, OS scheme) — bound
  // at the root so every className in the tree resolves through them.
  const cssVars = useMemo(() => vars(themeVars(id, scheme)), [id, scheme]);

  return (
    <ThemeContext.Provider value={value}>
      <View style={cssVars} className="flex-1">
        {children}
      </View>
    </ThemeContext.Provider>
  );
}

/** The active theme (id, scheme, meta, tokens, selectTheme). */
export function useTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
