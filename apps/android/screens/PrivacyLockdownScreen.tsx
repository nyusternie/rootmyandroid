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
        setNotice(`${toggle.label} ${on ? 'on' : 'off'}`);
        reload();
      })
      .catch((e: unknown) => {
        setSheet(null);
        setNotice(`Could not write ${toggle.label}: ${String(e).slice(0, 80)}`);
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
      .then(() => setNotice('Automation profile saved'))
      .catch((e: unknown) => setNotice(`Could not save: ${String(e).slice(0, 80)}`))
      .finally(() => setBusy(false));
  };

  const confirmCutOverride = () => {
    if (!cutSheet) return;
    const p = { ...cutSheet, override: true };
    setProfile(p);
    setCutSheet(null);
    setBusy(true);
    Promise.resolve(PrivacyModule?.setProfile?.(serializeProfile(p)))
      .then(() => setNotice('Automation profile saved with the relay-cut override'))
      .catch((e: unknown) => setNotice(`Could not save: ${String(e).slice(0, 80)}`))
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
      <BackRow label="Device" onBack={onBack} />
      <ScreenTitle title="Privacy Lockdown" animation={toolsTitle} />
      <Text className="mb-4 text-bodyMedium text-onSurfaceVariant">
        Turn radios and sensors off when the screen locks, back on when you unlock — and flip
        any of them yourself, any time.
      </Text>
      {notice ? (
        <View className="mb-3 flex-row flex-wrap gap-1">
          <Badge label={notice} />
        </View>
      ) : null}
      <Panel title="Right now">
        {!tried ? (
          <Text className="py-2 text-bodyMedium text-onSurfaceVariant">Reading states…</Text>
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
            Battery saver engages only on battery — while charging the switch cannot engage
            (measured on this Android build).
          </Text>
        ) : null}
      </Panel>
      <Panel title="Manual toggles">
        <Text className="mb-1 text-bodySmall text-onSurfaceVariant">
          Local writes need rootzd (root tier). Without root, the same toggles ride the relay
          lane — each one approved by you on this phone.
        </Text>
        {PRIVACY_TOGGLES.map((t) => (
          <TouchableOpacity
            key={t.id}
            className="flex-row items-center justify-between py-2.5"
            onPress={() => setSheet({ toggle: t, on: statusOf(t.id) !== 'on' })}
            accessibilityLabel={`Toggle ${t.label}`}
          >
            <View className="flex-1 pr-3">
              <Text className="text-bodyMedium text-onSurface">{t.label}</Text>
              <Text className="text-bodySmall text-onSurfaceVariant">{t.desc}</Text>
              {!t.automation ? (
                <Text className="mt-0.5 text-bodySmall text-onSurfaceVariant">
                  Manual standing toggle — never part of lock automation.
                </Text>
              ) : null}
            </View>
            <Badge label={statusOf(t.id)} />
          </TouchableOpacity>
        ))}
      </Panel>
      <Panel title="Lock automation">
        <Text className="mb-1 text-bodySmall text-onSurfaceVariant">
          When the screen locks, every selected toggle turns off (battery saver turns on);
          unlocking turns them back on (saver off). Camera and microphone privacy are excluded
          — they cannot change while the screen is locked on this Android build (measured).
        </Text>
        {AUTOMATION_IDS.map((id) => {
          const t = PRIVACY_TOGGLES.find((x) => x.id === id)!;
          const on = toggleInProfile(id);
          return (
            <TouchableOpacity
              key={id}
              className="flex-row items-center justify-between py-2.5"
              onPress={() => flipProfileId(id)}
              accessibilityLabel={`Automation ${t.label}`}
            >
              <View className="flex-1 pr-3">
                <Text className="text-bodyMedium text-onSurface">{t.label}</Text>
                <Text className="text-bodySmall text-onSurfaceVariant">{t.desc}</Text>
              </View>
              <Badge label={on ? '✓ at lock' : 'off'} pro={on} />
            </TouchableOpacity>
          );
        })}
        {profile && killsRelay(profile) ? (
          <View className="mt-2 rounded-m3s bg-surfaceContainerHigh p-3">
            <Text className="text-bodySmall text-onSurface">{RELAY_CUT_WARNING}</Text>
            {profile.override ? (
              <Text className="mt-1 text-bodySmall text-onSurfaceVariant">
                Direct override confirmed.
              </Text>
            ) : null}
          </View>
        ) : null}
        <TouchableOpacity
          className="mt-2 rounded-m3s bg-primary px-4 py-2.5 disabled:opacity-50"
          onPress={saveProfile}
          disabled={!profile || busy}
          accessibilityState={{ disabled: !profile || busy }}
          accessibilityLabel="Save automation profile"
        >
          <Text className="text-labelLarge text-onPrimary">
            {busy ? 'Working…' : 'Save automation profile'}
          </Text>
        </TouchableOpacity>
        {lastRun ? (
          <Text className="mt-2 text-bodySmall text-onSurfaceVariant">
            Last run: {lastRun.mode === 'lock' ? 'locked' : 'unlocked'} —{' '}
            {lastRun.applied.length > 0 ? lastRun.applied.join(', ') : 'nothing to apply'}
            {lastRun.failed.length > 0 ? ` (failed: ${lastRun.failed.join(', ')})` : ''}
          </Text>
        ) : null}
      </Panel>
      {sheet ? (
        <ConfirmSheet
          title={`${sheet.toggle.label} ${sheet.on ? 'on' : 'off'}`}
          message={`${sheet.toggle.desc} Continue?`}
          confirmLabel={`Turn ${sheet.on ? 'on' : 'off'}`}
          busy={busy}
          onCancel={() => setSheet(null)}
          onConfirm={() => {
            if (sheet) applyToggle(sheet.toggle, sheet.on);
          }}
        />
      ) : null}
      {cutSheet ? (
        <ConfirmSheet
          title="Relay-cut override"
          message={`${RELAY_CUT_WARNING} Save this profile anyway?`}
          confirmLabel="Override and save"
          busy={busy}
          onCancel={() => setCutSheet(null)}
          onConfirm={confirmCutOverride}
        />
      ) : null}
    </View>
  );
}
