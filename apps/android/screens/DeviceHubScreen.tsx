/**
 * apps/android/screens/DeviceHubScreen.tsx — the DEVICES tab hub (owner
 * order 2026-11-29: the fixed shell — Scan · Device · Files · Account).
 * Owner order 2026-12-31: "DEVICE should report on the DEVICE DETAILS at
 * the top/HERO then list the various 'TOOLKIT' items" — the hero panel
 * reports the selected device (model, Android, RAM, storage, battery,
 * root, app count, VPN firewall); the Toolkit panel carries the
 * device-level screens (Integrity Auditor, Root Another Device); the
 * Relay Lanes panel (root tier) carries the rootzd marriage + account
 * switch + Sync Clients.
 *
 * Owner order 2027-01-01: the tab is renamed DEVICES and "this screen
 * will now allow you to select ANY device that is synced to your
 * account" — the "Your Devices" panel lists this device plus every
 * device synced to the account (audit sync, Guardian pairing, Rootz
 * relay — merged in devices.ts); selecting one swaps the hero panel to
 * that device's facts. Privacy Lockdown moved to APPS; Root & ROM moved
 * to DISCOVER.
 *
 * @format
 */

import React, { useEffect, useMemo, useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import {
  maskAccountTail,
  parseRootzdAppsJson,
  parseRootzdMarriage,
  parseRootzdSwitchOutcome,
  parseVpnStatsJson,
  summarizeApps,
  type AppEntry,
  type RootzdMarriage,
} from '../apps';
import {
  mergeSyncedDevices,
  parseAuditRows,
  parsePairedRows,
  type SyncedDevice,
} from '../devices';
import { listDeviceAudits, listGuardianDevices } from '../guardian';
import { listRelayDevices } from '../relay-client';
import {
  AppsModule,
  ConfirmSheet,
  GhostButton,
  Panel,
  RootzdLaneModule,
  Row,
  ScreenTitle,
  ToolRow,
  useM3,
  VpnFirewallModule,
  fmtBytes,
  useHealth,
  useRootzInstaller,
  useStorage,
  openSite,
  type DeviceScreen,
  InfoRow,
} from '../shared';
import { AuditModule } from '../shared';
import { formatGiB, type HarnessDeviceInfo } from '../harness';
import toolsTitle from '../assets/tools-title.json';
import { t } from '../i18n';

function sourceLabel(source: SyncedDevice['sources'][number]): string {
  switch (source) {
    case 'audit':
      return t('hub_device_source_audit');
    case 'guardian':
      return t('hub_device_source_guardian');
    case 'relay':
      return t('hub_device_source_relay');
  }
}

function formatSeen(iso: string | null): string {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString();
}

export function DeviceHubScreen({
  onOpen,
  accountNumber,
}: {
  onOpen: (s: DeviceScreen) => void;
  accountNumber: string;
}) {
  // Inventory (read-only PackageManager listing — no su needed): the app
  // count row. Reload is not exposed here; the sub-screens own their data.
  const [apps, setApps] = useState<AppEntry[] | null>(null);
  useEffect(() => {
    Promise.resolve(AppsModule?.listApps?.())
      .then((list) => {
        if (Array.isArray(list)) setApps(list);
      })
      .catch(() => {});
  }, []);
  const summary = apps ? summarizeApps(apps) : null;

  // The device-details hero snapshot (Build/MemoryInfo/Battery/thermal) —
  // the same native read the AI Harness screen uses.
  const [device, setDevice] = useState<HarnessDeviceInfo | null>(null);
  useEffect(() => {
    Promise.resolve(AuditModule?.getHarnessDevice?.())
      .then((info) => {
        if (info) setDevice(info);
      })
      .catch(() => {});
  }, []);

  // Root-tier probe: ONE rootzd read on mount (the same first-su-call
  // Magisk-prompt cadence the old Apps tab had). Parse success = rootzd
  // answered = root tier available; the map itself is not rendered here —
  // App Manager owns the sizes.
  const rootz = useRootzInstaller();
  const [rootOk, setRootOk] = useState(false);
  const probeRootzd = () => {
    Promise.resolve(AppsModule?.rootzdApps?.())
      .then((out) => {
        if (parseRootzdAppsJson(String(out ?? ''))) setRootOk(true);
      })
      .catch(() => {});
  };
  useEffect(() => {
    probeRootzd();
  }, []);

  // VPN tier probe (no root needed): is the non-root firewall enforcing?
  const [vpnRunning, setVpnRunning] = useState(false);
  useEffect(() => {
    Promise.resolve(VpnFirewallModule?.stats?.())
      .then((out) => {
        const parsed = parseVpnStatsJson(String(out ?? ''));
        if (parsed?.running) setVpnRunning(true);
      })
      .catch(() => {});
  }, []);

  // ── The synced-devices list (owner order 2027-01-01) ────────────────
  // This device's own audit id + label (the same pair the scan sync
  // sends), then every device synced to the account: the audit-sync rows
  // (POST /v1/device/audit/list), the Guardian-paired devices and the
  // Rootz relay devices. Merged by device id in devices.ts.
  const [thisId, setThisId] = useState('');
  const [thisName, setThisName] = useState('');
  useEffect(() => {
    let alive = true;
    Promise.all([
      Promise.resolve(AuditModule?.getDeviceId?.()).catch(() => ''),
      Promise.resolve(AuditModule?.getDeviceName?.()).catch(() => ''),
    ]).then(([id, name]) => {
      if (!alive) return;
      if (typeof id === 'string') setThisId(id);
      if (typeof name === 'string') setThisName(name);
    });
    return () => {
      alive = false;
    };
  }, []);

  const [auditData, setAuditData] = useState<unknown>(null);
  const [guardianData, setGuardianData] = useState<unknown>(null);
  const [relayData, setRelayData] = useState<unknown>(null);
  const [syncedLoading, setSyncedLoading] = useState(false);
  useEffect(() => {
    if (!/^\d{16}$/.test(accountNumber)) {
      setAuditData(null);
      setGuardianData(null);
      setRelayData(null);
      return;
    }
    let alive = true;
    setSyncedLoading(true);
    Promise.all([
      listDeviceAudits(accountNumber).catch(() => null),
      listGuardianDevices(accountNumber).catch(() => null),
      listRelayDevices(accountNumber).catch(() => null),
    ])
      .then(([auditsRes, guardianRes, relayRes]) => {
        if (!alive) return;
        setAuditData(auditsRes?.data ?? null);
        setGuardianData(guardianRes?.data ?? null);
        setRelayData(relayRes?.data ?? null);
      })
      .finally(() => {
        if (alive) setSyncedLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [accountNumber]);

  const devices = useMemo(
    () =>
      mergeSyncedDevices({
        thisDevice: thisId ? { id: thisId, name: thisName || t('hub_device_this') } : null,
        audits: parseAuditRows(auditData),
        guardian: parsePairedRows(guardianData),
        relay: parsePairedRows(relayData),
      }),
    [thisId, thisName, auditData, guardianData, relayData],
  );

  const [selectedId, setSelectedId] = useState('');
  // Default selection: this device as soon as its id is known.
  useEffect(() => {
    if (thisId) setSelectedId((cur) => cur || thisId);
  }, [thisId]);
  const selected = devices.find((d) => d.id === selectedId) ?? devices[0] ?? null;

  const [health] = useHealth();
  const storage = useStorage();
  const m3 = useM3();

  // Relay lanes (owner order 2026-12-20): the rootzd marriage, VISIBLE —
  // the silent stale-account incident class dies here. Root tier only
  // (the reads ride su); fetched when the rootzd probe says the tier is
  // up. Fail-closed: a failed read renders nothing, never a guessed
  // marriage.
  const [marriage, setMarriage] = useState<RootzdMarriage | null>(null);
  const [switchInput, setSwitchInput] = useState('');
  const [sheetOpen, setSheetOpen] = useState(false);
  const [switchBusy, setSwitchBusy] = useState(false);
  const [switchOutcome, setSwitchOutcome] = useState<{ ok: boolean; message: string } | null>(null);
  useEffect(() => {
    if (!rootOk) return;
    Promise.resolve(RootzdLaneModule?.rootzdMarriage?.())
      .then((raw) => {
        const parsed = parseRootzdMarriage(String(raw ?? ''));
        setMarriage(parsed);
        setSwitchInput(/^\d{16}$/.test(accountNumber) ? accountNumber : '');
      })
      .catch(() => {});
  }, [rootOk, accountNumber]);

  const runSwitch = () => {
    const target = switchInput.trim();
    if (!/^\d{16}$/.test(target)) {
      setSwitchOutcome({ ok: false, message: t('hub_switch_invalid') });
      return;
    }
    setSwitchBusy(true);
    Promise.resolve(RootzdLaneModule?.rootzdAccountSwitch?.(target))
      .then((raw) => {
        setSwitchOutcome(parseRootzdSwitchOutcome(String(raw ?? '')));
      })
      .catch((e: unknown) => {
        setSwitchOutcome({
          ok: false,
          // The honest module rejects: timeout (an old pre-account module
          // hangs in daemon mode — v26.12.20+ required) or su unavailable.
          message: String((e as { message?: string })?.message ?? e ?? t('hub_switch_failed')),
        });
      })
      .finally(() => {
        setSwitchBusy(false);
        // Re-read the marriage — a committed switch changed it.
        Promise.resolve(RootzdLaneModule?.rootzdMarriage?.())
          .then((raw) => {
            setMarriage(parseRootzdMarriage(String(raw ?? '')));
          })
          .catch(() => {});
      });
  };

  return (
    <View>
      <ScreenTitle title={t('hub_title')} animation={toolsTitle} />
      <InfoRow title={t('hub_title')} body={t('hub_intro')} />
      {/* THE DEVICE PICKER (owner order 2027-01-01): every device synced
          to the account — this phone plus the audit-sync, Guardian and
          Rootz-relay rows. Selecting one swaps the hero panel below. */}
      <Panel title={t('hub_devices_panel')}>
        {devices.length === 0 ? (
          <Text className="py-1 text-bodyMedium text-consoleDim">{t('hub_device_none')}</Text>
        ) : (
          devices.map((d) => {
            const active = selected?.id === d.id;
            return (
              <TouchableOpacity
                key={d.id}
                className={`mb-1.5 rounded-m3xs border px-3 py-2 ${
                  active ? 'border-cyberCyan bg-consoleInset' : 'border-consoleLine bg-consoleInset'
                }`}
                onPress={() => setSelectedId(d.id)}
                accessibilityLabel={t('hub_device_select_a11y', { name: d.name })}
                accessibilityState={{ selected: active }}
              >
                <View className="flex-row items-center gap-2">
                  <Text className="flex-1 text-bodyLarge font-medium text-consoleInk" numberOfLines={1}>
                    {d.name}
                  </Text>
                  {d.isThis ? (
                    <Text className="rounded-m3xs border border-cyberCyan px-1.5 py-0.5 font-mono text-labelSmall font-bold uppercase text-cyberCyan">
                      {t('hub_device_this')}
                    </Text>
                  ) : null}
                  {active ? <Text className="text-cyberCyan">✓</Text> : null}
                </View>
                <Text className="mt-0.5 text-bodySmall text-consoleDim">
                  {d.lastSeen
                    ? `${t('hub_device_last_sync')}: ${formatSeen(d.lastSeen)}`
                    : t('hub_device_unsynced')}
                  {d.sources.length
                    ? ` · ${d.sources.map(sourceLabel).join(' · ')}`
                    : ''}
                </Text>
              </TouchableOpacity>
            );
          })
        )}
        {syncedLoading ? (
          <Text className="mt-1 text-bodySmall text-consoleFaint">{t('hub_device_loading')}</Text>
        ) : null}
        {!/^\d{16}$/.test(accountNumber) ? (
          <Text className="mt-1 text-bodySmall text-consoleFaint">{t('hub_device_no_account')}</Text>
        ) : null}
      </Panel>
      {/* THE DEVICE-DETAILS HERO (owner order 2026-12-31): the selected
          device's facts at the top of the tab, before the toolkit. This
          device reports live local facts; a synced device reports what
          its latest sync carried (never invented). */}
      <Panel title={t('hub_hero_title')}>
        {selected && !selected.isThis ? (
          <>
            <Row label={t('hub_hero_device')} value={selected.name} />
            <Row label={t('hub_hero_android')} value={selected.os ?? '—'} />
            <Row label={t('hub_device_last_sync')} value={formatSeen(selected.lastSeen)} />
            <Row
              label={t('hub_hero_apps')}
              value={selected.appsTotal != null ? String(selected.appsTotal) : '—'}
            />
            <Row
              label={t('hub_device_backup_part')}
              value={
                selected.backupParticipating != null && selected.backupExcluded != null
                  ? t('hub_device_backup_value', {
                      p: selected.backupParticipating,
                      e: selected.backupExcluded,
                    })
                  : '—'
              }
            />
            <Row
              label={t('hub_device_sources')}
              value={selected.sources.length ? selected.sources.map(sourceLabel).join(' · ') : '—'}
            />
          </>
        ) : (
          <>
            <Row label={t('hub_hero_device')} value={device ? device.model : '—'} />
            <Row label={t('hub_hero_android')} value={device ? device.android : '—'} />
            <Row
              label={t('hub_hero_ram')}
              value={
                device
                  ? `${formatGiB(device.free_ram_gib)} / ${formatGiB(device.total_ram_gib)}`
                  : '—'
              }
            />
            <Row
              label={t('hub_hero_storage')}
              value={storage ? t('hub_badge_free', { size: fmtBytes(storage.free_bytes) }) : '—'}
            />
            <Row
              label={t('hub_hero_battery')}
              value={
                health
                  ? `${health.level_percent}%${device ? ` · ${device.thermal}` : ''}`
                  : device
                    ? `${device.battery_pct}% · ${device.thermal}`
                    : '—'
              }
            />
            <Row
              label={t('hub_hero_root')}
              value={rootOk ? t('hub_badge_root') : t('hub_badge_no_rootzd')}
              tone={rootOk ? 'good' : undefined}
            />
            <Row label={t('hub_hero_apps')} value={summary ? String(summary.total) : '—'} />
            <Row
              label={t('hub_hero_vpn')}
              value={vpnRunning ? t('hub_hero_vpn_on') : t('hub_hero_vpn_off')}
            />
          </>
        )}
      </Panel>
      {/* Relay lanes (owner order 2026-12-20): the marriage is VISIBLE —
          the stale-account incident class (rootzd quietly married to one
          number while plans land on another; the 2026-12-20 outage) dies
          here. Root tier only: the reads and the switch ride su. */}
      {rootOk && marriage ? (
        <Panel title={t('hub_lanes_title')}>
          <Row label={t('hub_lanes_app_account')} value={maskAccountTail(accountNumber) || t('hub_lanes_not_set')} />
          <Row
            label={t('hub_lanes_rootzd')}
            value={
              marriage.account
                ? t('hub_lanes_married_to', { acct: maskAccountTail(marriage.account) })
                : t('hub_lanes_not_paired')
            }
            tone={accountNumber && marriage.account && accountNumber !== marriage.account ? 'warn' : undefined}
          />
          {marriage.deviceId ? (
            <Row label={t('hub_lanes_device')} value={`${marriage.deviceId.slice(0, 12)}…`} />
          ) : null}
          {accountNumber && marriage.account && accountNumber !== marriage.account ? (
            <Text className="mt-1 text-bodySmall" style={{ color: m3.warn }}>
              {t('hub_lanes_mismatch')}
            </Text>
          ) : null}
          {switchOutcome ? (
            <Text
              className="mt-1 text-bodySmall"
              style={{ color: switchOutcome.ok ? m3.primary : m3.error }}
            >
              {switchOutcome.ok ? `✓ ${switchOutcome.message}` : `✗ ${switchOutcome.message}`}
            </Text>
          ) : null}
          <TextInput
            className="mt-2 rounded-m3xs border border-consoleLine bg-consoleInset px-3.5 py-2.5 font-mono text-bodyMedium text-consoleInk"
            placeholder={t('hub_switch_placeholder')}
            placeholderTextColor={m3.onSurfaceVariant}
            keyboardType="number-pad"
            maxLength={16}
            value={switchInput}
            onChangeText={setSwitchInput}
          />
          <View className="mt-2">
            <GhostButton label={t('hub_switch_button')} onPress={() => setSheetOpen(true)} />
          </View>
          {/* The secure-sync client ceremony (owner orders 2026-12-22):
              the on-phone TAP UI — root tier, same lane as the marriage
              panel above. */}
          <View className="mt-2">
            <ToolRow
              name={t('hub_clients_name')}
              desc={t('hub_clients_desc')}
              onPress={() => onOpen('clients')}
            />
          </View>
        </Panel>
      ) : null}
      {/* THE DEVICE TOOLKIT (owner order 2026-12-31): the device-level
          screens — app-level tools live in the APPS tab. Owner order
          2027-01-01: Privacy Lockdown moved to APPS and Root & ROM moved
          to DISCOVER, leaving the rooting-related rows here. AMENDED
          2027-01-01 (owner order): Root & ROM moved BACK here — its own
          custom screen UI/UX belongs with the device tools. */}
      <Panel title={t('hub_panel_toolkit')}>
        {/* The two-device flow entry (owner order 2026-12-29: moved to the
            END of the hub's selection list). */}
        <ToolRow
          name={t('hub_rootdevice_name')}
          desc={t('hub_rootdevice_desc')}
          onPress={() => onOpen('rootdevice')}
        />
        {/* Master Key — the Universal Device Unlocker (owner order
            2027-01-01): the NATIVE flasher screen (the web tool's twin —
            USB host stack + the system document picker). */}
        <ToolRow
          name={t('hub_masterkey_name')}
          desc={t('hub_masterkey_desc')}
          onPress={() => onOpen('masterkey')}
        />
      </Panel>
      {/* Root & ROM (owner order 2027-01-01: "UNDER DEVICES, 'ROOT & ROM'
          SHOULD NOT BE IT'S OWN SCREEN — MAKE IT INTO ITS OWN SECTION WITH
          THE LINKS IT HAS ON THE SCREEN"): the old RootRomScreen's links
          live here — the three guides. The old Device Health panel is
          removed (the hero panel carries the device facts). AMENDED
          2027-01-02 (owner order: "UNDER ROOT & ROM, 'Integrity Auditor'
          just opens 'Health Scan' PLEASE FIX OR REMOVE"): the Integrity
          Auditor row was REMOVED — it only opened the Health Scan tab,
          which IS the integrity audit (bootloader state, root presence,
          the integrity grade) and lives in the primary dock tab. */}
      <Panel title={t('rootrom_title')}>
        <ToolRow
          name={t('rootrom_rooting_name')}
          desc={t('rootrom_rooting_desc')}
          onPress={openSite('/guides/what-is-rooting')}
        />
        <ToolRow
          name={t('rootrom_boot_name')}
          desc={t('rootrom_boot_desc')}
          onPress={openSite('/guides/check-bootloader-status')}
        />
        <ToolRow
          name={t('rootrom_logcat_name')}
          desc={t('rootrom_logcat_desc')}
          onPress={openSite('/guides/what-is-logcat')}
        />
      </Panel>
      {/* The Rootz section (owner order 2027-01-01): the two Rootz
          pieces — the Rootz app (wireless-ADB pairing, relay daemon,
          llama-server start) and the rootzd daemon (the rooted module). */}
      <Panel title={t('hub_rootz_panel')}>
        <ToolRow
          name={t('hub_rootz_app_name')}
          desc={
            rootz.status?.installed
              ? t('rootrom_rootz_installed_desc', { version: rootz.status.versionName ?? t('rootrom_rootz_unknown') })
              : t('rootrom_rootz_install_desc')
          }
          note={
            rootz.busy
              ? t('rootrom_rootz_downloading')
              : rootz.message || undefined
          }
          onPress={() => {
            if (rootz.status?.installed) void rootz.open();
            else void rootz.install();
          }}
        />
        <ToolRow
          name={t('hub_rootz_daemon_name')}
          desc={rootOk ? t('hub_rootz_daemon_ok') : t('hub_rootz_daemon_missing')}
          onPress={probeRootzd}
        />
      </Panel>
      {/* The Remote panel (owner order 2027-01-01): Terminal and the
          Guardian Angel console moved to the APPS tab (REMOTE / GUARDIAN
          sections) — the device-level secure-sync client ceremony stays
          here. Reachable ALWAYS (2027-01-01): the Relay Lanes panel above
          is rootOk-gated (su probe), and a denied su grant hid this
          approval surface entirely; the screen itself renders the honest
          unavailable state when su is unavailable. */}
      <Panel title={t('hub_panel_remote')}>
        <ToolRow
          name={t('hub_clients_name')}
          desc={t('hub_clients_desc')}
          onPress={() => onOpen('clients')}
        />
      </Panel>
      {/* The switch confirm (owner ruling 2026-11-29: never Alert.alert —
          custom UI). Pair-first honesty in the copy: nothing changes on
          the phone unless the new account accepts the pair. */}
      {sheetOpen ? (
        <ConfirmSheet
          title={t('hub_switch_sheet_title')}
          message={
            marriage?.account
              ? t('hub_switch_sheet_married', {
                  from: maskAccountTail(marriage.account),
                  to: maskAccountTail(switchInput) || t('hub_switch_to_fallback'),
                })
              : t('hub_switch_sheet_fresh')
          }
          confirmLabel={t('hub_switch_sheet_confirm')}
          busy={switchBusy}
          onCancel={() => setSheetOpen(false)}
          onConfirm={() => {
            setSheetOpen(false);
            runSwitch();
          }}
        />
      ) : null}
    </View>
  );
}
