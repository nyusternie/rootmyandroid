/**
 * apps/android/screens/GuardianSetupScreen.tsx — the Guardian Angel Set
 * Up A Device screen (owner order 2027-01-01: "place 'Monitoring
 * Consent', 'Media & Camera Roll', 'Set Up A Device' into their own
 * screens, under GUARDIAN"). The three setup steps + the plan note the
 * console carried, verbatim.
 *
 * @format
 */

import React from 'react';
import { Text, View } from 'react-native';
import { BackRow, InfoRow, Panel, ScreenTitle } from '../shared';
import toolsTitle from '../assets/tools-title.json';
import { t } from '../i18n';

export default function GuardianSetupScreen({ onBack }: { onBack: () => void }) {
  return (
    <View>
      <ScreenTitle title={t('guard_setup_title')} animation={toolsTitle} />
      <BackRow label={t('tab_apps')} onBack={onBack} />
      <InfoRow title={t('guard_setup_title')} body={t('guard_setup_note')} />

      <Panel title={t('guard_setup_title')}>
        <Text className="mb-2 text-bodyMedium text-consoleBody">{t('guard_setup_1')}</Text>
        <Text className="mb-2 text-bodyMedium text-consoleBody">{t('guard_setup_2')}</Text>
        <Text className="mb-2 text-bodyMedium text-consoleBody">{t('guard_setup_3')}</Text>
        <Text className="text-bodySmall text-consoleDim">{t('guard_setup_note')}</Text>
      </Panel>
    </View>
  );
}
