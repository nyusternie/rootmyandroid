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
      <BackRow label="Device" onBack={onBack} />
      <ScreenTitle title="Tracker scan" animation={toolsTitle} />
      <Text className="mb-4 text-bodyMedium text-onSurfaceVariant">
        Find the analytics and advertising SDKs embedded in your installed apps, matched against
        the public Exodus Privacy database. Scanning runs on-device — nothing is uploaded.
      </Text>

      <Panel title="Tracker database">
        {dbStatus === 'ready' && db ? (
          <>
            <Row label="Signatures" value={`${db.trackers.length}`} />
            <Row label="Source" value={db.source || 'Exodus Privacy'} />
            <Row label="License" value={db.license || 'AGPL-3.0'} />
            <Row label="Version" value={db.version.slice(0, 12) + '…'} />
          </>
        ) : (
          <Row
            label="Status"
            value={
              dbStatus === 'loading'
                ? 'Loading…'
                : dbStatus === 'failed'
                  ? 'Could not load — check your connection'
                  : 'Not loaded'
            }
            tone={dbStatus === 'failed' ? 'warn' : undefined}
          />
        )}
        {dbStatus === 'failed' ? <PrimaryButton label="Retry" onPress={loadDb} /> : null}
      </Panel>

      <Panel title="Scan">
        <PrimaryButton
          label={scanning ? 'Scanning…' : 'Scan user apps'}
          onPress={dbStatus === 'ready' && !scanning ? runScan : undefined}
          note={
            scanning
              ? 'Reading every installed user app’s code — this can take a minute.'
              : 'Scans the code of every installed user app (not system apps).'
          }
        />
        {scan ? (
          <View className="mt-2">
            <Row label="Apps scanned" value={`${scan.scanned}`} />
            <Row label="With trackers" value={`${withHits.length}`} tone={withHits.length > 0 ? 'warn' : 'good'} />
            <Row label="Clean" value={`${clean}`} tone="good" />
            {errored > 0 ? <Row label="Could not read" value={`${errored}`} tone="warn" /> : null}
          </View>
        ) : null}
        {message ? (
          <Text className="mt-2 text-bodySmall text-onSurfaceVariant">{message}</Text>
        ) : null}
        {scan && sorted.length === 0 ? (
          <Text className="mt-2 text-bodySmall text-onSurfaceVariant">
            No known tracker signatures found in any scanned app.
          </Text>
        ) : null}
      </Panel>

      {sorted.length > 0 ? (
        <Panel title={`Trackers found (${sorted.length} app${sorted.length === 1 ? '' : 's'})`}>
          {sorted.map((r) => (
            <View key={r.package} className="py-2">
              <Text className="text-bodyLarge font-medium text-onSurface" numberOfLines={1}>
                {r.label}
                {r.own_app ? ' (this app)' : ''}
              </Text>
              <Text className="mt-0.5 text-bodySmall text-onSurfaceVariant" numberOfLines={1}>
                {r.package}
              </Text>
              <Text className="mt-1 text-bodyMedium text-onSurface">
                {r.hits.length} tracker{r.hits.length === 1 ? '' : 's'}: {r.hits.map((h) => h.name).join(', ')}
              </Text>
            </View>
          ))}
        </Panel>
      ) : null}

      <Text className="mt-1 px-1 text-labelSmall text-outline">
        Tracker database: Exodus Privacy (AGPL-3.0) · exodus-privacy.eu.org
      </Text>
    </ScrollView>
  );
}
