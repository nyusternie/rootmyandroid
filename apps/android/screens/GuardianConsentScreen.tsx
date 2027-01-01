/**
 * apps/android/screens/GuardianConsentScreen.tsx — the Guardian Angel
 * Monitoring Consent screen (owner order 2027-01-01: "place 'Monitoring
 * Consent', 'Media & Camera Roll', 'Set Up A Device' into their own
 * screens, under GUARDIAN"). The same four scopes + Grant/Revoke rail
 * the console carried (state renders from action responses — the rail
 * has no read-only route), with its own device picker.
 *
 * @format
 */

import React, { useCallback, useEffect, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { BackRow, InfoRow, Panel, ScreenTitle, useM3 } from '../shared';
import toolsTitle from '../assets/tools-title.json';
import { t, type I18nKey } from '../i18n';
import {
  CONSENT_SCOPES,
  consentStateKey,
  formatDate,
  guardianConsent,
  parseConsents,
  type ConsentRow,
} from '../guardian';
import {
  GuardianDevicePicker,
  statusColor,
  statusText,
  useGuardianDevices,
  type StatusState,
} from './guardianShared';

export default function GuardianConsentScreen({
  accountNumber,
  onBack,
  onBeacon,
}: {
  accountNumber: string;
  onBack: () => void;
  onBeacon?: (name: string, detail?: string) => void;
}) {
  const m3 = useM3();
  const { devices, selectedId, loading, status, loadDevices, selectDevice, loadedAccountRef, digits } =
    useGuardianDevices(accountNumber);

  const [consents, setConsents] = useState<ConsentRow[]>([]);
  const [consentTouched, setConsentTouched] = useState(false);
  const [consentStatus, setConsentStatus] = useState<StatusState>({
    key: 'guard_consent_reset',
    tone: 'muted',
  });
  const [consentBusy, setConsentBusy] = useState('');

  const setConsentStatusKey = useCallback(
    (key: I18nKey, tone: 'ok' | 'warn' | 'muted', params?: Record<string, string | number>) => {
      setConsentStatus({ key, tone, params });
    },
    [],
  );

  const resetConsentState = useCallback(() => {
    setConsents([]);
    setConsentTouched(false);
    setConsentStatusKey('guard_consent_reset', 'muted');
  }, [setConsentStatusKey]);

  // Device switch: the consent state is per device (no read route) —
  // reset it whenever the picker selects another device.
  useEffect(() => {
    resetConsentState();
  }, [selectedId, resetConsentState]);

  const onSelectDevice = useCallback(
    (id: string) => {
      selectDevice(id);
    },
    [selectDevice],
  );

  const doConsent = useCallback(
    async (action: 'grant' | 'revoke', scope: string) => {
      const account = loadedAccountRef.current || digits;
      const deviceId = selectedId;
      if (!account || account.length !== 16 || !deviceId) {
        setConsentStatusKey('guard_consent_pick_first', 'warn');
        return;
      }
      setConsentBusy(`${action}:${scope}`);
      setConsentStatusKey(action === 'grant' ? 'guard_consent_granting' : 'guard_consent_revoking', 'muted', { scope });
      try {
        const res = await guardianConsent(account, deviceId, scope, action);
        onBeacon?.('guardian_consent_change', `${scope}:${action}`);
        if (res.ok && Array.isArray(res.data?.consents)) {
          setConsents(parseConsents(res.data));
          setConsentTouched(true);
          setConsentStatusKey(action === 'grant' ? 'guard_consent_granted' : 'guard_consent_revoked', 'ok', { scope });
        } else if (res.status === 400 && res.data?.error === 'invalid_scope') {
          setConsentStatusKey('guard_consent_invalid_scope', 'warn');
        } else if (res.status === 404) {
          setConsentStatusKey('guard_consent_not_found', 'warn');
        } else {
          setConsentStatusKey('guard_consent_failed', 'warn');
        }
      } catch {
        setConsentStatusKey('guard_consent_network', 'warn');
      } finally {
        setConsentBusy('');
      }
    },
    [digits, selectedId, onBeacon, setConsentStatusKey, loadedAccountRef],
  );

  return (
    <View>
      <ScreenTitle title={t('guard_consent_title')} animation={toolsTitle} />
      <BackRow label={t('tab_apps')} onBack={onBack} />
      <InfoRow title={t('guard_consent_title')} body={t('guard_consent_desc')} />

      <GuardianDevicePicker
        devices={devices}
        selectedId={selectedId}
        loading={loading}
        status={status}
        onSelect={onSelectDevice}
        onRefresh={() => void loadDevices()}
      />

      {/* ---- Monitoring consent ----------------------------------------------- */}
      <Panel title={t('guard_consent_title')}>
        <Text className="mb-2 text-bodySmall text-consoleDim">{t('guard_consent_desc')}</Text>
        {CONSENT_SCOPES.map((scope) => {
          const row = consents.find((c) => c.scope === scope);
          const stateKey = consentTouched && row ? consentStateKey(row) : null;
          const stateText = stateKey
            ? stateKey === 'guard_consent_state_granted'
              ? t('guard_consent_state_granted', { date: formatDate(row?.grantedAt ?? '') })
              : stateKey === 'guard_consent_state_revoked'
                ? t('guard_consent_state_revoked', { date: formatDate(row?.revokedAt ?? '') })
                : t('guard_consent_state_unacked')
            : '—';
          const grantBusy = consentBusy === `grant:${scope}`;
          const revokeBusy = consentBusy === `revoke:${scope}`;
          return (
            <View key={scope} className="flex-row flex-wrap items-center gap-2 py-1.5">
              <Text className="w-24 text-bodyMedium font-semibold text-consoleInk">
                {t(`guard_consent_scope_${scope}` as I18nKey)}
              </Text>
              <Text className="flex-1 text-labelSmall text-consoleFaint">{stateText}</Text>
              <TouchableOpacity
                className={`rounded-m3xs border border-cyberCyan bg-consoleInset px-3 py-1.5 ${consentBusy ? 'opacity-40' : ''}`}
                onPress={consentBusy ? undefined : () => void doConsent('grant', scope)}
                disabled={!!consentBusy}
              >
                <Text className="font-mono text-labelSmall font-bold uppercase text-cyberCyan">
                  {grantBusy ? t('guard_consent_working') : t('guard_consent_grant')}
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                className={`rounded-m3xs border border-error bg-consoleInset px-3 py-1.5 ${consentBusy ? 'opacity-40' : ''}`}
                onPress={consentBusy ? undefined : () => void doConsent('revoke', scope)}
                disabled={!!consentBusy}
              >
                <Text className="font-mono text-labelSmall font-bold uppercase text-error">
                  {revokeBusy ? t('guard_consent_working') : t('guard_consent_revoke')}
                </Text>
              </TouchableOpacity>
            </View>
          );
        })}
        <Text className="mt-2 text-bodyMedium" style={{ color: statusColor(m3, consentStatus.tone) }}>
          {statusText(consentStatus)}
        </Text>
      </Panel>
    </View>
  );
}
