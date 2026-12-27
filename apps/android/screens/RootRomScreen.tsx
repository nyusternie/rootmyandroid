/**
 * apps/android/screens/RootRomScreen.tsx — the Root & ROM screen (the old
 * Tools tab's content, moved in the hub-shell makeover 2026-11-29): root
 * and ROM guides, device health, storage manager, and the Rootz
 * installer. The health/storage quick chips live on the Device hub; this
 * screen keeps the full rows.
 *
 * @format
 */

import React from 'react';
import { Text, View } from 'react-native';
import {
  BackRow,
  Panel,
  ScreenTitle,
  ToolRow,
  fmtBytes,
  openSite,
  useHealth,
  useRootzInstaller,
  useStorage,
} from '../shared';
import toolsTitle from '../assets/tools-title.json';
import { t } from '../i18n';

export function RootRomScreen({ onBack, openTab }: { onBack: () => void; openTab: (tab: 'scan' | 'account') => void }) {
  const storage = useStorage();
  const [health, refreshHealth] = useHealth();
  const rootz = useRootzInstaller();
  return (
    <View>
      <BackRow label={t('hub_title')} onBack={onBack} />
      <ScreenTitle title={t('rootrom_title')} animation={toolsTitle} />
      <Text className="mb-4 text-bodyMedium text-onSurfaceVariant">
        {t('rootrom_intro')}
      </Text>
      <Panel title={t('rootrom_title')}>
        <ToolRow
          name={t('rootrom_scan_name')}
          desc={t('rootrom_scan_desc')}
          onPress={() => openTab('scan')}
        />
        <ToolRow
          name={t('rootrom_rooting_name')}
          desc={t('rootrom_rooting_desc')}
          onPress={openSite('/guides/what-is-rooting')}
        />
        <ToolRow
          name={t('rootrom_boot_name')}
          desc={t('rootrom_boot_desc')}
          onPress={openSite('/guides/check-bootloader-status')}
        />
        <ToolRow
          name={t('rootrom_logcat_name')}
          desc={t('rootrom_logcat_desc')}
          onPress={openSite('/guides/what-is-logcat')}
        />
      </Panel>
      <Panel title={t('rootrom_health_panel')}>
        <ToolRow
          name={t('rootrom_health_name')}
          desc={
            health
              ? health.temperature_c >= 0
                ? t('rootrom_health_ready', { pct: health.level_percent, temp: health.temperature_c.toFixed(1), state: health.health })
                : t('rootrom_health_no_temp', { pct: health.level_percent, state: health.health })
              : t('rootrom_health_reading')
          }
          onPress={refreshHealth}
        />
        <ToolRow
          name={t('rootrom_storage_name')}
          desc={
            storage
              ? t('rootrom_storage_ready', { used: fmtBytes(storage.used_bytes), total: fmtBytes(storage.total_bytes) })
              : t('rootrom_storage_reading')
          }
          onPress={() => openTab('account')}
        />
      </Panel>
      <Panel title={t('rootrom_rootz_panel')}>
        <ToolRow
          name={rootz.status?.installed ? t('rootrom_rootz_installed_name') : t('rootrom_rootz_install_name')}
          desc={
            rootz.status?.installed
              ? t('rootrom_rootz_installed_desc', { version: rootz.status.versionName ?? t('rootrom_rootz_unknown') })
              : t('rootrom_rootz_install_desc')
          }
          note={
            rootz.busy
              ? t('rootrom_rootz_downloading')
              : rootz.message ||
                (rootz.status?.canInstall === false
                  ? t('rootrom_rootz_allow')
                  : undefined)
          }
          onPress={() => {
            void rootz.install();
          }}
        />
        {rootz.status?.installed ? (
          <ToolRow
            name={t('rootrom_rootz_open_name')}
            desc={t('rootrom_rootz_open_desc')}
            onPress={() => {
              void rootz.open();
            }}
          />
        ) : null}
      </Panel>
    </View>
  );
}
