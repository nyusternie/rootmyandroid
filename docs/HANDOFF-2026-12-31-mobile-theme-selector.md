# HANDOFF — THE MOBILE THEME SELECTOR + THE "Cyberpunk" RENAME — 2026-12-31

**From:** the mobile/app lane · **To:** the next session
**Branch:** `mobile-theme-selector` (from master `d12edae`; NOT merged —
master pushes are release events only).
**Build:** HELD — the owner: "the CI is very busy right now so please
HOLD OFF on any builds right now" (2026-12-31). No `android.yml` dispatch
and no device install happened for this branch yet; the next session runs
`gh workflow run android.yml --ref mobile-theme-selector -f
build_only=true` on the calm CI and installs on the review device when
the owner reconnects it.
**Local gates (measured on this host, 2026-12-31):** apps/android jest
**267/267** green (12 suites — incl. the new `__tests__/themes.test.ts`),
tsc clean except the pre-existing `usb-host.ts:264` flag, eslint 0
errors (warnings only), gate-10 **158 controls, 0 dead**.

---

## §1 — THE OWNER ORDERS (verbatim)

> "while we wait for the next handoff, i would like for you to add a
> THEME SELECTOR screen, available from the PROFILE/ACCOUNT screen
> we are currently DEFAULT with 'Cyberpunk 2077'
> however, i want to allow users to switch back to the previous theme
> 'Classic Droid'
> and be prepared for more themes
> the next theme will be 'Rosé' (inspired by florals and rose gold)"

> "actually our DEFAULT theme should just be called 'Cyberpunk' drop the
> `2077` so we don't violate any copyright/trademarks"

> "YES! Please scrub ALL mentions of 'Cyberpunk 2077' and replace with
> just 'Cyberpunk'"

> "the CI is very busy right now so please HOLD OFF on any builds right
> now"

---

## §2 — WHAT SHIPPED

### The theme registry — `apps/android/themes.ts` (new, pure, jest-covered)
- `ThemeId = 'cyberpunk' | 'classic'` (the selectable, implemented
  themes); `ThemeListId = ThemeId | 'rose'` (the registry listing also
  carries the upcoming Rosé slot).
- `DEFAULT_THEME_ID = 'cyberpunk'`; `PREF_THEME = 'app_theme'`
  (AuditModule prefs).
- `THEME_LIST` (selector order): `Cyberpunk` (default), `Classic
  Droid`, `Rosé` — all selectable. Theme names are product names —
  never translated.
- `ThemeMeta`: `id`, `name`, `descKey` (dictionary key), `pattern`
  (the hex-dump background tile — Cyberpunk true / Classic + Rosé
  false), `decor` (neon hairlines, HUD brackets, glitch shadow —
  Cyberpunk true / Classic + Rosé false), `consoleHeader` (dark
  console header in both OS schemes — Cyberpunk true / Classic + Rosé
  false), `fonts` (`orbitron` / `system` / `serif`).
- `themeTokens(id, scheme)` — the full token set: `m3` (the M3 role
  ladder), `page` (`--page-*`), `console` (`--console-*`), `neon`
  (`--cyber-*`), `extra` (warnContainer / infoInk / warnInk / okInk /
  dangerInk), `fonts` (`--font-*`).
- `themeVars(id, scheme)` — the CSS custom-property map (the exact
  names global.css + tailwind.config.js consume), fed to NativeWind's
  `vars()` at the app root.
- `themeSwatch(id, scheme)` — the selector card preview (derived from
  the theme's own tokens; Rosé carries its announced rose-gold/floral
  swatch).
- `isThemeId(v)` — the persisted-pref guard (unknown → default).

### The live switch — `apps/android/theme-context.tsx` (new)
- `ThemeProvider` — reads the persisted theme once at boot
  (`AuditModule.getPref(PREF_THEME)`), validates it, holds the state;
  computes the tokens for the active `(id, useColorScheme())`; binds
  `vars(themeVars(id, scheme))` on its root View so every className in
  the tree re-resolves live (NativeWind v4 CSS variables through
  `react-native-css-interop`'s VariableContext); feeds
  `useTheme()` (id, scheme, meta, tokens, selectTheme).
- `selectTheme(id)` — sets + persists; an unknown id is ignored.
- `shared.tsx`'s `useM3()` now returns `useTheme().tokens.m3` (the JS
  side follows the active theme; Classic Droid follows the OS scheme
  via m3Light / m3Dark).

### The Theme Selector screen — `apps/android/screens/ThemeScreen.tsx` (new)
- Rendered in the full-screen modal in App.tsx (the Pricing / GURU
  History pattern: header band + title + Close + scroll host).
- Each available theme = a tappable card (swatch + name + localized
  description + Active badge/✓ on the active one) → `selectTheme()`
  applies live (the modal itself re-themes instantly).
- The unavailable-slot branch (opacity-60, "Coming soon" badge, never a
  TouchableOpacity — no dead control for gate 10) stays in place for
  any future announced-but-unshipped theme; Rosé is now selectable.

### The Account/Profile entry — App.tsx
- New Appearance panel (`theme_panel_title` = Appearance) with a
  `ToolRow` (name = Theme, desc = the active theme's name) before the
  About panel; opens the Theme Selector modal (`themeScreenOpen`).
- App split: `App` = SafeAreaProvider + ThemeProvider + `AppShell`;
  `AppShell` keeps the whole existing shell.

### Theme-aware primitives + shell
- `Panel` — the Cyberpunk hairline + HUD corner brackets render only
  when `theme.meta.decor` (Classic Droid = the plain M3 card).
- `ScreenTitle` — the cyan glitch shadow only when `meta.decor`
  (Classic = system face, no shadow).
- `TabButton` — active pill = `tokens.neon.yellow`, active icon =
  `tokens.console.page` (no hardcoded `#fcee0a` / `#05070a`).
- `Row` — default value color = `tokens.console.ink`.
- `ConfirmSheet` — non-destructive confirm fill = `tokens.neon.yellow`;
  label ink = `tokens.console.page`.
- `TelemetryConsentSheet` / `ShareSheet` — CTA label ink =
  `tokens.console.page`.
- `App.tsx` — StatusBar follows `meta.consoleHeader` + the scheme;
  the 3 pattern images render only when `meta.pattern`; the 4 header
  hairlines only when `meta.decor`; the Theme Selector modal added.
- `AppManagerScreen` / `FilesScreen` / `GuruStatementScreen` — their
  detail-modal pattern + header hairline follow `meta.pattern` /
  `meta.decor`.
- `ScanScreen` — the certificate's corner brackets + glitch shadow and
  the two root-path cards' brackets follow `meta.decor`.

### Fonts — `tailwind.config.js` + `global.css`
- `fontFamily.display` / `displayBold` / `mono` now resolve through
  `var(--font-display)` / `var(--font-display-bold)` / `var(--font-mono)`
  (compiled and verified as runtime var descriptors). Cyberpunk =
  Orbitron-Black / Orbitron-Bold / mono (unchanged); Classic Droid =
  `sans-serif` (the platform face).
- `global.css` `:root` carries the Cyberpunk defaults for the three
  font vars; `themes.ts` re-binds them per theme.

### i18n — 10 new keys ×7 locales (`en es ar de ko ru zh`)
`theme_panel_title`, `theme_row_label`, `theme_screen_title`,
`theme_screen_intro`, `theme_active_badge`, `theme_coming_soon`,
`theme_a11y_select`, `theme_desc_cyberpunk`, `theme_desc_classic`,
`theme_desc_rose` (all typed `typeof en`; the i18n parity gate green).

### The "2077" scrub (owner order: "scrub ALL mentions")
All 65 occurrences of "2077" replaced with the "Cyberpunk" name across
20 tracked files: AGENTS.md, the Android app (App.tsx, cyber-theme.ts,
global.css, shared.tsx, tailwind.config.js), the web theme comments
(apps/web/src/styles/global.css, Base.astro, how-to.astro), the handoff
docs, and the 7 fastlane 20261231 changelog files (e.g. en-US "Improved:
Cyberpunk console look on every screen"). `git grep 2077` = 0 hits.

---

## §3 — THE CLASSIC DROID TOKEN MAPPING (the previous M3 theme)

- `m3` = `packages/shared/src/theme.ts` `m3Light` / `m3Dark` verbatim
  (the #3DDC84-seeded scheme of commit `4c2a0bf`).
- `page` = the M3 scheme: page/raise/inset = surface /
  surfaceContainerLow / surfaceContainerLowest; line = outlineVariant;
  ink/body = onSurface; dim = onSurfaceVariant; faint = outline;
  accent = primary; ok = primary; danger = error; warn = warn;
  infoInk/okInk = onPrimaryContainer; dangerInk = onErrorContainer.
- `console` = the same ladder: page/raise/inset = surface /
  surfaceContainerLow / surfaceContainerLowest; line = outlineVariant;
  ink/body = onSurface; dim = onSurfaceVariant; faint = outline;
  accentHover = primary.
- `neon` = primary (the classic green CTA) / tertiary (the classic
  blue-grey link accent) / error (danger).
- `extra` = warnContainer #FFE08C/#524100 (on #524100/#FFE08C) + the
  onPrimaryContainer / warn / onErrorContainer ink pairs.

Cyberpunk keeps the web console block fixed dark in both OS schemes;
only its `page` tokens follow the OS scheme (as before).

**Rosé (shipped 2026-12-31 — "inspired by florals and rose gold"):**
follows the OS scheme (light blush/ivory + dark deep-plum).
- Light: surface `#fff8f7`, onSurface `#3a1d22`, primary `#9c4a5b`
  (deep rose gold), primaryContainer `#ffd9dd` (petal blush),
  secondary `#7c5260` (mauve), tertiary `#8a6a4f` (antique gold),
  outline `#9a757b`, outlineVariant `#e0bfc4`, sage ok `#3f6b4a`.
- Dark: surface `#1c1215`, onSurface `#f6e4e6`, primary `#f2b3bf`
  (light rose gold), primaryContainer `#6b2c3c`, secondary `#dbbcc4`,
  tertiary `#d9b892`, outline `#a38a8e`, sage ok `#9fc9a6`.
- neon trio = primary (rose gold CTA) / tertiary (gold link accent) /
  error; page + console ladders derive from the same M3 roles; fonts =
  the platform `serif` face (display + displayBold + mono).

---

## §4 — FILES

**New:** `apps/android/themes.ts`, `apps/android/theme-context.tsx`,
`apps/android/screens/ThemeScreen.tsx`,
`apps/android/__tests__/themes.test.ts`,
`docs/HANDOFF-2026-12-31-mobile-theme-selector.md`.
**Modified (app):** `apps/android/App.tsx`, `apps/android/shared.tsx`,
`apps/android/global.css`, `apps/android/tailwind.config.js`,
`apps/android/cyber-theme.ts` (comment scrub),
`apps/android/screens/ScanScreen.tsx`,
`apps/android/screens/AppManagerScreen.tsx`,
`apps/android/screens/FilesScreen.tsx`,
`apps/android/screens/GuruStatementScreen.tsx`,
`apps/android/i18n/{en,es,ar,de,ko,ru,zh}.ts`.
**Modified (scrub only):** `AGENTS.md`, the web files listed in §2,
`docs/HANDOFF-2026-12-27-WEB-HEADER-FOOTER-LANDING-WAVE.md`,
`docs/HANDOFF-2026-12-29-WEB-CYBERPUNK-FOOTER.md`,
`docs/HANDOFF-2026-12-29-why-root-gallery-and-v26.12.29.md`,
`docs/HANDOFF-2026-12-30-mobile-cyberpunk-funnel.md`,
`fastlane/metadata/android/*/changelogs/20261231.txt`.

---

## §5 — PENDING (next session)

1. **Build + device review** (held — CI busy): push the review branch,
   `gh workflow run android.yml --ref mobile-theme-selector -f
   build_only=true` when the webhost/CI is calm, install the APK on the
   review device, verify: the Appearance → Theme row opens the selector;
   switching to Classic Droid re-themes the whole app live (light +
   dark OS schemes), persists across a cold start (prefs `app_theme`);
   switching back to Cyberpunk restores the console; the Rosé card is
   inert with the Coming soon badge.
2. **Release cut** — owner GO + changelog sign-off (the release-cut law).
3. **Rosé shipped** (owner order 2026-12-31, while the CI wait ran):
   the full token set in `themes.ts`, `available: true`, the ThemeId
   union + `isThemeId('rose')`, the selector card now tappable; the
   light/dark + serif palette is pinned in `__tests__/themes.test.ts`.
