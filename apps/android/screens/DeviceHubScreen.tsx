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
} from '../shared';
import toolsTitle from '../assets/tools-title.json';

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
      setSwitchOutcome({ ok: false, message: 'the account number must be exactly 16 digits' });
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
          message: String((e as { message?: string })?.message ?? e ?? 'switch failed'),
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
      <ScreenTitle title="Device" animation={toolsTitle} />
      <Text className="mb-4 text-bodyMedium text-onSurfaceVariant">
        Everything about this phone's apps, storage and control — read-only
        facts, root-powered tools where they exist.
      </Text>
      {/* One-glance status chips (absorbs the old Tools "Device health"
          role; the full health rows stay on the Root & ROM screen). */}
      <View className="mb-4 flex-row flex-wrap gap-2">
        {summary ? <Badge label={`${summary.total} apps`} /> : null}
        <Badge label={rootOk ? 'root via rootzd' : 'no rootzd'} pro={rootOk} />
        {vpnRunning ? <Badge label="VPN firewall on" pro /> : null}
        {storage ? <Badge label={`${fmtBytes(storage.free_bytes)} free`} /> : null}
        {health ? <Badge label={`battery ${health.level_percent}%`} /> : null}
      </View>
      {/* Relay lanes (owner order 2026-12-20): the marriage is VISIBLE —
          the stale-account incident class (rootzd quietly married to one
          number while plans land on another; the 2026-12-20 outage) dies
          here. Root tier only: the reads and the switch ride su. */}
      {rootOk && marriage ? (
        <Panel title="Relay lanes">
          <Row label="Your app account" value={maskAccountTail(accountNumber) || 'not set'} />
          <Row
            label="rootzd identity"
            value={
              marriage.account
                ? `married to ${maskAccountTail(marriage.account)}`
                : 'not paired to any account'
            }
            tone={accountNumber && marriage.account && accountNumber !== marriage.account ? 'warn' : undefined}
          />
          {marriage.deviceId ? (
            <Row label="rootzd device" value={`${marriage.deviceId.slice(0, 12)}…`} />
          ) : null}
          {accountNumber && marriage.account && accountNumber !== marriage.account ? (
            <Text className="mt-1 text-bodySmall" style={{ color: m3.warn }}>
              rootzd is married to a different account than your app account — its relay lane stays down until you switch it.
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
            className="mt-2 rounded-full border border-outline bg-surfaceContainerLowest px-4 py-2.5 text-bodyMedium text-onSurface"
            placeholder="New 16-digit account number"
            placeholderTextColor={m3.onSurfaceVariant}
            keyboardType="number-pad"
            maxLength={16}
            value={switchInput}
            onChangeText={setSwitchInput}
          />
          <View className="mt-2">
            <GhostButton label="Switch rootzd account" onPress={() => setSheetOpen(true)} />
          </View>
        </Panel>
      ) : null}
      <Panel title="Apps">
        <ToolRow
          name="App Manager"
          desc={
            summary
              ? `Every installed package — ${summary.user} user, ${summary.system} system — with sizes, permissions, network control and package control.`
              : 'Every installed package, read-only, with sizes, permissions, network control and package control.'
          }
          onPress={() => onOpen('apps')}
        />
        <ToolRow
          name="Components"
          desc="Activities, services, receivers and providers per app, with their enabled state — enable/disable on the root tier."
          onPress={() => onOpen('components')}
        />
        <ToolRow
          name="Firewall & Package Control"
          desc="See what is blocked from the network right now, on the root tier or the local VPN tier."
          onPress={() => onOpen('firewall')}
        />
        <ToolRow
          name="Tracker scan"
          desc="Find the analytics and advertising SDKs embedded in your installed apps (Exodus Privacy database)."
          onPress={() => onOpen('trackers')}
        />
      </Panel>
      <Panel title="Storage">
        <ToolRow
          name="Disk cleanup"
          desc="Reclaimable cache per app — cleared cache-side only, never app data."
          onPress={() => onOpen('cleanup')}
        />
        <ToolRow
          name="CorpseFinder"
          desc="Leftover data from uninstalled apps, sized. Read-only."
          onPress={() => onOpen('corpses')}
        />
      </Panel>
      <Panel title="Device">
        <ToolRow
          name="Privacy Lockdown"
          desc="Radios and sensors off at lock, back on at unlock — plus manual camera/mic privacy switches."
          onPress={() => onOpen('privacy')}
        />
        <ToolRow
          name="Root & ROM"
          desc="Root and ROM facts, guides, device health and the Rootz installer."
          onPress={() => onOpen('rootrom')}
        />
        <ToolRow
          name="Integrity auditor"
          desc="Bootloader state, root presence, and the derived integrity grade."
          onPress={() => openTab('scan')}
        />
      </Panel>
      {/* The switch confirm (owner ruling 2026-11-29: never Alert.alert —
          custom UI). Pair-first honesty in the copy: nothing changes on
          the phone unless the new account accepts the pair. */}
      {sheetOpen ? (
        <ConfirmSheet
          title="Switch rootzd to a different account?"
          message={
            marriage?.account
              ? `The daemon re-marries from ${maskAccountTail(marriage.account)} to ${
                  maskAccountTail(switchInput) || 'the number above'
                }: it pairs first (nothing changes unless the new account accepts it), archives the old identity, and restarts its relay lane. The change is audit-logged.`
              : 'The daemon creates a FRESH device identity for the number above: it pairs first (nothing changes unless the new account accepts it), archives the old identity, and restarts its relay lane. The change is audit-logged.'
          }
          confirmLabel="Switch"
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
