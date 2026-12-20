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
 * HUB SHELL (owner order 2026-11-29): the fixed 4-tab layout — Scan ·
 * Device · Files · Account. New features land as tiles of the Device hub
 * (screens/DeviceHubScreen.tsx), never as new tabs. The Account modal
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
import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AppState,
  DeviceEventEmitter,
  Modal,
  NativeModules,
  ScrollView,
  StatusBar,
  Text,
  TouchableOpacity,
  useColorScheme,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
// Vector icons (react-native-svg): SU-robot brand glyph + web-footer
// stroke family, shared theme colors.
import { BrandIcon, QrIcon, UserIcon } from './icons';
import { RQrScanView } from './qr-scan-view';
// Build-flavor flag (F-Droid policy; r.16 truthful posture): the fdroid
// flavor resolves this to IS_FDROID_BUILD=true via metro.config.js and the
// billing/PRO surface below disappears — no billing UI ships in the app
// (r.14); the state is real, not free, with plain-text web direction
// (r.15). Appstore/sideload builds keep the base module (false).
import { IS_FDROID_BUILD } from './build-flavor';
// The shared design system + module casts + hooks (hub-shell split
// 2026-11-29): Panel/Row/Badge/ConfirmSheet/…, the Guru chip, the
// 4-tab type, the pref helpers.
import {
  API_BASE,
  BillingChip,
  PREF_ACCOUNT,
  PREF_DEVICES,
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
import { DeviceHubScreen } from './screens/DeviceHubScreen';
import { AppManagerScreen } from './screens/AppManagerScreen';
import { ComponentsScreen } from './screens/ComponentsScreen';
import { FirewallScreen } from './screens/FirewallScreen';
import { TrackersScreen } from './screens/TrackersScreen';
import { PrivacyLockdownScreen } from './screens/PrivacyLockdownScreen';
import { CleanupScreen } from './screens/CleanupScreen';
import { CorpseFinderScreen } from './screens/CorpseFinderScreen';
import { RootRomScreen } from './screens/RootRomScreen';
import { FilesScreen } from './screens/FilesScreen';
import { AccountPanels, BackupsPanels, DevicesPanels, InvitePanel } from './screens/AccountScreens';
import { AuditModule } from './shared';
import { formatGuruBalance, formatPlanDays, parseAccountState } from './apps';
// First-party telemetry (rulings 2026-12-15): pure sink + consent state
// + the first-crash classifier; the native side arms Sentry itself.
import {
  PREF_SESSION_MARKER,
  PREF_SHARE_PROMPT,
  PREF_TELEMETRY_CRASH,
  appOpenDetail,
  classifyStartup,
  createTelemetrySink,
  readUsageConsent,
  shouldAskForShare,
  writeUsageConsent,
} from './telemetry';

function App() {
  // M3 scheme (owner ruling 2026-12-01): the shell follows the OS light/
  // dark setting; useM3 gives the JS-side role values (status bar tint,
  // header icon strokes).
  const scheme = useColorScheme();
  const m3 = useM3();
  const [tab, setTab] = useState<Tab>('scan');
  const [accountOpen, setAccountOpen] = useState(false);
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
  // Device-tab sub-screen (hub-shell split 2026-11-29): 'hub' is the
  // feature grid; the tiles open the full screens below.
  const [deviceScreen, setDeviceScreen] = useState<DeviceScreen>('hub');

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
  const sessionAskRef = useRef(false);
  const usageConsentRef = useRef(false);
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
      }),
    []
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
        if (cls === 'crash' && crashConsent !== '1') setTelemetrySheetOpen(true);
      }
    })();
    return () => {
      cancelled = true;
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
    if (tab === 'device' && deviceScreen !== 'hub') sink.record('tool_launch', deviceScreen);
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

  useEffect(() => {
    if (!accountNumber) {
      setGuruBalance(null);
      setPlanDays(null);
      setReferralCode(null);
      return;
    }
    let cancelled = false;
    fetch(`${API_BASE}/accounts/${encodeURIComponent(accountNumber)}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((body) => {
        const state = parseAccountState(body);
        if (!cancelled && state) {
          setGuruBalance(formatGuruBalance(state.guruBalanceMicro));
          setPlanDays(formatPlanDays(state));
          setReferralCode(state.referralCode);
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
    // Also refetch on account-modal transitions: the modal close (Done)
    // is the natural refresh point (post-checkout refresh rides the same
    // accountNumber dep once the web checkout returns to the app).
  }, [accountNumber, accountOpen]);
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
  }, []);

  // Stored form is DIGITS ONLY (the API normalizes too); display formatting
  // is applied by formatAccount at render time.
  const persistAccount = (raw: string) => {
    const digits = raw.replace(/\D/g, '').slice(0, 16);
    setAccountNumber(digits);
    AuditModule?.setPref?.(PREF_ACCOUNT, digits).catch(() => {});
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

  return (
    <SafeAreaProvider>
      {/* RN 0.88 types omit StatusBar's Android-only backgroundColor; spread-cast keeps the runtime behavior. */}
      <StatusBar barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'} {...({ backgroundColor: m3.surface } as object)} />
      <SafeAreaView className="flex-1 bg-surface" edges={['top', 'bottom']}>
        {/* M3 top app bar: a surfaceContainer band — M3 separates by
            tone, not by lines. */}
        <View className="flex-row items-center justify-between bg-surfaceContainer px-5 pb-3 pt-5">
          {/* Owner ruling 2026-11-13: the header shows the SU-robot brand
              icon instead of the wordmark — LARGER per owner follow-up. */}
          <BrandIcon size={36} />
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
            <BillingChip balance={guruBalance} onPress={() => setAccountOpen(true)} />
            <TouchableOpacity
              className="p-2"
              // Never pass the handler directly: the press EVENT would land
              // in `pairing` (truthy) and silently switch this header button
              // into save-as-device mode. Show-only here (pre-existing bug,
              // caught by tsc on an ungated tree, fixed 2026-11-28).
              onPress={() => { void openQrScan(); }}
              accessibilityLabel="Scan QR to sync with web"
            >
              <QrIcon color={m3.onSurface} size={20} />
            </TouchableOpacity>
            <TouchableOpacity
              className="p-2"
              onPress={() => setAccountOpen(true)}
              accessibilityLabel="Account"
            >
              <UserIcon color={m3.onSurface} size={20} />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView className="flex-1" contentContainerStyle={{ padding: 20, paddingBottom: 32 }}>
          {tab === 'scan' && <ScanScreen accountNumber={accountNumber} onAccountChange={persistAccount} onScanComplete={handleScanComplete} />}
          {tab === 'device' && deviceScreen === 'hub' && (
            <DeviceHubScreen
              onOpen={(s) => setDeviceScreen(s)}
              openTab={(t) => { if (t === 'account') setAccountOpen(true); else setTab(t); }}
              accountNumber={accountNumber}
            />
          )}
          {tab === 'device' && deviceScreen === 'apps' && (
            <AppManagerScreen onBack={() => setDeviceScreen('hub')} />
          )}
          {tab === 'device' && deviceScreen === 'components' && (
            <ComponentsScreen onBack={() => setDeviceScreen('hub')} />
          )}
          {tab === 'device' && deviceScreen === 'privacy' && (
            <PrivacyLockdownScreen onBack={() => setDeviceScreen('hub')} />
          )}
          {tab === 'device' && deviceScreen === 'firewall' && (
            <FirewallScreen onBack={() => setDeviceScreen('hub')} />
          )}
          {tab === 'device' && deviceScreen === 'trackers' && (
            <TrackersScreen onBack={() => setDeviceScreen('hub')} />
          )}
          {tab === 'device' && deviceScreen === 'cleanup' && (
            <CleanupScreen onBack={() => setDeviceScreen('hub')} />
          )}
          {tab === 'device' && deviceScreen === 'corpses' && (
            <CorpseFinderScreen onBack={() => setDeviceScreen('hub')} />
          )}
          {tab === 'device' && deviceScreen === 'rootrom' && (
            <RootRomScreen onBack={() => setDeviceScreen('hub')} openTab={(t) => { if (t === 'account') setAccountOpen(true); else setTab(t); }} />
          )}
          {tab === 'files' && <FilesScreen />}
        </ScrollView>

        {/* The 3-tab shell (owner order 2026-12-20: the Account TAB is
            REMOVED; the account surface is the header profile modal —
            opened by the GURU chip and the profile icon). New features
            become Device-hub tiles, never new tabs. */}
        {/* M3 navigation-bar band: surfaceContainer, no top border. */}
        <View className="flex-row bg-surfaceContainer">
          <TabButton label="Scan" icon="scan" active={tab === 'scan'} onPress={() => setTab('scan')} />
          <TabButton label="Device" icon="apps" active={tab === 'device'} onPress={() => { setTab('device'); setDeviceScreen('hub'); }} />
          <TabButton label="Files" icon="files" active={tab === 'files'} onPress={() => setTab('files')} />
        </View>

        <Modal
          visible={accountOpen}
          animationType="slide"
          onRequestClose={() => setAccountOpen(false)}
        >
          <SafeAreaView className="flex-1 bg-surface" edges={['top', 'bottom']}>
            <View className="flex-row items-center justify-between bg-surfaceContainer px-5 pb-3 pt-5">
              <Text className="text-titleLarge text-onSurface">Account</Text>
              <TouchableOpacity
                className="px-3 py-2"
                onPress={() => setAccountOpen(false)}
              >
                <Text className="text-labelLarge font-medium text-primary">Done</Text>
              </TouchableOpacity>
            </View>
            <ScrollView className="flex-1" contentContainerStyle={{ padding: 20, paddingBottom: 32 }}>
              <AccountPanels
                accountNumber={accountNumber}
                onAccountChange={persistAccount}
                guruBalance={guruBalance}
                planDays={planDays}
                onUsageConsentChange={(on) => {
                  usageConsentRef.current = on;
                }}
              />
              {/* Owner order 2026-12-20: the Account TAB is gone; the
                  profile modal absorbs the tab's panels — Invite,
                  Backups, Devices — in the tab's order. */}
              <InvitePanel accountNumber={accountNumber} />
              <BackupsPanels accountNumber={accountNumber} />
              <DevicesPanels
                devices={pairedDevices}
                onPair={() => openQrScan(true)}
                onRemove={removeDevice}
              />
            </ScrollView>
          </SafeAreaView>
        </Modal>

        {/* QR scanner modal — camera preview + decoded value footer. The
            native view starts the camera on attach and stops on detach.
            SafeAreaView: like the Account modal, the scanner is its own
            full-screen window (edge-to-edge builds draw under the system
            bars) — without it the camera bleeds into the status bar
            (owner report 2026-11-15: "top of the camera screen is bleeding
            into the system's UI"). */}
        <Modal visible={qrOpen} animationType="fade" onRequestClose={() => setQrOpen(false)}>
          <SafeAreaView className="flex-1 bg-surface" edges={['top', 'bottom']}>
            <View className="flex-row items-center justify-between bg-surfaceContainer px-5 pb-3 pt-5">
              <Text className="text-titleLarge text-onSurface">
                {qrPairing ? 'Pair a device' : 'Scan to sync with web'}
              </Text>
              <TouchableOpacity className="px-3 py-2" onPress={() => setQrOpen(false)}>
                <Text className="text-labelLarge font-medium text-primary">Close</Text>
              </TouchableOpacity>
            </View>
            <View className="flex-1">
              <RQrScanView style={{ flex: 1 }} />
            </View>
            <View className="bg-surfaceContainer p-5">
              {qrResult ? (
                <>
                  <Text className="text-labelSmall text-onSurfaceVariant">Scanned</Text>
                  <Text className="mt-1 font-mono text-bodySmall text-onSurface" selectable>
                    {qrResult}
                  </Text>
                  {qrPairing ? (
                    <>
                      <PrimaryButton label="Save as paired device" onPress={pairDevice} />
                      <Text className="mt-2 text-bodySmall text-onSurfaceVariant">
                        The device is stored on this phone. Nothing is uploaded.
                      </Text>
                    </>
                  ) : (
                    <Text className="mt-2 text-bodySmall text-onSurfaceVariant">
                      Decoded on-device. Use Account → Pair a new device to save a code as a
                      paired device.
                    </Text>
                  )}
                </>
              ) : (
                <Text className="text-bodyMedium text-onSurfaceVariant">
                  Point the camera at the QR code shown by the web client.
                </Text>
              )}
            </View>
          </SafeAreaView>
        </Modal>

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
