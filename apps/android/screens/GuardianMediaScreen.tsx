/**
 * apps/android/screens/GuardianMediaScreen.tsx — the Guardian Angel
 * Media & Camera Roll screen (owner order 2027-01-01: "place 'Monitoring
 * Consent', 'Media & Camera Roll', 'Set Up A Device' into their own
 * screens, under GUARDIAN"). The same PRO-gated, SERVER-authoritative
 * media list the console carried: a 402 plan_required renders the
 * locked state + the Plans screen CTA; photos render the fetched blob
 * as a data-URI Image; videos keep the honest no-preview line.
 *
 * @format
 */

import React, { useCallback, useEffect, useState } from 'react';
import { Image, Text, TouchableOpacity, View } from 'react-native';
import { BackRow, GhostButton, InfoRow, Panel, ScreenTitle, useM3 } from '../shared';
import toolsTitle from '../assets/tools-title.json';
import { t, type I18nKey } from '../i18n';
import {
  fetchGuardianMedia,
  formatBytes,
  formatDate,
  listGuardianMedia,
  mediaKind,
  parseMediaRows,
  type MediaRow,
} from '../guardian';
import {
  GuardianDevicePicker,
  statusColor,
  statusText,
  useGuardianDevices,
  type StatusState,
} from './guardianShared';

export default function GuardianMediaScreen({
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
  const { devices, selectedId, loading, status, loadDevices, selectDevice, loadedAccountRef, digits } =
    useGuardianDevices(accountNumber);

  const [mediaRows, setMediaRows] = useState<MediaRow[]>([]);
  const [mediaLocked, setMediaLocked] = useState(false);
  const [mediaStatus, setMediaStatus] = useState<StatusState>({
    key: 'guard_media_pick_device',
    tone: 'muted',
  });
  const [viewer, setViewer] = useState<{ kind: 'photo' | 'video' | 'file'; uri: string; contentType: string } | null>(null);
  const [mediaBusy, setMediaBusy] = useState(false);

  const setMediaStatusKey = useCallback(
    (key: I18nKey, tone: 'ok' | 'warn' | 'muted', params?: Record<string, string | number>) => {
      setMediaStatus({ key, tone, params });
    },
    [],
  );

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
  }, [digits, selectedId, clearViewer, onBeacon, setMediaStatusKey, loadedAccountRef]);

  // Device switch: reload the roll for the new device.
  const onSelectDevice = useCallback(
    (id: string) => {
      selectDevice(id);
      clearViewer();
      setMediaRows([]);
      setMediaLocked(false);
      const account = loadedAccountRef.current || digits;
      if (account.length !== 16 || !id) return;
      setMediaStatusKey('guard_media_loading', 'muted');
      void (async () => {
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
    [selectDevice, clearViewer, loadedAccountRef, digits, onBeacon, setMediaStatusKey],
  );

  // The media viewer.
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
    [digits, mediaRows.length, onBeacon, setMediaStatusKey, loadedAccountRef],
  );

  return (
    <View>
      <ScreenTitle title={t('guard_media_title')} animation={toolsTitle} />
      <BackRow label={t('tab_apps')} onBack={onBack} />
      <InfoRow title={t('guard_media_title')} body={t('guard_media_desc')} />

      <GuardianDevicePicker
        devices={devices}
        selectedId={selectedId}
        loading={loading}
        status={status}
        onSelect={onSelectDevice}
        onRefresh={() => void loadDevices()}
      />

      {/* ---- Media & camera roll ---------------------------------------------- */}
      <Panel title={t('guard_media_title')}>
        <Text className="mb-2 text-bodySmall text-consoleDim">{t('guard_media_desc')}</Text>
        <GhostButton label={t('guard_media_refresh')} onPress={() => void loadMedia()} />
        <Text className="mt-2 mb-1 text-bodyMedium" style={{ color: statusColor(m3, mediaStatus.tone) }}>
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
    </View>
  );
}
