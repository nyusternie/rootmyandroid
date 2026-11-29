/**
 * Root My Android (Android edition) — device scan, paired Guardian devices,
 * encrypted backups, and tools.
 *
 * Dark, minimal UI matching rootmyandroid.com. Talks to the API at
 * rootmyandroid.com/v1. Backups are encrypted client-side with a user-held
 * key before upload; the API only ever sees ciphertext.
 *
 * Account lives behind the top-right header button (modal), not a tab.
 * The header carries the Guru⚡ balance chip (mock value until billing is
 * wired to the API — owner ruling 2026-11-13: billing is now inference-
 * based; the site brands the AI-usage balance "Guru Balance", USD).
 * The device scan and backup audit run for real via the native modules
 * (ScanModule + AuditModule) and the scan.ts rules engine; Devices and
 * Tools data is mocked for now; further API wiring comes from the /v1 API.
 *
 * Styled with NativeWind (tailwind.config.js ↔ rootzColors in
 * packages/shared/src/theme.ts).
 *
 * @format
 */

import './global.css';
import React, { useEffect, useRef, useState } from 'react';
import {
  DeviceEventEmitter,
  Linking,
  Modal,
  NativeModules,
  ScrollView,
  StatusBar,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

type Tab = 'scan' | 'devices' | 'apps' | 'backups' | 'tools';

// Shared Rootz/Guardian palette (packages/shared/src/theme.ts) — single
// source of truth for app + web colors (dynamic props only; static styling
// lives in NativeWind classes).
import { rootzColors as colors } from 'rootmyandroid-shared';
// Scan rules engine (scan.ts): same rules as the web /scan
// (apps/web/src/lib/scan-report.ts), fixture-tested in jest.
import {
  analyzeScan,
  bootloaderLabel,
  bootloaderTone,
  integrityTone,
  parseGetprop,
  type ScanResult,
} from './scan';
// App Manager pure logic (apps.ts): types + fixture-tested rootzd JSON
// parsers, search/sort/summary/uninstall-eligibility helpers.
import {
  NEVER_DISABLE_SYSTEM,
  canDisable,
  canForceStop,
  canUninstall,
  dataBytesOf,
  filterApps,
  isBlocked,
  isBlockedVpn,
  isFamily,
  parseRootzdAppsJson,
  parseRootzdCleanupListJson,
  parseRootzdCleanupResultJson,
  parseRootzdCorpsesJson,
  parseRootzdDetailJson,
  parseRootzdFirewallList,
  parseVpnBlockedJson,
  parseVpnStatsJson,
  sortAppsByLabel,
  summarizeApps,
  topCacheApps,
  totalCacheBytes,
  totalCorpseBytes,
  type AppDetail,
  type AppEntry,
  type CleanupSizes,
  type CorpseEntry,
  type FirewallBlocked,
  type RootzdDetail,
  type RootzdSizes,
  type VpnStats,
} from './apps';
// Vector icons (react-native-svg): SU-robot brand glyph + web-footer
// stroke family, shared theme colors.
import { BrandIcon, NavIcon, QrIcon, UserIcon, type NavIconName } from './icons';
import { RQrScanView } from './qr-scan-view';
// Build-flavor flag (owner ruling 2026-11-13 — F-Droid policy): the fdroid
// flavor resolves this to IS_FDROID_BUILD=true via metro.config.js and the
// billing/PRO surface below disappears (everything free). Appstore/sideload
// builds keep the base module (false).
import { IS_FDROID_BUILD } from './build-flavor';
// Lottie wire-up demo (owner request 2026-11-13 — first of many
// animations): subtle brand-authored micro-animations beside each tab
// screen's title (owner follow-up: animations MUST BE subtle — small,
// slow; the big centered sweep was removed). Each asset is drawn to its
// tab: reticle sweep (scan), sync dots (devices), breathing shield
// (backups), blinking terminal cursor (tools).
import LottieView from 'lottie-react-native';
import scanSweep from './assets/scan-sweep.json';
import devicesTitle from './assets/devices-title.json';
import backupsTitle from './assets/backups-title.json';
import toolsTitle from './assets/tools-title.json';

/** Screen title with its subtle companion animation. The JSON import's
 * inferred object type matches Lottie's AnimationObject shape; the cast
 * keeps tsc happy without pulling the lib's internal types. */
function ScreenTitle({ title, animation }: { title: string; animation: object }) {
  return (
    <View className="mb-1.5 flex-row items-center gap-2">
      <Text className="text-2xl font-bold text-text">{title}</Text>
      <LottieView source={animation as never} autoPlay loop speed={0.6} style={{ width: 20, height: 20 }} />
    </View>
  );
}

/** Mock Guru Balance until billing is wired to the API — owner
 * ruling 2026-11-13: billing is now inference-based, displayed unit-less
 * with 6 decimals, last 4 superscript (value PEGGED TO USD). "Guru⚡"
 * matches the site's established "Guru Balance" vocabulary (balanceUsd,
 * pay-per-use with the price shown before each request). */
const MOCK_GURU_BALANCE_USD = '12.400000';

/**
 * Mock plan tiers (owner ruling 2026-11-05) until checkout is wired to the
 * API. Server-side source of truth: the MCP list_subscription_plans tool
 * and its REST equivalent. Guardian Angel features are cumulative — Pro
 * includes everything in Lite; Rootz Pro is a separate lane (no switching).
 */
const MOCK_PLANS = [
  {
    id: 'guardian-lite',
    label: 'Guardian Angel Lite',
    price: '$5',
    period: '30 days',
    features: ['Read apps', 'Read messages'],
  },
  {
    id: 'guardian-pro',
    label: 'Guardian Angel Pro',
    price: '$15',
    period: '30 days',
    features: [
      'Everything in Lite',
      'Read call logs',
      'View media',
      'View camera / video',
      'Real-time device monitoring',
      '"Smart" triggers (API-gated)',
    ],
  },
  {
    id: 'rootz-pro',
    label: 'Rootz Pro',
    price: '$15',
    period: '365 days',
    features: ['Terminal Editor', 'Log Analysis'],
  },
];

function App() {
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
  // button) or saves it as a paired device (Devices → Pair a new device).
  const [qrPairing, setQrPairing] = useState(false);

  // Account number (raw digits) — the only credential. Persisted in
  // app-private prefs so a restart does not lose it.
  const [accountNumber, setAccountNumber] = useState('');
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
      <StatusBar barStyle="light-content" {...({ backgroundColor: colors.bg } as object)} />
      <SafeAreaView className="flex-1 bg-bg" edges={['top', 'bottom']}>
        <View className="flex-row items-center justify-between border-b border-border px-5 pb-3 pt-5">
          {/* Owner ruling 2026-11-13: the header shows the SU-robot brand
              icon instead of the wordmark — LARGER per owner follow-up. */}
          <BrandIcon size={36} />
          {/* Owner rulings 2026-11-13: the Guru⚡ chip sits top-right (left
              of the profile button); the QR scanner button sits DIRECTLY
              left of the profile button; the profile button loses its
              border. */}
          <View className="flex-row items-center gap-2">
            {/* fdroid flavor: no billing chip — a mock balance display is a
                fake-payment surface; F-Droid builds show everything free
                (owner ruling 2026-11-13). */}
            {!IS_FDROID_BUILD && (
              <BillingChip balance={MOCK_GURU_BALANCE_USD} onPress={() => setAccountOpen(true)} />
            )}
            <TouchableOpacity
              className="p-2"
              // Never pass the handler directly: the press EVENT would land
              // in `pairing` (truthy) and silently switch this header button
              // into save-as-device mode. Show-only here (pre-existing bug,
              // caught by tsc on an ungated tree, fixed 2026-11-28).
              onPress={() => { void openQrScan(); }}
              accessibilityLabel="Scan QR to sync with web"
            >
              <QrIcon color={colors.accent} size={20} />
            </TouchableOpacity>
            <TouchableOpacity
              className="p-2"
              onPress={() => setAccountOpen(true)}
              accessibilityLabel="Account"
            >
              <UserIcon color={colors.accent} size={20} />
            </TouchableOpacity>
          </View>
        </View>

        <ScrollView className="flex-1" contentContainerStyle={{ padding: 20, paddingBottom: 32 }}>
          {tab === 'scan' && <ScanScreen accountNumber={accountNumber} onAccountChange={persistAccount} />}
          {tab === 'devices' && (
            <DevicesScreen
              devices={pairedDevices}
              onPair={() => openQrScan(true)}
              onRemove={removeDevice}
            />
          )}
          {tab === 'apps' && <AppsScreen />}
          {tab === 'backups' && <BackupsScreen accountNumber={accountNumber} />}
          {tab === 'tools' && (
            <ToolsScreen
              onOpenStorage={() => setTab('backups')}
              onOpenScan={() => setTab('scan')}
            />
          )}
        </ScrollView>

        <View className="flex-row border-t border-border bg-panel">
          <TabButton label="Scan" icon="scan" active={tab === 'scan'} onPress={() => setTab('scan')} />
          <TabButton label="Devices" icon="devices" active={tab === 'devices'} onPress={() => setTab('devices')} />
          <TabButton label="Apps" icon="apps" active={tab === 'apps'} onPress={() => setTab('apps')} />
          <TabButton label="Backups" icon="backups" active={tab === 'backups'} onPress={() => setTab('backups')} />
          <TabButton label="Tools" icon="tools" active={tab === 'tools'} onPress={() => setTab('tools')} />
        </View>

        <Modal
          visible={accountOpen}
          animationType="slide"
          onRequestClose={() => setAccountOpen(false)}
        >
          <SafeAreaView className="flex-1 bg-bg" edges={['top', 'bottom']}>
            <View className="flex-row items-center justify-between border-b border-border px-5 pb-3 pt-5">
              <Text className="text-xl font-bold text-text">Account</Text>
              <TouchableOpacity
                className="rounded-lg border border-accent px-3 py-1.5"
                onPress={() => setAccountOpen(false)}
              >
                <Text className="text-sm font-semibold text-accent">Done</Text>
              </TouchableOpacity>
            </View>
            <ScrollView className="flex-1" contentContainerStyle={{ padding: 20, paddingBottom: 32 }}>
              <AccountScreen accountNumber={accountNumber} onAccountChange={persistAccount} />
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
          <SafeAreaView className="flex-1 bg-bg" edges={['top', 'bottom']}>
            <View className="flex-row items-center justify-between border-b border-border px-5 pb-3 pt-5">
              <Text className="text-xl font-bold text-text">
                {qrPairing ? 'Pair a device' : 'Scan to sync with web'}
              </Text>
              <TouchableOpacity className="px-3 py-1.5" onPress={() => setQrOpen(false)}>
                <Text className="text-sm font-semibold text-accent">Close</Text>
              </TouchableOpacity>
            </View>
            <View className="flex-1">
              <RQrScanView style={{ flex: 1 }} />
            </View>
            <View className="border-t border-border bg-panel p-5">
              {qrResult ? (
                <>
                  <Text className="text-xs uppercase tracking-[0.14em] text-faint">Scanned</Text>
                  <Text className="mt-1 font-mono text-sm text-text" selectable>
                    {qrResult}
                  </Text>
                  {qrPairing ? (
                    <>
                      <PrimaryButton label="Save as paired device" onPress={pairDevice} />
                      <Text className="mt-2 text-xs leading-[17px] text-muted">
                        The device is stored on this phone. Nothing is uploaded.
                      </Text>
                    </>
                  ) : (
                    <Text className="mt-2 text-xs leading-[17px] text-muted">
                      Decoded on-device. Use Devices → Pair a new device to save a code as a
                      paired device.
                    </Text>
                  )}
                </>
              ) : (
                <Text className="text-sm leading-5 text-muted">
                  Point the camera at the QR code shown by the web client.
                </Text>
              )}
            </View>
          </SafeAreaView>
        </Modal>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

function BillingChip({ balance, onPress }: { balance: string; onPress: () => void }) {
  // Owner ruling 2026-11-13: 6 decimals, last 4 superscript AND RAISED —
  // nested Text sits on the shared baseline (bottom-aligned), so the pair
  // renders as a row View with items-start: both tops flush = the small
  // digits ride at the top of the number.
  const main = balance.slice(0, -4);
  const sup = balance.slice(-4);
  return (
    <TouchableOpacity className="mx-3.5 flex-1 flex-row items-center justify-center" onPress={onPress}>
      <Text className="mr-2 text-[10px] font-bold tracking-[1px] text-faint">Guru⚡</Text>
      <View className="flex-row items-start">
        <Text className="text-[13px] font-bold text-accent">{main}</Text>
        <Text className="mt-[1px] text-[8px] font-bold text-accent">{sup}</Text>
      </View>
    </TouchableOpacity>
  );
}

// Bottom-nav icons (owner request 2026-11-13: the text-only tabs were too
// flat and hard to tap — vector SVG icons give each tab height and a
// bigger touch target; owner follow-up: SVG icons, NOT emoji, all in the
// shared theme colors).
function TabButton({ label, icon, active, onPress }: { label: string; icon: NavIconName; active: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity
      className={`flex-1 items-center py-2 ${active ? 'border-t-2 border-accent' : ''}`}
      onPress={onPress}
    >
      <NavIcon name={icon} color={active ? colors.accent : colors.muted} size={22} />
      <Text className={`mt-0.5 text-[11px] font-medium ${active ? 'text-text' : 'text-muted'}`}>{label}</Text>
    </TouchableOpacity>
  );
}

function Panel({ title, children }: { title?: string; children: React.ReactNode }) {
  return (
    <View className="mb-4 rounded-xl border border-border bg-panel p-4">
      {title ? <Text className="mb-2.5 text-[15px] font-semibold text-text">{title}</Text> : null}
      {children}
    </View>
  );
}

function Row({ label, value, tone, wide }: { label: string; value: string; tone?: 'good' | 'warn'; wide?: boolean }) {
  const valueColor = tone === 'good' ? colors.good : tone === 'warn' ? colors.warn : colors.text;
  // wide: full-width stacked label + value — for long values (fingerprints)
  // that would wrap into a squeezed flex-row sliver.
  if (wide) {
    return (
      <View className="py-1.5">
        <Text className="text-sm text-muted">{label}</Text>
        <Text className="mt-0.5 text-sm font-medium" style={{ color: valueColor }} selectable>
          {value.replace(/([:/])/g, '$1\u200b')}
        </Text>
      </View>
    );
  }
  return (
    <View className="flex-row justify-between py-1.5">
      <Text className="text-sm text-muted">{label}</Text>
      <Text className="text-sm font-medium" style={{ color: valueColor }}>{value}</Text>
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
function ConfirmSheet({
  title,
  message,
  confirmLabel,
  destructive,
  onCancel,
  onConfirm,
}: {
  title: string;
  message: string;
  confirmLabel: string;
  destructive?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  const tone = destructive ? colors.danger : colors.accent;
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onCancel}>
      <View className="flex-1 justify-end bg-black/60">
        <TouchableOpacity className="flex-1" onPress={onCancel} accessibilityLabel="Dismiss confirmation" />
        <SafeAreaView className="rounded-t-2xl border-t border-border bg-bg px-5 pb-6 pt-4" edges={['bottom']}>
          <View className="mx-auto mb-3 h-1 w-10 rounded-full bg-border" />
          <Text className="text-lg font-bold text-text">{title}</Text>
          <Text className="mt-2 text-sm leading-5 text-muted">{message}</Text>
          <View className="mt-4 flex-row gap-3">
            <TouchableOpacity
              className="flex-1 items-center rounded-[10px] border border-border py-3"
              onPress={onCancel}
              accessibilityLabel="Cancel confirmation"
            >
              <Text className="text-base font-semibold text-muted">Cancel</Text>
            </TouchableOpacity>
            <TouchableOpacity
              className="flex-1 items-center rounded-[10px] border py-3"
              style={{ borderColor: tone }}
              onPress={onConfirm}
              accessibilityLabel={confirmLabel}
            >
              <Text className="text-base font-semibold" style={{ color: tone }}>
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
 * on sidecoin): a control that renders tappable but does nothing is a review
 * finding. A button without a handler renders inert (muted, bordered,
 * non-pressable) and carries a note saying why.
 */
function PrimaryButton({ label, onPress, note }: { label: string; onPress?: () => void; note?: string }) {
  const inert = typeof onPress !== 'function';
  return (
    <View>
      <TouchableOpacity
        className={`mt-1 items-center rounded-[10px] py-3.5 ${inert ? 'border border-border bg-panel' : 'bg-accent'}`}
        onPress={onPress}
        disabled={inert}
        accessibilityState={{ disabled: inert }}
      >
        <Text className={`text-base font-semibold ${inert ? 'text-muted' : 'text-white'}`}>{label}</Text>
      </TouchableOpacity>
      {note ? <Text className="mt-2 text-xs leading-[17px] text-faint">{note}</Text> : null}
    </View>
  );
}

/** Outlined secondary action — same inert rule as PrimaryButton. */
function GhostButton({ label, onPress, note }: { label: string; onPress?: () => void; note?: string }) {
  const inert = typeof onPress !== 'function';
  return (
    <View>
      <TouchableOpacity
        className="mt-3 items-center rounded-[10px] border border-border py-3.5"
        onPress={onPress}
        disabled={inert}
        accessibilityState={{ disabled: inert }}
      >
        <Text className={`text-base font-semibold ${inert ? 'text-muted' : 'text-text'}`}>{label}</Text>
      </TouchableOpacity>
      {note ? <Text className="mt-2 text-xs leading-[17px] text-faint">{note}</Text> : null}
    </View>
  );
}

function Badge({ label, pro }: { label: string; pro?: boolean }) {
  return (
    <Text
      className={`overflow-hidden rounded-md px-2 py-0.5 text-[11px] font-bold ${
        pro ? 'bg-accentDim text-accent' : 'bg-border text-muted'
      }`}
    >
      {label}
    </Text>
  );
}

type AuditPackageEntry = {
  package: string;
  label: string;
  allow_backup: boolean;
  system_app: boolean;
  target_sdk: number;
};

type AuditSnapshot = {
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

type AuditSummary = {
  participating: number;
  excluded: number;
  userApps: number;
  excludedLabels: string[];
};

// Native module (android/app/.../AuditModule.kt): PackageManager backup
// participation scan + persisted audit device id. Undefined under jest.
const AuditModule = NativeModules.AuditModule as {
  collectBackupAudit(): Promise<AuditSnapshot>;
  getDeviceId(): Promise<string>;
  getDeviceName(): Promise<string>;
  getStorage(): Promise<StorageInfo>;
  getHealth(): Promise<HealthInfo>;
  encryptBackup(plaintext: string): Promise<{ data_b64: string; size_bytes: number }>;
  getPref(key: string): Promise<string | null>;
  setPref(key: string, value: string): Promise<boolean>;
};

type HealthInfo = { level_percent: number; temperature_c: number; voltage_mv: number; health: string };

/** Preference keys (AuditModule SharedPreferences). */
const PREF_ACCOUNT = 'account_number';
const PREF_DEVICES = 'paired_devices';

type PairedDevice = { id: string; label: string; paired_at: string };

/** "1327 3076 2982 9434" for display; the raw digits are what we store. */
function formatAccount(raw: string): string {
  return raw.replace(/\s/g, '').replace(/(\d{4})(?=\d)/g, '$1 ');
}

/** Real battery snapshot for the Tools health row + a refresh action (the
 * row is tappable and re-reads the sticky battery broadcast). */
function useHealth(): [HealthInfo | null, () => void] {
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

type StorageInfo = { total_bytes: number; free_bytes: number; used_bytes: number };

/** Byte count → short human string (GB with one decimal, MB, then KB —
 * a 43 KB encrypted snapshot must not render as "0 MB"). */
function fmtBytes(n: number): string {
  if (n >= 1024 ** 3) return `${(n / 1024 ** 3).toFixed(1)} GB`;
  if (n >= 1024 ** 2) return `${(n / 1024 ** 2).toFixed(1)} MB`;
  if (n >= 1024) return `${Math.round(n / 1024)} KB`;
  return `${n} B`;
}

/** Real device storage (AuditModule.getStorage → StatFs). null until the
 * first read lands; callers render "—", never a placeholder number. */
function useStorage(): StorageInfo | null {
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

type RootzStatus = {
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
const RootzInstallerModule = NativeModules.RootzInstallerModule as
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

// Native module (android/app/.../AppsModule.kt): App Manager — installed
// inventory (read-only PackageManager), system App Info/uninstall intents,
// and the rootzd su lane (dedicated operations — read-only apps queries,
// the boundary-checked firewall/package-control writers, never raw shell
// lines — owner ruling 2026-11-28). Undefined under jest; every call is
// optional-chained.
const AppsModule = NativeModules.AppsModule as
  | {
      listApps(): Promise<AppEntry[]>;
      getAppDetail(pkg: string): Promise<AppDetail>;
      openAppInfo(pkg: string): Promise<boolean>;
      uninstallApp(pkg: string): Promise<boolean>;
      rootzdApps(): Promise<string>;
      rootzdAppDetail(pkg: string): Promise<string>;
      defaultLauncher(): Promise<string | null>;
      rootzdFirewallList(): Promise<string>;
      rootzdFirewallBlock(pkg: string): Promise<string>;
      rootzdFirewallAllow(pkg: string): Promise<string>;
      rootzdPkgDisable(pkg: string): Promise<string>;
      rootzdPkgEnable(pkg: string): Promise<string>;
      rootzdPkgStop(pkg: string): Promise<string>;
      rootzdCleanupList(): Promise<string>;
      rootzdCleanupClear(pkg: string): Promise<string>;
      rootzdCorpses(): Promise<string>;
    }
  | undefined;

// Native module (android/app/.../VpnFirewallModule.kt): the NON-ROOT
// firewall tier (owner order 2026-11-28). Persists the blocked list in
// app-private prefs, starts/stops the BlockedTrafficVpnService, reports
// live drain counters. String contracts parsed by the pure functions in
// apps.ts. Undefined under jest; every call is optional-chained.
const VpnFirewallModule = NativeModules.VpnFirewallModule as
  | {
      setBlocked(packages: string[]): Promise<string>;
      getBlocked(): Promise<string>;
      isRunning(): Promise<boolean>;
      stats(): Promise<string>;
      vpnConsentStatus(): Promise<string>;
    }
  | undefined;

function useRootzInstaller() {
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
      setMessage('The Rootz installer is not available in this build.');
      return;
    }
    setBusy(true);
    setMessage('');
    try {
      const result = await RootzInstallerModule.downloadAndInstall();
      setMessage(String(result));
    } catch (e: any) {
      setMessage(e?.message || 'Could not start the Rootz install.');
    } finally {
      setBusy(false);
      refresh();
    }
  };
  const open = async () => {
    try {
      await RootzInstallerModule?.openRootz?.();
    } catch (e: any) {
      setMessage(e?.message || 'Rootz is not installed yet.');
    }
  };
  return { status, busy, message, install, open, refresh };
}

// Native module (android/app/.../ScanModule.kt): raw device facts for the
// scan.ts rules engine. Undefined under jest.
const ScanModule = NativeModules.ScanModule as {
  collectScan(): Promise<{
    getpropText: string;
    suPath: string | null;
    rootPackages: string[];
  }>;
};

const API_BASE = 'https://rootmyandroid.com/v1';

function ScanScreen({ accountNumber, onAccountChange }: { accountNumber: string; onAccountChange: (raw: string) => void }) {
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  const [result, setResult] = useState<ScanResult | null>(null);
  const [auditing, setAuditing] = useState(false);
  const [audit, setAudit] = useState<AuditSummary | null>(null);
  const [auditError, setAuditError] = useState('');
  // The sync field edits the SHARED account number (persisted in prefs), so
  // an account created in the Account modal prefills here.
  const auditAccount = accountNumber ? formatAccount(accountNumber) : '';
  const setAuditAccount = onAccountChange;
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState('');
  const [syncOk, setSyncOk] = useState(false);
  // Device-properties filter (owner request 2026-11-13: the properties
  // list needs its own search — case-insensitive substring over key AND
  // value).
  const [propQuery, setPropQuery] = useState('');
  const auditSnapshot = useRef<AuditSnapshot | null>(null);

  // Real scan: raw device facts from the native ScanModule, mapped through
  // the scan.ts rules engine (same rules as the web /scan; absent values
  // render "unknown" — never a guess). READ-ONLY on the device.
  const runScan = async () => {
    if (scanning) return;
    setScanning(true);
    setScanError('');
    try {
      const raw = await ScanModule.collectScan();
      setResult(
        analyzeScan({
          getprop: parseGetprop(raw.getpropText ?? ''),
          suPath: raw.suPath ?? null,
          rootPackages: raw.rootPackages ?? [],
        }),
      );
    } catch (e: any) {
      setScanError(e?.message || 'Scan failed on this device.');
    } finally {
      setScanning(false);
    }
  };

  // Real scan: backup participation of every installed app, read from the OS.
  const runAudit = async () => {
    if (auditing) return;
    setAuditing(true);
    setAuditError('');
    setSyncMsg('');
    try {
      const snapshot = await AuditModule.collectBackupAudit();
      auditSnapshot.current = snapshot;
      const excludedLabels = snapshot.packages
        .filter((p) => !p.allow_backup && !p.system_app)
        .map((p) => p.label)
        .sort();
      setAudit({
        participating: snapshot.counts.participating,
        excluded: snapshot.counts.excluded,
        userApps: snapshot.counts.user_apps,
        excludedLabels,
      });
    } catch (e: any) {
      setAuditError(e?.message || 'Backup audit failed on this device.');
    } finally {
      setAuditing(false);
    }
  };

  // Sync the collected snapshot to the account as audit_type "backup".
  const syncAudit = async () => {
    if (syncing || !auditSnapshot.current) return;
    if (!/^\d{16}$/.test(accountNumber)) {
      setSyncOk(false);
      setSyncMsg('Enter the 16-digit account number.');
      return;
    }
    setSyncing(true);
    setSyncMsg('');
    try {
      const [deviceId, deviceName] = await Promise.all([
        AuditModule.getDeviceId(),
        AuditModule.getDeviceName(),
      ]);
      const res = await fetch(`${API_BASE}/device/audit`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          account_number: accountNumber,
          device_id: deviceId,
          audit_type: 'backup',
          device_name: deviceName,
          collected_at: new Date().toISOString(),
          snapshot: auditSnapshot.current,
        }),
      });
      const body = await res.json().catch(() => null);
      if (res.ok) {
        setSyncOk(true);
        setSyncMsg('Synced. The audit is on your account — view it at rootmyandroid.com/audit.');
      } else if (res.status === 404) {
        setSyncOk(false);
        setSyncMsg('Account not found. Check the number and try again.');
      } else if (res.status === 400) {
        setSyncOk(false);
        setSyncMsg('That does not look like a valid 16-digit account number.');
      } else {
        setSyncOk(false);
        setSyncMsg(body?.error || 'Could not sync the audit. Please try again.');
      }
    } catch {
      setSyncOk(false);
      setSyncMsg('Network error. Is the device online?');
    } finally {
      setSyncing(false);
    }
  };

  const propKeys = result
    ? Object.keys(result.props)
        .filter((k) => {
          if (!propQuery.trim()) return true;
          const q = propQuery.toLowerCase();
          return k.toLowerCase().includes(q) || result.props[k].toLowerCase().includes(q);
        })
        .sort()
    : [];

  return (
    <View>
      <ScreenTitle title="Device scan" animation={scanSweep} />
      <Text className="mb-4 text-sm leading-5 text-muted">
        Analyze this device to plan a root or upgrade. Scanning is free.
      </Text>
      <Panel title="Device">
        <Row label="Model" value={result?.model ?? '—'} />
        <Row label="Android" value={result?.android ?? '—'} />
        <Row label="Build" value={result?.build ?? '—'} />
        <Row
          label="Bootloader"
          value={result ? bootloaderLabel(result.bootloader) : '—'}
          tone={result ? bootloaderTone(result.bootloader) : undefined}
        />
        {result ? (
          <Text className="mt-1.5 text-xs leading-[17px] text-faint">
            verifiedbootstate={result.verifiedBootState}
            {result.oemUnlockAllowed === null
              ? ''
              : ` · oem_unlock_allowed=${result.oemUnlockAllowed ? 1 : 0}`}
            {'\n'}
            {result.bootloaderEvidence.join(' · ') || 'no bootloader props exposed'}
          </Text>
        ) : null}
      </Panel>
      <Panel title="Root status">
        <Row
          label="Rooted"
          value={result ? (result.rooted ? 'Yes' : 'No') : '—'}
          tone={result ? (result.rooted ? 'good' : 'warn') : undefined}
        />
        <Row
          label="Integrity"
          value={result?.integrity ?? '—'}
          tone={result ? integrityTone(result.integrity) : undefined}
        />
        {result && result.rootedEvidence.length > 0 ? (
          <Text className="mt-1.5 text-xs leading-[17px] text-faint">{result.rootedEvidence.join('\n')}</Text>
        ) : null}
        {result ? (
          <Text className="mt-1.5 text-xs leading-[17px] text-faint">
            Integrity is derived from bootloader state on-device — not a Play Integrity verdict.
          </Text>
        ) : null}
      </Panel>
      {result ? (
        <Panel title="Build details">
          <Row label="Manufacturer" value={result.manufacturer} />
          <Row label="Codename" value={result.codename} />
          <Row label="Brand" value={result.brand} />
          <Row label="Hardware" value={result.hardware} />
          <Row label="ABI" value={result.abi} />
          <Row label="Build tags" value={result.buildTags} />
          <Row
            label="Security patch"
            value={
              result.securityPatch
                ? `${result.securityPatch} (${result.patchAgeDays === null ? 'age unknown' : `${result.patchAgeDays} days old`})`
                : 'unknown'
            }
          />
          <Row label="Fingerprint" value={result.fingerprint} wide />
        </Panel>
      ) : null}
      <PrimaryButton label={scanning ? 'Scanning…' : 'Run scan'} onPress={runScan} />
      <Text className="mt-3.5 text-xs leading-[17px] text-faint">
        Scanning runs on-device. Nothing is sent until you choose to back up.
      </Text>
      {scanError ? <Text className="mt-2 text-xs leading-[17px]" style={{ color: colors.warn }}>{scanError}</Text> : null}
      {result ? (
        <Panel
          title={
            propQuery.trim()
              ? `Device properties (${propKeys.length} of ${Object.keys(result.props).length})`
              : `Device properties (${Object.keys(result.props).length})`
          }
        >
          {/* Owner request 2026-11-13: the properties list gets its own
              search + a formatting facelift — key left, value right-aligned,
              alternating row backgrounds. */}
          <TextInput
            className="mb-2 rounded-lg border border-border px-3 py-2.5 font-mono text-[13px] text-text"
            placeholder="Filter properties…"
            placeholderTextColor={colors.faint}
            autoCapitalize="none"
            autoCorrect={false}
            value={propQuery}
            onChangeText={setPropQuery}
          />
          {/* Fixed height so the list can't be squeezed away by sibling
              content (the Rootz app's measured layout lesson, 2026-11-09).
              nestedScrollEnabled: this ScrollView sits inside the tab's
              outer ScrollView — without it Android swallows the scroll
              gestures. */}
          <ScrollView
            className="border border-border bg-inset"
            nestedScrollEnabled
            style={{ height: 280 }}
          >
            {propKeys.map((k, i) => (
              <View key={k} className={`flex-row items-start px-2 py-[4px] ${i % 2 === 1 ? 'bg-panel' : ''}`}>
                <Text className="w-[45%] font-mono text-[10px] leading-[14px] text-faint" numberOfLines={1} selectable>
                  {k}
                </Text>
                <Text className="flex-1 text-right font-mono text-[10px] leading-[14px] text-muted" selectable>
                  {result.props[k]}
                </Text>
              </View>
            ))}
            {propKeys.length === 0 ? (
              <Text className="px-2 py-2 font-mono text-[10px] text-faint">No matching properties.</Text>
            ) : null}
          </ScrollView>
          <Text className="mt-2 text-xs leading-[17px] text-faint">
            Full getprop dump, read-only from the device. Nothing here leaves the phone.
          </Text>
        </Panel>
      ) : null}
      <Panel title="Backup audit">
        <Text className="mb-4 text-sm leading-5 text-muted">
          Which installed apps are covered by Android backup, and which opted
          out entirely. Read live from the OS — no root required.
        </Text>
        <PrimaryButton label={auditing ? 'Auditing…' : 'Run backup audit'} onPress={runAudit} />
        {auditError ? <Text className="mt-3.5 text-xs leading-[17px]" style={{ color: colors.warn }}>{auditError}</Text> : null}
        {audit ? (
          <View>
            <Row label="Participating in backup" value={String(audit.participating)} tone="good" />
            <Row label="Not covered at all" value={String(audit.excluded)} tone="warn" />
            <Row label="Third-party apps installed" value={String(audit.userApps)} />
            {audit.excludedLabels.length > 0 ? (
              <Text className="mt-3.5 text-xs leading-[17px] text-faint">
                Opted out of backup: {audit.excludedLabels.slice(0, 12).join(', ')}
                {audit.excludedLabels.length > 12 ? ` +${audit.excludedLabels.length - 12} more` : ''}
              </Text>
            ) : null}
            <Text className="mt-3.5 text-xs leading-[17px] text-faint">
              Sync this audit to your account number to see it at rootmyandroid.com/audit.
            </Text>
            <TextInput
              className="mb-1 mt-2 rounded-[10px] border border-border px-3.5 py-3 text-[15px] text-text"
              placeholder="1234 5678 9012 3456"
              placeholderTextColor={colors.faint}
              keyboardType="number-pad"
              autoCapitalize="none"
              autoCorrect={false}
              value={auditAccount}
              onChangeText={setAuditAccount}
            />
            <PrimaryButton label={syncing ? 'Syncing…' : 'Sync audit to account'} onPress={syncAudit} />
            {syncMsg ? (
              <Text className="mt-3.5 text-xs leading-[17px]" style={{ color: syncOk ? colors.good : colors.warn }}>{syncMsg}</Text>
            ) : null}
          </View>
        ) : null}
      </Panel>
    </View>
  );
}

function DevicesScreen({ devices, onPair, onRemove }: { devices: PairedDevice[]; onPair: () => void; onRemove: (id: string) => void }) {
  return (
    <View>
      <ScreenTitle title="Devices" animation={devicesTitle} />
      <Text className="mb-4 text-sm leading-5 text-muted">
        Devices paired on this phone. A pairing code is scanned with the
        camera and stored on the device — nothing is uploaded.
      </Text>
      <Panel title={`Paired devices (${devices.length})`}>
        {devices.length === 0 ? (
          <Text className="py-1 text-sm text-muted">
            No devices paired yet. Tap “Pair a new device” and scan the code
            shown by the device or web client.
          </Text>
        ) : (
          devices.map((d) => (
            <View key={d.id} className="flex-row items-center py-2">
              <View className="flex-1">
                <Text className="text-[15px] font-semibold text-text">{d.label}</Text>
                <Text className="mt-0.5 text-[13px] text-muted">
                  paired {new Date(d.paired_at).toLocaleDateString()}
                </Text>
              </View>
              <TouchableOpacity className="px-2 py-1" onPress={() => onRemove(d.id)}>
                <Text className="text-sm font-semibold" style={{ color: colors.warn }}>
                  Remove
                </Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </Panel>
      <PrimaryButton label="Pair a new device" onPress={onPair} />
      <Text className="mt-3.5 text-xs leading-[17px] text-faint">
        Pairing stores the scanned code in this app only. Remove a device to
        forget it.
      </Text>
    </View>
  );
}

function AccountScreen({ accountNumber, onAccountChange }: { accountNumber: string; onAccountChange: (raw: string) => void }) {
  const storage = useStorage();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [ok, setOk] = useState(false);

  // Real account creation: POST /v1/accounts returns a fresh 16-digit
  // number (no email, no personal data). The number is the only credential
  // and cannot be recovered — it is stored on this device.
  const createAccount = async () => {
    if (busy) return;
    setBusy(true);
    setMsg('');
    try {
      const res = await fetch(`${API_BASE}/accounts`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{}',
      });
      const body = await res.json().catch(() => null);
      if (res.ok && body?.account_number) {
        onAccountChange(String(body.account_number).replace(/\s/g, ''));
        setOk(true);
        setMsg('Account created. Write the number down — it cannot be recovered.');
      } else {
        setOk(false);
        setMsg(body?.error || 'Could not create an account. Try again.');
      }
    } catch {
      setOk(false);
      setMsg('Network error. Is the device online?');
    } finally {
      setBusy(false);
    }
  };

  // Real payment surface: the site's /account page issues the invoices
  // (crypto live). The app does not handle payment details.
  const openTopUp = () => {
    Linking.openURL('https://rootmyandroid.com/account').catch(() => {});
  };

  return (
    <View>
      <Text className="mb-4 text-sm leading-5 text-muted">
        Mullvad-style: a 16-digit account number, no email, no personal data.
      </Text>
      <Panel title="Your account">
        {/* Real stored number (or "—" when none exists yet) — never a
            transplanted literal (F-Droid gates 5 + 9). */}
        <Row label="Account number" value={accountNumber ? formatAccount(accountNumber) : '—'} wide={Boolean(accountNumber)} />
        <Row label="Device storage used" value={storage ? fmtBytes(storage.used_bytes) : '—'} />
      </Panel>
      <Text className="mb-3.5 mt-3.5 text-xs leading-[17px] text-faint">
        {accountNumber
          ? 'This number is the only credential — it cannot be recovered. It stays on this device.'
          : 'No account connected yet. Create one below, or enter your 16-digit number when syncing an audit from the Scan tab.'}
      </Text>
      {msg ? (
        <Text className="mb-3 text-xs leading-[17px]" style={{ color: ok ? colors.good : colors.warn }}>
          {msg}
        </Text>
      ) : null}
      {/* fdroid flavor: no billing surface at all — account facts only
          (owner ruling 2026-11-13: everything free on the F-Droid build). */}
      {IS_FDROID_BUILD ? (
        <Text className="mt-3.5 text-xs leading-[17px] text-faint">
          Everything is free on this build — no billing, no upsell (F-Droid
          edition).
        </Text>
      ) : (
        <>
          <Panel title="Plan time">
            <Row label="Balance" value="—" />
            <Row label="Renewal" value="None — top up anytime" />
          </Panel>
          {MOCK_PLANS.map((plan) => (
            <Panel key={plan.id} title={`${plan.label} — ${plan.price} / ${plan.period}`}>
              {plan.features.map((feature) => (
                <Row key={feature} label="•" value={feature} />
              ))}
            </Panel>
          ))}
          <PrimaryButton label="Top up — from $5" onPress={openTopUp} />
          <GhostButton label={busy ? 'Creating…' : 'Create new account'} onPress={createAccount} />
          <Text className="mt-3.5 text-xs leading-[17px] text-faint">
            Plans are top-up subscriptions: add time whenever you like — no
            auto-renewal, no stored card. Your account number is the only
            credential. Keep it safe — it cannot be recovered.
          </Text>
        </>
      )}
    </View>
  );
}

/** Row shape returned by POST /v1/backups/list (measured against the live
 * API 2026-11-20: created_at, device_label, kind, r2_key, size_bytes — there
 * is NO `id` field, so the R2 key is the list key). */
type BackupRow = {
  r2_key?: string;
  device_label?: string | null;
  kind?: string | null;
  size_bytes: number;
  created_at?: string;
};

/**
 * Backups: the payload (the backup-audit snapshot) is serialized and
 * encrypted with the Keystore-held AES-256-GCM key (AuditModule
 * .encryptBackup) BEFORE it leaves the app; the API stores only the
 * ciphertext in R2 (POST /v1/backups). The list comes back from
 * POST /v1/backups/list.
 */
function BackupsScreen({ accountNumber }: { accountNumber: string }) {
  const storage = useStorage();
  const [backups, setBackups] = useState<BackupRow[]>([]);
  const [used, setUsed] = useState<number | null>(null);
  const [limit, setLimit] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [ok, setOk] = useState(false);

  const refresh = async (account: string) => {
    const res = await fetch(`${API_BASE}/backups/list`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ account_number: account }),
    });
    const body = await res.json().catch(() => null);
    if (res.ok && body?.ok) {
      setBackups(Array.isArray(body.backups) ? body.backups : []);
      setUsed(typeof body.used_bytes === 'number' ? body.used_bytes : null);
      setLimit(typeof body.limit_bytes === 'number' ? body.limit_bytes : null);
    }
  };

  useEffect(() => {
    if (!/^\d{16}$/.test(accountNumber)) return;
    refresh(accountNumber).catch(() => {});
  }, [accountNumber]);

  const runBackup = async () => {
    if (busy) return;
    const account = accountNumber.replace(/\s/g, '');
    if (!/^\d{16}$/.test(account)) {
      setOk(false);
      setMsg('Create or enter an account number first (Account → Create new account).');
      return;
    }
    setBusy(true);
    setMsg('');
    try {
      const snapshot = await AuditModule.collectBackupAudit();
      const plaintext = JSON.stringify({ kind: 'backup', captured_at: new Date().toISOString(), snapshot });
      const enc = await AuditModule.encryptBackup(plaintext);
      const res = await fetch(`${API_BASE}/backups`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          account_number: account,
          device_label: await AuditModule.getDeviceName(),
          kind: 'backup',
          size_bytes: enc.size_bytes,
          data: enc.data_b64,
        }),
      });
      const body = await res.json().catch(() => null);
      if (res.ok) {
        setOk(true);
        setMsg('Backup stored — encrypted on this device before upload.');
        await refresh(account);
      } else {
        setOk(false);
        setMsg(body?.error === 'storage_limit' ? 'Storage limit reached for this account.' : body?.error || 'Backup upload failed.');
      }
    } catch (e: any) {
      setOk(false);
      setMsg(e?.message || 'Backup failed on this device.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View>
      <ScreenTitle title="Backups" animation={backupsTitle} />
      <Text className="mb-4 text-sm leading-5 text-muted">
        Encrypted on this device with a key only you hold. We can't read or
        recover them.
      </Text>
      <Panel title="Device storage">
        {/* Real StatFs figures (AuditModule.getStorage) — "—" until the
            read lands, never a transplanted placeholder (gate 5). */}
        <Row label="Used" value={storage ? fmtBytes(storage.used_bytes) : '—'} />
        <Row label="Free" value={storage ? fmtBytes(storage.free_bytes) : '—'} />
        <Row label="Total" value={storage ? fmtBytes(storage.total_bytes) : '—'} />
      </Panel>
      <Panel title={`Backups (${backups.length})`}>
        {used !== null ? (
          <Row label="Account storage" value={`${fmtBytes(used)}${limit ? ` of ${fmtBytes(limit)}` : ''}`} />
        ) : null}
        {backups.length === 0 ? (
          <Text className="py-1 text-sm text-muted">
            No backups yet. Tap “New backup” to encrypt this device's audit
            snapshot and store it on your account.
          </Text>
        ) : (
          backups.map((b, i) => (
            <View key={b.r2_key || String(i)} className="flex-row items-center py-2">
              <View className="flex-1">
                <Text className="text-[15px] font-semibold text-text">
                  {b.device_label || 'This device'}
                </Text>
                <Text className="mt-0.5 text-[13px] text-muted">
                  {fmtBytes(b.size_bytes)} · encrypted
                  {b.created_at ? ` · ${new Date(b.created_at).toLocaleDateString()}` : ''}
                </Text>
              </View>
            </View>
          ))
        )}
      </Panel>
      <PrimaryButton label={busy ? 'Encrypting…' : 'New backup'} onPress={runBackup} />
      {msg ? (
        <Text className="mt-3.5 text-xs leading-[17px]" style={{ color: ok ? colors.good : colors.warn }}>
          {msg}
        </Text>
      ) : null}
    </View>
  );
}

/**
 * Tool list row. F-Droid gate 10: a row without a handler renders disabled,
 * loses its "›" chevron (which promises navigation) and carries a note.
 */
function ToolRow({ name, desc, pro, onPress, note }: { name: string; desc: string; pro?: boolean; onPress?: () => void; note?: string }) {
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
          <Text className={`text-[15px] font-semibold ${enabled ? 'text-text' : 'text-muted'}`}>{name}</Text>
          {pro && !IS_FDROID_BUILD ? <Badge label="PRO" pro /> : null}
        </View>
        <Text className="mt-0.5 text-[13px] leading-[18px] text-muted">{desc}</Text>
        {note ? <Text className="mt-0.5 text-[11px] leading-[15px] text-faint">{note}</Text> : null}
      </View>
      {enabled ? <Text className="ml-3 text-[22px] text-faint">›</Text> : null}
    </TouchableOpacity>
  );
}

/** Opens a public page on rootmyandroid.com (guides are real pages in
 * apps/web/src/content/guides). */
const openSite = (path: string) => () => {
  Linking.openURL(`https://rootmyandroid.com${path}`).catch(() => {
    // No browser available — the row stays inert.
  });
};

/**
 * App Manager (owner order 2026-11-28 — first of the three next-build
 * features; ALL features live in the MAIN app, the Rootz app stays
 * minimal). Read-only inventory of every installed package from
 * PackageManager; per-app data/cache sizes come from rootzd over `su -c`
 * when root is available (rootzd `apps` subcommand — dedicated read-only
 * operation; the cleanup sibling arrives with the Disk Cleanup build).
 * Nothing is paywalled (owner ruling 2026-11-28) and no billing chip
 * renders here.
 *
 * Actions ride SYSTEM intents only: App Info opens the OS page, and
 * Uninstall opens the OS's own confirmation dialog — this app never
 * removes a package itself (repo rule 6 + CommandGuard: `pm uninstall`
 * is DESTRUCTIVE and this UI is the only sanctioned place an uninstall
 * can start, via the system dialog).
 */
function AppsScreen() {
  const [apps, setApps] = useState<AppEntry[] | null>(null);
  const [listFailed, setListFailed] = useState(false);
  const [sizes, setSizes] = useState<RootzdSizes | null>(null);
  const [sizesOk, setSizesOk] = useState(false);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState<AppEntry | null>(null);
  const [detail, setDetail] = useState<AppDetail | null>(null);
  const [detailSizes, setDetailSizes] = useState<RootzdDetail | null>(null);

  // Inventory: read-only PackageManager listing (Kotlin runs it on its
  // own thread). Reload also serves as the post-uninstall refresh.
  const reload = () => {
    Promise.resolve(AppsModule?.listApps?.())
      .then((list) => {
        if (Array.isArray(list)) {
          setApps(list);
          setListFailed(false);
        }
      })
      .catch(() => setListFailed(true));
  };
  useEffect(() => {
    reload();
  }, []);

  // Root-tier sizes: one rootzd read-only call on mount. No root or no
  // rootzd → honest "unknown" sizes everywhere, never invented numbers.
  // `sizesTried` gates the retry row: the first su call pops Magisk's
  // superuser prompt with a 10 s watchdog — if the holder grants after
  // the watchdog fired, the retry row re-runs the read-only query.
  const [sizesTried, setSizesTried] = useState(false);
  const loadSizes = () => {
    setSizesTried(true);
    Promise.resolve(AppsModule?.rootzdApps?.())
      .then((out) => {
        const parsed = parseRootzdAppsJson(String(out ?? ''));
        if (parsed) {
          setSizes(parsed);
          setSizesOk(true);
        }
      })
      .catch(() => {});
  };
  useEffect(() => {
    loadSizes();
  }, []);

  // Root-tier firewall state (rootzd firewall list): which packages are
  // blocked from the network. Same su lane — rides the same Magisk-prompt
  // situation as loadSizes, so the retry row re-runs both.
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
  useEffect(() => {
    loadFw();
  }, []);

  // Default launcher (HOME category, plain PackageManager query — no
  // root needed): the Package Control boundary never disables it.
  const [launcher, setLauncher] = useState<string | null>(null);
  useEffect(() => {
    Promise.resolve(AppsModule?.defaultLauncher?.())
      .then((p) => {
        if (typeof p === 'string' && p.length > 0) setLauncher(p);
      })
      .catch(() => {});
  }, []);

  // NON-ROOT firewall tier (owner order 2026-11-28): the VpnService
  // blocklist. Used when the rootzd lane is unavailable (no root) — a
  // local VPN captures ONLY the blocked packages and drops their
  // packets. Read-only loads; all writes go through blockApp.
  const [vpnBlocked, setVpnBlocked] = useState<string[] | null>(null);
  const [vpnStats, setVpnStats] = useState<VpnStats | null>(null);
  const loadVpn = () => {
    Promise.resolve(VpnFirewallModule?.getBlocked?.())
      .then((out) => {
        const parsed = parseVpnBlockedJson(String(out ?? ''));
        if (parsed) setVpnBlocked(parsed);
      })
      .catch(() => {});
    Promise.resolve(VpnFirewallModule?.stats?.())
      .then((out) => {
        const parsed = parseVpnStatsJson(String(out ?? ''));
        if (parsed) setVpnStats(parsed);
      })
      .catch(() => {});
  };
  useEffect(() => {
    loadVpn();
  }, []);

  // Disk Cleanup (owner order 2026-11-28, the third feature): per-package
  // reclaimable cache bytes from the dedicated rootzd analysis (cache +
  // code_cache — the cache/data line is structural in the op itself).
  // Same su lane as sizes + firewall; the retry row re-runs all three.
  const [cleanupTried, setCleanupTried] = useState(false);
  const [cleanupList, setCleanupList] = useState<CleanupSizes | null>(null);
  const [cleanupOk, setCleanupOk] = useState(false);
  const [cleanupNote, setCleanupNote] = useState('');
  const loadCleanup = () => {
    setCleanupTried(true);
    Promise.resolve(AppsModule?.rootzdCleanupList?.())
      .then((out) => {
        const parsed = parseRootzdCleanupListJson(String(out ?? ''));
        if (parsed) {
          setCleanupList(parsed);
          setCleanupOk(true);
        }
      })
      .catch(() => {});
  };
  useEffect(() => {
    loadCleanup();
  }, []);

  // CorpseFinder (owner order 2026-11-29, the fourth feature): leftover
  // directories of UNINSTALLED apps, read-only, from the dedicated
  // rootzd analysis. v1 is LIST ONLY — no delete op exists (rule 6:
  // never wipe third-party app data; a future delete needs its own
  // owner-scoped op + audit line). Zero corpses is a valid answer; a
  // failed/absent rootzd call is "unavailable" (corpseOk false).
  const [corpsesTried, setCorpsesTried] = useState(false);
  const [corpseList, setCorpseList] = useState<CorpseEntry[] | null>(null);
  const [corpseOk, setCorpseOk] = useState(false);
  const loadCorpses = () => {
    setCorpsesTried(true);
    Promise.resolve(AppsModule?.rootzdCorpses?.())
      .then((out) => {
        const parsed = parseRootzdCorpsesJson(String(out ?? ''));
        if (parsed) {
          setCorpseList(parsed);
          setCorpseOk(true);
        }
      })
      .catch(() => {});
  };
  useEffect(() => {
    loadCorpses();
  }, []);

  // Which tier answers "is this package blocked?": the root lane when the
  // rootzd module answered, else the VPN lane.
  const blockedNow = (pkg: string) =>
    fwOk ? isBlocked(pkg, fw) : isBlockedVpn(pkg, vpnBlocked);

  const closeDetail = () => {
    setSelected(null);
    reload(); // a system uninstall may have removed a package meanwhile
  };

  const openDetail = (a: AppEntry) => {
    setSelected(a);
    setDetail(null);
    setDetailSizes(null);
    Promise.resolve(AppsModule?.getAppDetail?.(a.package))
      .then((d) => {
        if (d) setDetail(d);
      })
      .catch(() => {});
    if (sizesOk) {
      Promise.resolve(AppsModule?.rootzdAppDetail?.(a.package))
        .then((out) => {
          const parsed = parseRootzdDetailJson(String(out ?? ''));
          if (parsed) setDetailSizes(parsed);
        })
        .catch(() => {});
    }
  };

  // Owner ruling 2026-11-28: uninstall via the SYSTEM intent — the OS
  // dialog is the holder's confirmation.
  const uninstall = async (a: AppEntry) => {
    await Promise.resolve(AppsModule?.uninstallApp?.(a.package)).catch(() => {});
    setSelected(null);
    reload();
  };

  // Async-op busy state (owner order 2026-11-29: "after i click, you
  // should DISABLE the button, to prevent double-clicks, as there is
  // ZERO UI feedback that something is actually happening in the
  // background"). One slot per package for cleanup clears, one global
  // slot for the network toggle (it is per-sheet anyway).
  const [clearBusy, setClearBusy] = useState<string | null>(null);
  const [netBusy, setNetBusy] = useState(false);

  // Firewall and Package Control (owner order 2026-11-28, root tier):
  // every action goes through the DEDICATED rootzd operations — never a
  // raw iptables/pm line (both DANGEROUS in the CommandGuard). The
  // holder's tap here is the confirmation; rootzd re-checks every
  // boundary server-side (family / launcher / core system / reserved uids).
  const blockApp = async (a: AppEntry, block: boolean) => {
    setNetBusy(true);
    try {
      if (fwOk) {
        const call = block
          ? AppsModule?.rootzdFirewallBlock?.(a.package)
          : AppsModule?.rootzdFirewallAllow?.(a.package);
        await Promise.resolve(call).catch(() => {});
        loadFw();
      } else {
        // Non-root tier: upsert the VPN blocklist; the module persists it,
        // starts the foreground VPN — or, on FIRST use, launches the
        // system VPN consent dialog exactly ONCE and answers "consent".
        // Then this loop POLLS vpnConsentStatus quietly (prepare() has no
        // side effects — the old loop re-invoked setBlocked every 2 s and
        // re-launched the system dialog every 2 s; the stacked dialogs
        // overwrote the holder's OK with a fresh rejection — owner bug
        // report 2026-11-29, measured in logcat: 7 stacked ConfirmDialog
        // tasks). When the grant lands, ONE more setBlocked starts the
        // service. A denial keeps the list armed but unenforced — the
        // panel explains, nothing silently pretends.
        const current = vpnBlocked ?? [];
        const next = block
          ? current.includes(a.package)
            ? current
            : [...current, a.package]
          : current.filter((p) => p !== a.package);
        let res = await Promise.resolve(VpnFirewallModule?.setBlocked?.(next)).catch(
          () => null,
        );
        if (res === 'consent' && block) {
          for (let i = 0; i < 30; i++) {
            await new Promise<void>((r) => setTimeout(() => { r(); }, 2000));
            const status = await Promise.resolve(
              VpnFirewallModule?.vpnConsentStatus?.(),
            ).catch(() => 'needed');
            if (status === 'granted') {
              res = await Promise.resolve(VpnFirewallModule?.setBlocked?.(next)).catch(
                () => null,
              );
              break;
            }
          }
        }
        loadVpn();
      }
    } finally {
      setNetBusy(false);
    }
  };

  // Bottom-sheet confirmation state (owner request 2026-11-29): our own
  // confirms render as bottom sheets (ConfirmSheet), never Alert popups.
  const [confirm, setConfirm] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    destructive?: boolean;
    action: () => void;
  } | null>(null);

  const disableApp = (a: AppEntry) => {
    setConfirm({
      title: `Disable ${a.label}?`,
      message:
        'The app disappears from the launcher and stops running. Features, notifications and accounts tied to it stop working. You can re-enable it from this screen at any time.',
      confirmLabel: 'Disable',
      destructive: true,
      action: () => {
        void (async () => {
          await Promise.resolve(AppsModule?.rootzdPkgDisable?.(a.package)).catch(
            () => {},
          );
          setSelected(null);
          reload();
        })();
      },
    });
  };

  const enableApp = async (a: AppEntry) => {
    await Promise.resolve(AppsModule?.rootzdPkgEnable?.(a.package)).catch(() => {});
    setSelected(null);
    reload();
  };

  // Force stop (owner approval 2026-11-29, de1984 + Inure parity):
  // `am force-stop` through the dedicated rootzd op — the raw verb is
  // DANGEROUS in the CommandGuard; the holder's tap here is the only
  // sanctioned local writer. Same boundary as disable (family / core
  // system trio / launcher are refused by rootzd itself).
  const forceStopApp = (a: AppEntry) => {
    setConfirm({
      title: `Force stop ${a.label}?`,
      message: `The app is killed immediately — any unsaved state in it is lost. It starts normally the next time you open it; nothing on disk is touched.`,
      confirmLabel: 'Force stop',
      destructive: true,
      action: () => {
        void (async () => {
          await Promise.resolve(AppsModule?.rootzdPkgStop?.(a.package)).catch(() => {});
          setSelected(null);
          reload();
        })();
      },
    });
  };

  // Disk Cleanup clear flow (owner order 2026-11-28): the confirm states
  // the cache/data line (owner requirement — it lives in the UI copy),
  // the dedicated rootzd op enforces it structurally (only cache/ and
  // code_cache/ contents can ever be deleted; never `pm clear`). Works
  // from both the cleanup panel rows and the detail sheet button.
  const clearCache = (pkg: string, label: string, bytes: number) => {
    setConfirm({
      title: `Clear ${label}'s cache?`,
      message: `Frees ${fmtBytes(bytes)} by deleting only the contents of the app's cache and code-cache directories. App data, settings, accounts and files are never touched — the cache/data line is enforced by the rootzd operation itself, and the app rebuilds its cache as it runs.`,
      confirmLabel: 'Clear cache',
      action: () => {
        void (async () => {
          setClearBusy(pkg);
          try {
            const out = await Promise.resolve(
              AppsModule?.rootzdCleanupClear?.(pkg),
            ).catch(() => null);
            const parsed =
              out === null ? null : parseRootzdCleanupResultJson(String(out));
            if (parsed) {
              setCleanupNote(`Freed ${fmtBytes(parsed.freed_bytes)} from ${label}.`);
            } else {
              setCleanupNote(`Cache clear for ${label} failed — is root granted?`);
            }
          } finally {
            setClearBusy(null);
          }
          loadCleanup();
          // Refresh the open detail sheet's sizes if it is this app's.
          if (selected?.package === pkg) {
            Promise.resolve(AppsModule?.rootzdAppDetail?.(pkg))
              .then((d) => {
                const parsed2 = parseRootzdDetailJson(String(d ?? ''));
                if (parsed2) setDetailSizes(parsed2);
              })
              .catch(() => {});
          }
        })();
      },
    });
  };

  const summary = apps ? summarizeApps(apps) : null;
  const visible = apps ? sortAppsByLabel(filterApps(apps, query)) : [];

  return (
    <View>
      <ScreenTitle title="App Manager" animation={toolsTitle} />
      <Text className="mb-4 text-sm leading-5 text-muted">
        Every installed app on this phone, read-only.{' '}
        {sizesOk
          ? 'App data sizes are read once via rootzd (root).'
          : 'Per-app data sizes need root with the rootzd module installed.'}
      </Text>
      {summary ? (
        <View className="mb-4 flex-row flex-wrap gap-2">
          <Badge label={`${summary.total} installed`} />
          <Badge label={`${summary.user} user`} />
          <Badge label={`${summary.system} system`} />
          {summary.updatedSystem > 0 ? <Badge label={`${summary.updatedSystem} updated system`} /> : null}
        </View>
      ) : null}
      {!sizesOk && !fwOk && !cleanupOk && !corpseOk && sizesTried && fwTried && cleanupTried && corpsesTried ? (
        <TouchableOpacity
          className="mb-3 rounded-lg border border-border bg-panel px-3 py-2"
          onPress={() => {
            loadSizes();
            loadFw();
            loadCleanup();
            loadCorpses();
          }}
        >
          <Text className="text-[13px] text-accent">
            Retry loading data sizes, firewall and cache state with root (rootzd)
          </Text>
        </TouchableOpacity>
      ) : null}
      {/* Disk Cleanup (owner order 2026-11-28, third feature): the
          cache-side utility, at the top of the tab — one glance shows the
          reclaimable total and the biggest hogs. Analysis + writes both ride
          the dedicated rootzd op — the cache/data line is structural there,
          and stated here (owner requirement: the copy states the boundary). */}
      <Panel title="Disk cleanup">
        {cleanupOk ? (
          <>
            <Row
              label="Cache, all apps"
              value={fmtBytes(totalCacheBytes(cleanupList))}
            />
            {topCacheApps(cleanupList, apps, 5).map((c) => (
              <TouchableOpacity
                key={c.package}
                className="flex-row items-center py-2"
                onPress={() => clearCache(c.package, c.label, c.bytes)}
                disabled={clearBusy !== null}
                style={clearBusy !== null ? { opacity: 0.5 } : undefined}
                accessibilityLabel={`Clear cache for ${c.label}`}
              >
                <View className="flex-1">
                  <Text className="text-[15px] font-semibold text-text" numberOfLines={1}>
                    {c.label}
                  </Text>
                  <Text className="mt-0.5 text-[13px] text-muted" numberOfLines={1}>
                    {c.package}
                  </Text>
                </View>
                <Text className="ml-3 text-[13px] text-muted">
                  {clearBusy === c.package ? 'Clearing…' : fmtBytes(c.bytes)}
                </Text>
                <Text className="ml-1 text-[22px] text-faint">›</Text>
              </TouchableOpacity>
            ))}
            {cleanupNote ? (
              <Text className="mt-2 text-[13px] text-accent">{cleanupNote}</Text>
            ) : null}
            <Text className="mt-2 text-xs leading-[17px] text-faint">
              Only the contents of an app's cache and code-cache directories
              are ever deleted — app data, settings, accounts and files are
              never touched (never `pm clear`). The app rebuilds its cache
              as it runs. Tap any row to clear that app's cache.
            </Text>
          </>
        ) : (
          <Text className="py-1 text-xs leading-[17px] text-faint">
            Per-app cache clearing needs root with the rootzd module
            installed. Without root an app cannot clear another app's cache;
            Android's own path is App Info → Storage → Clear cache.
          </Text>
        )}
      </Panel>
      {/* CorpseFinder (owner order 2026-11-29, fourth feature):
          leftover directories of UNINSTALLED apps. v1 LIST ONLY — no
          delete exists; the copy says so plainly (a future delete op
          gets its own owner scoping + audit line). */}
      <Panel title="CorpseFinder">
        {corpseOk ? (
          <>
            <Row
              label="Leftovers, uninstalled apps"
              value={`${corpseList?.length ?? 0} • ${fmtBytes(totalCorpseBytes(corpseList))}`}
            />
            {(corpseList ?? []).map((c) => (
              <View key={c.path} className="py-2">
                <View className="flex-row items-center">
                  <View className="flex-1">
                    <Text className="text-[15px] font-semibold text-text" numberOfLines={1}>
                      {c.package}
                    </Text>
                    <Text className="mt-0.5 text-[13px] text-muted" numberOfLines={1}>
                      {c.path}
                    </Text>
                  </View>
                  <Text className="ml-3 text-[13px] text-muted">{fmtBytes(c.bytes)}</Text>
                </View>
                <Text className="mt-0.5 text-[11px] uppercase tracking-wide text-faint">
                  {c.scope === 'data'
                    ? 'app data'
                    : c.scope === 'de'
                      ? 'device-encrypted data'
                      : c.scope === 'app'
                        ? 'APK staging'
                        : c.scope === 'extdata'
                          ? 'external data'
                          : 'OBB expansions'}
                </Text>
              </View>
            ))}
            {(corpseList ?? []).length === 0 ? (
              <Text className="py-1 text-sm text-muted">No leftovers — this phone is clean.</Text>
            ) : null}
            <Text className="mt-2 text-xs leading-[17px] text-faint">
              Directories left behind by apps that are no longer installed
              (app data, device-encrypted data, APK staging, external).
              This is a read-only report for now — nothing is ever
              deleted from here.
            </Text>
          </>
        ) : (
          <Text className="py-1 text-xs leading-[17px] text-faint">
            Finding leftover data of uninstalled apps needs root with the
            rootzd module installed. Without root an app cannot see other
            apps' private storage or the app-staging directories.
          </Text>
        )}
      </Panel>
      <TextInput
        className="mb-3 rounded-lg border border-border px-3 py-2.5 text-[13px] text-text"
        placeholder="Search apps…"
        placeholderTextColor={colors.faint}
        autoCapitalize="none"
        autoCorrect={false}
        value={query}
        onChangeText={setQuery}
      />
      <Panel>
        {apps === null ? (
          <Text className="py-2 text-sm text-muted">
            {listFailed ? 'Installed apps could not be read on this device.' : 'Reading installed apps…'}
          </Text>
        ) : (
          visible.map((a) => {
            const dataBytes = dataBytesOf(a, sizes);
            return (
              <TouchableOpacity
                key={a.package}
                className="flex-row items-center py-2"
                onPress={() => openDetail(a)}
                accessibilityLabel={`Details for ${a.label}`}
              >
                <View className="flex-1">
                  <Text className="text-[15px] font-semibold text-text" numberOfLines={1}>
                    {a.label}
                  </Text>
                  <Text className="mt-0.5 text-[13px] text-muted" numberOfLines={1}>
                    {a.package}
                  </Text>
                </View>
                <Text className="ml-3 text-[13px] text-muted">
                  {dataBytes !== null ? fmtBytes(dataBytes) : '—'}
                </Text>
                {blockedNow(a.package) ? (
                  <View className="ml-2">
                    <Badge label="blocked" />
                  </View>
                ) : null}
                <Text className="ml-1 text-[22px] text-faint">›</Text>
              </TouchableOpacity>
            );
          })
        )}
        {apps !== null && visible.length === 0 ? (
          <Text className="py-2 text-sm text-muted">No apps match “{query}”.</Text>
        ) : null}
      </Panel>

      {/* Detail sheet: per-app facts + the two system-intent actions. */}
      <Modal visible={selected !== null} animationType="slide" onRequestClose={closeDetail}>
        <SafeAreaView className="flex-1 bg-bg" edges={['top', 'bottom']}>
          <View className="flex-row items-center justify-between border-b border-border px-5 pb-3 pt-5">
            <Text className="flex-1 pr-3 text-xl font-bold text-text" numberOfLines={1}>
              {selected?.label ?? ''}
            </Text>
            <TouchableOpacity className="rounded-lg border border-accent px-3 py-1.5" onPress={closeDetail}>
              <Text className="text-sm font-semibold text-accent">Done</Text>
            </TouchableOpacity>
          </View>
          <ScrollView className="flex-1" contentContainerStyle={{ padding: 20, paddingBottom: 32 }}>
            {(() => {
              const sel = selected;
              const det = detail;
              if (!sel || !det) {
                return <Text className="text-sm text-muted">Reading app details…</Text>;
              }
              const dataBytes = detailSizes?.data_bytes ?? dataBytesOf(sel, sizes);
              const cacheBytes = detailSizes?.cache_bytes;
              const codeCacheBytes = detailSizes?.code_cache_bytes;
              return (
                <>
                  <Panel title="Package">
                    <Row label="Package" value={sel.package} wide />
                    <Row
                      label="Version"
                      value={det.version_name ? `${det.version_name} (${det.version_code})` : 'unknown'}
                    />
                    <Row
                      label="Installed"
                      value={sel.first_install_ms > 0 ? new Date(sel.first_install_ms).toLocaleDateString() : '—'}
                    />
                    <Row
                      label="Updated"
                      value={sel.last_update_ms > 0 ? new Date(sel.last_update_ms).toLocaleDateString() : '—'}
                    />
                    <Row label="Installer" value={sel.installer || 'sideloaded / unknown'} />
                    <Row label="Target SDK" value={det.target_sdk > 0 ? String(det.target_sdk) : '—'} />
                    <Row
                      label="Flags"
                      value={
                        [
                          sel.system_app
                            ? sel.updated_system_app
                              ? 'updated system'
                              : 'system'
                            : 'user',
                          sel.enabled ? '' : 'disabled',
                          sel.own_app ? 'this app' : '',
                        ]
                          .filter(Boolean)
                          .join(' · ') || '—'
                      }
                    />
                  </Panel>
                  <Panel title="Sizes">
                    <Row label="APK" value={sel.apk_size_bytes >= 0 ? fmtBytes(sel.apk_size_bytes) : '—'} />
                    <Row
                      label="App data"
                      value={dataBytes !== null && dataBytes !== undefined ? fmtBytes(dataBytes) : 'unknown (no root)'}
                    />
                    <Row
                      label="Cache"
                      value={
                        cacheBytes !== null && cacheBytes !== undefined
                          ? fmtBytes(cacheBytes)
                          : sizesOk
                            ? 'none'
                            : 'unknown (no root)'
                      }
                    />
                    <Row
                      label="Code cache"
                      value={
                        codeCacheBytes !== null && codeCacheBytes !== undefined
                          ? fmtBytes(codeCacheBytes)
                          : sizesOk
                            ? 'none'
                            : 'unknown (no root)'
                      }
                    />
                    {sizesOk && ((cacheBytes ?? 0) > 0 || (codeCacheBytes ?? 0) > 0) ? (
                      <>
                        <TouchableOpacity
                          className="mt-2 items-center rounded-[10px] border py-3"
                          style={[
                            { borderColor: colors.accent },
                            clearBusy !== null ? { opacity: 0.5 } : undefined,
                          ]}
                          onPress={() => {
                            clearCache(
                              sel.package,
                              sel.label,
                              (cacheBytes ?? 0) + (codeCacheBytes ?? 0),
                            );
                          }}
                          disabled={clearBusy !== null}
                          accessibilityLabel={`Clear cache for ${sel.label}`}
                        >
                          <Text className="text-base font-semibold text-accent">
                            {clearBusy === sel.package
                              ? 'Clearing…'
                              : `Clear cache (frees ${fmtBytes((cacheBytes ?? 0) + (codeCacheBytes ?? 0))})`}
                          </Text>
                        </TouchableOpacity>
                        <Text className="mt-2 text-xs leading-[17px] text-faint">
                          Deletes only the contents of this app's cache and
                          code-cache directories (rootzd operation) — app
                          data, settings, accounts and files are never
                          touched. The app rebuilds its cache as it runs.
                        </Text>
                      </>
                    ) : null}
                    {sizesOk ? null : (
                      <Text className="mt-2 text-xs leading-[17px] text-faint">
                        Data, cache and code-cache sizes are read through the
                        rootzd module (root). Without root an app cannot see
                        another app's private storage — the OS allows no API
                        for it, so these fields stay unknown rather than
                        estimated. Android's own cache-clear path on a phone
                        without root: App Info → Storage → Clear cache.
                      </Text>
                    )}
                  </Panel>
                  <Panel title="Network">
                    <Row
                      label="Blocked"
                      value={blockedNow(sel.package) ? 'yes (IPv4 + IPv6)' : 'no'}
                    />
                    {isFamily(sel.package) ? (
                      <Text className="mt-2 text-xs leading-[17px] text-faint">
                        The Root My Android app family is never blockable —
                        blocking it would cut this app's own API, backup and
                        relay routes (self-lockout invariant; enforced in
                        every tier, not just hidden here).
                      </Text>
                    ) : (
                      <>
                        <TouchableOpacity
                          className="mt-2 items-center rounded-[10px] border py-3"
                          style={[
                            {
                              borderColor: blockedNow(sel.package)
                                ? colors.accent
                                : colors.danger,
                            },
                            netBusy ? { opacity: 0.5 } : undefined,
                          ]}
                          onPress={() => {
                            void blockApp(sel, !blockedNow(sel.package));
                          }}
                          disabled={netBusy}
                          accessibilityLabel={
                            blockedNow(sel.package)
                              ? `Remove network block for ${sel.label}`
                              : `Block network for ${sel.label}`
                          }
                        >
                          <Text
                            className="text-base font-semibold"
                            style={{
                              color: blockedNow(sel.package)
                                ? colors.accent
                                : colors.danger,
                            }}
                          >
                            {netBusy
                              ? 'Working…'
                              : blockedNow(sel.package)
                                ? 'Remove network block'
                                : 'Block all network access'}
                          </Text>
                        </TouchableOpacity>
                        <Text className="mt-2 text-xs leading-[17px] text-faint">
                          {fwOk
                            ? 'Runs the purpose-built rootzd firewall operation (root): a uid-scoped REJECT on both IPv4 and IPv6. The block survives reboots.'
                            : 'Runs a local VPN on this phone (no root needed): blocked apps traffic is routed into this app tunnel and dropped there. Android shows a VPN key while blocking is on; the first block asks for VPN permission in a system dialog.'}
                        </Text>
                        <Text className="mt-1 text-xs leading-[17px] text-faint">
                          Blocks apply per Linux user ID — apps that share a
                          UID share one verdict (de1984 review lesson).
                        </Text>
                        {!fwOk ? (
                          <Text className="mt-1 text-xs leading-[17px] text-faint">
                            If Android's VPN settings show “Block connections
                            without VPN” (lockdown) for this app, turn it OFF:
                            this VPN routes only blocked apps through the
                            tunnel, and lockdown would cut every allowed app
                            instead.
                          </Text>
                        ) : null}
                        {!fwOk && vpnStats?.running ? (
                          <Text className="mt-1 text-xs leading-[17px] text-faint">
                            VPN lane active: {vpnStats.blocked_count} blocked,
                            {vpnStats.dropped_packets} packet
                            {vpnStats.dropped_packets === 1 ? '' : 's'} dropped.
                          </Text>
                        ) : null}
                        {!fwOk && (vpnBlocked ?? []).length > 0 && !vpnStats?.running ? (
                          <Text className="mt-1 text-xs leading-[17px] text-faint">
                            The blocked list is armed but the VPN is not
                            enforcing — grant the VPN permission in the system
                            dialog, then tap Block again.
                          </Text>
                        ) : null}
                      </>
                    )}
                  </Panel>
                  <Panel title={`Declared permissions (${det.declared_permissions.length})`}>
                    {det.declared_permissions.length === 0 ? (
                      <Text className="py-1 text-sm text-muted">No permissions declared.</Text>
                    ) : (
                      det.declared_permissions.map((p) => (
                        <Text key={p} className="py-0.5 text-[13px] text-muted" selectable>
                          {p}
                        </Text>
                      ))
                    )}
                    <Text className="mt-2 text-xs leading-[17px] text-faint">
                      Manifest-declared only — whether an app was actually
                      granted a permission is not readable by another app.
                    </Text>
                  </Panel>
                  <PrimaryButton
                    label="Open system App Info"
                    onPress={() => {
                      void Promise.resolve(AppsModule?.openAppInfo?.(sel.package)).catch(() => {});
                    }}
                  />
                  {fwOk ? (
                    !sel.enabled ? (
                      <>
                        <TouchableOpacity
                          className="mt-3 items-center rounded-[10px] border py-3.5"
                          style={{ borderColor: colors.accent }}
                          onPress={() => {
                            void enableApp(sel);
                          }}
                          accessibilityLabel={`Re-enable ${sel.label}`}
                        >
                          <Text className="text-base font-semibold text-accent">
                            Re-enable this app
                          </Text>
                        </TouchableOpacity>
                        <Text className="mt-2 text-xs leading-[17px] text-faint">
                          pm enable through the rootzd operation — the
                          recovery path is never refused.
                        </Text>
                      </>
                    ) : canDisable(sel, launcher) ? (
                      <>
                        <TouchableOpacity
                          className="mt-3 items-center rounded-[10px] border py-3.5"
                          style={{ borderColor: colors.danger }}
                          onPress={() => {
                            disableApp(sel);
                          }}
                          accessibilityLabel={`Disable ${sel.label}`}
                        >
                          <Text className="text-base font-semibold" style={{ color: colors.danger }}>
                            Disable this app…
                          </Text>
                        </TouchableOpacity>
                        <Text className="mt-2 text-xs leading-[17px] text-faint">
                          pm disable-user through the rootzd operation, with
                          your tap here as the confirmation. The Root My
                          Android family, the current launcher and core system
                          components are never disableable.
                        </Text>
                      </>
                    ) : (
                      <Text className="mt-3 text-xs leading-[17px] text-faint">
                        {isFamily(sel.package)
                          ? 'The Root My Android app family is never disableable.'
                          : NEVER_DISABLE_SYSTEM.includes(sel.package)
                            ? 'Core system components (framework, System UI, telephony) are never disableable.'
                            : 'The current default launcher is never disableable.'}
                      </Text>
                    )
                  ) : (
                    <Text className="mt-3 text-xs leading-[17px] text-faint">
                      Package control (disable/enable) needs root with the
                      rootzd module installed.
                    </Text>
                  )}
                  {fwOk && canForceStop(sel, launcher) ? (
                    <>
                      <TouchableOpacity
                        className="mt-3 items-center rounded-[10px] border py-3.5"
                        style={{ borderColor: colors.danger }}
                        onPress={() => {
                          forceStopApp(sel);
                        }}
                        accessibilityLabel={`Force stop ${sel.label}`}
                      >
                        <Text className="text-base font-semibold" style={{ color: colors.danger }}>
                          Force stop
                        </Text>
                      </TouchableOpacity>
                      <Text className="mt-2 text-xs leading-[17px] text-faint">
                        am force-stop through the rootzd operation — kills the
                        app now (unsaved state in it is lost); it starts fresh
                        next time you open it. The Root My Android family, the
                        current launcher and core system components are never
                        force-stoppable.
                      </Text>
                    </>
                  ) : null}
                  {canUninstall(sel) ? (
                    <>
                      <TouchableOpacity
                        className="mt-3 items-center rounded-[10px] border py-3.5"
                        style={{ borderColor: colors.danger }}
                        onPress={() => {
                          void uninstall(sel);
                        }}
                        accessibilityLabel={`Uninstall ${sel.label}`}
                      >
                        <Text className="text-base font-semibold" style={{ color: colors.danger }}>
                          Uninstall…
                        </Text>
                      </TouchableOpacity>
                      <Text className="mt-2 text-xs leading-[17px] text-faint">
                        Opens the system's uninstall dialog — you confirm (or
                        cancel) there. This app never removes a package by
                        itself.
                      </Text>
                    </>
                  ) : (
                    <Text className="mt-3 text-xs leading-[17px] text-faint">
                      {sel.own_app
                        ? 'This is the Root My Android app itself.'
                        : 'System apps cannot be uninstalled from here; “Open system App Info” shows every option the OS offers.'}
                    </Text>
                  )}
                </>
              );
            })()}
          </ScrollView>
        </SafeAreaView>
      </Modal>

      {/* Our own confirmation bottom sheet (owner ruling 2026-11-29: never
          Alert.alert — every Root My Android popup is custom UI). */}
      {confirm ? (
        <ConfirmSheet
          title={confirm.title}
          message={confirm.message}
          confirmLabel={confirm.confirmLabel}
          destructive={confirm.destructive}
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            const run = confirm.action;
            setConfirm(null);
            run();
          }}
        />
      ) : null}
    </View>
  );
}

function ToolsScreen({ onOpenStorage, onOpenScan }: { onOpenStorage: () => void; onOpenScan: () => void }) {
  const storage = useStorage();
  const [health, refreshHealth] = useHealth();
  const rootz = useRootzInstaller();
  return (
    <View>
      <ScreenTitle title="Tools" animation={toolsTitle} />
      <Text className="mb-4 text-sm leading-5 text-muted">
        {IS_FDROID_BUILD
          ? 'Advanced features. Everything is free on this build.'
          : 'Advanced features. PRO tools require time credit on your account.'}
      </Text>
      <Panel title="Root & ROM">
        <ToolRow
          name="Integrity auditor"
          desc="Audit bootloader state, root presence, and the derived integrity grade."
          onPress={onOpenScan}
        />
        <ToolRow
          name="Rooting guide"
          desc="What rooting does, and what it costs you."
          onPress={openSite('/guides/what-is-rooting')}
        />
        <ToolRow
          name="Bootloader guide"
          desc="How to read your device's bootloader status."
          onPress={openSite('/guides/check-bootloader-status')}
        />
        <ToolRow
          name="Logcat guide"
          desc="What logcat is and when to read it."
          onPress={openSite('/guides/what-is-logcat')}
        />
      </Panel>
      <Panel title="Device health">
        <ToolRow
          name="Health monitor"
          desc={
            health
              ? `Battery ${health.level_percent}%${
                  health.temperature_c >= 0 ? ` · ${health.temperature_c.toFixed(1)}°C` : ''
                } · ${health.health}`
              : 'Reading battery state…'
          }
          onPress={refreshHealth}
        />
        <ToolRow
          name="Storage manager"
          desc={
            storage
              ? `${fmtBytes(storage.used_bytes)} used of ${fmtBytes(storage.total_bytes)} on this device.`
              : 'Reading device storage…'
          }
          onPress={onOpenStorage}
        />
      </Panel>
      <Panel title="Rootz">
        <ToolRow
          name={rootz.status?.installed ? 'Rootz installed' : 'Install Rootz'}
          desc={
            rootz.status?.installed
              ? `Version ${rootz.status.versionName ?? 'unknown'} is installed on this phone.`
              : 'Download and install the Rootz relay app (separate signed APK).'
          }
          note={
            rootz.busy
              ? 'Downloading the Rootz APK…'
              : rootz.message ||
                (rootz.status?.canInstall === false
                  ? 'Allow “Install unknown apps” for Root My Android when prompted, then tap again.'
                  : undefined)
          }
          onPress={() => {
            void rootz.install();
          }}
        />
        {rootz.status?.installed ? (
          <ToolRow
            name="Open Rootz"
            desc="Open the relay daemon app on this phone."
            onPress={() => {
              void rootz.open();
            }}
          />
        ) : null}
      </Panel>
    </View>
  );
}

export default App;
