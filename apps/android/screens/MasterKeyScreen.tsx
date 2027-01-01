/**
 * apps/android/screens/MasterKeyScreen.tsx — Master Key, the Universal
 * Device Unlocker: the native mobile twin of the web /master-key page
 * (owner order 2027-01-01: "I DO NOT WANT A LINK TO MASTER KEY / I WANT
 * YOU TO BUILD THE NATIVE MOBILE VERSION OF WHAT WE DEPLOYED ON THE
 * WEB"). The web tool flashes a Samsung download-mode phone's boot
 * partition over WebUSB; a phone cannot do WebUSB, so this screen drives
 * the same protocol over the USB host stack (UsbHostModule bulk
 * transfers) with the boot image picked through the system document
 * picker (MasterKeyModule).
 *
 * @format
 */

import React, { useEffect, useRef, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import {
  BackRow,
  GhostButton,
  Panel,
  ScreenTitle,
} from '../shared';
import {
  MasterKeyModule,
  createUsbMasterKeyLink,
  endSession,
  findSamsungDownloadDevice,
  flashImage,
  listUsbBulkDevices,
  openSession,
  pitPartitionSize,
  readPit,
  type MasterKeyLink,
  type MasterKeySession,
  type PitEntry,
} from '../master-key';
import { base64Decode, UsbHostModule } from '../usb-host';
import toolsTitle from '../assets/tools-title.json';
import { t } from '../i18n';

type LogLine = { text: string; tone?: 'ok' | 'danger' };

export default function MasterKeyScreen({ onBack }: { onBack: () => void }) {
  const alive = useRef(true);
  const [step, setStep] = useState(1);
  const [log, setLog] = useState<LogLine[]>([]);
  const [status, setStatus] = useState<string>(() => t('mk_waiting'));
  const [progress, setProgress] = useState(0);
  const [busy, setBusy] = useState(false);
  const [connected, setConnected] = useState(false);
  const [image, setImage] = useState<{ name: string; size: number } | null>(null);
  const [flashed, setFlashed] = useState(false);
  // The boot partition's PIT entry (the commit needs its partition_id /
  // binary_type / device_type; the size check uses its block geometry).
  const [bootEntry, setBootEntry] = useState<PitEntry | null>(null);

  const linkRef = useRef<MasterKeyLink | null>(null);
  const sessionRef = useRef<MasterKeySession | null>(null);
  const deviceIdRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      alive.current = false;
      const id = deviceIdRef.current;
      if (id !== null) {
        UsbHostModule()?.release(id).catch(() => {});
        deviceIdRef.current = null;
      }
      MasterKeyModule()?.clearImage().catch(() => {});
    };
  }, []);

  const addLog = (text: string, tone?: 'ok' | 'danger') => {
    if (!alive.current) return;
    setLog((lines) => [...lines, { text, tone }]);
  };

  const connect = async () => {
    if (busy) return;
    setBusy(true);
    setStep(1);
    try {
      const devices = await listUsbBulkDevices();
      const target = findSamsungDownloadDevice(devices);
      if (!target) {
        setStatus(t('mk_no_device'));
        return;
      }
      const mod = UsbHostModule();
      if (!mod) {
        setStatus(t('mk_no_usb'));
        return;
      }
      const permitted =
        (await mod.hasPermission(target.device.id)) ||
        (await mod.requestPermission(target.device.id));
      if (!permitted) {
        setStatus(t('mk_no_permission'));
        return;
      }
      try {
        await mod.claimInterface(target.device.id, target.ifaceId);
      } catch {
        setStatus(t('mk_claim_failed'));
        return;
      }
      deviceIdRef.current = target.device.id;
      const link = createUsbMasterKeyLink(target.device.id, target.inEp, target.outEp);
      linkRef.current = link;
      addLog(t('mk_connected', { name: target.device.name || 'Samsung' }), 'ok');
      setStep(2);
      try {
        await link.drain();
        const session = await openSession(link);
        sessionRef.current = session;
        addLog(
          `session up: protocol v${session.protoVer}${session.lz4 ? ' (lz4 capable)' : ''}, chunks ${session.chunk >> 10} KiB`,
          'ok',
        );
      } catch (e) {
        addLog(
          t('mk_handshake_failed', { err: e instanceof Error ? e.message : String(e) }),
          'danger',
        );
        return;
      }
      try {
        const parts = await readPit(link, sessionRef.current!);
        const boot = parts.find((p) => /boot/i.test(p.name) && !/recovery|init/i.test(p.name)) ?? null;
        setBootEntry(boot);
        if (boot) addLog(t('mk_pit_ok', { n: parts.length, name: boot.name }), 'ok');
        else addLog(t('mk_pit_no_boot', { n: parts.length }), 'ok');
      } catch (e) {
        addLog(t('mk_pit_failed', { err: e instanceof Error ? e.message : String(e) }), 'danger');
      }
      if (!alive.current) return;
      setConnected(true);
      setStatus(image ? t('mk_ready_flash', { name: image.name }) : t('mk_ready_image'));
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  const pickImage = async () => {
    if (busy) return;
    const mod = MasterKeyModule();
    if (!mod) {
      setStatus(t('mk_no_usb'));
      return;
    }
    setBusy(true);
    try {
      const picked = await mod.pickImage();
      if (!picked) {
        setStatus(t('mk_image_cancelled'));
        return;
      }
      if (picked.size > 128 * 1024 * 1024) {
        setStatus(t('mk_image_too_big'));
        return;
      }
      // The size-vs-PIT-partition check (reference PartitionTooSmall): a
      // boot image larger than the partition's own byte size can never fit.
      if (bootEntry) {
        const partSize = pitPartitionSize(bootEntry);
        if (partSize !== null && partSize > 0 && picked.size > partSize) {
          addLog(t('mk_image_too_big_part', { size: partSize }), 'danger');
          setStatus(t('mk_image_too_big_part', { size: partSize }));
          return;
        }
      }
      try {
        const head = base64Decode(await mod.readImageChunk(0, 8));
        let magic = '';
        for (let i = 0; i < head.length; i++) magic += String.fromCharCode(head[i]);
        if (!magic.startsWith('ANDROID!')) addLog(t('mk_image_no_magic'), 'danger');
      } catch {
        // a read failure here is not fatal — the flash reports it
      }
      if (!alive.current) return;
      setImage(picked);
      setFlashed(false);
      addLog(t('mk_image_picked', { name: picked.name, size: picked.size }), 'ok');
      setStep(3);
      if (sessionRef.current) {
        setStatus(t('mk_ready_flash', { name: picked.name }));
      }
    } catch {
      setStatus(t('mk_image_cancelled'));
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  const flash = async () => {
    if (busy) return;
    const link = linkRef.current;
    const session = sessionRef.current;
    const mod = MasterKeyModule();
    if (!link || !session || !image || !mod) return;
    if (!bootEntry) {
      addLog(t('mk_flash_no_pit'), 'danger');
      setStatus(t('mk_flash_no_pit'));
      return;
    }
    setBusy(true);
    setStep(4);
    setProgress(0.05);
    setStatus(t('mk_flashing'));
    try {
      await flashImage(link, session, image.size, bootEntry, async (offset, length) => {
        const b64 = await mod.readImageChunk(offset, length);
        return base64Decode(b64);
      }, (p) => {
        if (alive.current) setProgress(0.2 + 0.7 * p);
      });
      if (!alive.current) return;
      setProgress(1);
      addLog(t('mk_flash_done'), 'ok');
      setStatus(t('mk_flash_done'));
      setFlashed(true);
    } catch (e) {
      addLog(t('mk_flash_failed', { err: e instanceof Error ? e.message : String(e) }), 'danger');
      addLog(t('mk_flash_safe'), 'danger');
      setStatus(t('mk_flash_safe'));
    } finally {
      if (alive.current) setBusy(false);
    }
  };

  const reboot = async () => {
    if (busy) return;
    setBusy(true);
    const link = linkRef.current;
    try {
      if (link) await endSession(link, 'normal');
      addLog(t('mk_rebooting'), 'ok');
      setStatus(t('mk_reboot_done'));
    } catch {
      addLog(t('mk_reboot_failed'), 'danger');
    } finally {
      const id = deviceIdRef.current;
      if (id !== null) {
        UsbHostModule()?.release(id).catch(() => {});
        deviceIdRef.current = null;
      }
      linkRef.current = null;
      sessionRef.current = null;
      MasterKeyModule()?.clearImage().catch(() => {});
      if (alive.current) {
        setConnected(false);
        setBootEntry(null);
        setFlashed(false);
        setProgress(0);
        setStep(1);
        setBusy(false);
      }
    }
  };

  const stepStyle = (n: number) =>
    step === n
      ? 'border-cyberYellow bg-surfaceContainerHigh'
      : 'border-consoleLine bg-consoleInset';

  return (
    <View>
      <ScreenTitle title={t('mk_title')} animation={toolsTitle} />
      <BackRow label={t('tab_device')} onBack={onBack} />
      <Text className="mb-2 text-bodyMedium text-pBody">{t('mk_intro')}</Text>
      <Text className="mb-3 text-bodySmall text-pDim">{t('mk_beta')}</Text>

      <View className="mb-3 flex-row flex-wrap gap-2">
        {[1, 2, 3, 4].map((n) => (
          <View
            key={n}
            className={`min-h-[64px] w-[48%] rounded-m3xs border px-3 py-2 ${stepStyle(n)}`}
          >
            <Text className="font-mono text-labelSmall font-bold uppercase text-cyberYellow">
              {`STEP ${n}`}
            </Text>
            <Text className="mt-1 text-bodySmall text-consoleBody">
              {t(n === 1 ? 'mk_step1' : n === 2 ? 'mk_step2' : n === 3 ? 'mk_step3' : 'mk_step4')}
            </Text>
          </View>
        ))}
      </View>

      <Panel title={t('mk_connect_title')}>
        <Text className="mb-2 text-bodySmall text-consoleDim">{t('mk_connect_hint')}</Text>
        <TouchableOpacity
          className={`min-h-[44px] items-center justify-center rounded-m3xs border border-cyberYellow bg-cyberYellow px-4 py-2.5 ${busy || connected ? 'opacity-50' : ''}`}
          disabled={busy || connected}
          onPress={() => void connect()}
          accessibilityLabel={t('mk_connect_btn')}
        >
          <Text className="font-displayBold text-labelLarge uppercase text-consolePage">
            {t('mk_connect_btn')}
          </Text>
        </TouchableOpacity>
      </Panel>

      <Panel title={t('mk_choose_title')}>
        <TouchableOpacity
          className="mb-2 items-center justify-center rounded-m3xs border border-cyberCyan bg-consoleInset px-4 py-3"
          disabled={busy}
          onPress={() => void pickImage()}
          accessibilityLabel={t('mk_choose_btn')}
        >
          <Text className="text-center font-mono text-labelLarge font-bold uppercase text-cyberCyan">
            {image ? t('mk_image_picked', { name: image.name, size: image.size }) : t('mk_choose_btn')}
          </Text>
        </TouchableOpacity>
        <View className="flex-row flex-wrap items-stretch gap-2">
          <TouchableOpacity
            className={`min-h-[44px] items-center justify-center rounded-m3xs border border-cyberYellow bg-cyberYellow px-4 py-2.5 ${!connected || !image || busy || flashed ? 'opacity-50' : ''}`}
            disabled={!connected || !image || busy || flashed}
            onPress={() => void flash()}
            accessibilityLabel={t('mk_flash_btn')}
          >
            <Text className="font-displayBold text-labelLarge uppercase text-consolePage">
              {t('mk_flash_btn')}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            className={`min-h-[44px] items-center justify-center rounded-m3xs border border-cyberCyan bg-consoleInset px-4 py-2.5 ${!flashed || busy ? 'opacity-50' : ''}`}
            disabled={!flashed || busy}
            onPress={() => void reboot()}
            accessibilityLabel={t('mk_reboot_btn')}
          >
            <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">
              {t('mk_reboot_btn')}
            </Text>
          </TouchableOpacity>
        </View>
        <View className="mt-3 h-2 w-full overflow-hidden rounded-full border border-consoleLine bg-consoleInset">
          <View
            className="h-full bg-cyberYellow"
            style={{ width: `${Math.round(progress * 100)}%` }}
          />
        </View>
        <Text className="mt-3 text-bodySmall text-consoleBody">{status}</Text>
        {log.length > 0 ? (
          <View className="mt-2 rounded-m3xs border border-consoleLine bg-consoleInset px-3 py-2">
            {log.map((line, i) => (
              <Text
                key={i}
                className={`font-mono text-bodySmall ${line.tone === 'ok' ? 'text-cyberCyan' : line.tone === 'danger' ? 'text-pDanger' : 'text-consoleDim'}`}
              >
                {line.text}
              </Text>
            ))}
          </View>
        ) : null}
      </Panel>

      <Text className="mb-2 text-bodySmall text-pDim">{t('mk_knox')}</Text>
      <Text className="mb-2 text-bodySmall text-pDim">{t('mk_rescue')}</Text>
      <GhostButton label={t('mk_back_btn')} onPress={onBack} />
      <View className="h-40" />
    </View>
  );
}
