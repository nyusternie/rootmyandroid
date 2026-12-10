/**
 * apps/android/screens/AppManagerScreen.tsx — the App Manager full screen
 * (owner order 2026-11-28, first of the three next-build features; split
 * out of the old Apps tab in the hub-shell makeover 2026-11-29). Read-only
 * inventory of every installed package from PackageManager; per-app
 * data/cache sizes come from rootzd over `su -c` when root is available
 * (rootzd `apps` subcommand — dedicated read-only operation). Nothing is
 * paywalled (owner ruling 2026-11-28) and no billing chip renders here.
 *
 * Actions ride SYSTEM intents only: App Info opens the OS page, and
 * Uninstall opens the OS's own confirmation dialog — this app never
 * removes a package itself (repo rule 6 + CommandGuard: `pm uninstall`
 * is DESTRUCTIVE and this UI is the only sanctioned place an uninstall
 * can start, via the system dialog). The firewall lane is the shared
 * useFirewallLane hook (same code as before the split; the Firewall
 * screen reuses it too).
 *
 * @format
 */

import React, { useEffect, useState } from 'react';
import { Modal, ScrollView, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  FIREWALL_SCOPES,
  NEVER_DISABLE_SYSTEM,
  canDisable,
  canForceStop,
  canUninstall,
  dataBytesOf,
  filterApps,
  isFamily,
  parseRootzdAppsJson,
  parseRootzdCleanupResultJson,
  parseRootzdDetailJson,
  sortAppsByLabel,
  summarizeApps,
  type AppDetail,
  type AppEntry,
  type FirewallScope,
  type RootzdDetail,
  type RootzdSizes,
} from '../apps';
import {
  AppsModule,
  BackRow,
  Badge,
  ConfirmSheet,
  Panel,
  PrimaryButton,
  Row,
  ScreenTitle,
  fmtBytes,
  useFirewallLane,
  useM3,
} from '../shared';
import toolsTitle from '../assets/tools-title.json';

export function AppManagerScreen({ onBack }: { onBack: () => void }) {
  const m3 = useM3(); // M3 scheme role values (tone colors, placeholder tint)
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

  // The firewall lane (shared hook, extracted in the hub-shell split
  // 2026-11-29): ONE implementation of the blocked-state reads + the
  // tier-picking writer, shared with the Firewall screen. Everything the
  // per-app sheet needs (fwOk/blockedNow/netBusy/setBlocked, VPN stats)
  // comes from here — same code that lived inline before the split.
  const {
    fwOk,
    fwTried,
    vpnState,
    vpnStats,
    activeNetwork,
    netBusy,
    blockedNow,
    blockedOnScope,
    setBlocked,
    loadFw,
    loadVpn,
  } = useFirewallLane();

  // Per-network scope for the sheet's block toggle (owner-approved v1
  // design 2026-12-09): All networks / Wi-Fi / Cellular. The toggle
  // always acts on the SELECTED scope — the row above it shows that
  // scope's own truth, not the effective-now verdict.
  const [fwScope, setFwScope] = useState<FirewallScope>('any');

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
  // code_cache/ contents can ever be deleted; never `pm clear`). In the
  // hub-shell split this copy serves the detail-sheet button (the row
  // list moved to the Disk Cleanup screen); the note is sheet-local and
  // the sheet's own sizes refresh below stays.
  const [detailNote, setDetailNote] = useState('');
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
              setDetailNote(`Freed ${fmtBytes(parsed.freed_bytes)} from ${label}.`);
            } else {
              setDetailNote(`Cache clear for ${label} failed — is root granted?`);
            }
          } finally {
            setClearBusy(null);
          }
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
      <BackRow label="Device" onBack={onBack} />
      <ScreenTitle title="App Manager" animation={toolsTitle} />
      <Text className="mb-4 text-bodyMedium text-onSurfaceVariant">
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
      {!sizesOk && !fwOk && sizesTried && fwTried ? (
        <TouchableOpacity
          className="mb-3 self-start rounded-full bg-secondaryContainer px-4 py-2.5"
          onPress={() => {
            loadSizes();
            loadFw();
            loadVpn();
          }}
        >
          <Text className="text-labelLarge font-medium text-onSecondaryContainer">
            Retry loading data sizes and firewall state with root (rootzd)
          </Text>
        </TouchableOpacity>
      ) : null}
      <TextInput
        className="mb-3 rounded-full border border-outline bg-surfaceContainerLowest px-4 py-2.5 text-bodyMedium text-onSurface"
        placeholder="Search apps…"
        placeholderTextColor={m3.onSurfaceVariant}
        autoCapitalize="none"
        autoCorrect={false}
        value={query}
        onChangeText={setQuery}
      />
      <Panel>
        {apps === null ? (
          <Text className="py-2 text-bodyMedium text-onSurfaceVariant">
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
                  <Text className="text-bodyLarge font-medium text-onSurface" numberOfLines={1}>
                    {a.label}
                  </Text>
                  <Text className="mt-0.5 text-bodySmall text-onSurfaceVariant" numberOfLines={1}>
                    {a.package}
                  </Text>
                </View>
                <Text className="ml-3 text-bodySmall text-onSurfaceVariant">
                  {dataBytes !== null ? fmtBytes(dataBytes) : '—'}
                </Text>
                {blockedNow(a.package) ? (
                  <View className="ml-2">
                    <Badge label="blocked" />
                  </View>
                ) : null}
                <Text className="ml-1 text-[22px] text-onSurfaceVariant">›</Text>
              </TouchableOpacity>
            );
          })
        )}
        {apps !== null && visible.length === 0 ? (
          <Text className="py-2 text-bodyMedium text-onSurfaceVariant">No apps match “{query}”.</Text>
        ) : null}
      </Panel>

      {/* Detail sheet: per-app facts + the two system-intent actions. */}
      <Modal visible={selected !== null} animationType="slide" onRequestClose={closeDetail}>
        <SafeAreaView className="flex-1 bg-surface" edges={['top', 'bottom']}>
          <View className="flex-row items-center justify-between bg-surfaceContainer px-5 pb-3 pt-5">
            <Text className="flex-1 pr-3 text-titleLarge text-onSurface" numberOfLines={1}>
              {selected?.label ?? ''}
            </Text>
            <TouchableOpacity className="px-3 py-2" onPress={closeDetail}>
              <Text className="text-labelLarge font-medium text-primary">Done</Text>
            </TouchableOpacity>
          </View>
          <ScrollView className="flex-1" contentContainerStyle={{ padding: 20, paddingBottom: 32 }}>
            {(() => {
              const sel = selected;
              const det = detail;
              if (!sel || !det) {
                return <Text className="text-bodyMedium text-onSurfaceVariant">Reading app details…</Text>;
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
                          className="mt-2 items-center rounded-full border py-2.5"
                          style={[
                            { borderColor: m3.primary },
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
                          <Text className="text-labelLarge font-medium text-primary">
                            {clearBusy === sel.package
                              ? 'Clearing…'
                              : `Clear cache (frees ${fmtBytes((cacheBytes ?? 0) + (codeCacheBytes ?? 0))})`}
                          </Text>
                        </TouchableOpacity>
                        <Text className="mt-2 text-bodySmall text-outline">
                          Deletes only the contents of this app's cache and
                          code-cache directories (rootzd operation) — app
                          data, settings, accounts and files are never
                          touched. The app rebuilds its cache as it runs.
                        </Text>
                        {detailNote ? (
                          <Text className="mt-2 text-bodySmall text-primary">{detailNote}</Text>
                        ) : null}
                      </>
                    ) : null}
                    {sizesOk ? null : (
                      <Text className="mt-2 text-bodySmall text-outline">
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
                      label={`Blocked (${
                        fwScope === 'any'
                          ? 'all networks'
                          : fwScope === 'wifi'
                            ? 'Wi-Fi only'
                            : 'cellular only'
                      })`}
                      value={blockedOnScope(sel.package, fwScope) ? 'yes (IPv4 + IPv6)' : 'no'}
                    />
                    {isFamily(sel.package) ? (
                      <Text className="mt-2 text-bodySmall text-outline">
                        The Root My Android app family is never blockable —
                        blocking it would cut this app's own API, backup and
                        relay routes (self-lockout invariant; enforced in
                        every tier, not just hidden here).
                      </Text>
                    ) : (
                      <>
                        <View className="mt-2 flex-row">
                          {FIREWALL_SCOPES.map((s) => {
                            const active = s === fwScope;
                            return (
                              <TouchableOpacity
                                key={s}
                                className="mr-2 items-center rounded-full border px-3 py-1.5"
                                style={[
                                  { borderColor: active ? m3.primary : m3.outline },
                                  netBusy ? { opacity: 0.5 } : undefined,
                                ]}
                                onPress={() => setFwScope(s)}
                                disabled={netBusy}
                                accessibilityLabel={`Network scope ${
                                  s === 'any'
                                    ? 'all networks'
                                    : s === 'wifi'
                                      ? 'Wi-Fi only'
                                      : 'cellular only'
                                }`}
                              >
                                <Text
                                  className="text-labelLarge font-medium"
                                  style={{ color: active ? m3.primary : m3.onSurface }}
                                >
                                  {s === 'any' ? 'All' : s === 'wifi' ? 'Wi-Fi' : 'Cellular'}
                                </Text>
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                        <TouchableOpacity
                          className="mt-2 items-center rounded-full border py-2.5"
                          style={[
                            {
                              borderColor: blockedOnScope(sel.package, fwScope)
                                ? m3.primary
                                : m3.error,
                            },
                            netBusy ? { opacity: 0.5 } : undefined,
                          ]}
                          onPress={() => {
                            void setBlocked(
                              sel.package,
                              !blockedOnScope(sel.package, fwScope),
                              fwScope,
                            );
                          }}
                          disabled={netBusy}
                          accessibilityLabel={
                            blockedOnScope(sel.package, fwScope)
                              ? `Remove ${fwScope === 'any' ? 'all-network' : fwScope} network block for ${sel.label}`
                              : `Block ${fwScope === 'any' ? 'all network access' : fwScope === 'wifi' ? 'Wi-Fi' : 'cellular'} for ${sel.label}`
                          }
                        >
                          <Text
                            className="text-labelLarge font-medium"
                            style={{
                              color: blockedOnScope(sel.package, fwScope)
                                ? m3.primary
                                : m3.error,
                            }}
                          >
                            {netBusy
                              ? 'Working…'
                              : blockedOnScope(sel.package, fwScope)
                                ? fwScope === 'any'
                                  ? 'Remove network block'
                                  : `Remove ${fwScope === 'wifi' ? 'Wi-Fi' : 'cellular'}-only block`
                                : fwScope === 'any'
                                  ? 'Block all network access'
                                  : `Block on ${fwScope === 'wifi' ? 'Wi-Fi' : 'cellular'} only`}
                          </Text>
                        </TouchableOpacity>
                        <Text className="mt-2 text-bodySmall text-outline">
                          {fwOk
                            ? 'Runs the purpose-built rootzd firewall operation (root): a uid-scoped REJECT on both IPv4 and IPv6. The block survives reboots.'
                            : 'Runs a local VPN on this phone (no root needed): blocked apps traffic is routed into this app tunnel and dropped there. Android shows a VPN key while blocking is on; the first block asks for VPN permission in a system dialog.'}
                        </Text>
                        <Text className="mt-1 text-bodySmall text-outline">
                          Blocks apply per Linux user ID — apps that share a
                          UID share one verdict (de1984 review lesson).
                        </Text>
                        {!fwOk ? (
                          <Text className="mt-1 text-bodySmall text-outline">
                            If Android's VPN settings show “Block connections
                            without VPN” (lockdown) for this app, turn it OFF:
                            this VPN routes only blocked apps through the
                            tunnel, and lockdown would cut every allowed app
                            instead.
                          </Text>
                        ) : null}
                        {!fwOk && vpnStats?.running ? (
                          <Text className="mt-1 text-bodySmall text-outline">
                            VPN lane active: {vpnStats.blocked_count} blocked,
                            {vpnStats.dropped_packets} packet
                            {vpnStats.dropped_packets === 1 ? '' : 's'} dropped.
                          </Text>
                        ) : null}
                        {!fwOk &&
                        (vpnState?.any.length ?? 0) + (vpnState?.wifi.length ?? 0) + (vpnState?.cell.length ?? 0) > 0 &&
                        !vpnStats?.running ? (
                          <Text className="mt-1 text-bodySmall text-outline">
                            The blocked list is armed but the VPN is not
                            enforcing — grant the VPN permission in the system
                            dialog, then tap Block again.
                          </Text>
                        ) : null}
                        {!fwOk && (vpnState?.wifi.length ?? 0) + (vpnState?.cell.length ?? 0) > 0 ? (
                          <Text className="mt-1 text-bodySmall text-outline">
                            Wi-Fi- and cellular-scoped rules follow the phone
                            across networks (active now: {activeNetwork === 'none' ? 'other' : activeNetwork});
                            the VPN idles armed when the active network has no
                            scoped rule to apply.
                          </Text>
                        ) : null}
                      </>
                    )}
                  </Panel>
                  <Panel title={`Declared permissions (${det.declared_permissions.length})`}>
                    {det.declared_permissions.length === 0 ? (
                      <Text className="py-1 text-bodyMedium text-onSurfaceVariant">No permissions declared.</Text>
                    ) : (
                      det.declared_permissions.map((p) => (
                        <Text key={p} className="py-0.5 text-bodySmall text-onSurfaceVariant" selectable>
                          {p}
                        </Text>
                      ))
                    )}
                    <Text className="mt-2 text-bodySmall text-outline">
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
                          className="mt-3 items-center rounded-full border py-2.5"
                          style={{ borderColor: m3.primary }}
                          onPress={() => {
                            void enableApp(sel);
                          }}
                          accessibilityLabel={`Re-enable ${sel.label}`}
                        >
                          <Text className="text-labelLarge font-medium text-primary">
                            Re-enable this app
                          </Text>
                        </TouchableOpacity>
                        <Text className="mt-2 text-bodySmall text-outline">
                          pm enable through the rootzd operation — the
                          recovery path is never refused.
                        </Text>
                      </>
                    ) : canDisable(sel, launcher) ? (
                      <>
                        <TouchableOpacity
                          className="mt-3 items-center rounded-full border py-2.5"
                          style={{ borderColor: m3.error }}
                          onPress={() => {
                            disableApp(sel);
                          }}
                          accessibilityLabel={`Disable ${sel.label}`}
                        >
                          <Text className="text-labelLarge font-medium text-error">
                            Disable this app…
                          </Text>
                        </TouchableOpacity>
                        <Text className="mt-2 text-bodySmall text-outline">
                          pm disable-user through the rootzd operation, with
                          your tap here as the confirmation. The Root My
                          Android family, the current launcher and core system
                          components are never disableable.
                        </Text>
                      </>
                    ) : (
                      <Text className="mt-3 text-bodySmall text-outline">
                        {isFamily(sel.package)
                          ? 'The Root My Android app family is never disableable.'
                          : NEVER_DISABLE_SYSTEM.includes(sel.package)
                            ? 'Core system components (framework, System UI, telephony) are never disableable.'
                            : 'The current default launcher is never disableable.'}
                      </Text>
                    )
                  ) : (
                    <Text className="mt-3 text-bodySmall text-outline">
                      Package control (disable/enable) needs root with the
                      rootzd module installed.
                    </Text>
                  )}
                  {fwOk && canForceStop(sel, launcher) ? (
                    <>
                      <TouchableOpacity
                        className="mt-3 items-center rounded-full border py-2.5"
                        style={{ borderColor: m3.error }}
                        onPress={() => {
                          forceStopApp(sel);
                        }}
                        accessibilityLabel={`Force stop ${sel.label}`}
                      >
                        <Text className="text-labelLarge font-medium text-error">
                          Force stop
                        </Text>
                      </TouchableOpacity>
                      <Text className="mt-2 text-bodySmall text-outline">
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
                        className="mt-3 items-center rounded-full border py-2.5"
                        style={{ borderColor: m3.error }}
                        onPress={() => {
                          void uninstall(sel);
                        }}
                        accessibilityLabel={`Uninstall ${sel.label}`}
                      >
                        <Text className="text-labelLarge font-medium text-error">
                          Uninstall…
                        </Text>
                      </TouchableOpacity>
                      <Text className="mt-2 text-bodySmall text-outline">
                        Opens the system's uninstall dialog — you confirm (or
                        cancel) there. This app never removes a package by
                        itself.
                      </Text>
                    </>
                  ) : (
                    <Text className="mt-3 text-bodySmall text-outline">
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
