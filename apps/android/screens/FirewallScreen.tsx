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
  InfoRow,
} from '../shared';
import toolsTitle from '../assets/tools-title.json';
import { t } from '../i18n';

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
    s === 'any' ? t('firewall_scope_any') : s === 'wifi' ? t('firewall_scope_wifi') : t('firewall_scope_cell');

  return (
    <View>
      <BackRow label={t('hub_title')} onBack={onBack} />
      <ScreenTitle title={t('firewall_title')} animation={toolsTitle} />
      <InfoRow title={t('firewall_title')} body={t('firewall_intro')} />
      <Panel title={t('firewall_status_panel')}>
        <Row
          label={t('firewall_tier')}
          value={
            fwOk
              ? t('firewall_tier_root')
              : vpnStats?.running
                ? t('firewall_tier_vpn')
                : t('firewall_tier_vpn_off')
          }
          tone={fwOk ? 'good' : undefined}
        />
        <Row
          label={t('firewall_active_network')}
          value={
            activeNetwork === 'wifi'
              ? t('firewall_net_wifi')
              : activeNetwork === 'cell'
                ? t('firewall_net_cell')
                : t('firewall_net_other')
          }
        />
        <Row
          label={t('firewall_blocked_now')}
          value={effectiveNow.length === 1 ? t('firewall_blocked_one') : t('firewall_blocked_count', { n: effectiveNow.length })}
        />
        {fwOk ? (
          <InfoRow title={t('firewall_tier')} body={t('firewall_root_note')} />
        ) : (
          <>
            <InfoRow title={t('firewall_tier')} body={t('firewall_vpn_note')} />
            {vpnStats?.running ? (
              <Text className="mt-1 text-bodySmall text-consoleFaint">
                {vpnStats.dropped_packets === 1
                  ? t('firewall_vpn_active_one', { blocked: vpnStats.blocked_count, packets: vpnStats.dropped_packets })
                  : t('firewall_vpn_active', { blocked: vpnStats.blocked_count, packets: vpnStats.dropped_packets })}
              </Text>
            ) : blocked.length > 0 ? (
              <Text className="mt-1 text-bodySmall text-consoleFaint">
                {t('firewall_vpn_armed')}
              </Text>
            ) : null}
            {!fwOk &&
            (vpnState?.wifi.length ?? 0) + (vpnState?.cell.length ?? 0) > 0 ? (
              <Text className="mt-1 text-bodySmall text-consoleFaint">
                {t('firewall_scoped_note')}
              </Text>
            ) : null}
            <InfoRow title={t('firewall_tier')} body={t('firewall_lockdown_note')} />
          </>
        )}
        {!fwOk && fwTried ? (
          <TouchableOpacity
            className="mt-2 self-start rounded-m3xs border border-cyberCyan bg-consoleInset px-4 py-2.5"
            onPress={() => {
              loadFw();
              loadVpn();
            }}
          >
            <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">
              {t('firewall_retry')}
            </Text>
          </TouchableOpacity>
        ) : null}
      </Panel>
      <Panel title={t('firewall_blocked_panel', { n: blocked.length })}>
        {blocked.length === 0 ? (
          <Text className="py-1 text-bodyMedium text-consoleDim">
            {t('firewall_blocked_empty')}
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
              accessibilityLabel={t('firewall_a11y_remove', { label: labelOf(pkg) })}
            >
              <View className="flex-1">
                <Text className="text-bodyLarge font-medium text-consoleInk" numberOfLines={1}>
                  {labelOf(pkg)}
                </Text>
                <Text className="mt-0.5 text-bodySmall text-consoleDim" numberOfLines={1}>
                  {pkg} · {scopeLabel(scope)}
                </Text>
              </View>
              <Text className="ml-3 font-mono text-labelLarge font-bold uppercase text-cyberCyan">
                {netBusy ? t('common_working') : t('firewall_unblock')}
              </Text>
            </TouchableOpacity>
          ))
        )}
      </Panel>
    </View>
  );
}
