/**
 * apps/android/screens/GuardianScreen.tsx — the in-app Guardian Angel
 * console (the web /guardian twin, owner order 2027-01-01: "add our
 * MOBILE integrations for /terminal and /guardian").
 *
 * Owner order 2027-01-01 (the GUARDIAN wave): the console moves to the
 * APPS tab's new GUARDIAN section; its Account panel (stored account,
 * device picker, Refresh list) and Device panel (name/paired/device_id)
 * stay here, while App Manager (the shared app inventory), Monitoring
 * Consent, Media & Camera Roll and Set Up A Device became their own
 * screens under GUARDIAN.
 *
 * @format
 */

import React from 'react';
import {
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import {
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
import { t } from '../i18n';
import {
  formatDate,
  shortId,
} from '../guardian';
import {
  statusColor,
  statusText,
  useGuardianDevices,
} from './guardianShared';

export default function GuardianScreen({
  accountNumber,
  onBack,
}: {
  accountNumber: string;
  onBack: () => void;
}) {
  const m3 = useM3();
  const {
    devices,
    selectedId,
    selectedDevice,
    loading,
    status,
    loadDevices,
    selectDevice,
  } = useGuardianDevices(accountNumber);

  return (
    <View>
      <ScreenTitle title={t('guard_title')} animation={toolsTitle} />
      <BackRow label={t('tab_apps')} onBack={onBack} />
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
        <Text className="mt-2 text-bodyMedium" style={{ color: statusColor(m3, status.tone) }}>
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
    </View>
  );
}
