/**
 * apps/android/screens/ThemeScreen.tsx — the THEME SELECTOR screen (owner
 * order 2026-12-31: "add a THEME SELECTOR screen, available from the
 * PROFILE/ACCOUNT screen"; the DEFAULT theme is "Cyberpunk"; switch back
 * to the previous theme "Classic Droid"; prepared for more themes — the
 * next will be "Rosé" (inspired by florals and rose gold)).
 *
 * The screen body renders inside the full-screen modal in App.tsx (the
 * PricingScreen / GURU History pattern — the App owns the Modal + header
 * band + scroll host). Each card previews its theme's real palette (the
 * swatch derives from the theme tokens, themes.ts themeSwatch), shows the
 * theme name (product name — never translated) + the localized
 * description, and marks the active theme. Tapping an available theme
 * calls selectTheme() → applies live (the whole app re-renders through
 * the ThemeProvider context + root vars()) and persists the choice in
 * prefs. The upcoming Rosé slot renders as a plain card with the Coming
 * soon badge — never a tappable control (F-Droid gate 10: no dead
 * control, no tap promise).
 *
 * @format
 */

import React from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { Badge } from '../shared';
import { useTheme } from '../theme-context';
import { t } from '../i18n';
import { THEME_LIST, isThemeId, themeSwatch, type Swatch } from '../themes';

/** The small palette preview on a theme card: the theme's page/panel
 *  field + its two accent dots (runtime colors — inline style). */
function ThemeSwatchBox({ swatch }: { swatch: Swatch }) {
  return (
    <View
      className="h-14 w-14 overflow-hidden rounded-m3xs border border-consoleLine p-1.5"
      style={{ backgroundColor: swatch.bg }}
    >
      <View className="h-3 rounded-m3xs" style={{ backgroundColor: swatch.panel }} />
      <View className="mt-1.5 flex-row gap-1">
        <View className="h-3 w-3 rounded-full" style={{ backgroundColor: swatch.accent }} />
        <View className="h-3 w-3 rounded-full" style={{ backgroundColor: swatch.accent2 }} />
      </View>
    </View>
  );
}

export function ThemeSelectorScreen() {
  const { id, scheme, selectTheme } = useTheme();
  return (
    <View>
      <Text className="mb-4 text-bodyMedium text-pBody">{t('theme_screen_intro')}</Text>
      {THEME_LIST.map((entry) => {
        const active = entry.id === id;
        const swatch = themeSwatch(entry.id, scheme);
        const name = entry.name;
        if (!entry.available) {
          // Upcoming theme slot (Rosé): a plain informational card — not
          // a control (never a tappable dead end).
          return (
            <View
              key={entry.id}
              className="mb-4 flex-row items-center gap-3 border border-consoleLine bg-surfaceContainerLow p-4 opacity-60"
              accessibilityLabel={`${name} — ${t('theme_coming_soon')}`}
            >
              <ThemeSwatchBox swatch={swatch} />
              <View className="flex-1">
                <View className="flex-row items-center gap-2">
                  <Text className="font-display text-titleMedium uppercase text-consoleInk">{name}</Text>
                  <Badge label={t('theme_coming_soon')} />
                </View>
                <Text className="mt-1 text-bodySmall text-consoleDim">{t(entry.descKey)}</Text>
              </View>
            </View>
          );
        }
        return (
          <TouchableOpacity
            key={entry.id}
            className={`mb-4 flex-row items-center gap-3 border p-4 ${active ? 'border-cyberCyan' : 'border-consoleLine'} bg-surfaceContainerLow`}
            onPress={() => { if (isThemeId(entry.id)) selectTheme(entry.id); }}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            accessibilityLabel={t('theme_a11y_select', { name })}
          >
            <ThemeSwatchBox swatch={swatch} />
            <View className="flex-1">
              <View className="flex-row items-center gap-2">
                <Text className="font-display text-titleMedium uppercase text-consoleInk">{name}</Text>
                {active ? <Badge label={t('theme_active_badge')} pro /> : null}
              </View>
              <Text className="mt-1 text-bodySmall text-consoleDim">{t(entry.descKey)}</Text>
            </View>
            {active ? <Text className="text-[22px] text-cyberCyan">✓</Text> : null}
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
