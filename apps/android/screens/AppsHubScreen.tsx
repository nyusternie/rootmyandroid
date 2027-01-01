/**
 * apps/android/screens/AppsHubScreen.tsx — the Apps tab hub (owner order
 * 2026-12-31: "give APPS, it own navbar tab — move everything that is
 * NOT DEVICE, over to this tab"): the app-level tools — App Manager,
 * Components, Firewall & Package Control, Tracker Scan, Disk Cleanup,
 * CorpseFinder — and the AI & Automation screen (the on-device model
 * status/start + Bring Your Own AI Provider; the chat lives in
 * Concierge's Local AI Harness lane).
 *
 * Owner order 2027-01-01: AI & Automation (renamed from AI Harness) sits
 * at the TOP of the tab; Privacy Lockdown moved here from the Devices
 * tab; the old Explore tab's File Explorer moved here as File Manager.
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
      {/* Owner order 2027-01-01: AI & Automation moves to the TOP of the
          APPS tab (renamed from AI Harness). */}
      <Panel title={t('hub_panel_harness')}>
        <ToolRow
          name={t('hub_harness_name')}
          desc={t('hub_harness_desc')}
          onPress={() => onOpen('harness')}
        />
      </Panel>
      {/* Owner order 2027-01-01: no section called "APPS" on the APPS tab
          — the package tools reclassified: App Manager + Components under
          PACKAGES, Firewall & Package Control under NETWORK, Tracker Scan
          under PRIVACY (with Privacy Lockdown). */}
      <Panel title={t('hub_panel_packages')}>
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
      </Panel>
      <Panel title={t('hub_panel_network')}>
        <ToolRow
          name={t('hub_fw_name')}
          desc={t('hub_fw_desc')}
          onPress={() => onOpen('firewall')}
        />
      </Panel>
      {/* Owner order 2027-01-01: Privacy Lockdown moved here from the
          Devices tab (unrelated to rooting); Tracker Scan joins PRIVACY. */}
      <Panel title={t('hub_panel_privacy')}>
        <ToolRow
          name={t('hub_privacy_name')}
          desc={t('hub_privacy_desc')}
          onPress={() => onOpen('privacy')}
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
      {/* Owner order 2027-01-01: the old Explore tab's File Explorer moved
          here as File Manager. */}
      <Panel title={t('hub_panel_files')}>
        <ToolRow
          name={t('hub_files_name')}
          desc={t('hub_files_desc')}
          onPress={() => onOpen('files')}
        />
      </Panel>
      {/* Owner order 2027-01-01: the GUARDIAN section — the Guardian Angel
          console moved here from the Devices tab, and App Manager,
          Monitoring Consent, Media & Camera Roll and Set Up A Device are
          their own screens under it. */}
      <Panel title={t('hub_panel_guardian')}>
        <ToolRow
          name={t('hub_guardian_name')}
          desc={t('hub_guardian_desc')}
          onPress={() => onOpen('guardian')}
        />
        <ToolRow
          name={t('hub_apps_name')}
          desc={t('hub_guardian_apps_desc')}
          onPress={() => onOpen('guardian_apps')}
        />
        <ToolRow
          name={t('guard_consent_title')}
          desc={t('hub_consent_desc')}
          onPress={() => onOpen('guardian_consent')}
        />
        <ToolRow
          name={t('guard_media_title')}
          desc={t('hub_media_desc')}
          onPress={() => onOpen('guardian_media')}
        />
        <ToolRow
          name={t('guard_setup_title')}
          desc={t('hub_setup_desc')}
          onPress={() => onOpen('guardian_setup')}
        />
      </Panel>
      {/* Owner order 2027-01-01: the Terminal moved here from the Devices
          tab's Remote panel. */}
      <Panel title={t('hub_panel_remote')}>
        <ToolRow
          name={t('hub_terminal_name')}
          desc={t('hub_terminal_desc')}
          onPress={() => onOpen('terminal')}
        />
      </Panel>
    </View>
  );
}
