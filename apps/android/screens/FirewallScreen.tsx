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
import { rootzColors as colors } from 'rootmyandroid-shared';
import { type AppEntry } from '../apps';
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
    vpnBlocked,
    vpnStats,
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

  // The blocked list, whichever tier owns the verdict.
  const blocked: string[] = fwOk
    ? (fw ?? []).map((r) => r.package)
    : (vpnBlocked ?? []);

  return (
    <View>
      <BackRow label="Device" onBack={onBack} />
      <ScreenTitle title="Firewall" animation={toolsTitle} />
      <Text className="mb-4 text-sm leading-5 text-muted">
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
        {fwOk ? (
          <Text className="mt-2 text-xs leading-[17px] text-faint">
            A uid-scoped REJECT on both IPv4 and IPv6, written by the
            purpose-built rootzd operation — never a raw iptables line.
            Blocks apply per Linux user ID: apps that share a UID share one
            verdict (de1984 review lesson).
          </Text>
        ) : (
          <>
            <Text className="mt-2 text-xs leading-[17px] text-faint">
              No root with rootzd — the non-root tier runs a local VPN on
              this phone (blocked apps' traffic is routed into this app's
              tunnel and dropped there). Android shows a VPN key while
              blocking is on.
            </Text>
            {vpnStats?.running ? (
              <Text className="mt-1 text-xs leading-[17px] text-faint">
                VPN lane active: {vpnStats.blocked_count} blocked,
                {vpnStats.dropped_packets} packet
                {vpnStats.dropped_packets === 1 ? '' : 's'} dropped.
              </Text>
            ) : (vpnBlocked ?? []).length > 0 ? (
              <Text className="mt-1 text-xs leading-[17px] text-faint">
                The blocked list is armed but the VPN is not enforcing —
                grant the VPN permission in the system dialog, then block
                an app again from its App Manager sheet.
              </Text>
            ) : null}
            <Text className="mt-1 text-xs leading-[17px] text-faint">
              If Android's VPN settings show "Block connections without VPN"
              (lockdown) for this app, turn it OFF: this VPN routes only
              blocked apps through the tunnel, and lockdown would cut every
              allowed app instead.
            </Text>
          </>
        )}
        {!fwOk && fwTried ? (
          <TouchableOpacity
            className="mt-2 rounded-lg border border-border bg-panel px-3 py-2"
            onPress={() => {
              loadFw();
              loadVpn();
            }}
          >
            <Text className="text-[13px] text-accent">
              Retry loading firewall state with root (rootzd)
            </Text>
          </TouchableOpacity>
        ) : null}
      </Panel>
      <Panel title={`Blocked apps (${blocked.length})`}>
        {blocked.length === 0 ? (
          <Text className="py-1 text-sm text-muted">
            Nothing is blocked. Open an app's sheet in App Manager and use
            the Network panel to block it.
          </Text>
        ) : (
          blocked.map((pkg) => (
            <TouchableOpacity
              key={pkg}
              className="flex-row items-center py-2"
              onPress={() => {
                void setBlocked(pkg, false);
              }}
              disabled={netBusy}
              style={netBusy ? { opacity: 0.5 } : undefined}
              accessibilityLabel={`Remove network block for ${labelOf(pkg)}`}
            >
              <View className="flex-1">
                <Text className="text-[15px] font-semibold text-text" numberOfLines={1}>
                  {labelOf(pkg)}
                </Text>
                <Text className="mt-0.5 text-[13px] text-muted" numberOfLines={1}>
                  {pkg}
                </Text>
              </View>
              <Text className="ml-3 text-[13px] font-semibold" style={{ color: colors.accent }}>
                {netBusy ? 'Working…' : 'Unblock'}
              </Text>
            </TouchableOpacity>
          ))
        )}
      </Panel>
    </View>
  );
}
