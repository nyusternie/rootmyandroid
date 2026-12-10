/**
 * apps/android/screens/FirewallScreen.tsx — the Firewall & Package Control
 * overview screen (owner order 2026-11-29: the hub-shell makeover gives
 * the firewall its own tile; the per-app block/unblock stays in the App
 * Manager detail sheet — this screen answers "what is blocked right
 * now?" at a glance, on either tier). Root tier = the rootzd firewall
 * (uid-scoped REJECT on both IPv4 and IPv6, survives reboots); non-root
 * tier = the local VPN blocklist. Both ride the shared useFirewallLane
 * hook — the exact code the App Manager sheet uses; writes never run a
 * raw iptables line (DANGEROUS in the CommandGuard — dedicated rootzd
 * operations only). Nothing here is relay-exposed: local UI only.
 *
 * @format
 */

import React, { useEffect, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { type AppEntry, type FirewallScope } from '../apps';
import {
  AppsModule,
  BackRow,
  Panel,
  Row,
  ScreenTitle,
  useFirewallLane,
} from '../shared';
import toolsTitle from '../assets/tools-title.json';

export function FirewallScreen({ onBack }: { onBack: () => void }) {
  const lane = useFirewallLane();
  const {
    fw,
    fwOk,
    fwTried,
    vpnState,
    vpnStats,
    activeNetwork,
    effectiveNow,
    netBusy,
    setBlocked,
    loadFw,
    loadVpn,
  } = lane;

  // Inventory (read-only PackageManager listing): labels for the blocked
  // rows — packages without an inventory entry keep the raw package name.
  const [apps, setApps] = useState<AppEntry[] | null>(null);
  useEffect(() => {
    Promise.resolve(AppsModule?.listApps?.())
      .then((list) => {
        if (Array.isArray(list)) setApps(list);
      })
      .catch(() => {});
  }, []);

  const labelOf = (pkg: string): string => {
    const a = apps?.find((x) => x.package === pkg);
    return a ? a.label : pkg;
  };

  // The blocked list, whichever tier owns the verdict — every entry
  // with its per-network scope (owner-approved v1 design 2026-12-09):
  // root entries carry their scope from rootzd; VPN entries resolve via
  // the per-scope lists.
  const blocked: { pkg: string; scope: string }[] = fwOk
    ? (fw ?? []).map((r) => ({ pkg: r.package, scope: r.network }))
    : [
        ...(vpnState?.any ?? []).map((p) => ({ pkg: p, scope: 'any' })),
        ...(vpnState?.wifi ?? []).map((p) => ({ pkg: p, scope: 'wifi' })),
        ...(vpnState?.cell ?? []).map((p) => ({ pkg: p, scope: 'cell' })),
      ];
  const scopeLabel = (s: string) =>
    s === 'any' ? 'all networks' : s === 'wifi' ? 'Wi-Fi only' : 'cellular only';

  return (
    <View>
      <BackRow label="Device" onBack={onBack} />
      <ScreenTitle title="Firewall" animation={toolsTitle} />
      <Text className="mb-4 text-bodyMedium text-onSurfaceVariant">
        Network control per app — root (rootzd) or the non-root local VPN
        tier, whichever this phone has.
      </Text>
      <Panel title="Status">
        <Row
          label="Tier"
          value={
            fwOk
              ? 'root — rootzd (survives reboots)'
              : vpnStats?.running
                ? 'local VPN (no root)'
                : 'local VPN (not enforcing)'
          }
          tone={fwOk ? 'good' : undefined}
        />
        <Row
          label="Active network"
          value={
            activeNetwork === 'wifi'
              ? 'Wi-Fi'
              : activeNetwork === 'cell'
                ? 'Cellular'
                : 'Other / none'
          }
        />
        <Row
          label="Blocked right now"
          value={`${effectiveNow.length} app${effectiveNow.length === 1 ? '' : 's'}`}
        />
        {fwOk ? (
          <Text className="mt-2 text-bodySmall text-outline">
            A uid-scoped REJECT on both IPv4 and IPv6, written by the
            purpose-built rootzd operation — never a raw iptables line.
            Blocks apply per Linux user ID: apps that share a UID share one
            verdict (de1984 review lesson).
          </Text>
        ) : (
          <>
            <Text className="mt-2 text-bodySmall text-outline">
              No root with rootzd — the non-root tier runs a local VPN on
              this phone (blocked apps' traffic is routed into this app's
              tunnel and dropped there). Android shows a VPN key while
              blocking is on.
            </Text>
            {vpnStats?.running ? (
              <Text className="mt-1 text-bodySmall text-outline">
                VPN lane active: {vpnStats.blocked_count} blocked,
                {vpnStats.dropped_packets} packet
                {vpnStats.dropped_packets === 1 ? '' : 's'} dropped.
              </Text>
            ) : blocked.length > 0 ? (
              <Text className="mt-1 text-bodySmall text-outline">
                The blocked list is armed but the VPN is not enforcing —
                grant the VPN permission in the system dialog, then block
                an app again from its App Manager sheet.
              </Text>
            ) : null}
            {!fwOk &&
            (vpnState?.wifi.length ?? 0) + (vpnState?.cell.length ?? 0) > 0 ? (
              <Text className="mt-1 text-bodySmall text-outline">
                Scoped rules follow the phone across networks — the VPN
                idles armed while the active network has no scoped rule
                to apply.
              </Text>
            ) : null}
            <Text className="mt-1 text-bodySmall text-outline">
              If Android's VPN settings show "Block connections without VPN"
              (lockdown) for this app, turn it OFF: this VPN routes only
              blocked apps through the tunnel, and lockdown would cut every
              allowed app instead.
            </Text>
          </>
        )}
        {!fwOk && fwTried ? (
          <TouchableOpacity
            className="mt-2 self-start rounded-full bg-secondaryContainer px-4 py-2.5"
            onPress={() => {
              loadFw();
              loadVpn();
            }}
          >
            <Text className="text-labelLarge font-medium text-onSecondaryContainer">
              Retry loading firewall state with root (rootzd)
            </Text>
          </TouchableOpacity>
        ) : null}
      </Panel>
      <Panel title={`Blocked apps (${blocked.length})`}>
        {blocked.length === 0 ? (
          <Text className="py-1 text-bodyMedium text-onSurfaceVariant">
            Nothing is blocked. Open an app's sheet in App Manager and use
            the Network panel to block it.
          </Text>
        ) : (
          blocked.map(({ pkg, scope }) => (
            <TouchableOpacity
              key={pkg}
              className="flex-row items-center py-2"
              onPress={() => {
                void setBlocked(pkg, false, scope as FirewallScope);
              }}
              disabled={netBusy}
              style={netBusy ? { opacity: 0.5 } : undefined}
              accessibilityLabel={`Remove network block for ${labelOf(pkg)}`}
            >
              <View className="flex-1">
                <Text className="text-bodyLarge font-medium text-onSurface" numberOfLines={1}>
                  {labelOf(pkg)}
                </Text>
                <Text className="mt-0.5 text-bodySmall text-onSurfaceVariant" numberOfLines={1}>
                  {pkg} · {scopeLabel(scope)}
                </Text>
              </View>
              <Text className="ml-3 text-labelLarge font-medium text-primary">
                {netBusy ? 'Working…' : 'Unblock'}
              </Text>
            </TouchableOpacity>
          ))
        )}
      </Panel>
    </View>
  );
}
