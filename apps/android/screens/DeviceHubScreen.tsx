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
import { Text, View } from 'react-native';
import { parseRootzdAppsJson, parseVpnStatsJson, summarizeApps, type AppEntry } from '../apps';
import {
  AppsModule,
  Badge,
  Panel,
  ScreenTitle,
  ToolRow,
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
}: {
  onOpen: (s: DeviceScreen) => void;
  openTab: (t: 'scan' | 'account') => void;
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
    </View>
  );
}
