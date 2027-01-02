/**
 * apps/android/screens/GuardianAppsScreen.tsx — the Guardian Angel
 * App Manager screen (owner order 2027-01-01: "migrate GUARDIAN ANGEL
 * 'Installed Apps' to 'App Manager' under the GUARDIAN section"). The
 * same shared app inventory the console carried (audit_type
 * guardian-apps — filter, show-all, pager, curated Details › links),
 * with its own device picker.
 *
 * @format
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { AuditModule, BackRow, GhostButton, InfoRow, Panel, ScreenTitle, useM3 } from '../shared';
import { openInAppBrowser } from '../in-app-browser';
import toolsTitle from '../assets/tools-title.json';
import { t, type I18nKey } from '../i18n';
import {
  APPS_PER_PAGE,
  formatDate,
  listDeviceAudits,
  pageCount,
  parseGuardianApps,
  visibleApps,
  type InstalledApp,
} from '../guardian';
import {
  GuardianDevicePicker,
  statusColor,
  statusText,
  useGuardianDevices,
  type StatusState,
} from './guardianShared';

const GUARD_SHOW_ALL_PREF = 'rma.guardian.showall';
const CURATED_APPS_URL = 'https://rootmyandroid.com/apps.json';
const SITE_BASE = 'https://rootmyandroid.com';

export default function GuardianAppsScreen({
  accountNumber,
  onBack,
}: {
  accountNumber: string;
  onBack: () => void;
}) {
  const m3 = useM3();
  const { devices, selectedId, loading, status, loadDevices, selectDevice, loadedAccountRef, digits } =
    useGuardianDevices(accountNumber);

  const [apps, setApps] = useState<InstalledApp[]>([]);
  const [appsWhen, setAppsWhen] = useState('');
  const [appsFilter, setAppsFilter] = useState('');
  const [appsShowAll, setAppsShowAll] = useState(false);
  const [appsPageNo, setAppsPageNo] = useState(1);
  const [appsStatus, setAppsStatus] = useState<StatusState>({
    key: 'guard_apps_pick_device',
    tone: 'muted',
  });
  const [curated, setCurated] = useState<Set<string>>(new Set());
  const curatedLoadedRef = useRef(false);

  const setAppsStatusKey = useCallback(
    (key: I18nKey, tone: 'ok' | 'warn' | 'muted', params?: Record<string, string | number>) => {
      setAppsStatus({ key, tone, params });
    },
    [],
  );

  const loadCurated = useCallback(async () => {
    if (curatedLoadedRef.current) return;
    curatedLoadedRef.current = true;
    try {
      const res = await fetch(CURATED_APPS_URL, { headers: { accept: 'application/json' } });
      if (!res.ok) return;
      const data = await res.json();
      if (Array.isArray(data?.packages)) {
        setCurated(new Set(data.packages.map((pkg: unknown) => String(pkg))));
      }
    } catch {
      /* no manifest → no links */
    }
  }, []);

  const appsStatusLine = useCallback(
    (matched: number, total: number, needle: string, pageNo: number, pages: number, when: string) => {
      const parts = [t('guard_apps_status_count', { shown: matched, total })];
      if (needle.trim()) parts.push(t('guard_apps_status_filter', { needle: needle.trim() }));
      if (pages > 1) parts.push(t('guard_apps_status_page', { page: pageNo, pages }));
      parts.push(t('guard_apps_status_shared', { when: when || '—' }));
      return parts.join(' · ');
    },
    [],
  );

  const loadApps = useCallback(async () => {
    const account = loadedAccountRef.current || digits;
    const deviceId = selectedId;
    setApps([]);
    setAppsPageNo(1);
    if (account.length !== 16 || !deviceId) {
      setAppsStatusKey('guard_apps_pick_device', 'muted');
      return;
    }
    setAppsStatusKey('guard_apps_loading', 'muted');
    try {
      const [res] = await Promise.all([listDeviceAudits(account, 'guardian-apps'), loadCurated()]);
      if (!res.ok) {
        setAppsStatusKey('guard_apps_failed', 'warn');
        return;
      }
      const parsed = parseGuardianApps(res.data, deviceId);
      const list = parsed?.apps ?? [];
      const when = parsed?.collectedAt ? formatDate(parsed.collectedAt) : '';
      setApps(list);
      setAppsWhen(when);
      if (!list.length) {
        setAppsStatusKey('guard_apps_none_shared', 'warn');
        return;
      }
      const matched = visibleApps(list, appsFilter, appsShowAll).length;
      setAppsStatusKey('guard_apps_status', 'ok', {
        text: appsStatusLine(matched, list.length, appsFilter, 1, pageCount(matched), when),
      });
    } catch {
      setAppsStatusKey('guard_apps_network', 'warn');
    }
  }, [digits, selectedId, loadCurated, appsFilter, appsShowAll, appsStatusLine, setAppsStatusKey, loadedAccountRef]);

  // The show-all choice sticks (the web LS_SHOW_ALL law).
  useEffect(() => {
    let alive = true;
    Promise.resolve(AuditModule?.getPref?.(GUARD_SHOW_ALL_PREF))
      .then((v) => {
        if (alive) setAppsShowAll(v === '1');
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  // Device switch: reload the apps for the new device.
  const onSelectDevice = useCallback(
    (id: string) => {
      selectDevice(id);
      setApps([]);
      setAppsPageNo(1);
      const account = loadedAccountRef.current || digits;
      if (account.length !== 16 || !id) return;
      setAppsStatusKey('guard_apps_loading', 'muted');
      void (async () => {
        try {
          const [res] = await Promise.all([listDeviceAudits(account, 'guardian-apps'), loadCurated()]);
          if (!res.ok) {
            setAppsStatusKey('guard_apps_failed', 'warn');
          } else {
            const parsed = parseGuardianApps(res.data, id);
            const list = parsed?.apps ?? [];
            const when = parsed?.collectedAt ? formatDate(parsed.collectedAt) : '';
            setApps(list);
            setAppsWhen(when);
            if (!list.length) {
              setAppsStatusKey('guard_apps_none_shared', 'warn');
            } else {
              const matched = visibleApps(list, appsFilter, appsShowAll).length;
              setAppsStatusKey('guard_apps_status', 'ok', {
                text: appsStatusLine(matched, list.length, appsFilter, 1, pageCount(matched), when),
              });
            }
          }
        } catch {
          setAppsStatusKey('guard_apps_network', 'warn');
        }
      })();
    },
    [
      selectDevice,
      loadedAccountRef,
      digits,
      loadCurated,
      appsFilter,
      appsShowAll,
      appsStatusLine,
      setAppsStatusKey,
    ],
  );

  const needle = appsFilter;
  const matched = visibleApps(apps, needle, appsShowAll);
  const pages = pageCount(matched.length);
  const pageNo = Math.min(Math.max(1, appsPageNo), pages);
  const start = (pageNo - 1) * APPS_PER_PAGE;
  const shown = matched.slice(start, start + APPS_PER_PAGE);
  const prevDisabled = pageNo <= 1;
  const nextDisabled = pageNo >= pages;

  const refreshApps = useCallback(() => {
    void loadApps();
  }, [loadApps]);

  const onFilter = useCallback(
    (text: string) => {
      setAppsFilter(text);
      setAppsPageNo(1);
      const m = visibleApps(apps, text, appsShowAll);
      if (apps.length) {
        setAppsStatusKey('guard_apps_status', 'ok', {
          text: appsStatusLine(m.length, apps.length, text, 1, pageCount(m.length), appsWhen),
        });
      }
    },
    [apps, appsShowAll, appsWhen, appsStatusLine, setAppsStatusKey],
  );

  const toggleShowAll = useCallback(() => {
    const next = !appsShowAll;
    setAppsShowAll(next);
    AuditModule?.setPref?.(GUARD_SHOW_ALL_PREF, next ? '1' : '0').catch(() => {});
    setAppsPageNo(1);
    const m = visibleApps(apps, appsFilter, next);
    if (apps.length) {
      setAppsStatusKey('guard_apps_status', 'ok', {
        text: appsStatusLine(m.length, apps.length, appsFilter, 1, pageCount(m.length), appsWhen),
      });
    }
  }, [apps, appsFilter, appsShowAll, appsWhen, appsStatusLine, setAppsStatusKey]);

  const goToPage = useCallback(
    (next: number) => {
      const clamped = Math.min(Math.max(1, next), pages);
      setAppsPageNo(clamped);
      if (apps.length) {
        setAppsStatusKey('guard_apps_status', 'ok', {
          text: appsStatusLine(matched.length, apps.length, appsFilter, clamped, pages, appsWhen),
        });
      }
    },
    [apps.length, appsFilter, appsWhen, appsStatusLine, matched.length, pages, setAppsStatusKey],
  );

  return (
    <View>
      <ScreenTitle title={t('hub_apps_name')} animation={toolsTitle} />
      <BackRow label={t('tab_apps')} onBack={onBack} />
      <InfoRow title={t('hub_apps_name')} body={t('guard_apps_desc')} />

      <GuardianDevicePicker
        devices={devices}
        selectedId={selectedId}
        loading={loading}
        status={status}
        onSelect={onSelectDevice}
        onRefresh={() => void loadDevices()}
      />

      {/* ---- Installed apps --------------------------------------------------- */}
      <Panel title={t('guard_apps_title')}>
        <Text className="mb-2 text-bodySmall text-consoleDim">{t('guard_apps_desc')}</Text>
        <TextInput
          className="mb-2 rounded-m3xs border border-consoleLine bg-consoleInset px-3.5 py-2.5 text-bodyMedium text-consoleInk"
          value={appsFilter}
          onChangeText={onFilter}
          placeholder={t('guard_apps_filter')}
          placeholderTextColor={m3.onSurfaceVariant}
          autoCapitalize="none"
          autoCorrect={false}
          autoComplete="off"
          spellCheck={false}
        />
        <View className="mb-1 flex-row flex-wrap items-center gap-2">
          <GhostButton label={t('guard_apps_refresh')} onPress={refreshApps} />
          <TouchableOpacity
            className="flex-row items-center py-2"
            onPress={toggleShowAll}
            accessibilityState={{ checked: appsShowAll }}
          >
            <Text className="mr-2 text-bodyMedium" style={{ color: appsShowAll ? m3.tertiary : m3.onSurfaceVariant }}>
              {appsShowAll ? '☑' : '☐'}
            </Text>
            <Text className="text-bodyMedium text-consoleBody">{t('guard_apps_show_all')}</Text>
          </TouchableOpacity>
        </View>
        <Text className="mt-2 mb-1 text-bodyMedium" style={{ color: statusColor(m3, appsStatus.tone) }}>
          {statusText(appsStatus)}
        </Text>
        {shown.map((app, idx) => {
          const linked = !app.system && curated.has(app.package);
          const name = app.label || app.package || t('guard_apps_unnamed');
          const meta = `${app.package}${app.system ? t('guard_apps_system_tag') : ''}`;
          return (
            <View key={`${app.package}-${idx}`} className="border-b border-consoleLine py-1.5">
              <TouchableOpacity
                className="flex-row flex-wrap items-baseline justify-between"
                onPress={
                  linked
                    ? () => {
                        openInAppBrowser(`${SITE_BASE}/app/${encodeURIComponent(app.package)}`);
                      }
                    : undefined
                }
                disabled={!linked}
              >
                <Text
                  className={`mr-auto text-bodyMedium ${linked ? 'font-semibold text-consoleInk' : 'text-consoleBody'}`}
                >
                  {name}
                </Text>
                <Text className="text-labelSmall text-consoleFaint">{meta}</Text>
                {linked ? (
                  <Text className="ml-2 text-labelSmall font-semibold text-cyberCyan">
                    {t('guard_apps_details')}
                  </Text>
                ) : null}
              </TouchableOpacity>
            </View>
          );
        })}
        {!shown.length ? (
          <Text className="py-1.5 text-bodyMedium text-consoleDim">
            {!apps.length ? '' : needle.trim() ? t('guard_apps_no_match') : t('guard_apps_none_user')}
          </Text>
        ) : null}
        {pages > 1 ? (
          <View className="mt-2 flex-row items-center justify-between">
            <TouchableOpacity
              className={`rounded-m3xs border border-cyberCyan bg-consoleInset px-3 py-1.5 ${prevDisabled ? 'opacity-40' : ''}`}
              onPress={prevDisabled ? undefined : () => goToPage(pageNo - 1)}
              disabled={prevDisabled}
            >
              <Text className="font-mono text-labelSmall font-bold uppercase text-cyberCyan">
                {t('guard_apps_prev')}
              </Text>
            </TouchableOpacity>
            <Text className="text-bodySmall text-consoleBody">
              {t('guard_apps_page', { n: pageNo, pages })}
            </Text>
            <TouchableOpacity
              className={`rounded-m3xs border border-cyberCyan bg-consoleInset px-3 py-1.5 ${nextDisabled ? 'opacity-40' : ''}`}
              onPress={nextDisabled ? undefined : () => goToPage(pageNo + 1)}
              disabled={nextDisabled}
            >
              <Text className="font-mono text-labelSmall font-bold uppercase text-cyberCyan">
                {t('guard_apps_next')}
              </Text>
            </TouchableOpacity>
          </View>
        ) : null}
      </Panel>
    </View>
  );
}
