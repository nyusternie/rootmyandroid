/**
 * apps/android/screens/WirelessAdbSetup.tsx — the wireless-ADB setup
 * panel (owner order 2027-01-01: "this MUST BE PART OF THE CONCIERGE UI
 * ... IN THERE WILL BE AN OPTION TO SETUP WIRELES-ADB" + "WE HAVE AN
 * 'AGENT HARNESS' SCREEN UNDER APPS THAT CAN HAVE ALL THE CONTROL
 * NECESSARY TO MANAGE WIRELESS-ADB FOR ROOTZ AND/OR ROOTZD").
 *
 * Renders: the discovery state (pairing / connect endpoints), the
 * 6-digit pairing-code input + PAIR (SPAKE2 over TLS 1.3, no root), a
 * connection test, and the in-app llama-server download/install (the
 * llama.cpp release tarball + Qwen3-4B Q4_K_M GGUF, pushed to
 * /data/local/tmp/llama over the wireless-ADB sync connection).
 *
 * The same component renders inside the Concierge OPTIONS sheet and on
 * the Agent Harness screen.
 *
 * @format
 */

import React, { useCallback, useEffect, useState } from 'react';
import { DeviceEventEmitter, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { GhostButton, PrimaryButton, useM3 } from '../shared';
import { t } from '../i18n';
import {
  AdbWifiModule,
  LlamaSetupModule,
  isPairCode,
  setupPhaseLabel,
  type AdbWifiStatus,
} from '../adb-wifi';

type ProgressEvent = { phase: string; pct: number; detail: string };

export default function WirelessAdbSetup({ onDone }: { onDone?: () => void }) {
  const m3 = useM3();
  const [status, setStatus] = useState<AdbWifiStatus | null>(null);
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState<string | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const [progress, setProgress] = useState<ProgressEvent | null>(null);
  const [installed, setInstalled] = useState<boolean | null>(null);

  const refresh = useCallback(async () => {
    try {
      await AdbWifiModule?.startDiscovery?.();
      const s = await AdbWifiModule?.getStatus?.();
      if (s) setStatus(s);
    } catch {
      // discovery unavailable on this build
    }
    try {
      const st = await LlamaSetupModule?.getInstallStatus?.();
      if (st) setInstalled(st.installed);
    } catch {
      // install status needs a wireless-ADB connection
    }
  }, []);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  useEffect(() => {
    const sub = DeviceEventEmitter.addListener('llamaSetupProgress', (e: ProgressEvent) => {
      setProgress(e);
    });
    return () => sub.remove();
  }, []);

  const doPair = async () => {
    if (!isPairCode(code)) {
      setMessage(t('adb_setup_pair_failed'));
      return;
    }
    setBusy('pair');
    setMessage(t('adb_setup_pairing'));
    try {
      await AdbWifiModule?.pair?.(code.trim());
      setMessage(t('adb_setup_pair_ok'));
      await refresh();
    } catch {
      setMessage(t('adb_setup_pair_failed'));
    } finally {
      setBusy(null);
    }
  };

  const doNotify = async () => {
    try {
      await AdbWifiModule?.postPairingPrompt?.();
      setMessage(t('adb_setup_notify_hint'));
    } catch {
      setMessage(t('adb_setup_pair_failed'));
    }
  };

  const doTest = async () => {
    setBusy('test');
    setMessage(null);
    try {
      await AdbWifiModule?.connect?.();
      setMessage(t('adb_setup_test_ok'));
      await refresh();
    } catch {
      setMessage(t('adb_setup_pair_failed'));
    } finally {
      setBusy(null);
    }
  };

  const doInstall = async () => {
    setBusy('install');
    setMessage(null);
    try {
      await LlamaSetupModule?.install?.();
      setMessage(t('adb_setup_install_done'));
      setInstalled(true);
    } catch {
      setMessage(t('adb_setup_install_failed'));
    } finally {
      setBusy(null);
    }
  };

  return (
    <View>
      <Text className="mb-2 text-bodySmall text-consoleDim">{t('adb_setup_lede')}</Text>
      <Text className="mb-2 text-bodySmall text-consoleDim">{t('adb_setup_steps')}</Text>
      <TouchableOpacity
        className="mb-2 items-center rounded-m3xs border border-cyberCyan bg-cyberCyan py-2.5"
        onPress={() => void doNotify()}
        accessibilityLabel={t('adb_setup_notify')}
      >
        <Text className="font-displayBold text-labelLarge uppercase text-consolePage">{t('adb_setup_notify')}</Text>
      </TouchableOpacity>
      <Text className="mb-2 text-bodySmall text-consoleInk">
        {status?.paired ? t('adb_setup_paired') : t('adb_setup_not_paired')}
        {status?.connectEndpoint ? ` · ${status.connectEndpoint}` : ` · ${t('adb_setup_no_endpoint')}`}
      </Text>
      <View className="mb-2 flex-row gap-2">
        <TextInput
          className="flex-1 rounded-m3xs border border-consoleLine bg-consoleInset px-3 py-2 text-bodyMedium text-consoleInk"
          placeholder={t('adb_setup_code_ph')}
          placeholderTextColor={m3.onSurfaceVariant}
          keyboardType="number-pad"
          maxLength={6}
          value={code}
          onChangeText={setCode}
          accessibilityLabel={t('adb_setup_code_ph')}
        />
        <TouchableOpacity
          className="items-center justify-center rounded-m3xs border border-cyberCyan bg-cyberCyan px-3"
          disabled={busy !== null}
          style={busy !== null ? { opacity: 0.5 } : null}
          onPress={() => void doPair()}
          accessibilityLabel={t('adb_setup_pair')}
        >
          <Text className="font-displayBold text-labelLarge uppercase text-consolePage">{t('adb_setup_pair')}</Text>
        </TouchableOpacity>
      </View>
      <View className="mb-2 flex-row gap-2">
        <View className="flex-1">
          <GhostButton label={t('adb_setup_refresh')} onPress={() => void refresh()} />
        </View>
        <View className="flex-1">
          <GhostButton label={t('adb_setup_test')} onPress={() => void doTest()} />
        </View>
      </View>
      {message ? <Text className="mb-2 text-bodySmall text-consoleInk">{message}</Text> : null}
      <Text className="mb-1 text-bodySmall text-consoleInk">
        {installed === null
          ? t('adb_setup_not_installed')
          : installed
            ? t('adb_setup_installed')
            : t('adb_setup_not_installed')}
      </Text>
      {progress && busy === 'install' ? (
        <Text className="mb-2 text-bodySmall text-consoleDim">
          {t('adb_setup_install_running', { pct: String(progress.pct), phase: setupPhaseLabel(progress.phase) })}
        </Text>
      ) : null}
      <PrimaryButton
        label={busy === 'install' ? t('adb_setup_install_running', { pct: String(progress?.pct ?? 0), phase: '' }) : t('adb_setup_install')}
        onPress={() => void doInstall()}
      />
      {onDone ? (
        <View className="mt-2">
          <GhostButton label={t('concierge_web_close')} onPress={onDone} />
        </View>
      ) : null}
    </View>
  );
}
