/**
 * apps/android/screens/guardianShared.tsx — the shared Guardian Angel
 * pieces for the console and its three sub-screens (Monitoring Consent,
 * Media & Camera Roll, Set Up A Device): the paired-device list hook
 * (POST /v1/guardian/devices/list + the stored-device pref), the device
 * picker panel and the status helpers.
 *
 * Owner order 2027-01-01: the Guardian Angel console moves to the APPS
 * tab's new GUARDIAN section; Monitoring Consent, Media & Camera Roll
 * and Set Up A Device become their own screens under GUARDIAN.
 *
 * @format
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { AuditModule, GhostButton, Panel, useM3 } from '../shared';
import { consoleInk } from '../cyber-theme';
import { t, type I18nKey } from '../i18n';
import {
  listGuardianDevices,
  parseGuardianDevices,
  shortId,
  type GuardianDevice,
} from '../guardian';

export const GUARD_DEVICE_PREF = 'rma.guardian.device';

export type StatusTone = 'ok' | 'warn' | 'muted';

export interface StatusState {
  key: I18nKey;
  params?: Record<string, string | number>;
  tone: StatusTone;
}

export function statusColor(
  m3: { primary: string; warn: string; onSurfaceVariant: string },
  tone: StatusTone,
): string {
  return tone === 'ok' ? m3.primary : tone === 'warn' ? m3.warn : m3.onSurfaceVariant;
}

export function statusText(s: StatusState): string {
  return s.key === 'guard_apps_status' && s.params?.text
    ? String(s.params.text)
    : t(s.key, s.params);
}

/** The paired-device list (the web /guardian page's account panel logic):
 *  one list request per account on mount, the stored device preferred,
 *  the chosen device persisted in the GUARD_DEVICE_PREF pref. */
export function useGuardianDevices(accountNumber: string) {
  const digits = accountNumber.replace(/[^0-9]/g, '');
  const [devices, setDevices] = useState<GuardianDevice[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<StatusState>({
    key: 'guard_status_not_loaded',
    tone: 'muted',
  });
  const loadedAccountRef = useRef('');
  const loadingAccountRef = useRef('');

  const setStatusKey = useCallback(
    (key: I18nKey, tone: StatusTone, params?: Record<string, string | number>) => {
      setStatus({ key, tone, params });
    },
    [],
  );

  const loadDevices = useCallback(async () => {
    const account = digits;
    if (account.length !== 16) {
      setStatusKey('guard_status_create_account', 'warn');
      return;
    }
    setLoading(true);
    loadingAccountRef.current = account;
    setStatusKey('guard_status_loading', 'muted');
    try {
      const res = await listGuardianDevices(account);
      if (res.ok) {
        const list = parseGuardianDevices(res.data);
        setDevices(list);
        loadedAccountRef.current = account;
        let stored = '';
        try {
          stored = (await AuditModule?.getPref?.(GUARD_DEVICE_PREF)) ?? '';
        } catch {
          stored = '';
        }
        const preferred = list.find((d) => d.deviceId === stored) ?? list[0] ?? null;
        const nextId = preferred?.deviceId ?? '';
        setSelectedId(nextId);
        if (nextId) {
          try {
            await AuditModule?.setPref?.(GUARD_DEVICE_PREF, nextId);
          } catch {
            /* prefs optional */
          }
        }
        if (list.length === 1) setStatusKey('guard_status_one', 'ok');
        else if (list.length) setStatusKey('guard_status_n', 'ok', { n: list.length });
        else setStatusKey('guard_status_none', 'warn');
      } else if (res.status === 404 && res.data?.error === 'account_not_found') {
        loadedAccountRef.current = '';
        setDevices([]);
        setStatusKey('guard_status_account_not_found', 'warn');
      } else if (res.status === 429) {
        loadedAccountRef.current = '';
        setStatusKey('guard_status_rate_limited', 'warn');
      } else if (res.status === 404) {
        // A 404 WITHOUT account_not_found means the route itself is missing.
        loadedAccountRef.current = '';
        setDevices([]);
        setStatusKey('guard_status_route_missing', 'warn');
      } else {
        loadedAccountRef.current = '';
        setStatusKey('guard_status_load_failed', 'warn');
      }
    } catch {
      loadedAccountRef.current = '';
      setStatusKey('guard_status_network', 'warn');
    } finally {
      loadingAccountRef.current = '';
      setLoading(false);
    }
  }, [digits, setStatusKey]);

  // Pre-fill from the stored account: one list request on mount (the web
  // page-load auto-load). The account prop arrives async at boot — the ref
  // guard keeps it to one request per account.
  useEffect(() => {
    if (digits.length === 16 && loadedAccountRef.current !== digits && loadingAccountRef.current !== digits) {
      void loadDevices();
    }
  }, [digits, loadDevices]);

  const selectDevice = useCallback((id: string) => {
    setSelectedId(id);
    if (id) AuditModule?.setPref?.(GUARD_DEVICE_PREF, id).catch(() => {});
  }, []);

  const selectedDevice = devices.find((d) => d.deviceId === selectedId) ?? null;

  return {
    digits,
    devices,
    selectedId,
    selectedDevice,
    loading,
    status,
    loadDevices,
    selectDevice,
    loadedAccountRef,
    setStatusKey,
  };
}

/** The device picker panel shared by the console's sub-screens: the
 *  account's paired devices (radio rows), Refresh list and the status
 *  line — the same list the console's Account panel shows. */
export function GuardianDevicePicker({
  devices,
  selectedId,
  loading,
  status,
  onSelect,
  onRefresh,
}: {
  devices: GuardianDevice[];
  selectedId: string;
  loading: boolean;
  status: StatusState;
  onSelect: (id: string) => void;
  onRefresh: () => void;
}) {
  const m3 = useM3();
  return (
    <Panel title={t('guard_device_title')}>
      <View className="mb-1">
        {devices.length === 0 ? (
          <Text className="py-1.5 text-bodyMedium text-consoleDim">{t('guard_no_devices')}</Text>
        ) : (
          devices.map((d) => {
            const active = d.deviceId === selectedId;
            const label = `${d.deviceName || t('guard_device_default')} — ${shortId(d.deviceId)}`;
            return (
              <TouchableOpacity
                key={d.deviceId}
                className="flex-row items-center py-1.5"
                onPress={() => onSelect(d.deviceId)}
                accessibilityState={{ selected: active }}
              >
                <Text className="mr-2 text-bodyMedium" style={{ color: active ? m3.tertiary : m3.onSurfaceVariant }}>
                  {active ? '●' : '○'}
                </Text>
                <Text className="flex-1 text-bodyMedium" style={{ color: active ? consoleInk.ink : consoleInk.body }}>
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })
        )}
      </View>
      <GhostButton
        label={loading ? t('guard_status_loading') : t('guard_refresh_list')}
        onPress={loading ? undefined : onRefresh}
      />
      <Text className="mt-2 text-bodyMedium" style={{ color: statusColor(m3, status.tone) }}>
        {statusText(status)}
      </Text>
    </Panel>
  );
}
