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
import { IS_FDROID_BUILD } from '../build-flavor';
import toolsTitle from '../assets/tools-title.json';

export function RootRomScreen({ onBack, openTab }: { onBack: () => void; openTab: (t: 'scan' | 'account') => void }) {
  const storage = useStorage();
  const [health, refreshHealth] = useHealth();
  const rootz = useRootzInstaller();
  return (
    <View>
      <BackRow label="Device" onBack={onBack} />
      <ScreenTitle title="Root & ROM" animation={toolsTitle} />
      <Text className="mb-4 text-bodyMedium text-onSurfaceVariant">
        {IS_FDROID_BUILD
          ? 'Advanced features. No billing UI ships in this build — plans and PRO time are managed on the web at rootmyandroid.com/account.'
          : 'Advanced features. PRO tools require time credit on your account.'}
      </Text>
      <Panel title="Root & ROM">
        <ToolRow
          name="Integrity auditor"
          desc="Audit bootloader state, root presence, and the derived integrity grade."
          onPress={() => openTab('scan')}
        />
        <ToolRow
          name="Rooting guide"
          desc="What rooting does, and what it costs you."
          onPress={openSite('/guides/what-is-rooting')}
        />
        <ToolRow
          name="Bootloader guide"
          desc="How to read your device's bootloader status."
          onPress={openSite('/guides/check-bootloader-status')}
        />
        <ToolRow
          name="Logcat guide"
          desc="What logcat is and when to read it."
          onPress={openSite('/guides/what-is-logcat')}
        />
      </Panel>
      <Panel title="Device health">
        <ToolRow
          name="Health monitor"
          desc={
            health
              ? `Battery ${health.level_percent}%${
                  health.temperature_c >= 0 ? ` · ${health.temperature_c.toFixed(1)}°C` : ''
                } · ${health.health}`
              : 'Reading battery state…'
          }
          onPress={refreshHealth}
        />
        <ToolRow
          name="Storage manager"
          desc={
            storage
              ? `${fmtBytes(storage.used_bytes)} used of ${fmtBytes(storage.total_bytes)} on this device.`
              : 'Reading device storage…'
          }
          onPress={() => openTab('account')}
        />
      </Panel>
      <Panel title="Rootz">
        <ToolRow
          name={rootz.status?.installed ? 'Rootz installed' : 'Install Rootz'}
          desc={
            rootz.status?.installed
              ? `Version ${rootz.status.versionName ?? 'unknown'} is installed on this phone.`
              : 'Download and install the Rootz relay app (separate signed APK).'
          }
          note={
            rootz.busy
              ? 'Downloading the Rootz APK…'
              : rootz.message ||
                (rootz.status?.canInstall === false
                  ? 'Allow “Install unknown apps” for Root My Android when prompted, then tap again.'
                  : undefined)
          }
          onPress={() => {
            void rootz.install();
          }}
        />
        {rootz.status?.installed ? (
          <ToolRow
            name="Open Rootz"
            desc="Open the relay daemon app on this phone."
            onPress={() => {
              void rootz.open();
            }}
          />
        ) : null}
      </Panel>
    </View>
  );
}
