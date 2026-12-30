/**
 * apps/android/screens/RootDeviceScreen.tsx — "Root another device",
 * the two-device flow's Phase A surface (the read-only journey: connect,
 * identity, bootloader state). This phone becomes the USB HOST driving a
 * second phone over a data cable: the ADB transport while the target
 * runs its OS (the same yume-chan stack as the web scanner), then — after
 * the user reboots the target to its bootloader — the fastboot transport
 * for the getvar pre-flight (what am I talking to: product, unlocked
 * state, bootloader version, serial).
 *
 * READ-ONLY BY CONSTRUCTION in this phase: usb-host.ts physically ships
 * no write command (no unlock, no download, no flash) — this screen can
 * only read facts. The single device action is the bootloader reboot,
 * which is reversible (the power button exits the bootloader) and rides
 * its own ConfirmSheet. The write surface ships as its own gated phase
 * later; this screen never claims it can flash.
 *
 * The flow (every step copy lives in i18n):
 *   1. Cable connect + the system USB permission dialog (this phone = host).
 *   2. ADB auth — the TARGET shows its own "Allow USB debugging" RSA
 *      prompt; the identity is our stored key (stable across sessions).
 *   3. The identity read: getprop over the wire (read-only).
 *   4. The bootloader reboot (confirm) → the target re-enumerates with a
 *      new USB id → one more permission grant → the getvar panel.
 *
 * @format
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Text, View } from 'react-native';
import {
  BackRow,
  ConfirmSheet,
  GhostButton,
  InfoRow,
  Panel,
  Row,
  ScreenTitle,
  useM3,
} from '../shared';
import toolsTitle from '../assets/tools-title.json';
import { t } from '../i18n';
import type { Adb } from '@yume-chan/adb';
import {
  adbShellText,
  connectAdb,
  connectFastboot,
  describePortRole,
  ensurePermission,
  findUsbTarget,
  forceHostRole,
  probeRoot,
  readPortStatus,
  readTargetIdentity,
  revertPortRole,
  usbHostAvailable,
  waitForHostRole,
  watchUsbEvents,
  type FastbootVars,
  type TargetIdentity,
  type UsbTarget,
} from '../usb-host';

type Stage = 'idle' | 'connecting' | 'adb' | 'boot-wait' | 'fastboot';

export function RootDeviceScreen({ onBack }: { onBack: () => void }) {
  const m3 = useM3();
  const [available] = useState(usbHostAvailable());
  const [stage, setStage] = useState<Stage>('idle');
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [adbTarget, setAdbTarget] = useState<UsbTarget | null>(null);
  /** The LIVE Adb session from the identity read — the reboot shell rides
   *  IT (never a second connection: two read loops on one claimed USB
   *  interface = the old loop swallows the new one's packets and the
   *  new handshake hangs forever — the live 2026-12-29 'Working...' hang,
   *  the reboot button's re-connect raced the identity session's still-
   *  alive loop). Disposed on detach / start-over. */
  const adbRef = useRef<Adb | null>(null);
  const disposeAdb = useCallback(() => {
    const adb = adbRef.current;
    adbRef.current = null;
    adb?.close().catch(() => {});
  }, []);
  const [identity, setIdentity] = useState<TargetIdentity | null>(null);
  const [rebootAsk, setRebootAsk] = useState(false);
  const [fbVars, setFbVars] = useState<FastbootVars | null>(null);
  const [roleVerdict, setRoleVerdict] = useState<'host' | 'device' | 'nolink' | 'unknown'>('unknown');
  /** Root capability (2026-12-29 force-host handoff §3.1): probed once on
   *  screen open via `su -c true` (the first su exec fires the KernelSU
   *  prompt). Granted = the one-tap "Switch to host role" is offered when
   *  the plug lands CLIENT; not granted = the requires-root explainer + the
   *  Android charging-notification tell (KB #49). */
  const [rootGranted, setRootGranted] = useState(false);
  const rootGrantedRef = useRef(false);
  const [forcing, setForcing] = useState(false);
  const stageRef = useRef(stage);
  stageRef.current = stage;

  // Hot-plug: a fresh attach re-arms the connect button from any stage;
  // a detach during a live session returns to idle with an honest note
  // (the target's mode flip re-enumerates it — the detach/attach pair is
  // part of the bootloader transition, not an error).
  useEffect(() => {
    const stop = watchUsbEvents((kind) => {
      if (kind === 'detached') {
        if (stageRef.current === 'adb' || stageRef.current === 'connecting') {
          disposeAdb();
          setStage('idle');
          setError(t('rootdevice_error_detached'));
        }
      }
    });
    return stop;
  }, []);

  // The live USB-C role line (2026-12-29): the phone-to-phone host role
  // is negotiated PER PLUG and lands host only on some plugs (measured:
  // one plug = full auth, others = zero link events). Rather than failing
  // with a generic "no device" error, the idle panel TELLS the user which
  // state the plug landed in and what to do about it. Polled once a second
  // while idle; stops the moment a session starts.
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

  // Root capability probe (2026-12-29): one su -c true on screen open. The
  // first exec fires the KernelSU manager prompt once; the grant persists.
  // Never a state-changing probe.
  useEffect(() => {
    if (!available) return undefined;
    let alive = true;
    void probeRoot().then((ok) => {
      if (!alive) return;
      rootGrantedRef.current = ok;
      setRootGranted(ok);
    });
    return () => {
      alive = false;
    };
  }, [available]);

  // The screen-scoped revert (owner ruling, handoff §3.3): the host-role
  // force lives ONLY while this screen is open. On unmount and on app
  // background, best-effort restore the factory DRP default (`dual`) —
  // never a retry loop, never a failure path (a reboot resets to DRP too).
  useEffect(() => {
    const sub = AppState.addEventListener('change', (s) => {
      if (s === 'background' && rootGrantedRef.current) void revertPortRole();
    });
    return () => {
      sub.remove();
      if (rootGrantedRef.current) void revertPortRole();
    };
  }, []);

  // The one-tap force (handoff §3.2): only offered when the plug landed
  // CLIENT (a partner is attached — roleVerdict 'device'). Rooted: write
  // `echo source > port_type`, wait for the USB_STATE flip to HOST, then
  // the normal Connect flow. Not granted: the tap re-probes (fires the
  // KernelSU prompt once) — it explains the grant, not the coin toss.
  const forceHost = useCallback(async () => {
    if (forcing) return;
    if (!rootGranted) {
      const ok = await probeRoot();
      rootGrantedRef.current = ok;
      setRootGranted(ok);
      return;
    }
    setForcing(true);
    setError(null);
    try {
      const wrote = await forceHostRole();
      if (!wrote) {
        setError(t('rootdevice_force_failed'));
        return;
      }
      const flipped = await waitForHostRole();
      if (flipped) {
        setRoleVerdict('host');
      } else {
        setError(t('rootdevice_force_failed'));
      }
    } finally {
      setForcing(false);
    }
  }, [forcing, rootGranted]);

  const connectAndIdentify = useCallback(async () => {
    setBusy(true);
    setError(null);
    setStage('connecting');
    try {
      const target = await findUsbTarget({ class: 0xff, subclass: 0x42, protocol: 0x01 });
      if (!target) {
        setStage('idle');
        // The per-plug role negotiation failing to land host is the
        // DOMINANT no-device cause between two phones (measured
        // 2026-12-29) — name it when the port API shows it.
        const verdict = describePortRole(await readPortStatus());
        setError(verdict === 'device' ? t('rootdevice_error_role') : t('rootdevice_error_notarget'));
        return;
      }
      if (!(await ensurePermission(target))) {
        setStage('idle');
        setError(t('rootdevice_error_permission'));
        return;
      }
      // The RSA prompt fires on the TARGET while authenticate() runs —
      // the copy above already told the user to watch for it.
      const adb = await connectAdb(target);
      adbRef.current = adb;
      setAdbTarget(target);
      const id = await readTargetIdentity(adb);
      setIdentity(id);
      setStage('adb');
    } catch (e) {
      setStage('idle');
      setError(
        t('rootdevice_error_auth', {
          detail: String((e as { message?: string })?.message ?? e ?? t('rootdevice_error_unknown')),
        })
      );
    } finally {
      setBusy(false);
    }
  }, []);

  const rebootToBootloader = useCallback(() => {
    if (!adbTarget) return;
    const adb = adbRef.current;
    if (!adb) return;
    setRebootAsk(false);
    // THE STAGE FLIPS BEFORE THE SHELL: the target's reboot detaches the
    // USB device mid-command, and the hot-plug detach handler must read
    // stage='boot-wait' (which it ignores) — not the stale 'adb' (which
    // resets to idle + the disconnect error, the live 2026-12-29 race:
    // the P3 landed in fastboot while the P5 showed 'disconnected').
    setStage('boot-wait');
    setBusy(true);
    setError(null);
    Promise.resolve()
      .then(async () => {
        console.log('[usb] reboot: sending the reboot shell over the LIVE identity session');
        // THE LIVE SESSION — never a re-connect: two read loops on one
        // claimed interface hang the second handshake (the 2026-12-29
        // 'Working...' hang). The reboot kills this transport mid-shell;
        // the catch below expects exactly that.
        await adbShellText(adb, 'reboot bootloader');
        console.log('[usb] reboot: shell returned (unexpected — the reboot usually kills the transport first)');
      })
      .catch(() => {
        // The target rebooting kills the adb transport mid-command —
        // an expected shape, not a failure. The wait stage below owns
        // the outcome.
      })
      .finally(() => {
        // The transport is dead or dying by design — release the ref so
        // nothing re-uses the corpse; the epoch guard already keeps a
        // stale release from touching a FUTURE claim.
        adbRef.current = null;
        setBusy(false);
        setIdentity(null);
      });
  }, [adbTarget]);

  const connectBootloader = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const client = await connectFastboot();
      if (!client) {
        setError(t('rootdevice_error_fastboot_notfound'));
        return;
      }
      const vars = await client.preflight();
      setFbVars(vars);
      setStage('fastboot');
    } catch (e) {
      setError(
        t('rootdevice_error_fastboot', {
          detail: String((e as { message?: string })?.message ?? e ?? t('rootdevice_error_unknown')),
        })
      );
    } finally {
      setBusy(false);
    }
  }, []);

  const startOver = useCallback(() => {
    disposeAdb();
    setStage('idle');
    setIdentity(null);
    setFbVars(null);
    setAdbTarget(null);
    setError(null);
  }, [disposeAdb]);

  return (
    <View>
      <ScreenTitle title={t('rootdevice_title')} animation={toolsTitle} />
      <BackRow label={t('hub_title')} onBack={onBack} />
      <InfoRow title={t('rootdevice_title')} body={t('rootdevice_intro')} />

      {!available ? (
        <Panel title={t('rootdevice_unavailable_title')}>
          <Text className="text-bodySmall text-onSurfaceVariant">{t('rootdevice_unavailable_body')}</Text>
        </Panel>
      ) : null}

      {error ? (
        <Text className="mb-2 text-bodySmall" style={{ color: m3.error }}>
          ✗ {error}
        </Text>
      ) : null}

      {available && stage === 'idle' ? (
        <Panel title={t('rootdevice_connect_title')}>
          {roleVerdict !== 'unknown' ? (
            <Text
              className={
                'mb-2 text-bodySmall ' +
                (roleVerdict === 'host' ? 'text-primary ' : roleVerdict === 'device' ? 'text-error ' : 'text-onSurfaceVariant ')
              }
              testID="rootdevice-role-line"
            >
              {t(
                roleVerdict === 'host'
                  ? 'rootdevice_role_host'
                  : roleVerdict === 'device'
                    ? 'rootdevice_role_device'
                    : 'rootdevice_role_nolink'
              )}
            </Text>
          ) : null}
          {roleVerdict === 'device' ? (
            <View className="mb-2" testID="rootdevice-force">
              <GhostButton
                label={forcing ? t('rootdevice_force_working') : t('rootdevice_force_host')}
                onPress={forceHost}
              />
              {!rootGranted ? (
                <Text className="mt-2 text-bodySmall text-onSurfaceVariant">{t('rootdevice_force_root_needed')}</Text>
              ) : null}
              {!rootGranted ? (
                <Text className="mt-1 text-bodySmall text-onSurfaceVariant">{t('rootdevice_nonroot_tell')}</Text>
              ) : null}
            </View>
          ) : null}
          <Text className="text-bodySmall text-onSurfaceVariant">{t('rootdevice_connect_body')}</Text>
          <View className="mt-3">
            <GhostButton label={busy ? t('rootdevice_working') : t('rootdevice_connect_button')} onPress={connectAndIdentify} />
          </View>
        </Panel>
      ) : null}

      {stage === 'connecting' ? (
        <Panel title={t('rootdevice_connecting_title')}>
          <Text className="text-bodySmall text-onSurfaceVariant">{t('rootdevice_connecting_body')}</Text>
        </Panel>
      ) : null}

      {stage === 'adb' && identity ? (
        <Panel title={t('rootdevice_identity_title')}>
          <Row label={t('rootdevice_id_model')} value={identity.model} />
          <Row label={t('rootdevice_id_codename')} value={identity.device} />
          <Row label={t('rootdevice_id_manufacturer')} value={identity.manufacturer} />
          <Row label={t('rootdevice_id_android')} value={identity.androidVersion} />
          <Row label={t('rootdevice_id_build')} value={identity.buildId} wide />
          <View className="mt-3">
            <GhostButton label={busy ? t('rootdevice_working') : t('rootdevice_bootloader_button')} onPress={() => setRebootAsk(true)} />
          </View>
        </Panel>
      ) : null}

      {stage === 'boot-wait' ? (
        <Panel title={t('rootdevice_bootwait_title')}>
          <Text className="text-bodySmall text-onSurfaceVariant">{t('rootdevice_bootwait_body')}</Text>
          <View className="mt-3">
            <GhostButton label={busy ? t('rootdevice_working') : t('rootdevice_bootwait_button')} onPress={connectBootloader} />
          </View>
          <View className="mt-2">
            <GhostButton label={t('rootdevice_start_over')} onPress={startOver} />
          </View>
        </Panel>
      ) : null}

      {stage === 'fastboot' && fbVars ? (
        <Panel title={t('rootdevice_preflight_title')}>
          <Row label={t('rootdevice_fb_product')} value={fbVars.product ?? 'unknown'} />
          <Row label={t('rootdevice_fb_unlocked')} value={fbVars.unlocked ?? 'unknown'} tone={fbVars.unlocked === 'yes' ? 'good' : 'warn'} />
          <Row label={t('rootdevice_fb_secure')} value={fbVars.secure ?? 'unknown'} />
          <Row label={t('rootdevice_fb_bootloader')} value={fbVars.bootloaderVersion ?? 'unknown'} wide />
          <Row label={t('rootdevice_fb_serial')} value={fbVars.serialno ?? 'unknown'} wide />
          <Text className="mt-2 text-bodySmall text-onSurfaceVariant">{t('rootdevice_preflight_note')}</Text>
          <View className="mt-3">
            <GhostButton label={t('rootdevice_start_over')} onPress={startOver} />
          </View>
        </Panel>
      ) : null}

      {rebootAsk ? (
        <ConfirmSheet
          title={t('rootdevice_reboot_sheet_title')}
          message={t('rootdevice_reboot_sheet_body')}
          confirmLabel={t('rootdevice_reboot_sheet_confirm')}
          busy={busy}
          onCancel={() => setRebootAsk(false)}
          onConfirm={rebootToBootloader}
        />
      ) : null}
    </View>
  );
}
