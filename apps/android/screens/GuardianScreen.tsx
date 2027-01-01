/**
 * apps/android/screens/GuardianScreen.tsx — the in-app Guardian Angel
 * console (the web /guardian twin, owner order 2027-01-01: "add our
 * MOBILE integrations for /terminal and /guardian"). Full parity with
 * the web page: the Account panel (stored account, device picker,
 * Refresh list), the Device panel (name/paired/device_id), Installed
 * apps (audit_type guardian-apps — filter, show-all, pager, curated
 * Details › links), Monitoring consent (4 scopes, Grant/Revoke — state
 * renders from action responses; the rail has no read-only route),
 * Media & camera roll (PRO-gated SERVER-authoritative: a 402
 * plan_required renders the locked state + the Plans screen CTA) and
 * the Set-up-a-device steps.
 *
 * The web page's <video controls> has no RN twin (no built-in video
 * player) — videos render an honest no-preview line; photos render the
 * fetched blob as a data-URI Image.
 *
 * @format
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Image,
  Linking,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  AuditModule,
  BackRow,
  GhostButton,
  InfoRow,
  Panel,
  Row,
  ScreenTitle,
  useM3,
} from '../shared';
import { consoleInk } from '../cyber-theme';
import toolsTitle from '../assets/tools-title.json';
import { t, type I18nKey } from '../i18n';
import {
  APPS_PER_PAGE,
  CONSENT_SCOPES,
  consentStateKey,
  fetchGuardianMedia,
  formatBytes,
  formatDate,
  guardianConsent,
  listDeviceAudits,
  listGuardianDevices,
  listGuardianMedia,
  mediaKind,
  pageCount,
  parseConsents,
  parseGuardianApps,
  parseGuardianDevices,
  parseMediaRows,
  shortId,
  visibleApps,
  type ConsentRow,
  type GuardianDevice,
  type InstalledApp,
  type MediaRow,
} from '../guardian';

const GUARD_DEVICE_PREF = 'rma.guardian.device';
const GUARD_SHOW_ALL_PREF = 'rma.guardian.showall';
const CURATED_APPS_URL = 'https://rootmyandroid.com/apps.json';
const SITE_BASE = 'https://rootmyandroid.com';

type StatusTone = 'ok' | 'warn' | 'muted';

export default function GuardianScreen({
  accountNumber,
  onBack,
  onOpenPricing,
  onBeacon,
}: {
  accountNumber: string;
  onBack: () => void;
  onOpenPricing?: () => void;
  onBeacon?: (name: string, detail?: string) => void;
}) {
  const m3 = useM3();
  const digits = accountNumber.replace(/[^0-9]/g, '');

  // ---- Account / devices ---------------------------------------------------
  const [devices, setDevices] = useState<GuardianDevice[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState<{ key: I18nKey; params?: Record<string, string | number>; tone: StatusTone }>({
    key: 'guard_status_not_loaded',
    tone: 'muted',
  });
  const loadedAccountRef = useRef('');
  const loadingAccountRef = useRef('');

  // ---- Installed apps --------------------------------------------------------
  const [apps, setApps] = useState<InstalledApp[]>([]);
  const [appsWhen, setAppsWhen] = useState('');
  const [appsFilter, setAppsFilter] = useState('');
  const [appsShowAll, setAppsShowAll] = useState(false);
  const [appsPageNo, setAppsPageNo] = useState(1);
  const [appsStatus, setAppsStatus] = useState<{ key: I18nKey; params?: Record<string, string | number>; tone: StatusTone }>({
    key: 'guard_apps_pick_device',
    tone: 'muted',
  });
  const [curated, setCurated] = useState<Set<string>>(new Set());
  const curatedLoadedRef = useRef(false);

  // ---- Monitoring consent -----------------------------------------------------
  const [consents, setConsents] = useState<ConsentRow[]>([]);
  const [consentTouched, setConsentTouched] = useState(false);
  const [consentStatus, setConsentStatus] = useState<{ key: I18nKey; params?: Record<string, string | number>; tone: StatusTone }>({
    key: 'guard_consent_reset',
    tone: 'muted',
  });
  const [consentBusy, setConsentBusy] = useState('');

  // ---- Media & camera roll ---------------------------------------------------
  const [mediaRows, setMediaRows] = useState<MediaRow[]>([]);
  const [mediaLocked, setMediaLocked] = useState(false);
  const [mediaStatus, setMediaStatus] = useState<{ key: I18nKey; params?: Record<string, string | number>; tone: StatusTone }>({
    key: 'guard_media_pick_device',
    tone: 'muted',
  });
  const [viewer, setViewer] = useState<{ kind: 'photo' | 'video' | 'file'; uri: string; contentType: string } | null>(null);
  const [mediaBusy, setMediaBusy] = useState(false);

  const selectedDevice = devices.find((d) => d.deviceId === selectedId) ?? null;

  const setStatusKey = useCallback((key: I18nKey, tone: StatusTone, params?: Record<string, string | number>) => {
    setStatus({ key, tone, params });
  }, []);

  const setAppsStatusKey = useCallback((key: I18nKey, tone: StatusTone, params?: Record<string, string | number>) => {
    setAppsStatus({ key, tone, params });
  }, []);

  const setConsentStatusKey = useCallback((key: I18nKey, tone: StatusTone, params?: Record<string, string | number>) => {
    setConsentStatus({ key, tone, params });
  }, []);

  const setMediaStatusKey = useCallback((key: I18nKey, tone: StatusTone, params?: Record<string, string | number>) => {
    setMediaStatus({ key, tone, params });
  }, []);

  // ---- Installed apps: curated manifest (the web's /apps.json) ---------------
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

  // ---- Apps status line: "N of M apps · filter: … · page N of M · shared …" --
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

  // ---- Loaders ----------------------------------------------------------------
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
  }, [digits, selectedId, loadCurated, appsFilter, appsShowAll, appsStatusLine, setAppsStatusKey]);

  const clearViewer = useCallback(() => {
    setViewer(null);
  }, []);

  const loadMedia = useCallback(async () => {
    const account = loadedAccountRef.current || digits;
    const deviceId = selectedId;
    clearViewer();
    setMediaRows([]);
    setMediaLocked(false);
    if (account.length !== 16 || !deviceId) {
      setMediaStatusKey('guard_media_pick_device', 'muted');
      return;
    }
    setMediaStatusKey('guard_media_loading', 'muted');
    try {
      const res = await listGuardianMedia(account, deviceId);
      if (res.ok) {
        const rows = parseMediaRows(res.data);
        setMediaRows(rows);
        if (!rows.length) {
          setMediaStatusKey('guard_media_nothing', 'muted');
        } else {
          setMediaStatusKey(rows.length === 1 ? 'guard_media_count_one' : 'guard_media_count_many', 'ok', { n: rows.length });
        }
      } else if (res.status === 402 && res.data?.error === 'plan_required') {
        setMediaLocked(true);
        onBeacon?.('guardian_media_locked');
        setMediaStatusKey('guard_media_locked_status', 'warn');
      } else if (res.status === 403 && res.data?.error === 'consent_required') {
        setMediaStatusKey('guard_media_consent_required', 'warn');
      } else {
        setMediaStatusKey('guard_media_failed', 'warn');
      }
    } catch {
      setMediaStatusKey('guard_media_network', 'warn');
    }
  }, [digits, selectedId, clearViewer, onBeacon, setMediaStatusKey]);

  const resetConsentState = useCallback(() => {
    setConsents([]);
    setConsentTouched(false);
    setConsentStatusKey('guard_consent_reset', 'muted');
  }, [setConsentStatusKey]);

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

  // Device switch: reload the apps + media, reset consent state (per-device,
  // no read route).
  const selectDevice = useCallback(
    (id: string) => {
      setSelectedId(id);
      const dev = devices.find((d) => d.deviceId === id) ?? null;
      if (dev?.deviceId) {
        AuditModule?.setPref?.(GUARD_DEVICE_PREF, dev.deviceId).catch(() => {});
      }
      resetConsentState();
      // The loaders read selectedId — run them for the new device directly.
      void (async () => {
        const account = loadedAccountRef.current || digits;
        if (account.length !== 16 || !id) return;
        // Apps
        setApps([]);
        setAppsPageNo(1);
        setAppsStatusKey('guard_apps_loading', 'muted');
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
        // Media
        clearViewer();
        setMediaRows([]);
        setMediaLocked(false);
        setMediaStatusKey('guard_media_loading', 'muted');
        try {
          const res = await listGuardianMedia(account, id);
          if (res.ok) {
            const rows = parseMediaRows(res.data);
            setMediaRows(rows);
            if (!rows.length) setMediaStatusKey('guard_media_nothing', 'muted');
            else setMediaStatusKey(rows.length === 1 ? 'guard_media_count_one' : 'guard_media_count_many', 'ok', { n: rows.length });
          } else if (res.status === 402 && res.data?.error === 'plan_required') {
            setMediaLocked(true);
            onBeacon?.('guardian_media_locked');
            setMediaStatusKey('guard_media_locked_status', 'warn');
          } else if (res.status === 403 && res.data?.error === 'consent_required') {
            setMediaStatusKey('guard_media_consent_required', 'warn');
          } else {
            setMediaStatusKey('guard_media_failed', 'warn');
          }
        } catch {
          setMediaStatusKey('guard_media_network', 'warn');
        }
      })();
    },
    [
      devices,
      digits,
      resetConsentState,
      loadCurated,
      appsFilter,
      appsShowAll,
      appsStatusLine,
      clearViewer,
      onBeacon,
      setAppsStatusKey,
      setMediaStatusKey,
    ],
  );

  // ---- Consent ----------------------------------------------------------------
  const doConsent = useCallback(
    async (action: 'grant' | 'revoke', scope: string) => {
      const account = loadedAccountRef.current || digits;
      const deviceId = selectedId;
      if (!account || account.length !== 16 || !deviceId) {
        setConsentStatusKey('guard_consent_pick_first', 'warn');
        return;
      }
      setConsentBusy(`${action}:${scope}`);
      setConsentStatusKey(action === 'grant' ? 'guard_consent_granting' : 'guard_consent_revoking', 'muted', { scope });
      try {
        const res = await guardianConsent(account, deviceId, scope, action);
        onBeacon?.('guardian_consent_change', `${scope}:${action}`);
        if (res.ok && Array.isArray(res.data?.consents)) {
          setConsents(parseConsents(res.data));
          setConsentTouched(true);
          setConsentStatusKey(action === 'grant' ? 'guard_consent_granted' : 'guard_consent_revoked', 'ok', { scope });
        } else if (res.status === 400 && res.data?.error === 'invalid_scope') {
          setConsentStatusKey('guard_consent_invalid_scope', 'warn');
        } else if (res.status === 404) {
          setConsentStatusKey('guard_consent_not_found', 'warn');
        } else {
          setConsentStatusKey('guard_consent_failed', 'warn');
        }
      } catch {
        setConsentStatusKey('guard_consent_network', 'warn');
      } finally {
        setConsentBusy('');
      }
    },
    [digits, selectedId, onBeacon, setConsentStatusKey],
  );

  // ---- Media viewer -------------------------------------------------------------
  const viewMedia = useCallback(
    async (id: number, contentType: string) => {
      const account = loadedAccountRef.current || digits;
      if (!account || account.length !== 16 || !id) return;
      setMediaBusy(true);
      setMediaStatusKey('guard_media_opening', 'muted');
      try {
        const res = await fetchGuardianMedia(account, id);
        if (!res.ok) {
          setMediaStatusKey('guard_media_open_failed', 'warn');
          return;
        }
        const blob = await res.blob();
        onBeacon?.('guardian_media_view', String(id));
        const kind = mediaKind(contentType);
        if (kind === 'photo') {
          const uri = await new Promise<string>((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = () => resolve(String(reader.result ?? ''));
            reader.onerror = () => reject(new Error('read failed'));
            reader.readAsDataURL(blob);
          });
          setViewer({ kind, uri, contentType });
        } else {
          // Videos + other files: no RN player built in — the honest
          // no-preview line (the web <video controls> twin is a native dep).
          setViewer({ kind, uri: '', contentType });
        }
        setMediaStatusKey(mediaRows.length === 1 ? 'guard_media_count_one' : 'guard_media_count_many', 'ok', { n: mediaRows.length });
      } catch {
        setMediaStatusKey('guard_media_network_open', 'warn');
      } finally {
        setMediaBusy(false);
      }
    },
    [digits, mediaRows.length, onBeacon, setMediaStatusKey],
  );

  // ---- Render helpers ---------------------------------------------------------
  const needle = appsFilter;
  const matched = visibleApps(apps, needle, appsShowAll);
  const pages = pageCount(matched.length);
  const pageNo = Math.min(Math.max(1, appsPageNo), pages);
  const start = (pageNo - 1) * APPS_PER_PAGE;
  const shown = matched.slice(start, start + APPS_PER_PAGE);
  const prevDisabled = pageNo <= 1;
  const nextDisabled = pageNo >= pages;

  const statusColor = (tone: StatusTone) =>
    tone === 'ok' ? m3.primary : tone === 'warn' ? m3.warn : m3.onSurfaceVariant;

  const statusText = (s: { key: I18nKey; params?: Record<string, string | number>; tone: StatusTone }) =>
    s.key === 'guard_apps_status' && s.params?.text
      ? String(s.params.text)
      : t(s.key, s.params);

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
      <ScreenTitle title={t('guard_title')} animation={toolsTitle} />
      <BackRow label={t('hub_title')} onBack={onBack} />
      <InfoRow title={t('guard_title')} body={t('guard_intro')} />

      {/* ---- Account ---------------------------------------------------------- */}
      <Panel title={t('guard_account_title')}>
        <Text className="mb-2 text-bodyMedium text-consoleBody">{t('guard_account_desc')}</Text>
        <TextInput
          className="mb-2 rounded-m3xs border border-consoleLine bg-consoleInset px-3.5 py-2.5 font-mono text-bodyLarge text-consoleInk"
          style={{ opacity: 0.8 }}
          value={accountNumber.replace(/\s/g, '').replace(/(\d{4})(?=\d)/g, '$1 ')}
          editable={false}
          placeholder={t('term_account_placeholder')}
          placeholderTextColor={m3.onSurfaceVariant}
          autoComplete="off"
          autoCorrect={false}
        />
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
                  onPress={() => selectDevice(d.deviceId)}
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
          onPress={loading ? undefined : () => void loadDevices()}
        />
        <Text className="mt-2 text-bodyMedium" style={{ color: statusColor(status.tone) }}>
          {statusText(status)}
        </Text>
      </Panel>

      {/* ---- Device ----------------------------------------------------------- */}
      <Panel title={t('guard_device_title')}>
        <Row label={t('guard_dev_name')} value={selectedDevice ? selectedDevice.deviceName || t('guard_device_unnamed') : '—'} />
        <Row label={t('guard_dev_paired')} value={formatDate(selectedDevice?.createdAt)} />
        <Row label={t('guard_dev_id')} value={selectedDevice?.deviceId || '—'} wide />
        <Text className="mt-2 text-bodySmall text-consoleDim">{t('guard_dev_note')}</Text>
      </Panel>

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
        <Text className="mt-2 mb-1 text-bodyMedium" style={{ color: statusColor(appsStatus.tone) }}>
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
                        Linking.openURL(`${SITE_BASE}/app/${encodeURIComponent(app.package)}`).catch(() => {});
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

      {/* ---- Monitoring consent ----------------------------------------------- */}
      <Panel title={t('guard_consent_title')}>
        <Text className="mb-2 text-bodySmall text-consoleDim">{t('guard_consent_desc')}</Text>
        {CONSENT_SCOPES.map((scope) => {
          const row = consents.find((c) => c.scope === scope);
          const stateKey = consentTouched && row ? consentStateKey(row) : null;
          const stateText = stateKey
            ? stateKey === 'guard_consent_state_granted'
              ? t('guard_consent_state_granted', { date: formatDate(row?.grantedAt ?? '') })
              : stateKey === 'guard_consent_state_revoked'
                ? t('guard_consent_state_revoked', { date: formatDate(row?.revokedAt ?? '') })
                : t('guard_consent_state_unacked')
            : '—';
          const grantBusy = consentBusy === `grant:${scope}`;
          const revokeBusy = consentBusy === `revoke:${scope}`;
          return (
            <View key={scope} className="flex-row flex-wrap items-center gap-2 py-1.5">
              <Text className="w-24 text-bodyMedium font-semibold text-consoleInk">
                {t(`guard_consent_scope_${scope}` as I18nKey)}
              </Text>
              <Text className="flex-1 text-labelSmall text-consoleFaint">{stateText}</Text>
              <TouchableOpacity
                className={`rounded-m3xs border border-cyberCyan bg-consoleInset px-3 py-1.5 ${consentBusy ? 'opacity-40' : ''}`}
                onPress={consentBusy ? undefined : () => void doConsent('grant', scope)}
                disabled={!!consentBusy}
              >
                <Text className="font-mono text-labelSmall font-bold uppercase text-cyberCyan">
                  {grantBusy ? t('guard_consent_working') : t('guard_consent_grant')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                className={`rounded-m3xs border border-error bg-consoleInset px-3 py-1.5 ${consentBusy ? 'opacity-40' : ''}`}
                onPress={consentBusy ? undefined : () => void doConsent('revoke', scope)}
                disabled={!!consentBusy}
              >
                <Text className="font-mono text-labelSmall font-bold uppercase text-error">
                  {revokeBusy ? t('guard_consent_working') : t('guard_consent_revoke')}
                </Text>
              </TouchableOpacity>
            </View>
          );
        })}
        <Text className="mt-2 text-bodyMedium" style={{ color: statusColor(consentStatus.tone) }}>
          {statusText(consentStatus)}
        </Text>
      </Panel>

      {/* ---- Media & camera roll ---------------------------------------------- */}
      <Panel title={t('guard_media_title')}>
        <Text className="mb-2 text-bodySmall text-consoleDim">{t('guard_media_desc')}</Text>
        <GhostButton label={t('guard_media_refresh')} onPress={() => void loadMedia()} />
        <Text className="mt-2 mb-1 text-bodyMedium" style={{ color: statusColor(mediaStatus.tone) }}>
          {statusText(mediaStatus)}
        </Text>
        {mediaLocked ? (
          <View className="mt-2">
            <Text className="text-bodyMedium font-semibold text-consoleInk">{t('guard_media_locked_title')}</Text>
            <Text className="mt-1 text-bodyMedium text-consoleBody">{t('guard_media_locked_desc')}</Text>
            {onOpenPricing ? <GhostButton label={t('guard_media_upgrade')} onPress={onOpenPricing} /> : null}
          </View>
        ) : (
          <>
            {mediaRows.map((row) => {
              const kind = mediaKind(row.contentType);
              const label = row.label || `${t(`guard_media_${kind}` as I18nKey)} ${row.id}`;
              const when = row.capturedAt || row.createdAt;
              const metaParts = [
                row.slot === 'camera' ? t('guard_media_camera_roll') : t('guard_media_shared_media'),
                t(`guard_media_${kind}` as I18nKey),
                formatBytes(row.sizeBytes),
              ];
              if (when) metaParts.push(formatDate(when));
              return (
                <TouchableOpacity
                  key={row.id}
                  className="flex-row flex-wrap items-baseline justify-between border-b border-consoleLine py-1.5"
                  onPress={mediaBusy ? undefined : () => void viewMedia(row.id, row.contentType)}
                  disabled={mediaBusy}
                >
                  <Text className="mr-auto text-bodyMedium font-semibold text-consoleInk">{label}</Text>
                  <Text className="text-labelSmall text-consoleFaint">{metaParts.join(' · ')}</Text>
                  <Text className="ml-2 text-labelSmall font-semibold text-cyberCyan">
                    {t('guard_media_view')}
                  </Text>
                </TouchableOpacity>
              );
            })}
            {!mediaRows.length && mediaStatus.key === 'guard_media_nothing' ? (
              <Text className="py-1.5 text-bodyMedium text-consoleDim">{t('guard_media_empty')}</Text>
            ) : null}
            {viewer ? (
              <View className="mt-3">
                {viewer.kind === 'photo' && viewer.uri ? (
                  <Image
                    source={{ uri: viewer.uri }}
                    style={{ width: '100%', height: 320, borderRadius: 8 }}
                    resizeMode="contain"
                    accessibilityLabel={t('guard_media_photo')}
                  />
                ) : viewer.kind === 'video' ? (
                  <Text className="text-bodyMedium text-consoleDim">
                    {t('guard_media_video_unavailable')}
                  </Text>
                ) : (
                  <Text className="text-bodyMedium text-consoleDim">
                    {t('guard_media_no_preview', { type: viewer.contentType || t('term_dev_name_unknown') })}
                  </Text>
                )}
                <TouchableOpacity
                  className="mt-2 self-start rounded-m3xs border border-cyberCyan bg-consoleInset px-3 py-1.5"
                  onPress={clearViewer}
                >
                  <Text className="font-mono text-labelSmall font-bold uppercase text-cyberCyan">
                    {t('guard_media_viewer_close')}
                  </Text>
                </TouchableOpacity>
              </View>
            ) : null}
          </>
        )}
      </Panel>

      {/* ---- Set up a device --------------------------------------------------- */}
      <Panel title={t('guard_setup_title')}>
        <Text className="mb-2 text-bodyMedium text-consoleBody">{t('guard_setup_1')}</Text>
        <Text className="mb-2 text-bodyMedium text-consoleBody">{t('guard_setup_2')}</Text>
        <Text className="mb-2 text-bodyMedium text-consoleBody">{t('guard_setup_3')}</Text>
        <Text className="text-bodySmall text-consoleDim">{t('guard_setup_note')}</Text>
      </Panel>
    </View>
  );
}
