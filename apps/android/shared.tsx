/**
 * apps/android/shared.tsx — the shared design system + native-module casts
 * + app-wide hooks for every screen (owner order 2026-11-29: the hub-shell
 * makeover — App.tsx split into screen files; this file is the common
 * vocabulary: Panel/Row/Badge/ConfirmSheet/PrimaryButton/GhostButton/
 * ToolRow/ScreenTitle/TabButton/BillingChip, the Audit/Apps/VpnFirewall/
 * RootzInstaller/Scan module casts, useHealth/useStorage/useRootzInstaller/
 * useFirewallLane, and the small pure helpers).
 *
 * Styled with NativeWind — THE CYBERPUNK 2077 CONSOLE MAKE-OVER (owner
 * order 2026-12-30: the NEW web theme in the mobile app; the OLD themes
 * retired). Every component surface is the web's dark neon console
 * (global.css console block) in BOTH OS themes — panels carry the
 * yellow→cyan→green top hairline, HUD corner brackets, cyan hairlines,
 * the angular yellow CTA and the Orbitron display face; the page
 * background + page-level text follow the OS light/dark setting through
 * the --page-* tokens. The className side resolves through the CSS custom
 * properties in global.css; the JS side (icon strokes, tone colors) rides
 * useM3() below — hex sets live in apps/android/cyber-theme.ts (the web
 * console ladder verbatim).
 *
 * @format
 */

import React, { useEffect, useState } from 'react';
import { I18nManager, Modal, NativeModules, PermissionsAndroid, Platform, Pressable, Share, StyleSheet, Text, TouchableOpacity, Vibration, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import type { M3Colors } from 'rootmyandroid-shared';
import { cyberColors, consoleInk } from './cyber-theme';
import LottieView from 'lottie-react-native';
import { NavIcon, type NavIconName } from './icons';
// The app's string lookup (localization scaffold, owner order 2026-12-21):
// every user-facing literal in this file resolves through the typed
// dictionary — future locale files are typed `typeof en` (tsc parity).
import { backMarkFor, chevronFor, t } from './i18n';
import { openInAppBrowser } from './in-app-browser';
// FLAVOR CONVERGENCE (owner ruling 2026-12-20 late — AGENTS.md payments
// section): both builds are feature-identical; this module no longer
// gates anything by flavor (telemetry keeps only the analytics label).
import {
  effectiveBlocked,
  isBlockedOnScope,
  parseRootzdFirewallList,
  parseTrackersJson,
  parseTrackerScanResult,
  parseVpnStateJson,
  billingChipState,
  parseVpnStatsJson,
  shareSheetMessage,
  type AppDetail,
  type AppEntry,
  type FirewallBlocked,
  type FirewallScope,
  type TrackerDb,
  type TrackerScan,
  type VpnState,
  type VpnStats,
} from './apps';

/** Bottom-nav destinations (owner order 2026-11-29: the fixed 4-tab hub
 * shell; AMENDED 2026-12-20 — the Account TAB is REMOVED, 3 tabs: Scan ·
 * Device · Files; the account surface is the header profile modal, opened
 * by the GURU chip and the profile icon. New features land as Device-hub
 * tiles, never as new tabs. AMENDED 2026-12-28 — the owner explicitly
 * ordered the 4th Concierge tab (the web right-side panel's chat
 * client); a fresh owner order supersedes the never-new-tabs line).
 * AMENDED 2026-12-31 (owner order): 5 tabs — Scan · Device · Apps ·
 * Explore (renamed from Files) · Concierge; the app-level tools moved to
 * the APPS tab (screens/AppsHubScreen.tsx), the device details + toolkit
 * stay on the DEVICE tab (screens/DeviceHubScreen.tsx).
 * AMENDED 2027-01-01 (owner order): DEVICE → DEVICES (the synced-device
 * picker), EXPLORE → DISCOVER (the infinite feed + browser modal), Root &
 * ROM moved to DISCOVER, Privacy Lockdown + File Manager moved to APPS,
 * AI Harness renamed AI & Automation at the top of APPS. */
export type Tab = 'scan' | 'device' | 'apps' | 'explore' | 'concierge';

/** Hub sub-screens: the Device/Apps hubs open any of these full screens;
 * each carries its own back row (to the active tab's hub). */
export type DeviceScreen =
  | 'hub'
  | 'apps'
  | 'firewall'
  | 'cleanup'
  | 'corpses'
  | 'components'
  | 'privacy'
  | 'files'
  | 'trackers'
  | 'clients'
  | 'rootdevice'
  | 'harness'
  | 'terminal'
  | 'guardian'
  | 'guardian_apps'
  | 'guardian_consent'
  | 'guardian_media'
  | 'guardian_setup'
  | 'masterkey';

/**
 * The active console role values — the JS side of the token system (icon
 * strokes, tone colors, placeholder colors; every className resolves
 * through the CSS custom properties in global.css instead). The console
 * ladder is FIXED in both OS themes (the web rule); the hex set lives in
 * apps/android/cyber-theme.ts (the web console block verbatim).
 */
export function useM3(): M3Colors {
  return cyberColors;
}

/** Screen title with its subtle companion animation. The JSON import's
 * inferred object type matches Lottie's AnimationObject shape; the cast
 * keeps tsc happy without pulling the lib's internal types. */
export function ScreenTitle({ title, animation }: { title: string; animation: object }) {
  // Cyberpunk display face (Orbitron, the web --font-display face) + the
  // cyan glitch shadow (the web .why-title / .cyber-title language; RN
  // carries one shadow — the cyan arm).
  return (
    <View className="mb-1.5 flex-row items-center gap-2">
      <Text
        className="font-display text-headlineSmall uppercase text-pInk"
        style={{ textShadowColor: 'rgba(0, 240, 255, 0.45)', textShadowOffset: { width: 1.5, height: 0 }, textShadowRadius: 0 }}
      >
        {title}
      </Text>
      <LottieView source={animation as never} autoPlay loop speed={0.6} style={{ width: 20, height: 20 }} />
    </View>
  );
}



/**
 * The plan display catalog (owner ruling 2026-11-05 + the r.41 catalog swap
 * 2026-12-19, amended 2026-12-21: Guardian Angel LITE $5.00/30d, Guardian
 * Angel PRO $30.00/365d, Rootz LITE $2.00/30d (added 2026-12-25,
 * owner YES on the flagged gap), Rootz PRO $15.00/365d; LITE = monthly, PRO =
 * yearly — money format is explicit decimals, tier names ALL CAPS). Display only —
 * purchases happen on the web at rootmyandroid.com/account (r.14/r.15:
 * the app never ships billing or tappable payment links). Guardian Angel
 * features are cumulative — PRO includes everything in LITE; Rootz PRO is
 * a separate lane (no switching).
 * ROOTZ FIRST (owner order 2026-12-25, verbatim: "THE PRIMARY FOCUS MUST
 * ALWAYS BE ROOTZ! 90% OF USERS ARE TARGETING THIS APPLICATION" — the
 * Rootz plan leads every list where the two products co-appear).
 *
 * A FUNCTION since the localization scaffold (2026-12-21): the strings
 * build from the ACTIVE dictionary at CALL time (render), never at
 * module-eval time (the locale wires at App boot, after imports).
 */
export type PlanEntry = { id: string; label: string; price: string; period: string; features: string[] };

export function planCatalog(): PlanEntry[] {
  return [
    {
      id: 'rootz-lite',
      label: t('plan_rootz_lite_label'),
      price: t('plan_rootz_lite_price'),
      period: t('plan_rootz_lite_period'),
      features: [
        t('plan_rootz_lite_f1'),
        t('plan_rootz_lite_f2'),
        t('plan_rootz_lite_f3'),
        t('plan_rootz_lite_f4'),
        t('plan_rootz_lite_f5'),
        t('plan_rootz_lite_f6'),
        t('plan_rootz_lite_f7'),
      ],
    },
    {
      id: 'rootz-pro',
      label: t('plan_rootz_pro_label'),
      price: t('plan_rootz_pro_price'),
      period: t('plan_rootz_pro_period'),
      features: [
        t('plan_rootz_pro_f1'),
        t('plan_rootz_pro_f2'),
        t('plan_rootz_pro_f3'),
        t('plan_rootz_pro_f4'),
        t('plan_rootz_pro_f5'),
        t('plan_rootz_pro_f6'),
        t('plan_rootz_pro_f7'),
      ],
    },
    {
      id: 'guardian-lite',
      label: t('plan_guardian_lite_label'),
      price: t('plan_guardian_lite_price'),
      period: t('plan_guardian_lite_period'),
      features: [
        t('plan_guardian_lite_f1'),
        t('plan_guardian_lite_f2'),
        t('plan_guardian_lite_f3'),
        t('plan_guardian_lite_f4'),
      ],
    },
    {
      id: 'guardian-pro',
      label: t('plan_guardian_pro_label'),
      price: t('plan_guardian_pro_price'),
      period: t('plan_guardian_pro_period'),
      features: [
        t('plan_guardian_pro_f1'),
        t('plan_guardian_pro_f2'),
        t('plan_guardian_pro_f3'),
        t('plan_guardian_pro_f4'),
        t('plan_guardian_pro_f5'),
        t('plan_guardian_pro_f6'),
        t('plan_guardian_pro_f7'),
      ],
    },
  ];
}

/** The Guru⚡ chip (owner rulings 2026-11-13: 6 decimals, last 4
 * superscript AND RAISED — nested Text sits on the shared baseline
 * (bottom-aligned), so the pair renders as a row View with items-start:
 * both tops flush = the small digits ride at the top of the number. */
export function BillingChip({
  balance,
  hasAccount,
  onPress,
}: {
  balance: string | null;
  hasAccount: boolean;
  onPress: () => void;
}) {
  // balance is the REAL formatted 6-decimal GURU string from the API
  // (fetch in App.tsx), or null while there is no account / before the
  // first fetch resolves. Owner order 2026-12-27: the dead dash is GONE —
  // no account → the dictionary's setup label (tap opens the account
  // modal); fetch in flight or failed → the honest ellipsis (the
  // AppState-foreground refetch heals it); loaded → the 6-decimal split
  // (never a fake number — the old mock was removed 2026-12-15; every
  // build renders this since the flavor convergence).
  const st = billingChipState(balance, hasAccount);
  const main =
    st.kind === 'balance' ? st.main : st.kind === 'setup' ? t('chip_guru_setup') : '…';
  const sup = st.kind === 'balance' ? st.sup : '';
  return (
    // Compact, content-sized tonal chip — NO flex-1: a growing chip makes
    // the shrink-wrapped header container claim the whole bar and pushes
    // the QR/profile icon buttons off the right edge (owner report
    // 2026-12-01, pre-existing; measured: profile button clipped at the
    // screen edge). Spacing comes from the container's gap-2 + mx-1.
    <TouchableOpacity className="mx-1 h-8 flex-row items-center justify-center rounded-m3xs border border-cyberCyan bg-consoleInset px-2" onPress={onPress}>
      <Text className="mr-2 font-mono text-[10px] font-bold tracking-[1px] text-cyberYellow">GURU ⚡</Text>
      <View className="flex-row items-start">
        <Text className="text-[13px] font-bold text-consoleInk">{main}</Text>
        <Text className="mt-[1px] text-[8px] font-bold text-consoleInk">{sup}</Text>
      </View>
    </TouchableOpacity>
  );
}

/** The bottom-sheet explainer (owner orders 2026-12-27: NO DOCUMENTATION
 *  EMBEDDED IN ANY UI — long explainer text lives in a bottom sheet behind
 *  a compact info affordance, never as a paragraph squeezed into a screen).
 *  M3 modal bottom sheet, same chrome as ConfirmSheet. `title` names the
 *  topic (usually the panel's own title), `body` carries the full explainer
 *  text (the existing dictionary key — the text moves, the key stays). */
export function HelpSheet({
  title,
  body,
  onClose,
}: {
  title: string;
  body: string;
  onClose: () => void;
}) {
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/60">
        <TouchableOpacity className="flex-1" onPress={onClose} accessibilityLabel={t('confirm_a11y_dismiss')} />
        <SafeAreaView className="rounded-t-m3xl border-t border-cyberCyan bg-surfaceContainerLow px-5 pb-6 pt-4" edges={['bottom']}>
          <View className="mx-auto mb-4 h-1 w-8 rounded-full bg-consoleLine" />
          <Text className="font-display text-titleLarge uppercase text-consoleInk">{title}</Text>
          <Text className="mt-3 text-bodyMedium text-consoleBody">{body}</Text>
          <TouchableOpacity
            className="mt-5 items-center rounded-m3xs border border-cyberCyan bg-consoleInset py-2.5"
            onPress={onClose}
            accessibilityLabel={t('confirm_a11y_cancel')}
          >
            <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">{t('confirm_cancel')}</Text>
          </TouchableOpacity>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

/** The compact info affordance that opens a HelpSheet — M3: a small
 *  outlined chip-row with an info glyph, NOT a paragraph. Owns its own
 *  sheet state so screens stay one-liners. */
export function InfoRow({ title, body }: { title: string; body: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <TouchableOpacity
        className="mt-2 mb-4 flex-row items-center gap-2 self-start rounded-m3xs border border-cyberCyan bg-consoleInset px-3 py-1.5"
        onPress={() => setOpen(true)}
        accessibilityLabel={t('a11y_learn_more', { label: title })}
      >
        <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">{t('learn_more')}</Text>
      </TouchableOpacity>
      {open ? <HelpSheet title={title} body={body} onClose={() => setOpen(false)} /> : null}
    </>
  );
}

// Bottom-nav icons (owner request 2026-11-13: the text-only tabs were too
// flat and hard to tap — vector SVG icons give each tab height and a
// bigger touch target; owner follow-up: SVG icons, NOT emoji, all in the
// shared theme colors).
export function TabButton({ label, icon, active, onPress, onLongPress, featured }: { label: string; icon: NavIconName; active: boolean; onPress: () => void; onLongPress?: () => void; featured?: boolean }) {
  const m3 = useM3();
  // The featured tab (owner order 2026-12-31: "make CONCIERGE LARGER, SO IT
  // BECOMES THE FEATURED BUTTON OF THE NAV UI" + "it should ALSO BE
  // VERTICAL HIGHER UP THAN THE OTHER BUTTONS" + "remove all text from the
  // NAVBAR"; AMENDED 2027-01-01: "the navbar is stretched tall, because of
  // the CENTER (Concierge) button — reduce the height of the navbar (back
  // to normal) while letting the center button 'float' over" + "the CENTER
  // should be solid color"): a bigger pill (84x44 vs 48x32), a bigger icon
  // (36 vs 26), a permanent cyan ring — the shape/ring are frozen at mount
  // (the same rule as the pill). The dock is ICON-ONLY (the owner removed
  // every label); accessibilityLabel carries the tab name for screen
  // readers. The featured cell is ABSOLUTELY positioned in the dock
  // wrapper (App.tsx) so it never stretches the bar: the dock keeps the
  // normal 44dp tab height and the button floats above the bar's top
  // edge (the wrapper's paddingTop band keeps the protruding part
  // touchable).
  const wrapStyle = featured ? tabStyles.featuredWrap : tabStyles.pillWrap;
  const pillStyle = featured ? tabStyles.featuredPill : tabStyles.pill;
  // Owner order 2027-01-01: "the NAV ICONS ARE TOO SMALL ... reduce the
  // pill size (horizontally) and increase the icon size" — the regular
  // icon 22 -> 26, the featured 32 -> 36; the pill width 64 -> 48.
  // Owner follow-up 2027-01-01: "i would like the icon to be bigger and
  // push DOWNWARD" — the featured icon 36 -> 44 (fills the 44dp pill) and
  // the featuredCell top 0 -> 10 (the button sits 10dp lower, ~6dp above
  // the bar's top edge instead of 16).
  const iconSize = featured ? 44 : 26;
  // Owner order 2026-12-27 (the nav highlight makeover): the SQUARE press
  // ripple is DEAD — TouchableOpacity's default Android ripple is a
  // square-cornered rectangle over the whole cell. Pressable WITHOUT
  // android_ripple carries no native highlight; the press feedback is
  // the ROUNDED ghost pill itself (the pressed preview of the
  // active-indicator — M3-legal, shaped correctly by construction).
  return (
    <Pressable
      className={featured ? 'items-center justify-center' : 'flex-1 items-center py-1.5'}
      style={featured ? tabStyles.featuredCell : undefined}
      onPress={() => {
        // Owner order 2027-01-01: "the phone should give a light vibration
        // when the Concierge button is pressed (we may activate the others
        // later)" — the featured (Concierge) tab only, 10 ms.
        if (featured) {
          try {
            Vibration.vibrate(10);
          } catch {}
        }
        onPress();
      }}
      onLongPress={
        onLongPress
          ? () => {
              if (featured) {
                try {
                  Vibration.vibrate(10);
                } catch {}
              }
              onLongPress();
            }
          : undefined
      }
      accessibilityLabel={label}
    >
      {({ pressed }) => (
        <>
          {/* M3 navigation-bar item: the active icon sits inside the
              64x32dp active-indicator pill (primaryContainer, fully
              rounded); inactive icons render bare; PRESSED (inactive
              tab) shows the ghost pill at 40%. Label rides below.
              Owner order 2026-12-27 (the square-on-click bug): the
              pill's shape and color are HARD NATIVE NUMBERS in
              tabStyles — the NativeWind className string CHANGES with
              the active/pressed state, and on this stack the
              re-resolution silently drops borderRadius, rendering the
              box SQUARE the moment a tab becomes active by click.
              No class chain touches the shape anymore. */}
          {/* THE MOUNT-FROZEN PILL (the square-on-tab-change bug, final
              fix 2026-12-27): the shape AND the background are set ONCE
              at mount and NEVER mutated — a backgroundColor mutation on
              the re-render pass is what dropped the borderRadius (the
              pill rendered rounded at first paint and SQUARE the moment
              a different tab activated, measured 400/400 corner fill
              with native StyleSheet numbers). The active/pressed state
              now toggles OPACITY only — a plain style toggle that
              never touches the background drawable, so the shape can
              never be recomputed wrong. active = 1, pressed-inactive =
              the 0.4 ghost, else 0 (the codebase's own opacity-dim
              pattern). */}
          {/* The icon lives OUTSIDE the pill layer (the 2026-12-27
              icon-vanish bug: the icons rode INSIDE the opacity-0
              container of inactive tabs and disappeared with it). The
              wrapper is a fixed 64x32 box; the pill = an ABSOLUTE
              background layer (frozen bg + radius at mount, only
              opacity ever toggles); the icon = a normal child that
              centers OVER it and is ALWAYS visible. */}
          <View style={wrapStyle}>
            {featured ? <View style={tabStyles.featuredRing} /> : null}
            <View
              style={[
                pillStyle,
                { backgroundColor: '#fcee0a' },
                featured
                  ? { opacity: pressed ? 0.85 : 1 }
                  : { opacity: active ? 1 : pressed ? 0.4 : 0 },
              ]}
            />
            <NavIcon
              name={icon}
              color={featured || active ? '#05070a' : m3.onSurfaceVariant}
              size={iconSize}
            />
          </View>
        </>
      )}
    </Pressable>
  );
}

/** M3 elevation level 1 for the elevated-card Panel (StyleSheet, not an
 * inline literal — the react-native/no-inline-styles rule). */
const styles = StyleSheet.create({
  card: { elevation: 1 },
});

/** The navigation-bar active-indicator pill — SHAPE AND SIZE AS HARD
 * NATIVE NUMBERS (never className): 64x32dp, borderRadius 16 = a true
 * stadium. The backgroundColor rides the m3 hexes at render time (see
 * TabButton). This kills the square-on-click bug for good. */
const tabStyles = StyleSheet.create({
  pillWrap: { width: 48, height: 32, alignItems: 'center', justifyContent: 'center' },
  pill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 16 },
  // The featured tab (CONCIERGE, owner order 2026-12-31): bigger pill +
  // a permanent cyan ring — both frozen at mount, only opacity toggles.
  featuredWrap: { width: 84, height: 44, alignItems: 'center', justifyContent: 'center' },
  featuredPill: { position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, borderRadius: 22 },
  featuredRing: {
    position: 'absolute',
    top: -3,
    left: -3,
    right: -3,
    bottom: -3,
    borderRadius: 25,
    borderWidth: 1.5,
    borderColor: '#00f0ff',
  },
  // Owner order 2027-01-01 ("the navbar is stretched tall, because of
  // the CENTER (Concierge) button — reduce the height of the navbar (back
  // to normal) while letting the center button 'float' over" + "the
  // CENTER should be solid color"): the featured Pressable is ABSOLUTELY
  // positioned in the dock wrapper (a sibling of the bar, elevation 8 so
  // it draws over the bar's elevation 6) — the bar keeps the normal 44dp
  // tab height (no extra padding, no lift margin) and the 84x44 pill
  // floats above the bar's top edge (the wrapper's paddingTop 16 band is
  // the touchable overflow; the owner follow-up 2027-01-01 "push
  // DOWNWARD" moved it from top 0 to top 10 — the pill now sits ~6dp
  // above the bar's top edge). alignSelf center = the column wrapper
  // centers it horizontally; the wrapper keeps the flex 1.8 spacer slot
  // so the ring never crowds the other tabs (owner order "ADD MORE
  // HORIZONTAL PADDING AROUND CONCIERGE SO THAT THE HIGHLIGHTS DONT
  // OVERLAP FROM THE OTHER BUTTONS").
  featuredCell: {
    position: 'absolute',
    top: 10,
    alignSelf: 'center',
    width: 84,
    height: 44,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 8,
  },
});

export function Panel({ title, children }: { title?: string; children: React.ReactNode }) {
  // CYBERPUNK 2077 console card (the web .panel): dark console surface,
  // 1px console line border, the yellow→cyan→green top hairline (three
  // native segments — the RN approximation of the web gradient), HUD
  // corner brackets (yellow TL, cyan BR), sharp corners. The console
  // tokens are fixed in BOTH OS themes (the web rule).
  return (
    <View className="relative mb-4 border border-consoleLine bg-surfaceContainerLow p-4" style={styles.card}>
      <View className="absolute left-0 right-0 top-0 h-[2px] flex-row">
        <View className="flex-1 bg-cyberYellow" />
        <View className="flex-1 bg-cyberCyan" />
        <View className="flex-1 bg-primary" />
      </View>
      <View className="absolute left-0 top-0 h-5 w-5 border-l-2 border-t-2 border-cyberYellow" pointerEvents="none" />
      <View className="absolute bottom-0 right-0 h-5 w-5 border-b-2 border-r-2 border-cyberCyan" pointerEvents="none" />
      {title ? <Text className="mb-2.5 font-display text-titleSmall uppercase tracking-[0.8px] text-consoleInk">{title}</Text> : null}
      {children}
    </View>
  );
}

export function Row({ label, value, tone, wide }: { label: string; value: string; tone?: 'good' | 'warn'; wide?: boolean }) {
  const m3 = useM3();
  const valueColor = tone === 'good' ? m3.primary : tone === 'warn' ? m3.warn : consoleInk.ink;
  // wide: full-width stacked label + value — for long values (fingerprints)
  // that would wrap into a squeezed flex-row sliver.
  if (wide) {
    return (
      <View className="py-1.5">
        <Text className="text-bodyMedium text-consoleBody">{label}</Text>
        <Text className="mt-0.5 text-bodyMedium font-medium" style={{ color: valueColor }} selectable>
          {value.replace(/([:/])/g, '$1\u200b')}
        </Text>
      </View>
    );
  }
  return (
    <View className="flex-row justify-between py-1.5">
      <Text className="text-bodyMedium text-consoleBody">{label}</Text>
      <Text className="text-bodyMedium font-medium" style={{ color: valueColor }}>{value}</Text>
    </View>
  );
}

/**
 * Bottom-sheet confirmation (owner request 2026-11-29: Root My Android's
 * own confirmation dialogs are bottom sheets, never system alert popups —
 * the OS dialogs remain reserved for the OS's own actions, like Uninstall).
 * Backdrop tap and the back gesture both cancel. `destructive` colors the
 * confirm button red; otherwise the accent green carries it.
 */
/** First-crash telemetry consent sheet (owner rulings 2026-12-15,
 * posture A: consent-first at the time of 1st crash, default OFF on
 * every flavor and store). Owner ruling on the rendering: BOTH boxes
 * render UNCHECKED — the user actively ticks (a pre-checked box would
 * be default-on-with-ask and contradict the F-Droid exemption's
 * "disabled by default"). The two lines bind INDEPENDENTLY; Enable
 * applies whatever is ticked (possibly neither); Not now / backdrop
 * tap changes nothing. The Privacy policy link is required by the
 * same exemption ("informed consent"). House M3 bottom-sheet pattern
 * — same Modal/slide/dim discipline as ConfirmSheet, never Alert.alert. */
export function TelemetryConsentSheet({
  onApply,
  onCancel,
}: {
  onApply: (crash: boolean, usage: boolean) => void;
  onCancel: () => void;
}) {
  const m3 = useM3();
  const [crash, setCrash] = useState(false);
  const [usage, setUsage] = useState(false);
  // Owner ruling 2026-12-17: Enable with NOTHING ticked must not be a
  // silent no-op — the user pressed a button that says "Enable", so we
  // tell them to make a selection (nothing is ever enabled without a
  // tick; this is clarity, not a behavior change).
  const [need, setNeed] = useState(false);
  const tick = (v: boolean) => (
    <View
      className="h-6 w-6 items-center justify-center rounded-m3xs border-[1.5px]"
      style={{ borderColor: v ? m3.primary : m3.outline, backgroundColor: v ? m3.primaryContainer : 'transparent' }}
    >
      {v ? <Text className="text-[13px] font-bold" style={{ color: m3.onPrimaryContainer }}>✓</Text> : null}
    </View>
  );
  const line = (label: string, v: boolean, set: (b: boolean) => void) => (
    <TouchableOpacity
      className="flex-row items-center gap-3 py-3"
      onPress={() => {
        set(!v);
        if (!v) setNeed(false);
      }}
      accessibilityLabel={label}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: v }}
    >
      {tick(v)}
      <Text className="flex-1 text-bodyMedium text-consoleInk">{label}</Text>
    </TouchableOpacity>
  );
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onCancel}>
      <View className="flex-1 justify-end bg-black/60">
        <TouchableOpacity className="flex-1" onPress={onCancel} accessibilityLabel={t('consent_a11y_dismiss')} />
        <SafeAreaView className="rounded-t-m3xl border-t border-cyberCyan bg-surfaceContainerLow px-5 pb-6 pt-4" edges={['bottom']}>
          <View className="mx-auto mb-4 h-1 w-8 rounded-full bg-consoleLine" />
          <Text className="font-display text-titleLarge uppercase text-consoleInk">{t('consent_title')}</Text>
          <Text className="mt-2 text-bodyMedium text-consoleBody">{t('consent_body')}</Text>
          {line(t('consent_crash'), crash, setCrash)}
          {line(t('consent_usage'), usage, setUsage)}
          <TouchableOpacity
            className="mt-3 self-start"
            onPress={() => {
              openInAppBrowser('https://rootmyandroid.com/privacy');
            }}
            accessibilityLabel={t('consent_a11y_privacy')}
          >
            <Text className="text-labelLarge font-medium text-cyberCyan">{t('consent_privacy')}</Text>
          </TouchableOpacity>
          {need ? (
            <Text className="mt-3 text-labelMedium" style={{ color: m3.error }}>
              {t('consent_need')}
            </Text>
          ) : null}
          <View className="mt-4 flex-row gap-3">
            <TouchableOpacity
              className="flex-1 items-center rounded-m3xs border border-cyberCyan bg-consoleInset py-2.5"
              onPress={onCancel}
              accessibilityLabel={t('consent_a11y_not_now')}
            >
              <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">{t('consent_not_now')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="flex-1 items-center rounded-m3xs border border-cyberYellow bg-cyberYellow py-2.5"
              onPress={() => {
                if (!crash && !usage) {
                  setNeed(true);
                  return;
                }
                onApply(crash, usage);
              }}
              accessibilityLabel={t('consent_a11y_enable')}
            >
              <Text className="font-displayBold text-labelLarge uppercase" style={{ color: consoleInk.page }}>{t('consent_enable')}</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

/** ShareSheet (owner order 2026-12-17): the "Are you enjoying Root
 * My Android?" one-shot bottom sheet — anti-annoyance rules from the
 * F-Droid Tracking-tag corpus forensics: shown ONCE EVER (shouldAskForShare
 * gate in telemetry.ts), only after a completed scan, never in the same
 * session as the crash-consent sheet, and ANY dismissal (No thanks /
 * backdrop tap) is final. It collects NOTHING — the Share button opens
 * the Android system chooser (the user picks the destination). Message
 * (owner order 2026-12-20, superseding the 12-17 bare-URL wording): the
 * single URL is the sharer's /r/<code> referral deep link when a code
 * exists (App.tsx feeds it off the account-state fetch), else the
 * flavor-neutral site root — the X-mention stays in both shapes. House
 * M3 bottom-sheet pattern, same Modal/slide/dim discipline, never
 * Alert.alert. */
export function ShareSheet({
  referralCode,
  onShare,
  onDone,
}: {
  referralCode?: string | null;
  onShare: () => void;
  onDone: () => void;
}) {
  const shareNow = () => {
    // Consent-gated beacon event FIRST (App.tsx), then the system
    // chooser — the OS sheet, user's pick of destination. The message
    // is built by the pure shareSheetMessage (apps.ts, jest-pinned):
    // copy + the referral /r/<code> URL when a code exists, else the
    // bare site URL + the @RootMyAndroid_ mention either way.
    onShare();
    try {
      void Share.share({
        title: t('share_sheet_title'),
        message: shareSheetMessage(referralCode),
      }).finally(onDone);
    } catch {
      onDone();
    }
  };
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onDone}>
      <View className="flex-1 justify-end bg-black/60">
        <TouchableOpacity className="flex-1" onPress={onDone} accessibilityLabel={t('share_a11y_dismiss')} />
        <SafeAreaView className="rounded-t-m3xl border-t border-cyberCyan bg-surfaceContainerLow px-5 pb-6 pt-4" edges={['bottom']}>
          <View className="mx-auto mb-4 h-1 w-8 rounded-full bg-consoleLine" />
          <Text className="font-display text-titleLarge uppercase text-consoleInk">{t('share_title')}</Text>
          <Text className="mt-2 text-bodyMedium text-consoleBody">{t('share_body')}</Text>
          <View className="mt-4 flex-row gap-3">
            <TouchableOpacity
              className="flex-1 items-center rounded-m3xs border border-cyberCyan bg-consoleInset py-2.5"
              onPress={onDone}
              accessibilityLabel={t('share_a11y_no_thanks')}
            >
              <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">{t('share_no_thanks')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="flex-1 items-center rounded-m3xs border border-cyberYellow bg-cyberYellow py-2.5"
              onPress={shareNow}
              accessibilityLabel={t('share_a11y_share')}
            >
              <Text className="font-displayBold text-labelLarge uppercase" style={{ color: consoleInk.page }}>{t('share_share')}</Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

export function ConfirmSheet({
  title,
  message,
  confirmLabel,
  destructive,
  busy,
  onCancel,
  onConfirm,
}: {
  title: string;
  message: string;
  confirmLabel: string;
  destructive?: boolean;
  /** Mid-action state (owner ruling 2026-11-29): the confirm button
   * dims to 50% and the caller shows its Working… label. */
  busy?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const m3 = useM3();
  const tone = destructive ? m3.error : m3.primary;
  const toneOn = destructive ? m3.onError : m3.onPrimary;
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onCancel}>
      <View className="flex-1 justify-end bg-black/60">
        <TouchableOpacity className="flex-1" onPress={onCancel} accessibilityLabel={t('confirm_a11y_dismiss')} />
        {/* M3 modal bottom sheet: surfaceContainerLow container, 28dp
            (extraLarge) top corners, 32x4dp drag handle. */}
        <SafeAreaView className="rounded-t-m3xl border-t border-cyberCyan bg-surfaceContainerLow px-5 pb-6 pt-4" edges={['bottom']}>
          <View className="mx-auto mb-4 h-1 w-8 rounded-full bg-consoleLine" />
          <Text className="font-display text-titleLarge uppercase text-consoleInk">{title}</Text>
          <Text className="mt-2 text-bodyMedium text-consoleBody">{message}</Text>
          <View className="mt-4 flex-row gap-3">
            {/* Cyberpunk button pair on the house layout: HUD-chip Cancel +
                the angular yellow CTA confirm (error red when destructive). */}
            <TouchableOpacity
              className="flex-1 items-center rounded-m3xs border border-cyberCyan bg-consoleInset py-2.5"
              onPress={onCancel}
              accessibilityLabel={t('confirm_a11y_cancel')}
            >
              <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">{t('confirm_cancel')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="flex-1 items-center rounded-m3xs border py-2.5"
              style={[
                destructive
                  ? { backgroundColor: tone, borderColor: tone }
                  : { backgroundColor: '#fcee0a', borderColor: '#fcee0a' },
                busy ? { opacity: 0.5 } : null,
              ]}
              onPress={() => {
                if (!busy) onConfirm();
              }}
              accessibilityLabel={confirmLabel}
            >
              <Text
                className="font-displayBold text-labelLarge uppercase"
                style={{ color: destructive ? toneOn : consoleInk.page }}
              >
                {confirmLabel}
              </Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

/**
 * Filled action button. F-Droid gate 10 (mezinster's recurring finding, twice
 * on the reference app): a control that renders tappable but does nothing is a review
 * finding. A button without a handler renders inert (muted, bordered,
 * non-pressable) and carries a note saying why.
 */
export function PrimaryButton({ label, onPress, note }: { label: string; onPress?: () => void; note?: string }) {
  const inert = typeof onPress !== 'function';
  return (
    <View>
      {/* The angular yellow 2077 CTA (web .btn-primary): yellow fill, dark
          page ink, Orbitron bold uppercase, sharp corners. Inert renders
          the disabled look (console-highest container, outline label). */}
      <TouchableOpacity
        className={`mt-1 items-center rounded-m3xs border py-3 ${inert ? 'border-outlineVariant bg-surfaceContainerHighest' : 'border-cyberYellow bg-cyberYellow'}`}
        onPress={onPress}
        disabled={inert}
        accessibilityState={{ disabled: inert }}
      >
        <Text className={`font-displayBold text-labelLarge uppercase tracking-[0.5px] ${inert ? 'text-outline' : 'text-consolePage'}`}>{label}</Text>
      </TouchableOpacity>
      {note ? <Text className="mt-2 text-bodySmall text-consoleDim">{note}</Text> : null}
    </View>
  );
}

/** Outlined secondary action — same inert rule as PrimaryButton. */
export function GhostButton({ label, onPress, note }: { label: string; onPress?: () => void; note?: string }) {
  const inert = typeof onPress !== 'function';
  return (
    <View>
      {/* The HUD-chip secondary (web .btn): dark console inset, cyan
          hairline border, mono uppercase cyan label. Inert renders the
          disabled look. */}
      <TouchableOpacity
        className={`mt-3 items-center rounded-m3xs border py-2.5 ${inert ? 'border-outlineVariant bg-surfaceContainerHighest' : 'border-cyberCyan bg-consoleInset'}`}
        onPress={onPress}
        disabled={inert}
        accessibilityState={{ disabled: inert }}
      >
        <Text className={`font-mono text-labelLarge font-bold uppercase ${inert ? 'text-outline' : 'text-cyberCyan'}`}>{label}</Text>
      </TouchableOpacity>
      {note ? <Text className="mt-2 text-bodySmall text-consoleDim">{note}</Text> : null}
    </View>
  );
}

export function Badge({ label, pro }: { label: string; pro?: boolean }) {
  // Cyberpunk HUD tag: `pro` = the yellow mono tag (web .dl-badge); default
  // = the cyan hairline tag. Sharp corners, mono uppercase.
  return (
    <Text
      className={`overflow-hidden rounded-m3xs px-2 py-0.5 font-mono text-labelSmall font-bold uppercase ${
        pro ? 'bg-cyberYellow text-consolePage' : 'border border-cyberCyan bg-consoleInset text-cyberCyan'
      }`}
    >
      {label}
    </Text>
  );
}

/**
 * Tool list row. F-Droid gate 10: a row without a handler renders disabled,
 * loses its "›" chevron (which promises navigation) and carries a note.
 */
export function ToolRow({ name, desc, pro, onPress, note }: { name: string; desc: string; pro?: boolean; onPress?: () => void; note?: string }) {
  const enabled = typeof onPress === 'function';
  return (
    <TouchableOpacity
      className="flex-row items-center py-2.5"
      onPress={onPress}
      disabled={!enabled}
      accessibilityState={{ disabled: !enabled }}
    >
      <View className="flex-1">
        <View className="flex-row items-center gap-2">
          <Text className={`text-bodyLarge font-medium ${enabled ? 'text-consoleInk' : 'text-outline'}`}>{name}</Text>
          {pro ? <Badge label={t('badge_pro')} pro /> : null}
        </View>
        <Text className="mt-0.5 text-bodySmall text-consoleDim">{desc}</Text>
        {note ? <Text className="mt-0.5 text-labelSmall text-consoleFaint">{note}</Text> : null}
      </View>
      {enabled ? <Text className="text-[22px] text-cyberCyan" style={{ marginStart: 12 }}>{chevronFor(I18nManager.isRTL)}</Text> : null}
    </TouchableOpacity>
  );
}

/** Back row for Device sub-screens: returns to the hub grid. */
export function BackRow({ label, onBack }: { label: string; onBack: () => void }) {
  return (
    <TouchableOpacity
      className="mb-1.5 flex-row items-center gap-1 self-start rounded-m3xs border border-cyberCyan bg-consoleInset px-2.5 py-1"
      onPress={onBack}
      accessibilityLabel={t('back_a11y', { label })}
    >
      <Text className="text-labelLarge font-medium text-cyberCyan">{backMarkFor(I18nManager.isRTL)}</Text>
      <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">{label}</Text>
    </TouchableOpacity>
  );
}

type AuditPackageEntry = {
  package: string;
  label: string;
  allow_backup: boolean;
  system_app: boolean;
  target_sdk: number;
};

export type AuditSnapshot = {
  os: string;
  build_fingerprint: string;
  counts: {
    installed_total: number;
    user_apps: number;
    participating: number;
    excluded: number;
  };
  packages: AuditPackageEntry[];
};

export type AuditSummary = {
  participating: number;
  excluded: number;
  userApps: number;
  excludedLabels: string[];
};

export type HealthInfo = { level_percent: number; temperature_c: number; voltage_mv: number; health: string };

export type StorageInfo = { total_bytes: number; free_bytes: number; used_bytes: number };

// Native module (android/app/.../AuditModule.kt): PackageManager backup
// participation scan + persisted audit device id. Undefined under jest.
export const AuditModule = NativeModules.AuditModule as {
  collectBackupAudit(): Promise<AuditSnapshot>;
  getDeviceId(): Promise<string>;
  getDeviceName(): Promise<string>;
  getStorage(): Promise<StorageInfo>;
  getHealth(): Promise<HealthInfo>;
  /** The on-device harness device snapshot (Build/MemoryInfo/Battery/
   *  thermal) — the mobile /harness status panel reads it. Optional:
   *  older builds lack it (every call is optional-chained). */
  getHarnessDevice?(): Promise<{
    name: string;
    model: string;
    android: string;
    total_ram_gib: number;
    free_ram_gib: number;
    thermal: string;
    battery_pct: number;
    threads: number;
  }>;
  encryptBackup(plaintext: string): Promise<{ data_b64: string; size_bytes: number }>;
  getPref(key: string): Promise<string | null>;
  setPref(key: string, value: string): Promise<boolean>;
  /** Battery-optimization exemption (doze degradation fix, 2027-01-01):
   *  Pushy's documented keepalive — the system exemption dialog. Optional:
   *  older builds lack them (every call is optional-chained). */
  isIgnoringBatteryOptimizations?(): Promise<boolean>;
  requestIgnoreBatteryOptimizations?(): Promise<boolean>;
};

/** Native telemetry module (TelemetryModule.kt — GlitchTip crash
 * reporting, posture A): the SDK arms ONLY through these methods; the
 * consent flag itself is persisted in the rooted_audit prefs under
 * telemetry_crash. Optional-cast: the module exists on every flavor
 * (posture A ships everywhere); the ? guards test environments. */
export const TelemetryModule = NativeModules.TelemetryModule as {
  enableCrashReporting?: () => Promise<boolean>;
  disableCrashReporting?: () => Promise<boolean>;
};

/** Preference keys (AuditModule SharedPreferences). */
export const PREF_ACCOUNT = 'account_number';
export const PREF_DEVICES = 'paired_devices';
// In-app update prefs (AuditModule store): the versionCode the user
// explicitly skipped (never re-prompted for THAT version) + the last
// automatic check (24h throttle; manual checks bypass it).
export const PREF_UPDATE_SKIPPED = 'update_skipped';
export const PREF_UPDATE_LAST = 'update_last_check';
/** The scan-report funnel's pending PayPal order (JSON — funnel.ts
 *  PendingOrder); written at checkout start, cleared once credited. */
export const PREF_PENDING_ORDER = 'pending_paypal_order';
/** The last tab the user was on (owner order 2027-01-01: "it would be
 *  better if the app saved the 'last tab' but default would be 'scan' if
 *  1st launched, or that was the last tab, otherwise launch on the last
 *  tab used"). */
export const PREF_LAST_TAB = 'last_tab';

/** The tab to open at launch from the stored pref: a known tab id, or
 *  'scan' (first launch / unknown value / scan was the last tab). */
export function launchTabFromPref(raw: string | null | undefined): Tab {
  const value = String(raw ?? '').trim();
  return value === 'device' || value === 'apps' || value === 'explore' || value === 'concierge'
    ? value
    : 'scan';
}

export type PairedDevice = { id: string; label: string; paired_at: string };

/** "1327 3076 2982 9434" for display; the raw digits are what we store. */
export function formatAccount(raw: string): string {
  return raw.replace(/\s/g, '').replace(/(\d{4})(?=\d)/g, '$1 ');
}

/** Request POST_NOTIFICATIONS (Android 13+) — the secure-sync client
 *  approval notification (RootzdNoticeReceiver, 2027-01-01) needs it.
 *  No-op on older Androids (the permission does not exist there) and on
 *  non-Android runtimes; returns whether notifications are usable. */
export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS !== 'android' || (Platform.Version as number) < 33) return true;
  try {
    const res = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
    return res === PermissionsAndroid.RESULTS.GRANTED;
  } catch {
    return false;
  }
}

/** Real battery snapshot for the Tools health row + a refresh action (the
 * row is tappable and re-reads the sticky battery broadcast). */
export function useHealth(): [HealthInfo | null, () => void] {
  const [health, setHealth] = useState<HealthInfo | null>(null);
  const read = () => {
    Promise.resolve(AuditModule?.getHealth?.())
      .then((h) => {
        if (h) setHealth(h);
      })
      .catch(() => {});
  };
  useEffect(() => {
    read();
  }, []);
  return [health, read];
}

/** Byte count → short human string (GB with one decimal, MB, then KB —
 * a 43 KB encrypted snapshot must not render as "0 MB"). */
export function fmtBytes(n: number): string {
  if (n >= 1024 ** 3) return `${(n / 1024 ** 3).toFixed(1)} GB`;
  if (n >= 1024 ** 2) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  if (n >= 1024) return `${Math.round(n / 1024)} KB`;
  return `${n} B`;
}

/** Real device storage (AuditModule.getStorage → StatFs). null until the
 * first read lands; callers render "—", never a placeholder number. */
export function useStorage(): StorageInfo | null {
  const [storage, setStorage] = useState<StorageInfo | null>(null);
  useEffect(() => {
    let alive = true;
    Promise.resolve(AuditModule?.getStorage?.())
      .then((s) => {
        if (alive && s) setStorage(s);
      })
      .catch(() => {
        // Unavailable (jest / older native module): panels stay at "—".
      });
    return () => {
      alive = false;
    };
  }, []);
  return storage;
}

export type RootzStatus = {
  installed: boolean;
  versionName?: string | null;
  versionCode?: number;
  canInstall: boolean;
};

/** Tools → Rootz: download & install the separate relay APK. The native
 *  module verifies the package + signer and opens the system installer; the
 *  user confirms the install. */
// Native module (android/app/.../RootzInstallerModule.kt): downloads the
// separate Rootz APK, verifies its package + pinned signer, and hands it to
// the system installer. Undefined under jest / older builds.
export const RootzInstallerModule = NativeModules.RootzInstallerModule as
  | {
      getStatus(): Promise<{
        installed: boolean;
        versionName?: string | null;
        versionCode?: number;
        canInstall: boolean;
      }>;
      downloadAndInstall(): Promise<string>;
      openRootz(): Promise<boolean>;
    }
  | undefined;

// Native module (android/app/.../UpdateModule.kt): the consent-first
// in-app update lane (owner order 2026-12-20 late): reports this build's
// version + the OS install source + the "Install unknown apps" grant
// state, and on the user's explicit Upgrade Now downloads the release
// APK, verifies package + the pinned upload signer + a strictly-newer
// versionCode, then hands it to the system installer. Undefined under
// jest / older builds.
export const UpdateModule = NativeModules.UpdateModule as
  | {
      getAppVersion(): Promise<{
        versionName: string;
        versionCode: number;
        installerSource: string | null;
        canInstall: boolean;
      }>;
      downloadUpdate(url: string): Promise<string>;
    }
  | undefined;

// Native module (android/app/.../AppsModule.kt): App Manager — installed
// inventory (read-only PackageManager), system App Info/uninstall intents,
// and the rootzd su lane (dedicated operations — read-only apps queries,
// the boundary-checked firewall/package-control writers, never raw shell
// lines — owner ruling 2026-11-28). Undefined under jest; every call is
// optional-chained.
export const AppsModule = NativeModules.AppsModule as
  | {
      listApps(): Promise<AppEntry[]>;
      getAppDetail(pkg: string): Promise<AppDetail>;
      openAppInfo(pkg: string): Promise<boolean>;
      uninstallApp(pkg: string): Promise<boolean>;
      rootzdApps(): Promise<string>;
      rootzdAppDetail(pkg: string): Promise<string>;
      defaultLauncher(): Promise<string | null>;
      rootzdFirewallList(): Promise<string>;
      rootzdFirewallBlock(pkg: string, network: string): Promise<string>;
      rootzdFirewallAllow(pkg: string): Promise<string>;
      rootzdPkgDisable(pkg: string): Promise<string>;
      rootzdPkgEnable(pkg: string): Promise<string>;
      rootzdPkgStop(pkg: string): Promise<string>;
      compsList(pkg: string): Promise<ComponentList>;
      rootzdCompDisable(pkg: string, comp: string): Promise<string>;
      rootzdCompEnable(pkg: string, comp: string): Promise<string>;
      rootzdCleanupList(): Promise<string>;
      rootzdCleanupClear(pkg: string): Promise<string>;
      rootzdCorpses(): Promise<string>;
      rootzdFsList(path: string): Promise<string>;
      rootzdFsRead(path: string): Promise<string>;
    }
  | undefined;

// Native module (android/app/.../PrivacyModule.kt): Privacy Lockdown
// (owner rulings 2026-12-18) — the rootzd privacy-op lane (status +
// manual writes over su, the holder's tap being the confirmation),
// the lock/unlock automation profile prefs, and the receiver's
// last-run log. Undefined under jest; optional-chained everywhere.
export const PrivacyModule = NativeModules.PrivacyModule as
  | {
      status(): Promise<string>;
      set(toggle: string, on: boolean): Promise<string>;
      getProfile(): Promise<string | null>;
      setProfile(json: string): Promise<boolean>;
      getLastRun(): Promise<string | null>;
    }
  | undefined;

// Components manager wire shapes (owner rulings 2026-12-04). One
// component row as the native compsList bridge returns it (fixture:
// __tests__/fixtures/components/list-rootmyandroid-20261204.json).
export type ComponentRow = { name: string; state: number };
export type ComponentList = {
  pkg: string;
  activities: ComponentRow[];
  services: ComponentRow[];
  receivers: ComponentRow[];
  providers: ComponentRow[];
};

// Native module (android/app/.../SafFilesModule.kt): the NON-ROOT File
// Explorer lane (owner order 2026-11-29) — the Storage Access Framework
// tree the holder picks once; the SAME JSON schemas as rootzd fs, with
// null mode/owner/group. Undefined under jest; every call is
// optional-chained.
export const SafFilesModule = NativeModules.SafFilesModule as
  | {
      safHasTree(): Promise<boolean>;
      safPickTree(): Promise<boolean>;
      safList(path: string): Promise<string>;
      safRead(path: string): Promise<string>;
    }
  | undefined;

// Native module (android/app/.../VpnFirewallModule.kt): the NON-ROOT
// firewall tier (owner order 2026-11-28; per-network scopes 2026-12-09).
// Persists the per-scope blocked lists in app-private prefs (scope ∈
// any|wifi|cell), starts/stops the BlockedTrafficVpnService, reports
// live drain counters + the active-network verdict. String contracts
// parsed by the pure functions in apps.ts. Undefined under jest; every
// call is optional-chained.
export const VpnFirewallModule = NativeModules.VpnFirewallModule as
  | {
      setBlocked(packages: string[], scope: string): Promise<string>;
      getBlocked(): Promise<string>;
      activeNetwork(): Promise<string>;
      isRunning(): Promise<boolean>;
      stats(): Promise<string>;
      vpnConsentStatus(): Promise<string>;
    }
  | undefined;

// The relay-lane account panel module (owner order 2026-12-20): reads
// the rootzd marriage and drives `rootzd account <16 digits>`. The
// secure-sync client ceremony ops (owner orders 2026-12-22) ride the
// same module: list/approve/deny/forget/mode — the on-phone TAP UI for
// rooted devices. Parsed by the pure functions in apps.ts. Undefined
// under jest; every call is optional-chained.
export const RootzdLaneModule = NativeModules.RootzdLaneModule as
  | {
      rootzdMarriage(): Promise<string>;
      rootzdAccountSwitch(account: string): Promise<string>;
      rootzdClientsList(): Promise<string>;
      rootzdClientsDecide(id: string, approve: boolean): Promise<string>;
      rootzdClientsForget(): Promise<string>;
      rootzdClientsSetPromptMode(every: boolean): Promise<string>;
      /** Start the on-device llama-server (rootzd parity: the same
       *  on-demand spawn command) via `su -c`. Rejects when su is
       *  unavailable (non-rooted phone). */
      startLlamaServer(): Promise<string>;
      /** Non-rooted path: ask the Rootz app to start llama-server over
       *  its wireless-ADB lane (explicit broadcast). Rejects when the
       *  Rootz app is not installed. */
      requestRootzStartLlama(): Promise<string>;
      /** The agent's guarded shell (owner order 2027-01-01): runs ONE
       *  command line via `su -c` (15 s cap, stdout+stderr merged). The
       *  caller classifies the line through the CommandGuard mirror
       *  (command-guard.ts) BEFORE calling — this is a dumb executor. */
      runShell(cmd: string): Promise<string>;
    }
  | undefined;

// Native module (android/app/.../TrackersScannerModule.kt): the tracker
// scanner (owner order 2026-12-10). Takes the slim signature array (the
// parsed /v1/trackers mirror payload — apps.ts parseTrackersJson — so the
// ENVELOPE is validated before any signature reaches a regex) and scans
// the defined dex classes of every installed user app. Returns a JSON
// string parsed by parseTrackerScanResult. Undefined under jest; every
// call is optional-chained.
export const TrackersScannerModule = NativeModules.TrackersScannerModule as
  | { scanTrackers(trackersJson: string): Promise<string> }
  | undefined;

/** The tracker scanner state: the DB (fetched once per app session —
 * 17 KB gzipped; a cross-session file cache is a recorded v1 follow-up,
 * the /v1/trackers `version` hash is the compare key when it lands)
 * plus the last scan result. The scan itself is the native module's
 * thread — never the JS thread. */
export function useTrackers() {
  const [db, setDb] = useState<TrackerDb | null>(null);
  const [dbStatus, setDbStatus] = useState<'idle' | 'loading' | 'ready' | 'failed'>('idle');
  const [scan, setScan] = useState<TrackerScan | null>(null);
  const [scanning, setScanning] = useState(false);
  const [message, setMessage] = useState('');

  const loadDb = () => {
    if (dbStatus === 'loading') return;
    setDbStatus('loading');
    setMessage('');
    fetch(`${API_BASE}/trackers`)
      .then((r) => (r.ok ? r.text() : Promise.reject(new Error(`HTTP ${r.status}`))))
      .then((text) => {
        const parsed = parseTrackersJson(text);
        if (!parsed) throw new Error('bad payload');
        setDb(parsed);
        setDbStatus('ready');
      })
      .catch(() => {
        setDbStatus('failed');
        setMessage(t('trackers_db_failed'));
      });
  };

  const runScan = () => {
    if (!db || scanning) return;
    setScanning(true);
    setMessage('');
    setScan(null);
    const slim = JSON.stringify(
      db.trackers.map((tr) => ({ id: tr.id, name: tr.name, code_signature: tr.code_signature })),
    );
    Promise.resolve(TrackersScannerModule?.scanTrackers?.(slim))
      .then((out) => {
        const parsed = parseTrackerScanResult(out);
        if (!parsed) throw new Error('bad scan result');
        setScan(parsed);
      })
      .catch(() => {
        setMessage(t('trackers_scan_failed'));
      })
      .finally(() => setScanning(false));
  };

  return { db, dbStatus, loadDb, scan, scanning, runScan, message };
}

export function useRootzInstaller() {
  const [status, setStatus] = useState<RootzStatus | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const refresh = () => {
    Promise.resolve(RootzInstallerModule?.getStatus?.())
      .then((next) => {
        if (next) setStatus(next);
      })
      .catch(() => {});
  };
  useEffect(() => {
    refresh();
  }, []);
  const install = async () => {
    if (!RootzInstallerModule) {
      setMessage(t('installer_unavailable'));
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      const result = await RootzInstallerModule.downloadAndInstall();
      setMessage(String(result));
    } catch (e: any) {
      setMessage(e?.message || t('installer_start_failed'));
    } finally {
      setBusy(false);
      refresh();
    }
  };
  const open = async () => {
    try {
      await RootzInstallerModule?.openRootz?.();
    } catch (e: any) {
      setMessage(e?.message || t('installer_not_installed'));
    }
  };
  return { status, busy, message, install, open, refresh };
}

// Native module (android/app/.../ScanModule.kt): raw device facts for the
// scan.ts rules engine. Undefined under jest.
export const ScanModule = NativeModules.ScanModule as {
  collectScan(): Promise<{
    getpropText: string | null;
    /** The native failure reason when the getprop exec failed (admin
     * handoff HANDOFF-2026-12-20-fdroid-scan-bug.md): absent when the
     * read succeeded. Old builds never send it. */
    getpropError?: string;
    suPath: string | null;
    rootPackages: string[];
  }>;
};

export const API_BASE = 'https://rootmyandroid.com/v1';

/** Opens a public page on rootmyandroid.com (guides are real pages in
 * apps/web/src/content/guides) in the app's embedded browser (owner
 * order 2027-01-02: all links open in our own browser, never the
 * external one — the Explore WebBrowserModal host). */
export const openSite = (path: string) => () => {
  openInAppBrowser(`https://rootmyandroid.com${path}`);
};

/**
 * The firewall lane (owner order 2026-11-28, extracted 2026-11-29 for the
 * hub-shell split): ONE shared implementation of the blocked-state reads +
 * the writer used by both the App Manager per-app sheet and the Firewall
 * screen. Root tier = rootzd firewall list over su; when that lane is
 * unavailable the NON-ROOT VPN tier owns the verdict instead. The writer
 * picks the tier the same way, and on the VPN lane's FIRST use launches
 * the system VPN consent dialog exactly ONCE, then silently polls
 * vpnConsentStatus (prepare() has no side effects — the old loop re-invoked
 * setBlocked every 2 s and re-launched the system dialog every 2 s; the
 * stacked dialogs overwrote the holder's OK with a fresh rejection — owner
 * bug report 2026-11-29, measured in logcat: 7 stacked ConfirmDialog
 * tasks). When the grant lands, ONE more setBlocked starts the service.
 * A denial keeps the list armed but unenforced — the UI explains, nothing
 * silently pretends.
 */
export function useFirewallLane() {
  // Root-tier firewall state (rootzd firewall list): which packages are
  // blocked from the network. Same su lane as sizes — rides the same
  // Magisk-prompt situation as loadSizes, so retry rows re-run both.
  const [fwTried, setFwTried] = useState(false);
  const [fw, setFw] = useState<FirewallBlocked[] | null>(null);
  const [fwOk, setFwOk] = useState(false);
  const loadFw = () => {
    setFwTried(true);
    Promise.resolve(AppsModule?.rootzdFirewallList?.())
      .then((out) => {
        const parsed = parseRootzdFirewallList(String(out ?? ''));
        if (parsed) {
          setFw(parsed);
          setFwOk(true);
        }
      })
      .catch(() => {});
  };

  // NON-ROOT firewall tier (owner order 2026-11-28): the VpnService
  // per-scope blocklists (any/wifi/cell — v1 design 2026-12-09). Used
  // when the rootzd lane is unavailable (no root) — a local VPN captures
  // ONLY the blocked packages and drops their packets. Read-only loads;
  // all writes go through setBlocked.
  const [vpnState, setVpnState] = useState<VpnState | null>(null);
  const [vpnStats, setVpnStats] = useState<VpnStats | null>(null);
  const loadVpn = () => {
    Promise.resolve(VpnFirewallModule?.getBlocked?.())
      .then((out) => {
        const parsed = parseVpnStateJson(String(out ?? ''));
        if (parsed) setVpnState(parsed);
      })
      .catch(() => {});
    Promise.resolve(VpnFirewallModule?.stats?.())
      .then((out) => {
        const parsed = parseVpnStatsJson(String(out ?? ''));
        if (parsed) setVpnStats(parsed);
      })
      .catch(() => {});
  };

  // The active-network verdict ('wifi' | 'cell' | 'none') — drives the
  // network-aware display on BOTH tiers (root: the effective view is
  // any-scope rules + rules scoped to the active network; VPN: the
  // module computes `effective` itself).
  const [activeNetwork, setActiveNetwork] = useState<'wifi' | 'cell' | 'none'>('none');
  const loadActiveNetwork = () => {
    Promise.resolve(VpnFirewallModule?.activeNetwork?.())
      .then((out) => {
        const v = String(out ?? 'none');
        if (v === 'wifi' || v === 'cell' || v === 'none') setActiveNetwork(v);
      })
      .catch(() => {});
  };

  useEffect(() => {
    loadFw();
    loadVpn();
    loadActiveNetwork();
  }, []);

  // The effective "blocked right now" list, whichever tier owns the
  // verdict: root = any-scope rules + rules for the active network
  // (pure helper, mirrors the kernel's per-packet -o matching); VPN =
  // the module's own effective computation.
  const effectiveNow = fwOk
    ? effectiveBlocked(fw, activeNetwork).map((b) => b.package)
    : vpnState?.effective ?? [];

  // Which tier answers "is this package blocked?": the root lane when the
  // rootzd module answered, else the VPN lane (EFFECTIVE — what is
  // blocked on the active network right now).
  const blockedNow = (pkg: string) => effectiveNow.includes(pkg);

  // Per-scope state for the App Manager sheet's scope selector: is this
  // package blocked ON THIS SCOPE (a wifi-only block is not a cellular
  // block — the toggle shows the selected scope's own truth).
  const blockedOnScope = (pkg: string, scope: FirewallScope) =>
    fwOk
      ? isBlockedOnScope(pkg, fw, scope)
      : ((scope === 'any'
          ? vpnState?.any
          : scope === 'wifi'
            ? vpnState?.wifi
            : vpnState?.cell) ?? []).includes(pkg);

  // Async-op busy state (owner order 2026-11-29: "after i click, you
  // should DISABLE the button, to prevent double-clicks, as there is
  // ZERO UI feedback that something is actually happening in the
  // background"). One global slot — the toggle is per-sheet / per-row.
  const [netBusy, setNetBusy] = useState(false);

  // Firewall and Package Control (owner order 2026-11-28, root tier):
  // every action goes through the DEDICATED rootzd operations — never a
  // raw iptables/pm line (both DANGEROUS in the CommandGuard). The
  // holder's tap here is the confirmation; rootzd re-checks every
  // boundary server-side (family / launcher / core system / reserved uids).
  const setBlocked = async (pkg: string, block: boolean, scope: FirewallScope = 'any') => {
    setNetBusy(true);
    try {
      if (fwOk) {
        const call = block
          ? AppsModule?.rootzdFirewallBlock?.(pkg, scope)
          : AppsModule?.rootzdFirewallAllow?.(pkg);
        await Promise.resolve(call).catch(() => {});
        loadFw();
      } else {
        // Non-root tier: upsert the VPN blocklist; the module persists it,
        // starts the foreground VPN — or, on FIRST use, launches the
        // system VPN consent dialog exactly ONCE and answers "consent".
        // Then this loop POLLS vpnConsentStatus quietly (see the doc
        // comment above for the dialog-spam incident this fixed). When the
        // grant lands, ONE more setBlocked starts the service.
        const current =
          (scope === 'any'
            ? vpnState?.any
            : scope === 'wifi'
              ? vpnState?.wifi
              : vpnState?.cell) ?? [];
        const next = block
          ? current.includes(pkg)
            ? current
            : [...current, pkg]
          : current.filter((p) => p !== pkg);
        let res = await Promise.resolve(VpnFirewallModule?.setBlocked?.(next, scope)).catch(
          () => null,
        );
        if (res === 'consent' && block) {
          for (let i = 0; i < 30; i++) {
            await new Promise<void>((r) => setTimeout(() => { r(); }, 2000));
            const status = await Promise.resolve(
              VpnFirewallModule?.vpnConsentStatus?.(),
            ).catch(() => 'needed');
            if (status === 'granted') {
              res = await Promise.resolve(VpnFirewallModule?.setBlocked?.(next, scope)).catch(
                () => null,
              );
              break;
            }
          }
        }
        loadVpn();
        loadActiveNetwork();
      }
    } finally {
      setNetBusy(false);
    }
  };

  return {
    fw,
    fwOk,
    fwTried,
    vpnState,
    vpnStats,
    activeNetwork,
    effectiveNow,
    netBusy,
    blockedNow,
    blockedOnScope,
    setBlocked,
    loadFw,
    loadVpn,
  };
}
