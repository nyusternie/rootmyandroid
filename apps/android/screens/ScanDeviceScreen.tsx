/**
 * apps/android/screens/ScanDeviceScreen.tsx — "Scan Another Device" (owner
 * order 2026-12-31: "please add 'Scan Another Device' to the SCAN screen
 * (similar to 'Root Another Device' on the DEVICE SCREEN)"): this phone
 * acts as the USB host and reads a second phone's device facts over ADB
 * — getprop, `command -v su`, and the known root package — mapped
 * through the same scan.ts rules engine as this device's scan (the same
 * Device Readiness Certificate). READ-ONLY: nothing is written, flashed
 * or rebooted on either phone.
 *
 * @format
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Text, View } from 'react-native';
import {
  BackRow,
  GhostButton,
  InfoRow,
  Panel,
  Row,
  ScreenTitle,
} from '../shared';
import {
  analyzeScan,
  bootloaderLabel,
  bootloaderTone,
  integrityTone,
  parseGetprop,
  rootReadiness,
  type ScanResult,
} from '../scan';
import toolsTitle from '../assets/tools-title.json';
import { t } from '../i18n';
import type { Adb } from '@yume-chan/adb';
import {
  adbShellText,
  connectAdb,
  describePortRole,
  ensurePermission,
  findUsbTarget,
  readPortStatus,
  usbHostAvailable,
  watchUsbEvents,
} from '../usb-host';

type Stage = 'idle' | 'connecting' | 'result';

export function ScanDeviceScreen({ onBack }: { onBack: () => void }) {
  const [available] = useState(usbHostAvailable());
  const [stage, setStage] = useState<Stage>('idle');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<ScanResult | null>(null);
  const [roleVerdict, setRoleVerdict] = useState<'host' | 'device' | 'nolink' | 'unknown'>('unknown');
  const adbRef = useRef<Adb | null>(null);
  const stageRef = useRef(stage);
  stageRef.current = stage;

  const disposeAdb = useCallback(() => {
    const adb = adbRef.current;
    adbRef.current = null;
    adb?.close().catch(() => {});
  }, []);

  // Hot-plug: a detach during a live session returns to idle with an
  // honest note.
  useEffect(() => {
    const stop = watchUsbEvents((kind) => {
      if (kind === 'detached') {
        if (stageRef.current === 'connecting') {
          disposeAdb();
          setStage('idle');
          setError(t('rootdevice_error_detached'));
        }
      }
    });
    return stop;
  }, [disposeAdb]);

  // The live USB-C role line (the RootDeviceScreen twin): the phone-to-
  // phone host role is negotiated PER PLUG. Polled once a second while
  // idle; stops the moment a session starts.
  useEffect(() => {
    if (!available || stage !== 'idle') return undefined;
    let alive = true;
    const poll = async (): Promise<void> => {
      const verdict = describePortRole(await readPortStatus());
      if (alive) setRoleVerdict(verdict);
    };
    void poll();
    const iv = setInterval(() => void poll(), 1_000);
    return () => {
      alive = false;
      clearInterval(iv);
    };
  }, [available, stage]);

  useEffect(() => {
    return () => {
      disposeAdb();
    };
  }, [disposeAdb]);

  const connectAndScan = useCallback(async () => {
    setBusy(true);
    setError(null);
    setStage('connecting');
    try {
      const target = await findUsbTarget({ class: 0xff, subclass: 0x42, protocol: 0x01 });
      if (!target) {
        setStage('idle');
        const verdict = describePortRole(await readPortStatus());
        setError(verdict === 'device' ? t('rootdevice_error_role') : t('rootdevice_error_notarget'));
        return;
      }
      if (!(await ensurePermission(target))) {
        setStage('idle');
        setError(t('rootdevice_error_permission'));
        return;
      }
      // The RSA prompt fires on the TARGET while authenticate() runs.
      const adb = await connectAdb(target);
      adbRef.current = adb;
      const getpropText = await adbShellText(adb, 'getprop');
      const suText = (await adbShellText(adb, 'command -v su')).trim();
      const pkgText = await adbShellText(adb, 'pm list packages com.topjohnwu.magisk');
      const rootPackages = pkgText.includes('com.topjohnwu.magisk') ? ['com.topjohnwu.magisk'] : [];
      const scan = analyzeScan({
        getprop: parseGetprop(getpropText),
        suPath: suText || null,
        rootPackages,
      });
      setResult(scan);
      setStage('result');
    } catch (e) {
      setStage('idle');
      setError(
        t('rootdevice_error_auth', {
          detail: String((e as { message?: string })?.message ?? e ?? t('rootdevice_error_unknown')),
        }),
      );
    } finally {
      setBusy(false);
    }
  }, []);

  const startOver = useCallback(() => {
    disposeAdb();
    setStage('idle');
    setResult(null);
    setError(null);
  }, [disposeAdb]);

  const readiness = result ? rootReadiness(result) : null;
  const certStrong = readiness === 'ready' || readiness === 'rooted';
  const certTitleKey =
    readiness === 'rooted'
      ? 'scan_cert_rooted_title'
      : readiness === 'ready'
        ? 'scan_cert_ready_title'
        : readiness === 'toggle_off'
          ? 'scan_cert_switch_title'
          : readiness === 'unverified'
            ? 'scan_cert_unverified_title'
            : 'scan_cert_step_title';
  const certBodyKey =
    readiness === 'rooted'
      ? 'scan_cert_rooted_body'
      : readiness === 'ready'
        ? 'scan_cert_ready_body'
        : readiness === 'toggle_off'
          ? 'scan_cert_switch_body'
          : readiness === 'unverified'
            ? 'scan_cert_unverified_body'
            : 'scan_cert_step_body';

  return (
    <View>
      <ScreenTitle title={t('scandevice_title')} animation={toolsTitle} />
      <BackRow label={t('scan_title')} onBack={onBack} />
      <InfoRow title={t('scandevice_title')} body={t('scandevice_intro')} />

      {!available ? (
        <Panel title={t('rootdevice_unavailable_title')}>
          <Text className="text-bodySmall text-consoleDim">{t('rootdevice_unavailable_body')}</Text>
        </Panel>
      ) : null}

      {error ? (
        <Text className="mb-2 text-bodySmall text-pDanger">
          ✗ {error}
        </Text>
      ) : null}

      {available && stage === 'idle' ? (
        <Panel title={t('rootdevice_connect_title')}>
          {roleVerdict !== 'unknown' ? (
            <Text
              className={
                'mb-2 text-bodySmall ' +
                (roleVerdict === 'host' ? 'text-primary ' : roleVerdict === 'device' ? 'text-error ' : 'text-consoleDim ')
              }
            >
              {t(
                roleVerdict === 'host'
                  ? 'rootdevice_role_host'
                  : roleVerdict === 'device'
                    ? 'rootdevice_role_device'
                    : 'rootdevice_role_nolink',
              )}
            </Text>
          ) : null}
          <Text className="text-bodySmall text-consoleDim">{t('rootdevice_connect_body')}</Text>
          <View className="mt-3">
            <GhostButton label={busy ? t('rootdevice_working') : t('rootdevice_connect_button')} onPress={connectAndScan} />
          </View>
        </Panel>
      ) : null}

      {stage === 'connecting' ? (
        <Panel title={t('rootdevice_connecting_title')}>
          <Text className="text-bodySmall text-consoleDim">{t('rootdevice_connecting_body')}</Text>
        </Panel>
      ) : null}

      {stage === 'result' && result ? (
        <View>
          <Panel title={t('scan_device_panel')}>
            <Row label={t('scan_model')} value={result.model} />
            <Row label={t('scan_android')} value={result.android} />
            <Row label={t('scan_build')} value={result.build} />
            <Row
              label={t('scan_bootloader')}
              value={bootloaderLabel(result.bootloader)}
              tone={bootloaderTone(result.bootloader)}
            />
            <Text className="mt-1.5 text-bodySmall text-consoleFaint">
              verifiedbootstate={result.verifiedBootState}
              {result.oemUnlockAllowed === null
                ? ''
                : ` · oem_unlock_allowed=${result.oemUnlockAllowed ? 1 : 0}`}
              {'\n'}
              {result.bootloaderEvidence.join(' · ') || t('scan_no_bootloader_props')}
            </Text>
          </Panel>
          <Panel title={t('scan_root_panel')}>
            <Row
              label={t('scan_rooted')}
              value={result.rooted ? t('scan_yes') : t('scan_no')}
              tone={result.rooted ? 'good' : 'warn'}
            />
            <Row
              label={t('scan_integrity')}
              value={result.integrity}
              tone={integrityTone(result.integrity)}
            />
            {result.rootedEvidence.length > 0 ? (
              <Text className="mt-1.5 text-bodySmall text-consoleFaint">{result.rootedEvidence.join('\n')}</Text>
            ) : null}
            <Text className="mt-1.5 text-bodySmall text-consoleFaint">{t('scan_integrity_note')}</Text>
          </Panel>
          {readiness ? (
            <View
              className={`relative mb-4 border-2 bg-surfaceContainerLow p-4 ${certStrong ? 'border-cyberYellow' : 'border-consoleLine'}`}
            >
              <View className="absolute bottom-1 left-1 right-1 top-1 border border-consoleLine" pointerEvents="none" />
              <View className="absolute left-0 top-0 h-4 w-4 border-l-2 border-t-2 border-cyberYellow" pointerEvents="none" />
              <View className="absolute right-0 top-0 h-4 w-4 border-r-2 border-t-2 border-cyberCyan" pointerEvents="none" />
              <View className="absolute bottom-0 left-0 h-4 w-4 border-b-2 border-l-2 border-cyberCyan" pointerEvents="none" />
              <View className="absolute bottom-0 right-0 h-4 w-4 border-b-2 border-r-2 border-cyberYellow" pointerEvents="none" />
              <Text className="font-mono text-labelSmall font-bold uppercase tracking-[1px] text-cyberCyan">{t('scan_cert_kicker')}</Text>
              <Text
                className={`mt-2 font-display text-headlineSmall uppercase ${certStrong ? 'text-cyberYellow' : 'text-consoleInk'}`}
                style={{ textShadowColor: 'rgba(0, 240, 255, 0.45)', textShadowOffset: { width: 1.5, height: 0 }, textShadowRadius: 0 }}
              >
                {t(certTitleKey)}
              </Text>
              <Text className="mt-1 text-bodyMedium text-consoleBody">{t(certBodyKey)}</Text>
              <View className="mt-3 flex-row items-center justify-between border-t border-consoleLine pt-2">
                <Text className="font-mono text-labelSmall uppercase text-consoleDim">{result.model}</Text>
                <Text className="font-mono text-labelSmall font-bold uppercase text-cyberCyan">{t('scan_cert_stamp')}</Text>
              </View>
            </View>
          ) : null}
          <Panel title={t('scan_details_panel')}>
            <Row label={t('scan_manufacturer')} value={result.manufacturer} />
            <Row label={t('scan_codename')} value={result.codename} />
            <Row label={t('scan_brand')} value={result.brand} />
            <Row label={t('scan_hardware')} value={result.hardware} />
            <Row label={t('scan_abi')} value={result.abi} />
            <Row label={t('scan_build_tags')} value={result.buildTags} />
            <Row
              label={t('scan_security_patch')}
              value={
                result.securityPatch
                  ? `${result.securityPatch} (${result.patchAgeDays === null ? t('scan_age_unknown') : t('scan_age_days', { days: result.patchAgeDays })})`
                  : t('scan_unknown')
              }
            />
            <Row label={t('scan_fingerprint')} value={result.fingerprint} wide />
          </Panel>
          <GhostButton label={t('rootdevice_start_over')} onPress={startOver} />
        </View>
      ) : null}
    </View>
  );
}
