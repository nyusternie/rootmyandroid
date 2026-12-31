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
  InfoRow,
} from '../shared';
import toolsTitle from '../assets/tools-title.json';
import { t } from '../i18n';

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
      <BackRow label={t('hub_title')} onBack={onBack} />
      <ScreenTitle title={t('corpses_title')} animation={toolsTitle} />
      <InfoRow title={t('corpses_title')} body={t('corpses_intro')} />
      {!corpseOk && corpsesTried ? (
        <TouchableOpacity
          className="mb-3 self-start rounded-m3xs border border-cyberCyan bg-consoleInset px-4 py-2.5"
          onPress={() => {
            loadCorpses();
          }}
        >
          <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">
            {t('corpses_retry')}
          </Text>
        </TouchableOpacity>
      ) : null}
      {/* CorpseFinder (owner order 2026-11-29, fourth feature):
          leftover directories of UNINSTALLED apps. v1 LIST ONLY — no
          delete exists; the copy says so plainly (a future delete op
          gets its own owner scoping + audit line). */}
      <Panel title={t('corpses_panel')}>
        {corpseOk ? (
          <>
            <Row
              label={t('corpses_row')}
              value={`${corpseList?.length ?? 0} • ${fmtBytes(totalCorpseBytes(corpseList))}`}
            />
            {(corpseList ?? []).map((c) => (
              <View key={c.path} className="py-2">
                <View className="flex-row items-center">
                  <View className="flex-1">
                    <Text className="text-bodyLarge font-medium text-consoleInk" numberOfLines={1}>
                      {c.package}
                    </Text>
                    <Text className="mt-0.5 text-bodySmall text-consoleDim" numberOfLines={1}>
                      {c.path}
                    </Text>
                  </View>
                  <Text className="ml-3 text-bodySmall text-consoleDim">{fmtBytes(c.bytes)}</Text>
                </View>
                <Text className="mt-0.5 font-mono text-labelSmall text-consoleFaint">
                  {c.scope === 'data'
                    ? t('corpses_scope_data')
                    : c.scope === 'de'
                      ? t('corpses_scope_de')
                      : c.scope === 'app'
                        ? t('corpses_scope_app')
                        : c.scope === 'extdata'
                          ? t('corpses_scope_extdata')
                          : t('corpses_scope_obb')}
                </Text>
              </View>
            ))}
            {(corpseList ?? []).length === 0 ? (
              <Text className="py-1 text-bodyMedium text-consoleDim">{t('corpses_none')}</Text>
            ) : null}
            <InfoRow title={t('corpses_panel')} body={t('corpses_note')} />
          </>
        ) : (
          <Text className="py-1 text-bodySmall text-consoleFaint">
            {t('corpses_need_root')}
          </Text>
        )}
      </Panel>

    </View>
  );
}
