/**
 * apps/android/screens/DeviceHubScreen.tsx — the Device tab hub (owner
 * order 2026-11-29: the fixed 4-tab shell — Scan · Device · Files ·
 * Account). Top: one-glance status (root tier via one rootzd probe,
 * app count, storage, battery, VPN enforcement). Below: the feature
 * grid — a new feature lands here as a tile, NEVER as a new tab. The
 * full screens behind the tiles are the Device sub-screens.
 *
 * @format
 */

import React, { useEffect, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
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
  AppsModule,
  Badge,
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
  useStorage,
  type DeviceScreen,
  InfoRow,
} from '../shared';
import toolsTitle from '../assets/tools-title.json';
import { t } from '../i18n';

export function DeviceHubScreen({
  onOpen,
  openTab,
  accountNumber,
}: {
  onOpen: (s: DeviceScreen) => void;
  openTab: (t: 'scan' | 'account') => void;
  accountNumber: string;
}) {
  // Inventory (read-only PackageManager listing — no su needed): the app
  // count chip. Reload is not exposed here; the sub-screens own their data.
  const [apps, setApps] = useState<AppEntry[] | null>(null);
  useEffect(() => {
    Promise.resolve(AppsModule?.listApps?.())
      .then((list) => {
        if (Array.isArray(list)) setApps(list);
      })
      .catch(() => {});
  }, []);
  const summary = apps ? summarizeApps(apps) : null;

  // Root-tier probe: ONE rootzd read on mount (the same first-su-call
  // Magisk-prompt cadence the old Apps tab had). Parse success = rootzd
  // answered = root tier available; the map itself is not rendered here —
  // App Manager owns the sizes.
  const [rootOk, setRootOk] = useState(false);
  useEffect(() => {
    Promise.resolve(AppsModule?.rootzdApps?.())
      .then((out) => {
        if (parseRootzdAppsJson(String(out ?? ''))) setRootOk(true);
      })
      .catch(() => {});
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
      {/* One-glance status chips (absorbs the old Tools "Device health"
          role; the full health rows stay on the Root & ROM screen). */}
      <View className="mb-4 flex-row flex-wrap gap-2">
        {summary ? <Badge label={t('hub_badge_apps', { n: summary.total })} /> : null}
        <Badge label={rootOk ? t('hub_badge_root') : t('hub_badge_no_rootzd')} pro={rootOk} />
        {vpnRunning ? <Badge label={t('hub_badge_vpn')} pro /> : null}
        {storage ? <Badge label={t('hub_badge_free', { size: fmtBytes(storage.free_bytes) })} /> : null}
        {health ? <Badge label={t('hub_badge_battery', { n: health.level_percent })} /> : null}
      </View>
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
      {/* The on-device AI harness (the mobile /harness twin): the model
          status + the chat with the local Rootz Agent. */}
      <Panel title={t('hub_panel_harness')}>
        <ToolRow
          name={t('hub_harness_name')}
          desc={t('hub_harness_desc')}
          onPress={() => onOpen('harness')}
        />
      </Panel>
      <Panel title={t('hub_panel_apps')}>
        <ToolRow
          name={t('hub_apps_name')}
          desc={
            summary
              ? t('hub_apps_desc_ready', { user: summary.user, system: summary.system })
              : t('hub_apps_desc')
          }
          onPress={() => onOpen('apps')}
        />
        <ToolRow
          name={t('hub_comps_name')}
          desc={t('hub_comps_desc')}
          onPress={() => onOpen('components')}
        />
        <ToolRow
          name={t('hub_fw_name')}
          desc={t('hub_fw_desc')}
          onPress={() => onOpen('firewall')}
        />
        <ToolRow
          name={t('hub_trackers_name')}
          desc={t('hub_trackers_desc')}
          onPress={() => onOpen('trackers')}
        />
      </Panel>
      <Panel title={t('hub_panel_storage')}>
        <ToolRow
          name={t('hub_cleanup_name')}
          desc={t('hub_cleanup_desc')}
          onPress={() => onOpen('cleanup')}
        />
        <ToolRow
          name={t('hub_corpses_name')}
          desc={t('hub_corpses_desc')}
          onPress={() => onOpen('corpses')}
        />
      </Panel>
      <Panel title={t('hub_panel_device')}>
        <ToolRow
          name={t('hub_privacy_name')}
          desc={t('hub_privacy_desc')}
          onPress={() => onOpen('privacy')}
        />
        <ToolRow
          name={t('hub_rootrom_name')}
          desc={t('hub_rootrom_desc')}
          onPress={() => onOpen('rootrom')}
        />
        <ToolRow
          name={t('hub_scan_name')}
          desc={t('hub_scan_desc')}
          onPress={() => openTab('scan')}
        />
        {/* The two-device flow entry (owner order 2026-12-29: moved to the
            END of the hub's selection list). */}
        <ToolRow
          name={t('hub_rootdevice_name')}
          desc={t('hub_rootdevice_desc')}
          onPress={() => onOpen('rootdevice')}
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
