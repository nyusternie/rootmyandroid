/** GitHub public releases/latest — no auth (60 req/hr/IP; the app checks
 * at most once per 24h automatically). The same distribution source the
 * Rootz installer already uses. */
const LATEST_RELEASE_API =
  'https://api.github.com/repos/nyusternie/rootmyandroid/releases/latest';

/** 24h throttle on the automatic check; manual checks bypass it. */
const UPDATE_CHECK_INTERVAL_MS = 24 * 60 * 60 * 1000;

type LatestRelease = NonNullable<ReturnType<typeof parseLatestRelease>>;
type UpdatePhase = 'idle' | 'downloading' | 'ready' | 'error';

/** The update bottom sheet (owner spec 2026-12-20, Skip-vs-Dismiss confirmed):
 * "Upgrade Now" + "Skip this version" buttons; a backdrop-tap or the
 * slide-down onRequestClose merely DISMISSES (snoozes) — distinct from
 * Skip, which is permanent for that version. ConfirmSheet's visual
 * language, but a three-way control, so it is its own component rather
 * than a ConfirmSheet overload. */
function UpdateSheet({
  release,
  phase,
  message,
  onUpgrade,
  onSkip,
  onDismiss,
}: {
  release: LatestRelease;
  phase: UpdatePhase;
  message: string;
  onUpgrade: () => void;
  onSkip: () => void;
  onDismiss: () => void;
}) {
  const m3 = useM3();
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onDismiss}>
      <View className="flex-1 justify-end bg-black/60">
        <TouchableOpacity className="flex-1" onPress={onDismiss} accessibilityLabel={t('update_a11y_dismiss')} />
        <SafeAreaView className="rounded-t-m3xl border-t border-cyberCyan bg-surfaceContainerLow px-5 pb-6 pt-4" edges={['bottom']}>
          <View className="mx-auto mb-4 h-1 w-8 rounded-full bg-consoleLine" />
          <Text className="font-display text-titleLarge uppercase text-consoleInk">{t('update_title')}</Text>
          <Text className="mt-2 text-bodyMedium text-consoleBody">
            {`${t('update_version', { version: release.tag.replace(/^v/, '') })}${release.apkBytes > 0 ? t('update_version_mb', { mb: Math.round(release.apkBytes / 1e6) }) : ''}`}
          </Text>
          {release.notes ? (
            <ScrollView className="mt-2 max-h-40" contentContainerStyle={{ paddingVertical: 4 }}>
              <Text className="text-bodyMedium text-consoleBody">{release.notes}</Text>
            </ScrollView>
          ) : null}
          {/* The scanner pre-warn (owner ruling 2026-12-20, after the
              live Play Protect "Harmful app blocked" encounter on the
              first real update — the owner completed it with "Install
              anyway"): prepare the user + give clear guidance, because
              out-of-store installs can trip the phone's scanner
              warnings. REMOVAL CONDITION (owner ruling): delete this
              line AFTER we deploy to the Play Store and the warning
              goes away. */}
          <Text className="mt-2 mb-4 text-bodySmall text-consoleDim">{t('update_scanner_pre_warn')}</Text>
          {phase === 'downloading' ? (
            <Text className="mt-2 text-bodyMedium text-consoleBody">{t('update_downloading')}</Text>
          ) : null}
          {phase === 'ready' ? (
            <Text className="mt-2 text-bodyMedium text-consoleBody">{t('update_installer_opened')}</Text>
          ) : null}
          {phase === 'error' && message ? (
            <Text className="mt-2 text-bodySmall" style={{ color: m3.error }}>
              {message}
            </Text>
          ) : null}
          <View className="mt-4 flex-row gap-3">
            <TouchableOpacity
              className="flex-1 items-center rounded-m3xs border border-cyberCyan bg-consoleInset py-2.5"
              onPress={onSkip}
              accessibilityLabel={t('update_a11y_skip')}
            >
              <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">{t('update_skip')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="flex-1 items-center rounded-m3xs border border-cyberYellow bg-cyberYellow py-2.5"
              style={phase === 'downloading' ? { opacity: 0.5 } : null}
              onPress={onUpgrade}
              accessibilityLabel={t('update_a11y_upgrade')}
            >
              <Text className="font-displayBold text-labelLarge uppercase text-consolePage">
                {phase === 'downloading' ? t('update_downloading_short') : t('update_upgrade_now')}
              </Text>
            </TouchableOpacity>
          </View>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

/**
 * Root My Android (Android edition) — device scan, paired Guardian devices,
 * encrypted backups, root-powered device tools and the file explorer.
 *
 * Material 3 UI (m3.material.io — owner ruling 2026-12-01: FULL M3
 * makeover, hand-rolled tokens, fixed scheme seeded from the Android
 * green #3DDC84, light + dark following the OS setting). Talks to the
 * API at rootmyandroid.com/v1. Backups are encrypted client-side with a
 * user-held key before upload; the API only ever sees ciphertext.
 *
 * HUB SHELL (owner order 2026-11-29): the fixed tab layout — Scan ·
 * Device · Files · Account. New features land as tiles of the Device hub
 * (screens/DeviceHubScreen.tsx), never as new tabs. AMENDED 2026-12-31
 * (owner order): 5 tabs — Scan · Device · Apps · Explore (renamed from
 * Files) · Concierge; the app-level tools moved to the APPS tab
 * (screens/AppsHubScreen.tsx). The Account modal
 * behind the top-right header button reuses the AccountPanels from the
 * Account tab. The header carries the Guru⚡ balance chip (mock value
 * until billing is wired to the API — owner ruling 2026-11-13: billing is
 * now inference-based; the site brands the AI-usage balance "Guru
 * Balance", USD). The device scan and backup audit run for real via the
 * native modules (ScanModule + AuditModule) and the scan.ts rules engine.
 *
 * Screen files live in ./screens/; the shared design system, native-module
 * casts and hooks live in ./shared.tsx (split out of this file in the
 * hub-shell makeover — same components, same logic).
 *
 * Styled with NativeWind — M3 tokens: classNames resolve through the
 * CSS custom properties in global.css (scheme flips live with the OS);
 * the JS-side role values come from useM3() in shared.tsx (hex sets in
 * packages/shared/src/theme.ts, m3Light/m3Dark).
 *
 * @format
 */

import './global.css';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  BackHandler,
  DeviceEventEmitter,
  I18nManager,
  Image,
  Keyboard,
  Linking,
  Modal,
  NativeModules,
  ScrollView,
  StatusBar,
  Text,
  TouchableOpacity,
  useColorScheme,
  View,
  type ScrollViewInstance,
} from 'react-native';
// The app's string lookup (localization scaffold, owner order 2026-12-21):
// the device locale wires ONCE here at module scope — every screen's t()
// call resolves against it thereafter (verified RN 0.88 surface:
// I18nManager.getConstants().localeIdentifier, e.g. 'es-ES'; pure lookup
// + parity-typed dictionaries live in ./i18n — English answers until a
// locale registers, a locale ships only when complete).
import { initI18n, t } from './i18n';
import { popNav, recordNav, sameNav, type NavSnapshot } from './nav-history';
// Pushy.me bridge (the Concierge push lane, owner order 2026-12-30):
// the entry file owns the listener registration (pushy.ts wirePushy);
// the App owns the mounted-app halves — the launch resume (socket
// service + cold-start tap routing for already-registered devices) and
// the tap→tab navigation. All no-ops under jest/non-Android (stub).
import { resumePushyAtLaunch, setPendingOrderNavHandler, setSupportPushNavHandler } from './pushy';
try {
  initI18n(I18nManager.getConstants().localeIdentifier);
} catch {
  // Fail-safe: any native read failure leaves English active.
}
// RTL LAYOUT GATE (owner order 2026-12-21 evening: "how can I see RTL?" —
// the preview wire): the manifest carries android:supportsRtl="true" but RN
// keeps LTR layout until allowRTL is called (verified RN 0.88 surface:
// I18nManager.d.ts:25 `allowRTL: (shouldAllow: boolean) => void`). Wired at
// module scope so the direction settles before the first render; takes
// effect on the next process start (the force-stop → relaunch demo path).
// With NO RTL dictionary registered yet, an RTL system locale mirrors the
// LAYOUT while strings stay English (the documented fallback) — this is the
// phase-0 mirroring audit surface, NOT the finished RTL/AR phase: chevrons,
// arrows and directional glyphs do not auto-flip, and that audit (plus
// ar.ts) is the ruled follow-up. The release train must not ship RTL until
// that audit passes (owner-gated sequence: M3 pass → RTL/AR phase).
I18nManager.allowRTL(true);
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
// Vector icons (react-native-svg): SU-robot brand glyph + web-footer
// stroke family, shared theme colors.
import { QrIcon, UserIcon } from './icons';
import { RQrScanView } from './qr-scan-view';
// FLAVOR CONVERGENCE (owner ruling 2026-12-20 late — AGENTS.md payments
// section): both builds are feature-identical; this module no longer
// gates anything by flavor (telemetry keeps only the analytics label).
// The shared design system + module casts + hooks (hub-shell split
// 2026-11-29): Panel/Row/Badge/ConfirmSheet/…, the Guru chip, the
// 4-tab type, the pref helpers.
import {
  API_BASE,
  BillingChip,
  PREF_ACCOUNT,
  PREF_DEVICES,
  PREF_LAST_TAB,
  launchTabFromPref,
  ShareSheet,
  TelemetryConsentSheet,
  TelemetryModule,
  PrimaryButton,
  TabButton,
  useM3,
  type DeviceScreen,
  type PairedDevice,
  type Tab,
} from './shared';
// Screens (hub-shell split 2026-11-29 — every tab body + the Device hub's
// sub-screens live in ./screens/, moved verbatim from this file).
import { ScanScreen } from './screens/ScanScreen';
import { PricingScreen, PaymentSheet } from './screens/PricingScreen';
import { DeviceHubScreen } from './screens/DeviceHubScreen';
import { AppsHubScreen } from './screens/AppsHubScreen';
import { AppManagerScreen } from './screens/AppManagerScreen';
import { ComponentsScreen } from './screens/ComponentsScreen';
import { FirewallScreen } from './screens/FirewallScreen';
import { TrackersScreen } from './screens/TrackersScreen';
import { PrivacyLockdownScreen } from './screens/PrivacyLockdownScreen';
import { CleanupScreen } from './screens/CleanupScreen';
import { CorpseFinderScreen } from './screens/CorpseFinderScreen';
import SyncClientsScreen from './screens/SyncClientsScreen';
import HarnessScreen from './screens/HarnessScreen';
import TerminalScreen from './screens/TerminalScreen';
import GuardianScreen from './screens/GuardianScreen';
import GuardianAppsScreen from './screens/GuardianAppsScreen';
import GuardianConsentScreen from './screens/GuardianConsentScreen';
import GuardianMediaScreen from './screens/GuardianMediaScreen';
import GuardianSetupScreen from './screens/GuardianSetupScreen';
import MasterKeyScreen from './screens/MasterKeyScreen';
import { VoiceSheet } from './screens/VoiceSheet';
import { RootDeviceScreen } from './screens/RootDeviceScreen';
import { FilesScreen } from './screens/FilesScreen';
import { DiscoverScreen } from './screens/DiscoverScreen';
import { WebBrowserModal } from './screens/WebBrowser';
import { openInAppBrowser, setInAppBrowserHost } from './in-app-browser';
import { ConciergeScreen } from './screens/ConciergeScreen';
import { GuruTopUpScreen } from './screens/GuruTopUpScreen';
import { AccountPanels, BackupsPanels, CreateTopUpBlock, DevicesPanels, InvitePanel } from './screens/AccountScreens';
import { GuruStatementScreen } from './screens/GuruStatementScreen';
import { RewardsScreen } from './screens/RewardsScreen';
// The screen background (owner order 2026-12-27, final: NO body gradient —
// a FLAT deep base + the subtle cypherpunk pattern tile (ghost hex-dump
// rows, ~10% ink, the web's ghost-dump precedent) REPEATed behind every
// screen; the gradient survives ONLY in modal header bands (consistent
// across the Account + QR modals).
import brandMark from './assets/brand-mark.png';
import patternDark from './assets/pattern-dark.png';
import patternLight from './assets/pattern-light.png';
import { AuditModule, Panel, PREF_PENDING_ORDER, PREF_UPDATE_LAST, PREF_UPDATE_SKIPPED, ToolRow, UpdateModule, planCatalog } from './shared';
import {
  formatGuruBalance,
  formatPlanDays,
  installerIsPlay,
  parseAccountState,
  parseLatestRelease,
  planCoverageOf,
  shouldPromptUpdate,
  type PlanCoverage,
} from './apps';
import {
  apiPlanIdForPending,
  funnelEnabledFor,
  isOrderComplete,
  parsePaypalOrderStatus,
  parsePendingOrder,
  serializePendingOrder,
  startPaypalCheckout,
  type PendingOrder,
} from './funnel';
// The build flavor picks the APK ASSET to download (app-fdroid vs
// app-appstore release binary) — a data match, NOT a feature gate: both
// flavors ship the identical update feature (the convergence ruling,
// AGENTS.md payments section).
import { IS_FDROID_BUILD } from './build-flavor';
// The Concierge conversation text size (owner order 2027-01-01: a little
// larger by default + adjustable from Account settings).
import {
  CONCIERGE_TEXT_SIZE_PREF,
  parseConciergeTextSize,
  type ConciergeTextSize,
} from './concierge';
// First-party telemetry (rulings 2026-12-15): pure sink + consent state
// + the first-crash classifier; the native side arms Sentry itself.
import {
  PREF_SESSION_MARKER,
  PREF_SHARE_PROMPT,
  PREF_TELEMETRY_CRASH,
  appOpenDetail,
  classifyStartup,
  appDims,
  createTelemetrySink,
  readUsageConsent,
  shouldAskForShare,
  writeUsageConsent,
} from './telemetry';
// SmartHub session connect (owner order 2027-01-01): a scanned SmartHub QR
// claims the connect challenge with the app's enrolled Ed25519 key — the
// smarthub page polls and receives the session (never an account number).
import { claimSmarthubConnect, parseSmarthubConnectQr } from './smarthub-connect';

function navKey(s: NavSnapshot): string {
  return `${s.tab}:${s.deviceScreen}`;
}

function App() {
  // M3 scheme (owner ruling 2026-12-01): the shell follows the OS light/
  // dark setting; useM3 gives the JS-side role values (status bar tint,
  // header icon strokes).
  const scheme = useColorScheme();
  const m3 = useM3();
  const [tab, setTab] = useState<Tab>('scan');
  // LAST TAB (owner order 2027-01-01: "it would be better if the app saved
  // the 'last tab' but default would be 'scan', if 1st launched, or that
  // was the last tab, otherwise please launch on the last tab used").
  // The stored pref restores the last tab after mount (first launch /
  // unknown / scan → Scan); every change persists once the load settled
  // so the boot default never overwrites the stored value.
  const [lastTabLoaded, setLastTabLoaded] = useState(false);
  const tabRef = useRef<Tab>('scan');
  useEffect(() => {
    tabRef.current = tab;
  }, [tab]);
  useEffect(() => {
    let cancelled = false;
    (async () => {
      let saved: string | null = null;
      try {
        saved = (await AuditModule?.getPref?.(PREF_LAST_TAB)) ?? null;
      } catch {}
      if (cancelled) return;
      const next = launchTabFromPref(saved);
      if (next !== 'scan' && tabRef.current === 'scan') setTab(next);
      setLastTabLoaded(true);
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => {
    if (!lastTabLoaded) return;
    AuditModule?.setPref?.(PREF_LAST_TAB, tab).catch(() => {});
  }, [tab, lastTabLoaded]);
  const [accountOpen, setAccountOpen] = useState(false);
  // The app-wide in-app browser host (owner order 2027-01-02: ALL links
  // open in our own embedded browser — the Explore WebBrowserModal).
  // Every screen's link helper routes here via openInAppBrowser.
  const [browserUrl, setBrowserUrl] = useState<string | null>(null);
  useEffect(() => {
    setInAppBrowserHost((url) => setBrowserUrl(url));
    return () => setInAppBrowserHost(null);
  }, []);
  // The scan-report funnel (owner rulings 2026-12-30): the Pricing screen
  // (full-screen modal — the Account / GURU History modal pattern) + the
  // install-source gate (F-Droid + direct APK get the tappable funnel;
  // Play-installed builds keep the plain-text direction, as-is today).
  const [pricingOpen, setPricingOpen] = useState(false);
  // Concierge conversation text size (owner order 2027-01-01: "make the
  // concierge (conversation) text a little larger font size" +
  // "adjustable from ACCOUNT SETTINGS"). Pref-loaded; medium (16px) is
  // the default — a little larger than the old bodyMedium 14px.
  const [conciergeTextSize, setConciergeTextSize] = useState<ConciergeTextSize>('medium');
  // The in-app GURU Energy top-up screen (owner order 2027-01-01: crypto
  // only — mobile users never leave the app to purchase GURU).
  const [guruTopUpOpen, setGuruTopUpOpen] = useState(false);
  const [funnelEnabled, setFunnelEnabled] = useState(false);
  // The PayPal return-detection bottom sheet ("detect a recent payment and
  // then offer a clear notification, perhaps a bottom sheet").
  const [paySheet, setPaySheet] = useState<
    | { kind: 'confirmed'; planLabel?: string; days?: number }
    | { kind: 'pending'; order: PendingOrder }
    | { kind: 'error' }
    | { kind: 'cancelled' }
    | null
  >(null);
  const pendingDismissedRef = useRef(false);
  // The GURU History modal (owner orders 2026-12-28): the header GURU chip
  // opens the usage/billing history when an account is signed in (retitled
  // 'GURU History' same day); its
  // 'Set up' state (no account) keeps the Account modal — creation lives
  // there. The profile icon keeps the Account modal in every state.
  const [statementOpen, setStatementOpen] = useState(false);
  // The Rewards screen (owner orders 2026-12-31, web+app handoff
  // docs/HANDOFF-2026-12-31-webapp-badges-rewards-surfaces.md): the
  // 11-badge grid (badges, stars, the Follow gate) — the full-screen
  // modal (the Account / GURU History / Theme Selector pattern),
  // opened from the Account modal. Renders only with a signed-in
  // account.
  const [rewardsOpen, setRewardsOpen] = useState(false);
  // QR scanner (owner request 2026-11-13 — "wire-up qr scanning; we will
  // use this to SYNC WITH WEB (ALT CLIENTS)"): camera permission first,
  // then a full-screen modal hosting the native QrScanView. Decoded
  // values arrive as onQrResult DeviceEvents and are shown in the modal
  // footer; the actual pairing protocol ships next.
  const [qrOpen, setQrOpen] = useState(false);
  const [qrResult, setQrResult] = useState('');
  // Pairing mode: the same scanner either shows the decoded value (header
  // button) or saves it as a paired device (Account → Pair a new device).
  const [qrPairing, setQrPairing] = useState(false);
  // SmartHub session connect (owner order 2027-01-01): the scanner's
  // SmartHub QR claims the challenge — this is the connect state shown in
  // the modal footer. null = not a SmartHub QR.
  const [smarthubClaim, setSmarthubClaim] = useState<
    | { status: 'claiming' }
    | { status: 'done'; masked: string; devices: number }
    | { status: 'error'; error: string }
    | null
  >(null);
  const smarthubClaimRef = useRef('');
  // Device-tab sub-screen (hub-shell split 2026-11-29): 'hub' is the
  // feature grid; the tiles open the full screens below.
  const [deviceScreen, setDeviceScreen] = useState<DeviceScreen>('hub');
  // The Concierge voice-input sheet (owner order 2027-01-01: "long-press
  // the Concierge should open a voice input BOTTOM SHEET"): the sheet
  // hands its transcript to the Concierge composer via voiceDraft.
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [voiceDraft, setVoiceDraft] = useState<string | null>(null);
  // Owner order 2027-01-01: "WHEN THE KEYBOARD OPENS, IT COVERS ALL THE TEXT
  // INPUTS, ESPECIALLY: CONCIERGE CONVERSATIONS / TERMINAL CLI" — with
  // edge-to-edge the manifest's adjustResize no longer resizes the window,
  // so the IME height is applied as bottom padding on the root shell (the
  // Concierge composer + the Terminal input stay above the keyboard).
  const [kbHeight, setKbHeight] = useState(0);
  useEffect(() => {
    const showSub = Keyboard.addListener('keyboardDidShow', (e) => {
      const h = e?.endCoordinates?.height ?? 0;
      setKbHeight(h > 0 ? h : 0);
    });
    const hideSub = Keyboard.addListener('keyboardDidHide', () => setKbHeight(0));
    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, []);

  // Back navigation history (owner order 2027-01-01: "i want the back
  // button / back swipe to get BACK TO THE LAST SCREEN — right now, it
  // EXITS THE APPLICATION"): every tab / sub-screen change pushes the
  // screen being left onto a small stack; hardware back / back swipe
  // pops it, then falls back to the Scan hub, and only exits the app
  // from the root. Modals keep their own onRequestClose (RN intercepts
  // back while a Modal is visible).
  const navHistory = useRef<NavSnapshot[]>([]);
  const navCurrent = useRef<NavSnapshot>({ tab, deviceScreen });
  const navRestoring = useRef(false);
  // Scroll positions per screen (owner order 2027-01-01: "WHEN CHANGING
  // TABS, THE SCROLL DOESN'T RESET — PLEASE RESET TO-THE-TOP FOR ALL
  // FORWARD TAB CHANGES; WHEN GOING BACKWARDS, IT WOULD BE NICE TO
  // RESTORE THEIR SCROLL POSITION"): the shared ScrollView stays mounted
  // across tab switches, so its offset survived the children swap —
  // forward changes scroll to the top, back-restores return to the saved
  // offset (pendingScroll survives the unmount/remount when the
  // Concierge / Discover lanes swap in).
  const contentScrollRef = useRef<ScrollViewInstance | null>(null);
  const scrollY = useRef(0);
  const scrollPositions = useRef<Record<string, number>>({});
  const pendingScroll = useRef<number | null>(null);
  useEffect(() => {
    const prev = navCurrent.current;
    const next = { tab, deviceScreen };
    if (sameNav(prev, next)) return;
    navCurrent.current = next;
    const restoring = navRestoring.current;
    navRestoring.current = false;
    navHistory.current = recordNav(navHistory.current, prev, next, restoring);
    // the scroll positions: save the screen being left; forward = top;
    // back-restore = the saved offset.
    scrollPositions.current[navKey(prev)] = scrollY.current;
    const targetY = restoring ? (scrollPositions.current[navKey(next)] ?? 0) : 0;
    scrollY.current = targetY;
    pendingScroll.current = targetY;
    requestAnimationFrame(() => {
      try {
        contentScrollRef.current?.scrollTo?.({ y: targetY, animated: false });
      } catch {
        // not laid out yet — onContentSizeChange retries
      }
    });
  }, [tab, deviceScreen]);
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      const cur = navCurrent.current;
      const result = popNav(navHistory.current, cur, { tab: 'scan', deviceScreen: 'hub' });
      if (!result) return false;
      navRestoring.current = true;
      navHistory.current = result.history;
      if (result.target.tab !== cur.tab) setTab(result.target.tab as Tab);
      setDeviceScreen(result.target.deviceScreen as DeviceScreen);
      return true;
    });
    return () => {
      try {
        sub.remove();
      } catch {}
    };
  }, []);

  // The sync-client approval deep link (2027-01-01): the RootzdNoticeReceiver
  // notification's content intent (rootmyandroid://sync_clients) opens the
  // app on the Sync Clients screen — the on-phone Approve/Deny surface.
  // Cold start via Linking.getInitialURL, warm via the 'url' event.
  useEffect(() => {
    const openSyncClients = (url: string | null | undefined) => {
      if (url && url.includes('sync_clients')) {
        setTab('device');
        setDeviceScreen('clients');
      }
    };
    Linking.getInitialURL()
      .then(openSyncClients)
      .catch(() => {});
    const sub = Linking.addEventListener('url', (e: { url?: string }) => openSyncClients(e?.url));
    return () => {
      try {
        sub.remove();
      } catch {}
    };
  }, []);

  // Account number (raw digits) — the only credential. Persisted in
  // app-private prefs so a restart does not lose it.
  const [accountNumber, setAccountNumber] = useState('');
  // Real GURU balance (formatted 6-decimal string from the API; µGURU on
  // the wire). null = no account / fetch pending or failed — the chip
  // shows a dash, never a fake number (billing wired to the API
  // 2026-12-15; replaces the removed mock).
  const [guruBalance, setGuruBalance] = useState<string | null>(null);
  // Per-plan day lines off the SAME fetch — the Account screen's Plan-time
  // panel (owner report 2026-12-20: the screen showed a hardcoded dash
  // while the header chip carried the real GURU balance). null = not
  // fetched/no account; [] = fetched, no active plan.
  const [planDays, setPlanDays] = useState<{ label: string; value: string }[] | null>(null);
  // Rootz PRO active off the SAME account-state fetch — gates the Bring
  // Your Own AI Provider panel (owner order 2027-01-01: Rootz PRO feature).
  const [rootzPro, setRootzPro] = useState(false);
  // The plan-catalog ids the account already covers (owner order
  // 2027-01-01: no enabled Upgrade button for a plan already covered).
  const [planCoverage, setPlanCoverage] = useState<PlanCoverage>({});
  // The account's referral code off the SAME account-state fetch — wired
  // into the ShareSheet share text (owner order 2026-12-20). null = no
  // account / no code / fetch failed — the share message falls back to
  // the bare site URL, never an invented code.
  const [referralCode, setReferralCode] = useState<string | null>(null);

  // First-party telemetry (owner rulings 2026-12-15, posture A — consent
  // FIRST, default OFF on every flavor): crash reports live in the
  // native TelemetryModule (Sentry SDK initialized ONLY after consent;
  // the first crash is never captured — the cost of consent-first),
  // usage analytics in the pure sink below. The consent sheet appears
  // ONLY after an abnormal close ("DO NOT ASK BEFORE IT IS ACTUALLY
  // REQUIRED"), with BOTH boxes unchecked — the user actively ticks
  // (owner ruling 2026-12-15).
  const [telemetrySheetOpen, setTelemetrySheetOpen] = useState(false);
  // One-shot share prompt (owner order 2026-12-17 — anti-annoyance rules
  // from the F-Droid corpus forensics): success-gated (a completed scan),
  // once EVER, never in the same session as the consent sheet.
  const [shareSheetOpen, setShareSheetOpen] = useState(false);
  // In-app update (owner order 2026-12-20 late, consent-first): the
  // detected newer release, the sheet's download phase, and the
  // manual-check line for the Profile-modal row.
  const [update, setUpdate] = useState<LatestRelease | null>(null);
  const [updateSheetOpen, setUpdateSheetOpen] = useState(false);
  const [updatePhase, setUpdatePhase] = useState<UpdatePhase>('idle');
  const [updateMsg, setUpdateMsg] = useState('');
  const [versionLine, setVersionLine] = useState('');
  const [checkNote, setCheckNote] = useState('');
  const sessionAskRef = useRef(false);
  const usageConsentRef = useRef(false);
  const versionNameRef = useRef<string | null>(null);
  const sink = useMemo(
    () =>
      createTelemetrySink({
        allowed: () => usageConsentRef.current,
        post: (body) =>
          fetch(`${API_BASE}/analytics/app`, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body,
          }),
        now: () => Date.now(),
        // The four funnel dimensions (admin handoff 2026-12-24): read at
        // record time; the version ref is cached from the boot
        // UpdateModule.getAppVersion call (async, native) — events
        // before it resolves carry NULL app_version, accepted by design.
        dims: () => appDims(versionNameRef.current),
      }),
    []
  );
  // Stable funnel-beacon callback for the Account panels (plan_view,
  // account_created — admin handoff 2026-12-24): the sink is a useMemo,
  // so this wrapper never changes identity across renders.
  const recordBeacon = useCallback(
    (name: string, detail?: string) => sink.record(name, detail),
    [sink]
  );
  const launchedAt = useRef(Date.now());

  useEffect(() => {
    // Startup sequence (order matters): classify the previous session's
    // end, mark this one live, load consent state, then arm the
    // first-crash sheet if the app died on the user with consent still
    // off. The usage flag mirrors into a ref for the sink's record-time
    // gate.
    let cancelled = false;
    (async () => {
      let prevMarker: string | null = null;
      let crashConsent: string | null = null;
      try {
        prevMarker = (await AuditModule?.getPref?.(PREF_SESSION_MARKER)) ?? null;
        crashConsent = (await AuditModule?.getPref?.(PREF_TELEMETRY_CRASH)) ?? null;
      } catch {}
      const cls = classifyStartup(prevMarker);
      try {
        await AuditModule?.setPref?.(PREF_SESSION_MARKER, 'active');
      } catch {}
      // NOTE: PREF_TELEMETRY_CRASH is READ here but never written from
      // JS — the native module owns it (enable/disable persist + arm).
      const usage = await readUsageConsent();
      if (!cancelled) {
        usageConsentRef.current = usage;
        sink.record('app_open', appOpenDetail());
        // Install counting (admin handoff HANDOFF-2026-12-25-hazel-
        // install-tracking.md — the app half is this one line): the FIRST
        // launch class is the observable that separates Hazel installs
        // from APK downloads (the fire-watch chain: download(src) →
        // hazel_install_guide → app_first_open). Rides v26.12.25.
        if (cls === 'first') sink.record('app_first_open', appOpenDetail());
        if (cls === 'crash' && crashConsent !== '1') setTelemetrySheetOpen(true);
      }
    })();
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Pushy.me push lane (owner order 2026-12-30): a support_reply tap
    // opens the Concierge tab (the pushed thread itself is the screen's
    // half — switchThread via the bridge's screen handler); a device
    // that already holds a Pushy registration gets the listener service
    // restarted + the cold-start tap routed at launch. Best-effort all
    // the way down — a Pushy outage never touches any other surface.
    setSupportPushNavHandler(() => {
      setTab('concierge');
      sink.record('support_push_open');
    });
    setPendingOrderNavHandler(() => {
      setPricingOpen(true);
      sink.record('pending_order_push_open');
    });
    void resumePushyAtLaunch();
    return () => {
      setSupportPushNavHandler(null);
      setPendingOrderNavHandler(null);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Session lifecycle: backgrounding records a CLEAN end (the marker
    // the next launch classifies against) + the session duration event;
    // re-foregrounding re-arms the marker. Fire-and-forget on all of it.
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'background') {
        void AuditModule?.setPref?.(PREF_SESSION_MARKER, 'ended');
        const secs = Math.round((Date.now() - launchedAt.current) / 1000);
        sink.record('session_duration', String(secs));
        void sink.flush();
      } else {
        void AuditModule?.setPref?.(PREF_SESSION_MARKER, 'active');
      }
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    // Screen-view telemetry on every tab / device sub-screen transition.
    if (tab !== 'scan') sink.record('screen_view', tab);
    if ((tab === 'device' || tab === 'apps') && deviceScreen !== 'hub') sink.record('tool_launch', deviceScreen);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tab, deviceScreen]);

  // Success-gated share prompt: fires only after a completed scan; the
  // once-ever + one-ask-per-session gate is the pure shouldAskForShare —
  // 'asked' is persisted the moment the sheet SHOWS so no interruption
  // (share, dismiss, crash) can ever trigger a re-ask.
  const handleScanComplete = () => {
    if (shareSheetOpen) return;
    void (async () => {
      try {
        const prefValue = await AuditModule?.getPref?.(PREF_SHARE_PROMPT);
        if (!shouldAskForShare(prefValue, sessionAskRef.current)) return;
        await AuditModule?.setPref?.(PREF_SHARE_PROMPT, 'asked');
        sink.record('share_sheet_shown');
        sessionAskRef.current = true;
        setShareSheetOpen(true);
      } catch {}
    })();
  };

  const applyTelemetryConsent = (crash: boolean, usage: boolean) => {
    setTelemetrySheetOpen(false);
    sessionAskRef.current = true;
    if (crash) void TelemetryModule?.enableCrashReporting?.();
    if (usage) {
      usageConsentRef.current = true;
      void writeUsageConsent(true);
    }
  };

  const accountFetchToken = useRef(0);
  const refetchAccountState = useCallback(() => {
    if (!accountNumber) {
      setGuruBalance(null);
      setPlanDays(null);
      setReferralCode(null);
      setRootzPro(false);
      setPlanCoverage({});
      return;
    }
    const token = ++accountFetchToken.current;
    fetch(`${API_BASE}/accounts/${encodeURIComponent(accountNumber)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => {
        const state = parseAccountState(body);
        if (state && token === accountFetchToken.current) {
          setGuruBalance(formatGuruBalance(state.guruBalanceMicro));
          setPlanDays(formatPlanDays(state));
          setReferralCode(state.referralCode);
          setRootzPro(state.rootzProDays > 0);
          setPlanCoverage(planCoverageOf(state));
        }
      })
      .catch(() => {});
    // The token guards the async setState against a stale response
    // landing after a newer fetch began (account switch, foreground
    // refetch); the catch stays silent — the chip's 'pending' state and
    // the next foreground refetch are the honest recovery (owner order
    // 2026-12-27: no dead dash, never a fake number).
  }, [accountNumber]);
  // PayPal return detection (owner ruling 2026-12-30 + PayPal best
  // practices): the pending order id was stored at checkout start
  // (PricingScreen → PREF_PENDING_ORDER); on app foreground / account-
  // screen open we ask the api's order-status route (it reconciles +
  // credits a COMPLETED order idempotently, rootmyandroid-api
  // index.js:2315-2387) and capture an APPROVED order (the capture route
  // is idempotent — a duplicate reconciles to duplicate:true, index.js:
  // 2389-2455). The webhook is the server-side source of truth; this
  // check never trusts the browser redirect and never double-credits.
  const pendingCheckBusy = useRef(false);
  const checkPendingOrder = useCallback(async () => {
    if (pendingCheckBusy.current) return;
    let raw: string | null = null;
    try {
      raw = (await AuditModule?.getPref?.(PREF_PENDING_ORDER)) ?? null;
    } catch {
      return;
    }
    const pending = parsePendingOrder(raw);
    if (!pending) {
      if (raw) {
        try {
          await AuditModule?.setPref?.(PREF_PENDING_ORDER, '');
        } catch {}
      }
      return;
    }
    pendingCheckBusy.current = true;
    try {
      const res = await fetch(
        `${API_BASE}/billing/paypal/order/${encodeURIComponent(pending.orderId)}`,
      );
      const body = await res.json().catch(() => null);
      const st = parsePaypalOrderStatus(body);
      if (!st || st.error === 'order_lookup_failed' || st.error === 'paypal_not_configured') {
        if (!pendingDismissedRef.current) setPaySheet({ kind: 'error' });
        return;
      }
      if (isOrderComplete(st) || st.credited) {
        try {
          await AuditModule?.setPref?.(PREF_PENDING_ORDER, '');
        } catch {}
        refetchAccountState();
        sink.record('payment_confirmed', pending.plan);
        setPaySheet({ kind: 'confirmed', planLabel: pending.label, days: st.creditDays ?? undefined });
        return;
      }
      if (st.orderStatus === 'APPROVED') {
        // Buyer approved but the capture never ran (the web return page
        // did not load) — finish it now (idempotent capture).
        const capRes = await fetch(
          `${API_BASE}/billing/paypal/order/${encodeURIComponent(pending.orderId)}/capture`,
          { method: 'POST' },
        );
        const capBody = await capRes.json().catch(() => null);
        const cap = parsePaypalOrderStatus(capBody);
        if (cap && (cap.credited || isOrderComplete(cap))) {
          try {
            await AuditModule?.setPref?.(PREF_PENDING_ORDER, '');
          } catch {}
          refetchAccountState();
          sink.record('payment_confirmed', pending.plan);
          setPaySheet({ kind: 'confirmed', planLabel: pending.label, days: cap.creditDays ?? undefined });
          return;
        }
      }
      if (
        st.orderStatus === 'APPROVED' ||
        st.orderStatus === 'CREATED' ||
        st.orderStatus === 'PENDING' ||
        st.orderStatus === 'SAVED' ||
        st.orderStatus === null
      ) {
        if (!pendingDismissedRef.current) {
          sink.record('payment_pending', pending.plan);
          setPaySheet({ kind: 'pending', order: pending });
        }
        return;
      }
      // Terminal non-completed (VOIDED / EXPIRED) — drop the stale pref.
      try {
        await AuditModule?.setPref?.(PREF_PENDING_ORDER, '');
      } catch {}
    } catch {
      if (!pendingDismissedRef.current) setPaySheet({ kind: 'error' });
    } finally {
      pendingCheckBusy.current = false;
    }
  }, [refetchAccountState, sink]);
  useEffect(() => {
    refetchAccountState();
    // Cold-start return detection (PayPal best practice): a buyer who
    // approved in the browser and then killed the app gets the pending-
    // order check on the next launch too, not only on a foreground event.
    void checkPendingOrder();
    // Refetch on account-modal transitions (the Done close is the
    // natural refresh point) AND on every app foreground — a failed
    // one-shot fetch at open used to leave the GURU chip dash until
    // the next modal cycle; now pulling the app back foreground heals
    // it (owner report 2026-12-27, the Pixel 7 F-Droid build). The
    // foreground also runs the PayPal pending-order check (the return
    // detection — owner ruling 2026-12-30).
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'active') {
        refetchAccountState();
        void checkPendingOrder();
      }
    });
    return () => sub.remove();
  }, [accountNumber, accountOpen, refetchAccountState, checkPendingOrder]);
  // The account screen is the return-detection surface (owner ruling
  // 2026-12-30): opening the profile modal also runs the pending-order
  // check (a buyer who approved in the browser and came back to the
  // account screen gets the clear notification sheet).
  useEffect(() => {
    if (accountOpen) void checkPendingOrder();
  }, [accountOpen, checkPendingOrder]);

  // Devices paired on THIS phone (scanned pairing code → stored locally).
  const [pairedDevices, setPairedDevices] = useState<PairedDevice[]>([]);

  useEffect(() => {
    AuditModule?.getPref?.(PREF_ACCOUNT)
      .then((v) => {
        if (v) setAccountNumber(v);
      })
      .catch(() => {});
    AuditModule?.getPref?.(PREF_DEVICES)
      .then((v) => {
        if (!v) return;
        const parsed = JSON.parse(v);
        if (Array.isArray(parsed)) setPairedDevices(parsed);
      })
      .catch(() => {});
    AuditModule?.getPref?.(CONCIERGE_TEXT_SIZE_PREF)
      .then((v) => setConciergeTextSize(parseConciergeTextSize(v)))
      .catch(() => {});
  }, []);

  // The Concierge text-size setter (Account settings → Settings panel):
  // state + the app-private pref.
  const changeConciergeTextSize = useCallback((size: ConciergeTextSize) => {
    setConciergeTextSize(size);
    AuditModule?.setPref?.(CONCIERGE_TEXT_SIZE_PREF, size).catch(() => {});
  }, []);

  // In-app update check (consent-first — owner order 2026-12-20): at most
  // once per 24h on cold start, NEVER on Play-installed builds (Play owns
  // updates there — detected by install source, not flavor). Silent on
  // every failure; a newer non-skipped release opens the bottom sheet.
  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const app = await UpdateModule?.getAppVersion?.();
        if (!alive || !app) return;
        setVersionLine(t('about_version', { version: app.versionName }));
        versionNameRef.current = app.versionName ?? null;
        // The install-source funnel gate (owner ruling 2026-12-30):
        // non-Play installs (F-Droid + direct APK) get the tappable
        // scan → upgrade funnel; Play-installed builds keep the
        // plain-text direction (as-is today).
        setFunnelEnabled(funnelEnabledFor(app.installerSource ?? null));
        if (installerIsPlay(app.installerSource)) return;
        const last = await AuditModule?.getPref?.(PREF_UPDATE_LAST);
        if (last && Date.now() - Number(last) < UPDATE_CHECK_INTERVAL_MS) return;
        const res = await fetch(LATEST_RELEASE_API, {
          headers: { accept: 'application/vnd.github+json' },
        });
        if (!res.ok) return;
        const rel = parseLatestRelease(await res.json(), IS_FDROID_BUILD ? 'fdroid' : 'appstore');
        if (!alive) return;
        AuditModule?.setPref?.(PREF_UPDATE_LAST, String(Date.now())).catch(() => {});
        const skipped = await AuditModule?.getPref?.(PREF_UPDATE_SKIPPED);
        if (
          rel &&
          shouldPromptUpdate(rel.versionCode, app.versionCode, skipped ? Number(skipped) : null)
        ) {
          setUpdate(rel);
          setUpdateSheetOpen(true);
          sink.record('tool_launch', 'update_prompt');
        }
      } catch {
        // Network/policy failures are invisible by design — the check
        // must never disturb the app's own startup.
      }
    })();
    return () => {
      alive = false;
    };
  }, [sink]);

  // Stored form is DIGITS ONLY (the API normalizes too); display formatting
  // is applied by formatAccount at render time.
  const persistAccount = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 16);
    setAccountNumber(digits);
    AuditModule?.setPref?.(PREF_ACCOUNT, digits).catch(() => {});
  };

  // Update sheet actions (owner spec 2026-12-20): "Upgrade Now" is the
  // ONLY download path (the OS's own installer sheet is the final say);
  // "Skip this version" is PERMANENT for that versionCode; a plain
  // backdrop-tap/slide-down dismissal only SNOOZES (the 24h gate above
  // throttles the re-prompt) — the two are deliberately distinct.
  const upgradeNow = () => {
    if (!update || updatePhase === 'downloading') return;
    setUpdatePhase('downloading');
    setUpdateMsg('');
    sink.record('tool_launch', 'update_download');
    UpdateModule?.downloadUpdate?.(update.apkUrl)
      .then((m) => {
        setUpdatePhase('ready');
        setUpdateMsg(m);
      })
      .catch((e: unknown) => {
        setUpdatePhase('error');
        setUpdateMsg(e instanceof Error ? e.message : String(e ?? 'update failed'));
      });
  };

  const skipThisVersion = () => {
    if (update) {
      AuditModule?.setPref?.(PREF_UPDATE_SKIPPED, String(update.versionCode)).catch(() => {});
    }
    setUpdateSheetOpen(false);
    setUpdatePhase('idle');
    sink.record('tool_launch', 'update_skip');
  };

  const dismissUpdateSheet = () => {
    setUpdateSheetOpen(false);
    setUpdatePhase('idle');
  };

  // The Profile-modal row (owner-approved placement 2026-12-20): a manual
  // check that bypasses the 24h gate. A manual check ignores a stored
  // skip — the user is asking — and opens the same sheet on a newer find.
  const manualUpdateCheck = () => {
    if (checkNote === t('about_checking')) return;
    setCheckNote(t('about_checking'));
    (async () => {
      const app = await UpdateModule?.getAppVersion?.();
      if (!app) {
        setCheckNote('');
        return;
      }
      setVersionLine(t('about_version', { version: app.versionName }));
      versionNameRef.current = app.versionName ?? null;
      const res = await fetch(LATEST_RELEASE_API, {
        headers: { accept: 'application/vnd.github+json' },
      });
      const rel = res.ok
        ? parseLatestRelease(await res.json(), IS_FDROID_BUILD ? 'fdroid' : 'appstore')
        : null;
      if (rel && shouldPromptUpdate(rel.versionCode, app.versionCode, null)) {
        setUpdate(rel);
        setUpdateSheetOpen(true);
        setCheckNote('');
        sink.record('tool_launch', 'update_check_found');
      } else {
        setCheckNote(t('about_up_to_date', { version: app.versionName }));
      }
    })().catch(() => setCheckNote(''));
  };

  const persistDevices = (next: PairedDevice[]) => {
    setPairedDevices(next);
    AuditModule?.setPref?.(PREF_DEVICES, JSON.stringify(next)).catch(() => {});
  };

  const openQrScan = async (pairing = false) => {
    try {
      const granted = await NativeModules.QrScan?.requestCameraPermission?.();
      if (granted) {
        setQrResult('');
        setQrPairing(pairing);
        setSmarthubClaim(null);
        smarthubClaimRef.current = '';
        setQrOpen(true);
      }
    } catch {
      // Permission flow unavailable/denied — nothing to open.
    }
  };

  useEffect(() => {
    if (!qrOpen) return;
    const subscription = DeviceEventEmitter.addListener('onQrResult', (e: { value?: string }) => {
      if (e?.value) setQrResult(e.value);
    });
    return () => subscription.remove();
  }, [qrOpen]);

  // SmartHub connect (owner order 2027-01-01): a scanned SmartHub QR claims
  // the connect challenge — the app's enrolled Ed25519 key signs it, the
  // smarthub page polls and receives the session. One claim per QR value.
  useEffect(() => {
    if (!qrOpen || !qrResult || qrPairing) return;
    const parsed = parseSmarthubConnectQr(qrResult);
    if (!parsed || smarthubClaimRef.current === parsed.challengeId) return;
    smarthubClaimRef.current = parsed.challengeId;
    if (!accountNumber) {
      setSmarthubClaim({ status: 'error', error: 'no_account' });
      return;
    }
    setSmarthubClaim({ status: 'claiming' });
    const storage = {
      get: async (key: string) => (await AuditModule?.getPref?.(key)) ?? null,
      set: async (key: string, value: string) => {
        await AuditModule?.setPref?.(key, value);
      },
    };
    void claimSmarthubConnect(accountNumber, parsed.challengeId, storage).then((res) => {
      if (res.ok) {
        setSmarthubClaim({
          status: 'done',
          masked: res.account.masked,
          devices: res.devices.length,
        });
      } else {
        setSmarthubClaim({ status: 'error', error: res.error });
      }
    });
  }, [qrOpen, qrResult, qrPairing, accountNumber]);

  // Pairing: a decoded code becomes a device entry on this phone. The label
  // is derived from the code (URL host when it is a URL, else the code
  // itself); duplicates are ignored.
  const pairDevice = () => {
    if (!qrResult) return;
    const label = (() => {
      try {
        return new URL(qrResult).host || qrResult.slice(0, 32);
      } catch {
        return qrResult.slice(0, 32);
      }
    })();
    if (pairedDevices.some((d) => d.id === qrResult)) return;
    persistDevices([
      ...pairedDevices,
      { id: qrResult, label, paired_at: new Date().toISOString() },
    ]);
    setQrOpen(false);
  };

  const removeDevice = (id: string) => persistDevices(pairedDevices.filter((d) => d.id !== id));

  // The funnel's Pricing screen opener (owner rulings 2026-12-30): the
  // report block, the Account modal plan rows and the Concierge intents
  // all land here. Close the account modal first — RN stacks modals
  // cleanly only when one is open at a time.
  const openPricing = useCallback(() => {
    // The funnel's plan-views step (the admin handoff's funnel card:
    // report views → plan views → checkout_started → payment_completed):
    // the Pricing screen shows all four plans at once, so each plan card
    // is a plan_view keyed on its plan id (the PlanSheet precedent —
    // consent-gated inside the sink, no identifiers in the detail).
    for (const plan of planCatalog()) sink.record('plan_view', plan.id);
    setAccountOpen(false);
    setPricingOpen(true);
  }, [sink]);

  // The PayPal result sheet dismiss: a dismissed pending order drops its
  // stored pref (the buyer chose to dismiss the resume prompt — no nagging
  // on every cold start; the server-side webhook/status reconcile still
  // credits an approved payment); confirmed orders already cleared theirs.
  const dismissPaySheet = () => {
    pendingDismissedRef.current = true;
    if (paySheet?.kind === 'pending') {
      AuditModule?.setPref?.(PREF_PENDING_ORDER, '').catch(() => {});
    }
    setPaySheet(null);
  };

  return (
    <SafeAreaProvider>
      {/* The header band is the dark console in BOTH themes — the status
          bar rides the console with light icons. RN 0.88 types omit
          StatusBar's Android-only backgroundColor; spread-cast keeps the
          runtime behavior. */}
      <StatusBar barStyle="light-content" {...({ backgroundColor: '#0d151a' } as object)} />
      <SafeAreaView
        className="flex-1 bg-pPage"
        edges={['top', 'bottom']}
        style={kbHeight > 0 ? { paddingBottom: kbHeight } : undefined}
      >
        {/* The cypherpunk field hoisted to the ROOT (owner order
            2026-12-27, the nav makeover): the pattern flows under the
            floating nav bar and the bottom inset, not just the content. */}
        <Image
          source={scheme === 'dark' ? patternDark : patternLight}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
          resizeMode="repeat"
        />
        {/* M3 top app bar: a surfaceContainer band — M3 separates by
            tone, not by lines. */}
        <View className="flex-row items-center justify-between border-b border-consoleLine bg-surfaceContainer px-5 pb-3 pt-5">
          {/* Owner ruling 2026-11-13: the header shows the brand mark.
              Owner order 2026-12-27: the WINGED vector is PURGED — only
              the Superman-cape render is acceptable, ever (the same
              brand-mark.png the web header/footer carry).
              Owner order 2026-12-29: AS BIG AS the header container
              supports — 48×48, the M3 large-top-bar emphasis class; the
              band (pt-5/pb-3) and the 40px control cluster absorb it. */}
          <Image source={brandMark} style={{ width: 48, height: 48 }} />
          {/* Owner rulings 2026-11-13: the Guru⚡ chip sits top-right (left
              of the profile button); the QR scanner button sits DIRECTLY
              left of the profile button; the profile button loses its
              border. */}
          <View className="flex-row items-center gap-2">
            {/* r.16 truthful-fdroid (owner order 2026-12-20: "YES! on
                F-Droid"): the REAL balance chip shows on EVERY flavor —
                the 2026-11-13 hide was about MOCK balances (fake-payment
                surfaces); the chip has carried REAL state since the
                launch rails. */}
            <BillingChip balance={guruBalance} hasAccount={accountNumber !== null} onPress={() => { if (accountNumber) setStatementOpen(true); else setAccountOpen(true); }} />
            <TouchableOpacity
              className="p-2"
              // Never pass the handler directly: the press EVENT would land
              // in `pairing` (truthy) and silently switch this header button
              // into save-as-device mode. Show-only here (pre-existing bug,
              // caught by tsc on an ungated tree, fixed 2026-11-28).
              onPress={() => { void openQrScan(); }}
              accessibilityLabel={t('a11y_qr')}
            >
              <QrIcon color={m3.onSurface} size={20} />
            </TouchableOpacity>
            <TouchableOpacity
              className="p-2"
              onPress={() => setAccountOpen(true)}
              accessibilityLabel={t('a11y_account')}
            >
              <UserIcon color={m3.onSurface} size={20} />
            </TouchableOpacity>
          </View>
          {/* The 2077 neon bottom hairline (web header): yellow→cyan→green,
              three native segments. */}
          <View className="absolute bottom-0 left-0 right-0 h-[2px] flex-row">
            <View className="flex-1 bg-cyberYellow" />
            <View className="flex-1 bg-cyberCyan" />
            <View className="flex-1 bg-primary" />
          </View>
        </View>

        {/* The content host — transparent over the root's pattern field
            (owner order 2026-12-27: one field, root to nav). The Concierge
            tab renders DIRECT (owner order 2026-12-28): a chat surface owns
            its own flex layout — a scrolling message list pinned above the
            composer stack — so it must not ride the shared ScrollView. */}
        <View className="flex-1">
          {tab === 'concierge' ? (
            <ConciergeScreen
              accountNumber={accountNumber}
              openTab={(dest) => { if (dest === 'account') setAccountOpen(true); else setTab(dest); }}
              onOpenHarness={() => {
                setTab('apps');
                setDeviceScreen('harness');
              }}
              onBeacon={recordBeacon}
              openPricing={openPricing}
              funnelEnabled={funnelEnabled}
              rootzPro={rootzPro}
              guruBalance={guruBalance}
              hasActivePlan={planDays === null ? null : planDays.length > 0}
              textSize={conciergeTextSize}
              onOpenGuruTopUp={() => setGuruTopUpOpen(true)}
              voiceDraft={voiceDraft}
              onVoiceDraftConsumed={() => setVoiceDraft(null)}
            />
          ) : tab === 'explore' && deviceScreen === 'hub' ? (
            <DiscoverScreen />
          ) : (
          <ScrollView
            ref={contentScrollRef}
            className="flex-1"
            keyboardShouldPersistTaps="handled"
            scrollEventThrottle={16}
            onScroll={(e) => {
              scrollY.current = e.nativeEvent.contentOffset.y;
            }}
            onContentSizeChange={() => {
              if (pendingScroll.current == null) return;
              const y = pendingScroll.current;
              pendingScroll.current = null;
              try {
                contentScrollRef.current?.scrollTo?.({ y, animated: false });
              } catch {
                // not laid out yet
              }
            }}
            contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 20, paddingBottom: 32 }}
          >
          {tab === 'scan' && (
            <ScanScreen
              accountNumber={accountNumber}
              onAccountChange={persistAccount}
              onScanComplete={handleScanComplete}
              onScanFailedRead={(reason) => sink.record('scan_error', reason)}
              funnelEnabled={funnelEnabled}
              onOpenPricing={openPricing}
              onBeacon={recordBeacon}
            />
          )}
          {tab === 'device' && deviceScreen === 'hub' && (
            <DeviceHubScreen
              onOpen={(s) => setDeviceScreen(s)}
              accountNumber={accountNumber}
            />
          )}
          {tab === 'device' && deviceScreen === 'clients' && (
            <SyncClientsScreen onBack={() => setDeviceScreen('hub')} />
          )}
          {tab === 'device' && deviceScreen === 'masterkey' && (
            <MasterKeyScreen onBack={() => setDeviceScreen('hub')} />
          )}
          {tab === 'device' && deviceScreen === 'rootdevice' && (
            <RootDeviceScreen onBack={() => setDeviceScreen('hub')} />
          )}
          {tab === 'apps' && deviceScreen === 'hub' && (
            <AppsHubScreen onOpen={(s) => setDeviceScreen(s)} />
          )}
          {tab === 'apps' && deviceScreen === 'apps' && (
            <AppManagerScreen onBack={() => setDeviceScreen('hub')} />
          )}
          {tab === 'apps' && deviceScreen === 'components' && (
            <ComponentsScreen onBack={() => setDeviceScreen('hub')} />
          )}
          {tab === 'apps' && deviceScreen === 'firewall' && (
            <FirewallScreen onBack={() => setDeviceScreen('hub')} />
          )}
          {tab === 'apps' && deviceScreen === 'trackers' && (
            <TrackersScreen onBack={() => setDeviceScreen('hub')} />
          )}
          {tab === 'apps' && deviceScreen === 'harness' && (
            <HarnessScreen
              onBack={() => setDeviceScreen('hub')}
              rootzPro={rootzPro}
              onOpenPricing={openPricing}
            />
          )}
          {tab === 'apps' && deviceScreen === 'cleanup' && (
            <CleanupScreen onBack={() => setDeviceScreen('hub')} />
          )}
          {tab === 'apps' && deviceScreen === 'corpses' && (
            <CorpseFinderScreen onBack={() => setDeviceScreen('hub')} />
          )}
          {tab === 'apps' && deviceScreen === 'privacy' && (
            <PrivacyLockdownScreen onBack={() => setDeviceScreen('hub')} />
          )}
          {tab === 'apps' && deviceScreen === 'files' && (
            <FilesScreen onBack={() => setDeviceScreen('hub')} />
          )}
          {tab === 'apps' && deviceScreen === 'terminal' && (
            <TerminalScreen
              accountNumber={accountNumber}
              onBack={() => setDeviceScreen('hub')}
              onOpenPricing={openPricing}
              onBeacon={recordBeacon}
            />
          )}
          {tab === 'apps' && deviceScreen === 'guardian' && (
            <GuardianScreen
              accountNumber={accountNumber}
              onBack={() => setDeviceScreen('hub')}
            />
          )}
          {tab === 'apps' && deviceScreen === 'guardian_apps' && (
            <GuardianAppsScreen
              accountNumber={accountNumber}
              onBack={() => setDeviceScreen('hub')}
            />
          )}
          {tab === 'apps' && deviceScreen === 'guardian_consent' && (
            <GuardianConsentScreen
              accountNumber={accountNumber}
              onBack={() => setDeviceScreen('hub')}
              onBeacon={recordBeacon}
            />
          )}
          {tab === 'apps' && deviceScreen === 'guardian_media' && (
            <GuardianMediaScreen
              accountNumber={accountNumber}
              onBack={() => setDeviceScreen('hub')}
              onOpenPricing={openPricing}
              onBeacon={recordBeacon}
            />
          )}
          {tab === 'apps' && deviceScreen === 'guardian_setup' && (
            <GuardianSetupScreen onBack={() => setDeviceScreen('hub')} />
          )}
          </ScrollView>
          )}
        </View>

        {/* The dock (owner order 2026-12-20: the Account TAB is REMOVED;
            the account surface is the header profile modal). AMENDED
            2026-12-28 — the owner ordered the 4th Concierge tab (the web
            right-side panel's chat client); a fresh owner order supersedes
            the 3-tab line. New features still become Device-hub tiles. */}
        {/* THE NAV MAKEOVER (owner order 2026-12-27: the square corners
            die): the M3 floating dock — rounded-m3xl, margined off the
            screen edges, elevated (Android native shadow) above the
            pattern field, which flows beneath it and through the bottom
            inset. */}
        {/* THE DOCK WRAPPER (owner order 2027-01-01: "the navbar is
            stretched tall, because of the CENTER (Concierge) button —
            reduce the height of the navbar (back to normal) while letting
            the center button 'float' over" + "the CENTER should be solid
            color"): the bar itself is back to the normal tab height (the
            featured cell no longer adds height/margin); the transparent
            paddingTop band above it is the floating button's touchable
            overflow area — the featured Pressable is a sibling of the bar
            with elevation 8 (draws over the bar's 6). */}
        <View className="mx-3 mb-2" style={{ paddingTop: 16 }}>
          <View
            className="flex-row items-end rounded-m3xl border border-consoleLine bg-surfaceContainerHigh px-1 py-1.5"
            style={{ elevation: 6 }}>
            <TabButton label={t('tab_scan')} icon="scan" active={tab === 'scan'} onPress={() => setTab('scan')} />
            <TabButton label={t('tab_device')} icon="devices" active={tab === 'device'} onPress={() => { setTab('device'); setDeviceScreen('hub'); }} />
            {/* the featured Concierge slot (flex 1.8 — the ring's horizontal
                clearance); the button itself floats above the bar. */}
            <View style={{ flex: 1.8 }} />
            <TabButton label={t('tab_files')} icon="discover" active={tab === 'explore'} onPress={() => { setTab('explore'); setDeviceScreen('hub'); }} />
            <TabButton label={t('tab_apps')} icon="apps" active={tab === 'apps'} onPress={() => { setTab('apps'); setDeviceScreen('hub'); }} />
          </View>
          <TabButton label={t('tab_concierge')} icon="concierge" active={tab === 'concierge'} onPress={() => setTab('concierge')} onLongPress={() => setVoiceOpen(true)} featured />
        </View>

        <Modal
          visible={accountOpen}
          animationType="slide"
          onRequestClose={() => setAccountOpen(false)}
        >
          <SafeAreaView className="flex-1 bg-pPage" edges={['top', 'bottom']}>
            {/* flat base + pattern (NO body gradient — owner order); the
                page background follows the OS theme (--page-*), the
                components ride the fixed console ladder. */}
            <Image
              source={scheme === 'dark' ? patternDark : patternLight}
              style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
              resizeMode="repeat"
            />
            <View className="flex-row items-center justify-between border-b border-consoleLine bg-surfaceContainer px-5 pb-3 pt-5">
              {/* The console header band (web header twin): dark console
                  in both themes + the neon bottom hairline. */}
              <Text className="font-display text-titleLarge uppercase text-consoleInk">{t('account_title')}</Text>
              <TouchableOpacity
                className="px-3 py-2"
                onPress={() => setAccountOpen(false)}
              >
                <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">{t('account_done')}</Text>
              </TouchableOpacity>
              <View className="absolute bottom-0 left-0 right-0 h-[2px] flex-row">
                <View className="flex-1 bg-cyberYellow" />
                <View className="flex-1 bg-cyberCyan" />
                <View className="flex-1 bg-primary" />
              </View>
            </View>
            <ScrollView className="flex-1" contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 20, paddingBottom: 32 }}>
              <AccountPanels
                accountNumber={accountNumber}
                onAccountChange={persistAccount}
                guruBalance={guruBalance}
                planDays={planDays}
                textSize={conciergeTextSize}
                onTextSizeChange={changeConciergeTextSize}
                onOpenGuruTopUp={() => { setAccountOpen(false); setGuruTopUpOpen(true); }}
                onUsageConsentChange={(on) => {
                  usageConsentRef.current = on;
                }}
                onBeacon={recordBeacon}
                funnelEnabled={funnelEnabled}
                onOpenPricing={openPricing}
              />
              {/* Owner order 2026-12-20: the Account TAB is gone; the
                  profile modal absorbs the tab's panels — Invite,
                  Backups, Devices — in the tab's order. */}
              <InvitePanel accountNumber={accountNumber} />
              {/* Owner orders 2026-12-31: the Rewards screen — the
                  badge & stars grid (the web /rewards twin) — reached
                  from the Profile/Account screen; the full-screen
                  modal, the GURU History / Theme Selector pattern. */}
              <Panel title={t('badges_panel_title')}>
                <ToolRow
                  name={t('badges_row_label')}
                  desc={t('badges_row_desc')}
                  onPress={() => setRewardsOpen(true)}
                />
              </Panel>
              <BackupsPanels accountNumber={accountNumber} />
              <DevicesPanels
                devices={pairedDevices}
                onPair={() => openQrScan(true)}
                onRemove={removeDevice}
              />
              {/* The update "later" home (owner-approved placement
                  2026-12-20: Profile modal): version + manual check.
                  App-about meta, not a device feature — hence here, not
                  a hub tile. */}
              <Panel title={t('about_title')}>
                <ToolRow
                  name={t('about_check_updates')}
                  desc={versionLine || t('about_version_dash')}
                  note={checkNote || undefined}
                  onPress={manualUpdateCheck}
                />
                {/* Owner order 2026-12-27 ("why is Check for updates the
                    ONLY thing in About?") + the queued social-centers
                    rider: About now carries the project surface — open
                    source, the website, and the TWO social centers
                    (Discord + X; Telegram stays banned). External
                    links are NOT payment links (r.15 governs payment
                    only); plain Linking rows. */}
                <ToolRow
                  name={t('about_opensource')}
                  desc="github.com/nyusternie/rootmyandroid"
                  onPress={() => openInAppBrowser('https://github.com/nyusternie/rootmyandroid')}
                />
                <ToolRow
                  name={t('about_website')}
                  desc="rootmyandroid.com"
                  onPress={() => openInAppBrowser('https://rootmyandroid.com')}
                />
                {/* Owner order 2026-12-31: the /why gallery of solutions
                    (the web's Why Root? resource) linked from the About
                    section, beside the social links. */}
                <ToolRow
                  name={t('about_why')}
                  desc="rootmyandroid.com/why"
                  onPress={() => openInAppBrowser('https://rootmyandroid.com/why')}
                />
                <ToolRow
                  name={t('about_community')}
                  desc="Discord · discord.gg/deMmHtTJ8t"
                  onPress={() => openInAppBrowser('https://discord.gg/deMmHtTJ8t')}
                />
                <ToolRow
                  name={t('about_community')}
                  desc="X · x.com/RootMyAndroid_"
                  onPress={() => openInAppBrowser('https://x.com/RootMyAndroid_')}
                />
              </Panel>
              {/* Owner order 2026-12-27: with an account signed in, the
                  create/top-up block is the modal's LAST section —
                  after About (with none signed in, AccountPanels renders
                  it FIRST instead). */}
              {accountNumber ? (
                <CreateTopUpBlock accountNumber={accountNumber} onAccountChange={persistAccount} onBeacon={recordBeacon} />
              ) : null}
            </ScrollView>
          </SafeAreaView>
        </Modal>

        {/* The scan-report funnel's Pricing screen (owner rulings
            2026-12-30: "PRICING SCREEN WITH ALL 4 OPTIONS", "FEWER
            SCREENS THE BETTER, DIRECT PAYPAL BUTTONS ARE IDEAL", "THIS
            PAGE SHOULD BE LINKED TO DIRECTLY FROM THE FREE SCAN
            REPORT"): full-screen modal (the Account / GURU History
            pattern), opened from the report block, the Account modal
            plan rows and the Concierge intents — non-Play installs only
            (the funnelEnabled gate). */}
        <Modal visible={pricingOpen} animationType="slide" onRequestClose={() => setPricingOpen(false)}>
          <SafeAreaView className="flex-1 bg-pPage" edges={['top', 'bottom']}>
            <Image
              source={scheme === 'dark' ? patternDark : patternLight}
              style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
              resizeMode="repeat"
            />
            <View className="flex-row items-center justify-between border-b border-consoleLine bg-surfaceContainer px-5 pb-3 pt-5">
              <Text className="font-display text-titleLarge uppercase text-consoleInk">{t('pricing_title')}</Text>
              <TouchableOpacity className="px-3 py-2" onPress={() => setPricingOpen(false)}>
                <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">{t('plan_sheet_close')}</Text>
              </TouchableOpacity>
              <View className="absolute bottom-0 left-0 right-0 h-[2px] flex-row">
                <View className="flex-1 bg-cyberYellow" />
                <View className="flex-1 bg-cyberCyan" />
                <View className="flex-1 bg-primary" />
              </View>
            </View>
            <ScrollView className="flex-1" contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 20, paddingBottom: 32 }}>
              <PricingScreen
                accountNumber={accountNumber}
                coverage={planCoverage}
                onOpenAccount={() => { setPricingOpen(false); setAccountOpen(true); }}
                onOpenScan={() => { setPricingOpen(false); setTab('scan'); }}
                onBeacon={recordBeacon}
              />
            </ScrollView>
          </SafeAreaView>
        </Modal>

        {/* The in-app GURU Energy top-up screen (owner order 2027-01-01:
            "I DO NOT WANT TO SEND MOBILE USER TO OUR WEBSITE TO PURCHASE
            GURU, PLEASE CREATE A NEW 'GURU TOP-UP' SCREEN, WITH CRYPTO
            ONLY" + the title "GURU Energy"). Full-screen modal (the
            Account / Pricing pattern). */}
        <Modal visible={guruTopUpOpen} animationType="slide" onRequestClose={() => setGuruTopUpOpen(false)}>
          <SafeAreaView className="flex-1 bg-pPage" edges={['top', 'bottom']}>
            <Image
              source={scheme === 'dark' ? patternDark : patternLight}
              style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
              resizeMode="repeat"
            />
            <View className="flex-row items-center justify-between border-b border-consoleLine bg-surfaceContainer px-5 pb-3 pt-5">
              <Text className="font-display text-titleLarge uppercase text-consoleInk">{t('guru_topup_title')}</Text>
              <TouchableOpacity className="px-3 py-2" onPress={() => setGuruTopUpOpen(false)}>
                <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">{t('plan_sheet_close')}</Text>
              </TouchableOpacity>
              <View className="absolute bottom-0 left-0 right-0 h-[2px] flex-row">
                <View className="flex-1 bg-cyberYellow" />
                <View className="flex-1 bg-cyberCyan" />
                <View className="flex-1 bg-primary" />
              </View>
            </View>
            <ScrollView className="flex-1" contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 20, paddingBottom: 32 }}>
              <GuruTopUpScreen
                accountNumber={accountNumber}
                guruBalance={guruBalance}
                onOpenAccount={() => { setGuruTopUpOpen(false); setAccountOpen(true); }}
                onBeacon={recordBeacon}
              />
            </ScrollView>
          </SafeAreaView>
        </Modal>

        {/* The PayPal return-detection bottom sheet (owner ruling
            2026-12-30: the account screen / foreground check detects a
            recent payment and shows a clear notification). */}
        {paySheet ? (
          <Modal visible transparent animationType="slide" onRequestClose={dismissPaySheet}>
            <PaymentSheet
              kind={paySheet.kind}
              planLabel={paySheet.kind === 'confirmed' ? paySheet.planLabel : undefined}
              days={paySheet.kind === 'confirmed' ? paySheet.days : undefined}
              onFinish={
                paySheet.kind === 'pending'
                  ? () => {
                      const order = paySheet.order;
                      setPaySheet(null);
                      // The expiry rule (owner ruling 2027-01-01 §5): the
                      // Finish button ALWAYS re-runs checkout for a FRESH
                      // order — the stored approve URL is never re-opened.
                      const apiPlan = apiPlanIdForPending(order.plan);
                      if (!apiPlan) return;
                      void (async () => {
                        const outcome = await startPaypalCheckout(
                          accountNumber,
                          apiPlan,
                          order.label || order.plan,
                        );
                        if (!outcome.ok) return;
                        try {
                          await AuditModule?.setPref?.(
                            PREF_PENDING_ORDER,
                            serializePendingOrder({ ...outcome.checkout.pending, plan: order.plan }),
                          );
                        } catch {}
                        try {
                          await Linking.openURL(outcome.checkout.approveUrl);
                        } catch {}
                      })();
                    }
                  : undefined
              }
              onDismiss={dismissPaySheet}
            />
          </Modal>
        ) : null}

        {/* In-app update sheet (consent-first): renders only when a newer
            non-skipped release was found. */}
        {update && updateSheetOpen ? (
          <UpdateSheet
            release={update}
            phase={updatePhase}
            message={updateMsg}
            onUpgrade={upgradeNow}
            onSkip={skipThisVersion}
            onDismiss={dismissUpdateSheet}
          />
        ) : null}

        {/* The GURU History (owner order 2026-12-28): the header GURU
            chip's usage/billing history — the platform's first ledger
            surface (POST /v1/guru: balance + the 20 most recent
            guru_ledger rows). Renders only with a signed-in account. */}
        <Modal
          visible={statementOpen && !!accountNumber}
          animationType="slide"
          onRequestClose={() => setStatementOpen(false)}
        >
          <GuruStatementScreen
            accountNumber={accountNumber}
            onClose={() => setStatementOpen(false)}
            onOpenTopUp={() => { setStatementOpen(false); setGuruTopUpOpen(true); }}
          />
        </Modal>

        {/* The Rewards screen (owner orders 2026-12-31): the badge &
            stars grid — the full-screen modal (the Account / GURU
            History pattern), opened from the Account modal. Renders
            only with a signed-in account. */}
        <Modal
          visible={rewardsOpen && !!accountNumber}
          animationType="slide"
          onRequestClose={() => setRewardsOpen(false)}
        >
          <RewardsScreen
            accountNumber={accountNumber}
            referralCode={referralCode}
            onClose={() => setRewardsOpen(false)}
            onBeacon={recordBeacon}
          />
        </Modal>

        {/* QR scanner modal — camera preview + decoded value footer. The
            native view starts the camera on attach and stops on detach.
            SafeAreaView: like the Account modal, the scanner is its own
            full-screen window (edge-to-edge builds draw under the system
            bars) — without it the camera bleeds into the status bar
            (owner report 2026-11-15: "top of the camera screen is bleeding
            into the system's UI"). */}
        <VoiceSheet
          visible={voiceOpen}
          onClose={() => setVoiceOpen(false)}
          onText={(text) => {
            setVoiceOpen(false);
            setVoiceDraft(text);
            setTab('concierge');
          }}
        />

        <Modal visible={qrOpen} animationType="fade" onRequestClose={() => setQrOpen(false)}>
          <SafeAreaView className="flex-1 bg-pPage" edges={['top', 'bottom']}>
            <View className="flex-row items-center justify-between border-b border-consoleLine bg-surfaceContainer px-5 pb-3 pt-5">
              <Text className="font-display text-titleLarge uppercase text-consoleInk">
                {qrPairing ? t('qr_pair_title') : t('qr_scan_title')}
              </Text>
              <TouchableOpacity className="px-3 py-2" onPress={() => setQrOpen(false)}>
                <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">{t('qr_close')}</Text>
              </TouchableOpacity>
              <View className="absolute bottom-0 left-0 right-0 h-[2px] flex-row">
                <View className="flex-1 bg-cyberYellow" />
                <View className="flex-1 bg-cyberCyan" />
                <View className="flex-1 bg-primary" />
              </View>
            </View>
            <View className="flex-1">
              <RQrScanView style={{ flex: 1 }} />
            </View>
            <View className="border-t border-consoleLine bg-surfaceContainer p-5">
              {smarthubClaim ? (
                <>
                  <Text className="font-mono text-labelSmall uppercase text-consoleDim">SmartHub</Text>
                  <Text className="mt-1 font-mono text-bodySmall text-consoleInk" selectable>
                    {smarthubClaim.status === 'claiming'
                      ? t('smarthub_connecting')
                      : smarthubClaim.status === 'done'
                        ? t('smarthub_connected', {
                            masked: smarthubClaim.masked,
                            devices: String(smarthubClaim.devices),
                          })
                        : smarthubClaim.error === 'no_account'
                          ? t('smarthub_no_account')
                          : t('smarthub_connect_error', { error: smarthubClaim.error })}
                  </Text>
                </>
              ) : qrResult ? (
                <>
                  <Text className="font-mono text-labelSmall uppercase text-consoleDim">{t('qr_scanned')}</Text>
                  <Text className="mt-1 font-mono text-bodySmall text-consoleInk" selectable>
                    {qrResult}
                  </Text>
                  {qrPairing ? (
                    <>
                      <PrimaryButton label={t('qr_save')} onPress={pairDevice} />
                      <Text className="mt-2 text-bodySmall text-consoleDim">
                        {t('qr_saved_note')}
                      </Text>
                    </>
                  ) : (
                    <Text className="mt-2 text-bodySmall text-consoleDim">
                      {t('qr_decode_note')}
                    </Text>
                  )}
                </>
              ) : (
                <Text className="text-bodyMedium text-consoleDim">
                  {t('qr_hint')}
                </Text>
              )}
            </View>
          </SafeAreaView>
        </Modal>

        {/* The app-wide in-app browser (owner order 2027-01-02: ALL
            links open in our own embedded browser — the Explore
            WebBrowserModal host). Every screen routes here via
            openInAppBrowser (the guides, /why, privacy, About rows,
            app pages). Payment surfaces stay on the system browser. */}
        {browserUrl ? (
          <WebBrowserModal url={browserUrl} onClose={() => setBrowserUrl(null)} />
        ) : null}

        {/* First-crash telemetry consent sheet (posture A — rendered
            ONLY after an abnormal close with consent still off; both
            boxes start unchecked, the user actively ticks). */}
        {telemetrySheetOpen && (
          <TelemetryConsentSheet
            onApply={applyTelemetryConsent}
            onCancel={() => {
              setTelemetrySheetOpen(false);
              sessionAskRef.current = true;
            }}
          />
        )}

        {/* One-shot share prompt — shown at most once ever, only after a
            completed scan, and any dismissal is final (see
            handleScanComplete). */}
        {shareSheetOpen && (
          <ShareSheet
            referralCode={referralCode}
            onShare={() => sink.record('share_clicked')}
            onDone={() => {
              setShareSheetOpen(false);
              sink.record('share_dismissed');
            }}
          />
        )}
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

export default App;
