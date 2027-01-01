/**
 * apps/android/screens/AppsHubScreen.tsx — the Apps tab hub (owner order
 * 2026-12-31: "give APPS, it own navbar tab — move everything that is
 * NOT DEVICE, over to this tab"): the app-level tools — App Manager,
 * Components, Firewall & Package Control, Tracker Scan, Disk Cleanup,
 * CorpseFinder — and the AI Harness (the on-device model status/start;
 * the chat lives in Concierge's Local AI Harness lane).
 *
 * @format
 */

import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { summarizeApps, type AppEntry } from '../apps';
import {
  AppsModule,
  InfoRow,
  Panel,
  ScreenTitle,
  ToolRow,
  type DeviceScreen,
} from '../shared';
import toolsTitle from '../assets/tools-title.json';
import { t } from '../i18n';

export function AppsHubScreen({
  onOpen,
}: {
  onOpen: (s: DeviceScreen) => void;
}) {
  // Inventory (read-only PackageManager listing — no su needed): the
  // App Manager row shows the live count. Reload is not exposed here;
  // the sub-screens own their data.
  const [apps, setApps] = useState<AppEntry[] | null>(null);
  useEffect(() => {
    Promise.resolve(AppsModule?.listApps?.())
      .then((list) => {
        if (Array.isArray(list)) setApps(list);
      })
      .catch(() => {});
  }, []);
  const summary = apps ? summarizeApps(apps) : null;

  return (
    <View>
      <ScreenTitle title={t('tab_apps')} animation={toolsTitle} />
      <InfoRow title={t('tab_apps')} body={t('apps_hub_intro')} />
      <Panel title={t('hub_panel_apps')}>
        <ToolRow
          name={t('hub_apps_name')}
          desc={
            summary
              ? t('hub_apps_desc_ready', { user: summary.user, system: summary.system })
              : t('hub_apps_desc')
          }
          onPress={() => onOpen('apps')}
        />
        <ToolRow
          name={t('hub_comps_name')}
          desc={t('hub_comps_desc')}
          onPress={() => onOpen('components')}
        />
        <ToolRow
          name={t('hub_fw_name')}
          desc={t('hub_fw_desc')}
          onPress={() => onOpen('firewall')}
        />
        <ToolRow
          name={t('hub_trackers_name')}
          desc={t('hub_trackers_desc')}
          onPress={() => onOpen('trackers')}
        />
      </Panel>
      <Panel title={t('hub_panel_storage')}>
        <ToolRow
          name={t('hub_cleanup_name')}
          desc={t('hub_cleanup_desc')}
          onPress={() => onOpen('cleanup')}
        />
        <ToolRow
          name={t('hub_corpses_name')}
          desc={t('hub_corpses_desc')}
          onPress={() => onOpen('corpses')}
        />
      </Panel>
      <Panel title={t('hub_panel_harness')}>
        <ToolRow
          name={t('hub_harness_name')}
          desc={t('hub_harness_desc')}
          onPress={() => onOpen('harness')}
        />
      </Panel>
    </View>
  );
}
