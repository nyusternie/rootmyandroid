/**
 * apps/android/screens/PrivacyLockdownScreen.tsx — the Privacy
 * Lockdown full screen (owner rulings 2026-12-18; design brief
 * docs/HANDOFF-2026-12-18-lock-state-privacy-toggles.md). Lock-state
 * radio/sensor privacy: live toggle states, manual toggles, and the
 * lock/unlock automation profile — all writes ride rootzd's
 * dedicated privacy ops over su (the holder's tap IS the
 * confirmation, comp.rs posture); the raw verbs + the op wrapper stay
 * CAUTION-gated on the relay lane. Camera/mic are MANUAL STANDING
 * toggles (a silent no-op while the keyguard is up — measured on
 * redfin, Android 14); battery saver shows its TRUE state ("not
 * engaged — charging" when the write cannot engage — measured). The
 * relay-cut profile (airplane, or Wi-Fi + data) warns SSH-port-22
 * style and requires the owner-ruled direct override before it can
 * be saved. Local writes need rootzd (root tier); on non-rooted
 * phones the same toggles ride the relay lane with holder approval.
 *
 * @format
 */

import React, { useEffect, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import {
  AUTOMATION_IDS,
  DEFAULT_PROFILE,
  PRIVACY_TOGGLES,
  RELAY_CUT_WARNING,
  killsRelay,
  parsePrivacyStatus,
  parseProfile,
  saverStateLabel,
  serializeProfile,
  stateLabel,
  type PrivacyProfile,
  type PrivacyStatus,
  type PrivacyToggle,
} from '../privacy';
import {
  BackRow,
  Badge,
  ConfirmSheet,
  Panel,
  PrivacyModule,
  ScreenTitle,
} from '../shared';
import toolsTitle from '../assets/tools-title.json';
import { t } from '../i18n';

type RunRow = { time: number; mode: string; applied: string[]; failed: string[] } | null;

function parseLastRun(raw: string | null): RunRow {
  if (!raw) return null;
  try {
    const o = JSON.parse(raw);
    if (typeof o.time !== 'number' || typeof o.mode !== 'string') return null;
    return {
      time: o.time,
      mode: o.mode,
      applied: Array.isArray(o.applied) ? o.applied.filter((x: unknown) => typeof x === 'string') : [],
      failed: Array.isArray(o.failed) ? o.failed.filter((x: unknown) => typeof x === 'string') : [],
    };
  } catch {
    return null;
  }
}

export function PrivacyLockdownScreen({ onBack }: { onBack: () => void }) {
  const [status, setStatus] = useState<PrivacyStatus | null>(null);
  const [tried, setTried] = useState(false);
  const [profile, setProfile] = useState<PrivacyProfile | null>(null);
  const [lastRun, setLastRun] = useState<RunRow>(null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  // The manual-toggle confirmation sheet.
  const [sheet, setSheet] = useState<{ toggle: PrivacyToggle; on: boolean } | null>(null);
  // The relay-cut direct-override confirmation sheet (owner ruling
  // 2026-12-18): the warned save of a profile that kills the
  // device's own network at lock.
  const [cutSheet, setCutSheet] = useState<PrivacyProfile | null>(null);

  const reload = () => {
    Promise.resolve(PrivacyModule?.status?.())
      .then((out) => {
        setStatus(parsePrivacyStatus(String(out ?? '')));
        setTried(true);
      })
      .catch(() => setTried(true));
    Promise.resolve(PrivacyModule?.getProfile?.())
      .then((raw) => setProfile(parseProfile(typeof raw === 'string' ? raw : null) ?? DEFAULT_PROFILE))
      .catch(() => {});
    Promise.resolve(PrivacyModule?.getLastRun?.())
      .then((raw) => setLastRun(parseLastRun(typeof raw === 'string' ? raw : null)))
      .catch(() => {});
  };

  useEffect(reload, []);

  const applyToggle = (toggle: PrivacyToggle, on: boolean) => {
    setBusy(true);
    Promise.resolve(PrivacyModule?.set?.(toggle.id, on))
      .then(() => {
        setSheet(null);
        setNotice(t('privacy_notice', { label: toggle.label, state: on ? t('privacy_on') : t('privacy_off') }));
        reload();
      })
      .catch((e: unknown) => {
        setSheet(null);
        setNotice(t('privacy_write_failed', { label: toggle.label, error: String(e).slice(0, 80) }));
      })
      .finally(() => setBusy(false));
  };

  const toggleInProfile = (id: string): boolean => !!profile?.ids.includes(id);

  const flipProfileId = (id: string) => {
    if (!profile) return;
    const ids = toggleInProfile(id) ? profile.ids.filter((x) => x !== id) : [...profile.ids, id];
    setProfile({ ...profile, ids });
  };

  // Saving: the relay-cut profile demands the warned direct override
  // first (owner ruling — never a silent exemption, never a hard
  // block). Every other profile saves directly.
  const saveProfile = () => {
    if (!profile) return;
    if (killsRelay(profile) && !profile.override) {
      setCutSheet(profile);
      return;
    }
    setBusy(true);
    Promise.resolve(PrivacyModule?.setProfile?.(serializeProfile(profile)))
      .then(() => setNotice(t('privacy_saved')))
      .catch((e: unknown) => setNotice(t('privacy_save_failed', { error: String(e).slice(0, 80) })))
      .finally(() => setBusy(false));
  };

  const confirmCutOverride = () => {
    if (!cutSheet) return;
    const p = { ...cutSheet, override: true };
    setProfile(p);
    setCutSheet(null);
    setBusy(true);
    Promise.resolve(PrivacyModule?.setProfile?.(serializeProfile(p)))
      .then(() => setNotice(t('privacy_saved_override')))
      .catch((e: unknown) => setNotice(t('privacy_save_failed', { error: String(e).slice(0, 80) })))
      .finally(() => setBusy(false));
  };

  const statusOf = (id: string): string => {
    if (!status) return 'unknown';
    if (id === 'saver') return saverStateLabel(status);
    const map: Record<string, boolean | null> = {
      wifi: status.wifi,
      bluetooth: status.bluetooth,
      nfc: status.nfc,
      data: status.data,
      location: status.location,
      airplane: status.airplane,
      camera: status.camera_privacy,
      mic: status.mic_privacy,
    };
    return stateLabel(map[id] ?? null);
  };

  return (
    <View>
      <BackRow label={t('hub_title')} onBack={onBack} />
      <ScreenTitle title={t('privacy_title')} animation={toolsTitle} />
      <Text className="mb-4 text-bodyMedium text-onSurfaceVariant">
        {t('privacy_intro')}
      </Text>
      {notice ? (
        <View className="mb-3 flex-row flex-wrap gap-1">
          <Badge label={notice} />
        </View>
      ) : null}
      <Panel title={t('privacy_panel_now')}>
        {!tried ? (
          <Text className="py-2 text-bodyMedium text-onSurfaceVariant">{t('privacy_reading')}</Text>
        ) : (
          PRIVACY_TOGGLES.map((t) => (
            <View key={t.id} className="flex-row items-center justify-between py-2">
              <Text className="flex-1 text-bodyMedium text-onSurface">{t.label}</Text>
              <Badge label={statusOf(t.id)} />
            </View>
          ))
        )}
        {status && status.saver === false && status.saver_charging === true ? (
          <Text className="mt-1 text-bodySmall text-onSurfaceVariant">
            {t('privacy_saver_charging_note')}
          </Text>
        ) : null}
      </Panel>
      <Panel title={t('privacy_panel_manual')}>
        <Text className="mb-1 text-bodySmall text-onSurfaceVariant">
          {t('privacy_manual_note')}
        </Text>
        {PRIVACY_TOGGLES.map((t2) => (
          <TouchableOpacity
            key={t2.id}
            className="flex-row items-center justify-between py-2.5"
            onPress={() => setSheet({ toggle: t2, on: statusOf(t2.id) !== 'on' })}
            accessibilityLabel={t('privacy_toggle_a11y', { label: t2.label })}
          >
            <View className="flex-1 pr-3">
              <Text className="text-bodyMedium text-onSurface">{t2.label}</Text>
              <Text className="text-bodySmall text-onSurfaceVariant">{t2.desc}</Text>
              {!t2.automation ? (
                <Text className="mt-0.5 text-bodySmall text-onSurfaceVariant">
                  {t('privacy_manual_standing')}
                </Text>
              ) : null}
            </View>
            <Badge label={statusOf(t2.id)} />
          </TouchableOpacity>
        ))}
      </Panel>
      <Panel title={t('privacy_panel_automation')}>
        <Text className="mb-1 text-bodySmall text-onSurfaceVariant">
          {t('privacy_automation_note')}
        </Text>
        {AUTOMATION_IDS.map((id) => {
          const tg = PRIVACY_TOGGLES.find((x) => x.id === id)!;
          const on = toggleInProfile(id);
          return (
            <TouchableOpacity
              key={id}
              className="flex-row items-center justify-between py-2.5"
              onPress={() => flipProfileId(id)}
              accessibilityLabel={t('privacy_automation_a11y', { label: tg.label })}
            >
              <View className="flex-1 pr-3">
                <Text className="text-bodyMedium text-onSurface">{tg.label}</Text>
                <Text className="text-bodySmall text-onSurfaceVariant">{tg.desc}</Text>
              </View>
              <Badge label={on ? t('privacy_at_lock') : t('privacy_off')} pro={on} />
            </TouchableOpacity>
          );
        })}
        {profile && killsRelay(profile) ? (
          <View className="mt-2 rounded-m3s bg-surfaceContainerHigh p-3">
            <Text className="text-bodySmall text-onSurface">{RELAY_CUT_WARNING}</Text>
            {profile.override ? (
              <Text className="mt-1 text-bodySmall text-onSurfaceVariant">
                {t('privacy_override_confirmed')}
              </Text>
            ) : null}
          </View>
        ) : null}
        <TouchableOpacity
          className="mt-2 rounded-m3s bg-primary px-4 py-2.5 disabled:opacity-50"
          onPress={saveProfile}
          disabled={!profile || busy}
          accessibilityState={{ disabled: !profile || busy }}
          accessibilityLabel={t('privacy_save_a11y')}
        >
          <Text className="text-labelLarge text-onPrimary">
            {busy ? t('common_working') : t('privacy_save')}
          </Text>
        </TouchableOpacity>
        {lastRun ? (
          <Text className="mt-2 text-bodySmall text-onSurfaceVariant">
            {t('privacy_last_run', {
              mode: lastRun.mode === 'lock' ? t('privacy_mode_locked') : t('privacy_mode_unlocked'),
              applied: lastRun.applied.length > 0 ? lastRun.applied.join(', ') : t('privacy_nothing'),
              failed: lastRun.failed.length > 0 ? t('privacy_failed_suffix', { list: lastRun.failed.join(', ') }) : '',
            })}
          </Text>
        ) : null}
      </Panel>
      {sheet ? (
        <ConfirmSheet
          title={t('privacy_confirm_title', { label: sheet.toggle.label, state: sheet.on ? t('privacy_on') : t('privacy_off') })}
          message={t('privacy_confirm_msg', { desc: sheet.toggle.desc })}
          confirmLabel={t('privacy_confirm_label', { state: sheet.on ? t('privacy_on') : t('privacy_off') })}
          busy={busy}
          onCancel={() => setSheet(null)}
          onConfirm={() => {
            if (sheet) applyToggle(sheet.toggle, sheet.on);
          }}
        />
      ) : null}
      {cutSheet ? (
        <ConfirmSheet
          title={t('privacy_cut_title')}
          message={t('privacy_cut_msg', { warning: RELAY_CUT_WARNING })}
          confirmLabel={t('privacy_cut_confirm')}
          busy={busy}
          onCancel={() => setCutSheet(null)}
          onConfirm={confirmCutOverride}
        />
      ) : null}
    </View>
  );
}
