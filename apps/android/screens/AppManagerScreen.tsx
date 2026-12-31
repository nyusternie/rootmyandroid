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
import { I18nManager, Image, Modal, ScrollView, Text, TextInput, TouchableOpacity, useColorScheme, View } from 'react-native';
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
  InfoRow,
  Panel,
  PrimaryButton,
  Row,
  ScreenTitle,
  fmtBytes,
  useFirewallLane,
  useM3,
} from '../shared';
import { useTheme } from '../theme-context';
import toolsTitle from '../assets/tools-title.json';
import patternDark from '../assets/pattern-dark.png';
import patternLight from '../assets/pattern-light.png';
import { chevronFor, t } from '../i18n';

export function AppManagerScreen({ onBack }: { onBack: () => void }) {
  const m3 = useM3(); // M3 scheme role values (tone colors, placeholder tint)
  const scheme = useColorScheme();
  const theme = useTheme();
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
      title: t('am_confirm_disable_title', { label: a.label }),
      message: t('am_confirm_disable_msg'),
      confirmLabel: t('am_confirm_disable_label'),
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
      title: t('am_confirm_stop_title', { label: a.label }),
      message: t('am_confirm_stop_msg'),
      confirmLabel: t('am_confirm_stop_label'),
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
      title: t('cleanup_confirm_title', { label }),
      message: t('cleanup_confirm_msg', { size: fmtBytes(bytes) }),
      confirmLabel: t('cleanup_confirm_label'),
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
              setDetailNote(t('cleanup_freed', { size: fmtBytes(parsed.freed_bytes), label }));
            } else {
              setDetailNote(t('cleanup_failed', { label }));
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
      <BackRow label={t('hub_title')} onBack={onBack} />
      <ScreenTitle title={t('am_title')} animation={toolsTitle} />
      <Text className="mb-4 text-bodyMedium text-pBody">
        {sizesOk ? t('am_sizes_ok') : t('am_sizes_need_root')}
      </Text>
      <InfoRow title={t('am_title')} body={t('am_intro')} />
      {summary ? (
        <View className="mb-4 flex-row flex-wrap gap-2">
          <Badge label={t('am_badge_installed', { n: summary.total })} />
          <Badge label={t('am_badge_user', { n: summary.user })} />
          <Badge label={t('am_badge_system', { n: summary.system })} />
          {summary.updatedSystem > 0 ? <Badge label={t('am_badge_updated', { n: summary.updatedSystem })} /> : null}
        </View>
      ) : null}
      {!sizesOk && !fwOk && sizesTried && fwTried ? (
        <TouchableOpacity
          className="mb-3 self-start rounded-m3xs border border-cyberCyan bg-consoleInset px-4 py-2.5"
          onPress={() => {
            loadSizes();
            loadFw();
            loadVpn();
          }}
        >
          <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">
            {t('am_retry')}
          </Text>
        </TouchableOpacity>
      ) : null}
      <TextInput
        className="mb-3 rounded-m3xs border border-consoleLine bg-consoleInset px-3.5 py-2.5 font-mono text-bodyMedium text-consoleInk"
        placeholder={t('am_search')}
        placeholderTextColor={m3.onSurfaceVariant}
        autoCapitalize="none"
        autoCorrect={false}
        value={query}
        onChangeText={setQuery}
      />
      <Panel>
        {apps === null ? (
          <Text className="py-2 text-bodyMedium text-consoleDim">
            {listFailed ? t('am_list_failed') : t('am_reading')}
          </Text>
        ) : (
          visible.map((a) => {
            const dataBytes = dataBytesOf(a, sizes);
            return (
              <TouchableOpacity
                key={a.package}
                className="flex-row items-center py-2"
                onPress={() => openDetail(a)}
                accessibilityLabel={t('am_details_a11y', { label: a.label })}
              >
                <View className="flex-1">
                  <Text className="text-bodyLarge font-medium text-consoleInk" numberOfLines={1}>
                    {a.label}
                  </Text>
                  <Text className="mt-0.5 text-bodySmall text-consoleDim" numberOfLines={1}>
                    {a.package}
                  </Text>
                </View>
                <Text className="ml-3 text-bodySmall text-consoleDim">
                  {dataBytes !== null ? fmtBytes(dataBytes) : '—'}
                </Text>
                {blockedNow(a.package) ? (
                  <View className="ml-2">
                    <Badge label={t('am_blocked')} />
                  </View>
                ) : null}
                <Text className="text-[22px] text-cyberCyan" style={{ marginStart: 4 }}>{chevronFor(I18nManager.isRTL)}</Text>
              </TouchableOpacity>
            );
          })
        )}
        {apps !== null && visible.length === 0 ? (
          <Text className="py-2 text-bodyMedium text-consoleDim">{t('am_no_match', { query })}</Text>
        ) : null}
      </Panel>

      {/* Detail sheet: per-app facts + the two system-intent actions. */}
      <Modal visible={selected !== null} animationType="slide" onRequestClose={closeDetail}>
        <SafeAreaView className="flex-1 bg-pPage" edges={['top', 'bottom']}>
          {theme.meta.pattern ? (
            <Image
              source={scheme === 'dark' ? patternDark : patternLight}
              style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
              resizeMode="repeat"
            />
          ) : null}
          <View className="flex-row items-center justify-between border-b border-consoleLine bg-surfaceContainer px-5 pb-3 pt-5">
            <Text className="flex-1 pr-3 font-display text-titleLarge uppercase text-consoleInk" numberOfLines={1}>
              {selected?.label ?? ''}
            </Text>
            <TouchableOpacity className="px-3 py-2" onPress={closeDetail}>
              <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">{t('common_done')}</Text>
            </TouchableOpacity>
            {theme.meta.decor ? (
              <View className="absolute bottom-0 left-0 right-0 h-[2px] flex-row">
                <View className="flex-1 bg-cyberYellow" />
                <View className="flex-1 bg-cyberCyan" />
                <View className="flex-1 bg-primary" />
              </View>
            ) : null}
          </View>
          <ScrollView className="flex-1" contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 20, paddingBottom: 32 }}>
            {(() => {
              const sel = selected;
              const det = detail;
              if (!sel || !det) {
                return <Text className="text-bodyMedium text-pBody">{t('am_reading_details')}</Text>;
              }
              const dataBytes = detailSizes?.data_bytes ?? dataBytesOf(sel, sizes);
              const cacheBytes = detailSizes?.cache_bytes;
              const codeCacheBytes = detailSizes?.code_cache_bytes;
              return (
                <>
                  <Panel title={t('am_panel_package')}>
                    <Row label={t('am_row_package')} value={sel.package} wide />
                    <Row
                      label={t('am_row_version')}
                      value={det.version_name ? `${det.version_name} (${det.version_code})` : t('common_unknown')}
                    />
                    <Row
                      label={t('am_row_installed')}
                      value={sel.first_install_ms > 0 ? new Date(sel.first_install_ms).toLocaleDateString() : '—'}
                    />
                    <Row
                      label={t('am_row_updated')}
                      value={sel.last_update_ms > 0 ? new Date(sel.last_update_ms).toLocaleDateString() : '—'}
                    />
                    <Row label={t('am_row_installer')} value={sel.installer || t('am_installer_unknown')} />
                    <Row label={t('am_row_target_sdk')} value={det.target_sdk > 0 ? String(det.target_sdk) : '—'} />
                    <Row
                      label={t('am_row_flags')}
                      value={
                        [
                          sel.system_app
                            ? sel.updated_system_app
                              ? t('am_flag_updated_system')
                              : t('am_flag_system')
                            : t('am_flag_user'),
                          sel.enabled ? '' : t('am_flag_disabled'),
                          sel.own_app ? t('am_flag_this_app') : '',
                        ]
                          .filter(Boolean)
                          .join(' · ') || '—'
                      }
                    />
                  </Panel>
                  <Panel title={t('am_panel_sizes')}>
                    <Row label={t('am_row_apk')} value={sel.apk_size_bytes >= 0 ? fmtBytes(sel.apk_size_bytes) : '—'} />
                    <Row
                      label={t('am_row_data')}
                      value={dataBytes !== null && dataBytes !== undefined ? fmtBytes(dataBytes) : t('am_unknown_no_root')}
                    />
                    <Row
                      label={t('am_row_cache')}
                      value={
                        cacheBytes !== null && cacheBytes !== undefined
                          ? fmtBytes(cacheBytes)
                          : sizesOk
                            ? t('am_none')
                            : t('am_unknown_no_root')
                      }
                    />
                    <Row
                      label={t('am_row_code_cache')}
                      value={
                        codeCacheBytes !== null && codeCacheBytes !== undefined
                          ? fmtBytes(codeCacheBytes)
                          : sizesOk
                            ? t('am_none')
                            : t('am_unknown_no_root')
                      }
                    />
                    {sizesOk && ((cacheBytes ?? 0) > 0 || (codeCacheBytes ?? 0) > 0) ? (
                      <>
                        <TouchableOpacity
                          className="mt-2 items-center rounded-m3xs border border-cyberCyan bg-consoleInset py-2.5"
                          style={clearBusy !== null ? { opacity: 0.5 } : undefined}
                          onPress={() => {
                            clearCache(
                              sel.package,
                              sel.label,
                              (cacheBytes ?? 0) + (codeCacheBytes ?? 0),
                            );
                          }}
                          disabled={clearBusy !== null}
                          accessibilityLabel={t('cleanup_a11y', { label: sel.label })}
                        >
                          <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">
                            {clearBusy === sel.package
                              ? t('cleanup_clearing')
                              : t('am_clear_cache_frees', { size: fmtBytes((cacheBytes ?? 0) + (codeCacheBytes ?? 0)) })}
                          </Text>
                        </TouchableOpacity>
                        <InfoRow title={t('am_panel_sizes')} body={t('am_cache_note')} />
                        {detailNote ? (
                          <Text className="mt-2 text-bodySmall text-primary">{detailNote}</Text>
                        ) : null}
                      </>
                    ) : null}
                    {sizesOk ? null : (
                      <InfoRow title={t('am_panel_sizes')} body={t('am_sizes_need_root_note')} />
                    )}
                  </Panel>
                  <Panel title={t('am_panel_network')}>
                    <Row
                      label={t('am_row_blocked', {
                        scope:
                          fwScope === 'any'
                            ? t('firewall_scope_any')
                            : fwScope === 'wifi'
                              ? t('firewall_scope_wifi')
                              : t('firewall_scope_cell'),
                      })}
                      value={blockedOnScope(sel.package, fwScope) ? t('am_yes_blocked') : t('am_no')}
                    />
                    {isFamily(sel.package) ? (
                      <InfoRow title={t('am_panel_network')} body={t('am_family_note')} />
                    ) : (
                      <>
                        <View className="mt-2 flex-row">
                          {FIREWALL_SCOPES.map((s) => {
                            const active = s === fwScope;
                            return (
                              <TouchableOpacity
                                key={s}
                                className="mr-2 items-center rounded-m3xs border px-3 py-1.5"
                                style={[
                                  {
                                    borderColor: active ? m3.warn : m3.outlineVariant,
                                    backgroundColor: active ? m3.surfaceContainerHigh : 'transparent',
                                  },
                                  netBusy ? { opacity: 0.5 } : undefined,
                                ]}
                                onPress={() => setFwScope(s)}
                                disabled={netBusy}
                                accessibilityLabel={t('am_scope_a11y', {
                                  scope:
                                    s === 'any'
                                      ? t('firewall_scope_any')
                                      : s === 'wifi'
                                        ? t('firewall_scope_wifi')
                                        : t('firewall_scope_cell'),
                                })}
                              >
                                <Text
                                  className="font-mono text-labelLarge font-bold uppercase"
                                  style={{ color: active ? m3.warn : m3.onSurfaceVariant }}
                                >
                                  {s === 'any' ? t('am_scope_all_short') : s === 'wifi' ? t('firewall_net_wifi') : t('firewall_net_cell')}
                                </Text>
                              </TouchableOpacity>
                            );
                          })}
                        </View>
                        <TouchableOpacity
                          className="mt-2 items-center rounded-m3xs border bg-consoleInset py-2.5"
                          style={[
                            {
                              borderColor: blockedOnScope(sel.package, fwScope)
                                ? m3.tertiary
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
                              ? t('am_remove_block_a11y', { scope: fwScope === 'any' ? t('am_scope_all_word') : fwScope, label: sel.label })
                              : t('am_block_a11y', {
                                  scope:
                                    fwScope === 'any'
                                      ? t('am_all_access')
                                      : fwScope === 'wifi'
                                        ? t('firewall_net_wifi')
                                        : t('firewall_net_cell'),
                                  label: sel.label,
                                })
                          }
                        >
                          <Text
                            className="font-mono text-labelLarge font-bold uppercase"
                            style={{
                              color: blockedOnScope(sel.package, fwScope)
                                ? m3.tertiary
                                : m3.error,
                            }}
                          >
                            {netBusy
                              ? t('common_working')
                              : blockedOnScope(sel.package, fwScope)
                                ? fwScope === 'any'
                                  ? t('am_remove_block')
                                  : t('am_remove_block_scoped', { net: fwScope === 'wifi' ? t('firewall_net_wifi') : t('firewall_net_cell') })
                                : fwScope === 'any'
                                  ? t('am_block_all')
                                  : t('am_block_scoped', { net: fwScope === 'wifi' ? t('firewall_net_wifi') : t('firewall_net_cell') })}
                          </Text>
                        </TouchableOpacity>
                        <Text className="mt-2 text-bodySmall text-consoleFaint">
                          {fwOk ? t('am_fw_root_note') : t('am_fw_vpn_note')}
                        </Text>
                        <Text className="mt-1 text-bodySmall text-consoleFaint">
                          {t('am_uid_note')}
                        </Text>
                        {!fwOk ? (
                          <InfoRow title={t('firewall_tier')} body={t('firewall_lockdown_note')} />
                        ) : null}
                        {!fwOk && vpnStats?.running ? (
                          <Text className="mt-1 text-bodySmall text-consoleFaint">
                            {vpnStats.dropped_packets === 1
                              ? t('firewall_vpn_active_one', { blocked: vpnStats.blocked_count, packets: vpnStats.dropped_packets })
                              : t('firewall_vpn_active', { blocked: vpnStats.blocked_count, packets: vpnStats.dropped_packets })}
                          </Text>
                        ) : null}
                        {!fwOk &&
                        (vpnState?.any.length ?? 0) + (vpnState?.wifi.length ?? 0) + (vpnState?.cell.length ?? 0) > 0 &&
                        !vpnStats?.running ? (
                          <Text className="mt-1 text-bodySmall text-consoleFaint">
                            {t('am_vpn_armed')}
                          </Text>
                        ) : null}
                        {!fwOk && (vpnState?.wifi.length ?? 0) + (vpnState?.cell.length ?? 0) > 0 ? (
                          <Text className="mt-1 text-bodySmall text-consoleFaint">
                            {t('am_scoped_follow', { net: activeNetwork === 'none' ? t('am_net_other') : activeNetwork })}
                          </Text>
                        ) : null}
                      </>
                    )}
                  </Panel>
                  <Panel title={t('am_panel_perms', { n: det.declared_permissions.length })}>
                    {det.declared_permissions.length === 0 ? (
                      <Text className="py-1 text-bodyMedium text-consoleDim">{t('am_no_perms')}</Text>
                    ) : (
                      det.declared_permissions.map((p) => (
                        <Text key={p} className="py-0.5 text-bodySmall text-consoleDim" selectable>
                          {p}
                        </Text>
                      ))
                    )}
                    <InfoRow title={t('am_panel_perms', { n: det.declared_permissions.length })} body={t('am_perms_note')} />
                  </Panel>
                  <PrimaryButton
                    label={t('am_open_app_info')}
                    onPress={() => {
                      void Promise.resolve(AppsModule?.openAppInfo?.(sel.package)).catch(() => {});
                    }}
                  />
                  {fwOk ? (
                    !sel.enabled ? (
                      <>
                        <TouchableOpacity
                          className="mt-3 items-center rounded-m3xs border border-cyberCyan bg-consoleInset py-2.5"
                          onPress={() => {
                            void enableApp(sel);
                          }}
                          accessibilityLabel={t('am_reenable_a11y', { label: sel.label })}
                        >
                          <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">
                            {t('am_reenable')}
                          </Text>
                        </TouchableOpacity>
                        <Text className="mt-2 text-bodySmall text-consoleFaint">
                          {t('am_reenable_note')}
                        </Text>
                      </>
                    ) : canDisable(sel, launcher) ? (
                      <>
                        <TouchableOpacity
                          className="mt-3 items-center rounded-m3xs border border-error bg-consoleInset py-2.5"
                          onPress={() => {
                            disableApp(sel);
                          }}
                          accessibilityLabel={t('am_disable_a11y', { label: sel.label })}
                        >
                          <Text className="font-mono text-labelLarge font-bold uppercase text-error">
                            {t('am_disable')}
                          </Text>
                        </TouchableOpacity>
                        <Text className="mt-2 text-bodySmall text-consoleFaint">
                          {t('am_disable_note')}
                        </Text>
                      </>
                    ) : (
                      <Text className="mt-2 text-bodySmall text-consoleFaint">
                        {isFamily(sel.package)
                          ? t('am_never_family')
                          : NEVER_DISABLE_SYSTEM.includes(sel.package)
                            ? t('am_never_core')
                            : t('am_never_launcher')}
                      </Text>
                    )
                  ) : (
                    <Text className="mt-2 text-bodySmall text-consoleFaint">
                      {t('am_pkg_control_need_root')}
                    </Text>
                  )}
                  {fwOk && canForceStop(sel, launcher) ? (
                    <>
                      <TouchableOpacity
                        className="mt-3 items-center rounded-m3xs border border-error bg-consoleInset py-2.5"
                        onPress={() => {
                          forceStopApp(sel);
                        }}
                        accessibilityLabel={t('am_force_stop_a11y', { label: sel.label })}
                      >
                        <Text className="font-mono text-labelLarge font-bold uppercase text-error">
                          {t('am_force_stop')}
                        </Text>
                      </TouchableOpacity>
                      <Text className="mt-2 text-bodySmall text-consoleFaint">
                        {t('am_force_stop_note')}
                      </Text>
                    </>
                  ) : null}
                  {canUninstall(sel) ? (
                    <>
                      <TouchableOpacity
                        className="mt-3 items-center rounded-m3xs border border-error bg-consoleInset py-2.5"
                        onPress={() => {
                          void uninstall(sel);
                        }}
                        accessibilityLabel={t('am_uninstall_a11y', { label: sel.label })}
                      >
                        <Text className="font-mono text-labelLarge font-bold uppercase text-error">
                          {t('am_uninstall')}
                        </Text>
                      </TouchableOpacity>
                      <Text className="mt-2 text-bodySmall text-consoleFaint">
                        {t('am_uninstall_note')}
                      </Text>
                    </>
                  ) : (
                    <Text className="mt-2 text-bodySmall text-consoleFaint">
                      {sel.own_app
                        ? t('am_own_app')
                        : t('am_system_no_uninstall')}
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
