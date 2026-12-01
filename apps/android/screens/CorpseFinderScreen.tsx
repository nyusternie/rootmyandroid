/**
 * apps/android/screens/CorpseFinderScreen.tsx — the CorpseFinder full
 * screen (owner order 2026-11-29, the fourth feature; promoted from a
 * panel of the old Apps tab to its own screen in the hub-shell makeover
 * 2026-11-29). Leftover directories of UNINSTALLED apps, read-only,
 * from the dedicated rootzd analysis. v1 is LIST ONLY — no delete op
 * exists (rule 6: never wipe third-party app data; a future delete needs
 * its own owner-scoped op + audit line).
 *
 * @format
 */

import React, { useEffect, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import {
  parseRootzdCorpsesJson,
  totalCorpseBytes,
  type CorpseEntry,
} from '../apps';
import {
  AppsModule,
  BackRow,
  Panel,
  Row,
  ScreenTitle,
  fmtBytes,
} from '../shared';
import toolsTitle from '../assets/tools-title.json';

export function CorpseFinderScreen({ onBack }: { onBack: () => void }) {
  const [corpsesTried, setCorpsesTried] = useState(false);
  const [corpseList, setCorpseList] = useState<CorpseEntry[] | null>(null);
  const [corpseOk, setCorpseOk] = useState(false);
  const loadCorpses = () => {
    setCorpsesTried(true);
    Promise.resolve(AppsModule?.rootzdCorpses?.())
      .then((out) => {
        const parsed = parseRootzdCorpsesJson(String(out ?? ''));
        if (parsed) {
          setCorpseList(parsed);
          setCorpseOk(true);
        }
      })
      .catch(() => {});
  };
  useEffect(() => {
    loadCorpses();
  }, []);

  return (
    <View>
      <BackRow label="Device" onBack={onBack} />
      <ScreenTitle title="CorpseFinder" animation={toolsTitle} />
      <Text className="mb-4 text-bodyMedium text-onSurfaceVariant">
        Directories left behind by apps you have uninstalled — sized,
        read-only.
      </Text>
      {!corpseOk && corpsesTried ? (
        <TouchableOpacity
          className="mb-3 self-start rounded-full bg-secondaryContainer px-4 py-2.5"
          onPress={() => {
            loadCorpses();
          }}
        >
          <Text className="text-labelLarge font-medium text-onSecondaryContainer">
            Retry the leftover scan with root (rootzd)
          </Text>
        </TouchableOpacity>
      ) : null}
      {/* CorpseFinder (owner order 2026-11-29, fourth feature):
          leftover directories of UNINSTALLED apps. v1 LIST ONLY — no
          delete exists; the copy says so plainly (a future delete op
          gets its own owner scoping + audit line). */}
      <Panel title="CorpseFinder">
        {corpseOk ? (
          <>
            <Row
              label="Leftovers, uninstalled apps"
              value={`${corpseList?.length ?? 0} • ${fmtBytes(totalCorpseBytes(corpseList))}`}
            />
            {(corpseList ?? []).map((c) => (
              <View key={c.path} className="py-2">
                <View className="flex-row items-center">
                  <View className="flex-1">
                    <Text className="text-bodyLarge font-medium text-onSurface" numberOfLines={1}>
                      {c.package}
                    </Text>
                    <Text className="mt-0.5 text-bodySmall text-onSurfaceVariant" numberOfLines={1}>
                      {c.path}
                    </Text>
                  </View>
                  <Text className="ml-3 text-bodySmall text-onSurfaceVariant">{fmtBytes(c.bytes)}</Text>
                </View>
                <Text className="mt-0.5 text-labelSmall text-outline">
                  {c.scope === 'data'
                    ? 'app data'
                    : c.scope === 'de'
                      ? 'device-encrypted data'
                      : c.scope === 'app'
                        ? 'APK staging'
                        : c.scope === 'extdata'
                          ? 'external data'
                          : 'OBB expansions'}
                </Text>
              </View>
            ))}
            {(corpseList ?? []).length === 0 ? (
              <Text className="py-1 text-bodyMedium text-onSurfaceVariant">No leftovers — this phone is clean.</Text>
            ) : null}
            <Text className="mt-2 text-bodySmall text-outline">
              Directories left behind by apps that are no longer installed
              (app data, device-encrypted data, APK staging, external).
              This is a read-only report for now — nothing is ever
              deleted from here.
            </Text>
          </>
        ) : (
          <Text className="py-1 text-bodySmall text-outline">
            Finding leftover data of uninstalled apps needs root with the
            rootzd module installed. Without root an app cannot see other
            apps' private storage or the app-staging directories.
          </Text>
        )}
      </Panel>

    </View>
  );
}
