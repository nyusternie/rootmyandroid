/**
 * apps/android/screens/TrackersScreen.tsx — the tracker scanner screen
 * (owner order 2026-12-10). Scans the defined dex classes of every
 * installed USER app against the Exodus Privacy tracker DB served by
 * our mirror (GET /v1/trackers). The match rule is 1:1 with exodus-core
 * (docs/HANDOFF-2026-12-10-tracker-scanner-design.md §1); the scan runs
 * in the native module's thread. Free core, like the device scan:
 * read-only, local, nothing uploaded. AGPL attribution rides every scan
 * surface (database panel + results footer).
 *
 * @format
 */

import React, { useEffect } from 'react';
import { ScrollView, Text, View } from 'react-native';
import {
  BackRow,
  Panel,
  PrimaryButton,
  Row,
  ScreenTitle,
  useTrackers,
} from '../shared';
import toolsTitle from '../assets/tools-title.json';
import { t } from '../i18n';

export function TrackersScreen({ onBack }: { onBack: () => void }) {
  const { db, dbStatus, loadDb, scan, scanning, runScan, message } = useTrackers();

  useEffect(() => {
    if (dbStatus === 'idle') loadDb();
    // The DB fetch rides the hook's own guard (loading state is terminal
    // for the attempt); a retry is the failed-state button.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const withHits = scan ? scan.results.filter((r) => r.hits.length > 0) : [];
  const clean = scan ? scan.results.filter((r) => r.hits.length === 0 && !r.error).length : 0;
  const errored = scan ? scan.results.filter((r) => r.error).length : 0;
  const sorted = [...withHits].sort((a, b) => b.hits.length - a.hits.length);

  return (
    <ScrollView className="flex-1 bg-surface px-4 pb-8" contentContainerStyle={{ paddingTop: 16 }}>
      <BackRow label={t('hub_title')} onBack={onBack} />
      <ScreenTitle title={t('trackers_title')} animation={toolsTitle} />
      <Text className="mb-4 text-bodyMedium text-onSurfaceVariant">
        {t('trackers_intro')}
      </Text>

      <Panel title={t('trackers_db_panel')}>
        {dbStatus === 'ready' && db ? (
          <>
            <Row label={t('trackers_db_signatures')} value={`${db.trackers.length}`} />
            <Row label={t('trackers_db_source')} value={db.source || t('trackers_db_source_default')} />
            <Row label={t('trackers_db_license')} value={db.license || 'AGPL-3.0'} />
            <Row label={t('trackers_db_version')} value={db.version.slice(0, 12) + '…'} />
          </>
        ) : (
          <Row
            label={t('trackers_db_status')}
            value={
              dbStatus === 'loading'
                ? t('trackers_status_loading')
                : dbStatus === 'failed'
                  ? t('trackers_status_failed')
                  : t('trackers_status_not_loaded')
            }
            tone={dbStatus === 'failed' ? 'warn' : undefined}
          />
        )}
        {dbStatus === 'failed' ? <PrimaryButton label={t('trackers_retry')} onPress={loadDb} /> : null}
      </Panel>

      <Panel title={t('trackers_scan_panel')}>
        <PrimaryButton
          label={scanning ? t('trackers_scanning') : t('trackers_scan_btn')}
          onPress={dbStatus === 'ready' && !scanning ? runScan : undefined}
          note={
            scanning
              ? t('trackers_scan_note_busy')
              : t('trackers_scan_note')
          }
        />
        {scan ? (
          <View className="mt-2">
            <Row label={t('trackers_scanned')} value={`${scan.scanned}`} />
            <Row label={t('trackers_with')} value={`${withHits.length}`} tone={withHits.length > 0 ? 'warn' : 'good'} />
            <Row label={t('trackers_clean')} value={`${clean}`} tone="good" />
            {errored > 0 ? <Row label={t('trackers_unreadable')} value={`${errored}`} tone="warn" /> : null}
          </View>
        ) : null}
        {message ? (
          <Text className="mt-2 text-bodySmall text-onSurfaceVariant">{message}</Text>
        ) : null}
        {scan && sorted.length === 0 ? (
          <Text className="mt-2 text-bodySmall text-onSurfaceVariant">
            {t('trackers_none_found')}
          </Text>
        ) : null}
      </Panel>

      {sorted.length > 0 ? (
        <Panel title={sorted.length === 1 ? t('trackers_found_one') : t('trackers_found_panel', { n: sorted.length })}>
          {sorted.map((r) => (
            <View key={r.package} className="py-2">
              <Text className="text-bodyLarge font-medium text-onSurface" numberOfLines={1}>
                {r.label}
                {r.own_app ? t('trackers_this_app') : ''}
              </Text>
              <Text className="mt-0.5 text-bodySmall text-onSurfaceVariant" numberOfLines={1}>
                {r.package}
              </Text>
              <Text className="mt-1 text-bodyMedium text-onSurface">
                {`${t(r.hits.length === 1 ? 'trackers_count_one' : 'trackers_count', { n: r.hits.length })}: ${r.hits.map((h) => h.name).join(', ')}`}
              </Text>
            </View>
          ))}
        </Panel>
      ) : null}

      <Text className="mt-1 px-1 text-labelSmall text-outline">
        {t('trackers_footer')}
      </Text>
    </ScrollView>
  );
}
