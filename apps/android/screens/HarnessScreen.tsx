/**
 * apps/android/screens/HarnessScreen.tsx — the on-device AI harness (the
 * mobile /harness twin): the llama-server status panel (health + props +
 * the device snapshot) and the rooted start button (rootzd parity: the
 * same on-demand command; non-rooted falls through to the Rootz app's
 * wireless-ADB start). The CHAT lives in Concierge (the Local AI Harness
 * lane, default model Qwen) — owner order 2026-12-31: this screen keeps
 * the model status + start only.
 *
 * @format
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import {
  AuditModule,
  BackRow,
  GhostButton,
  InfoRow,
  Panel,
  Row,
  ScreenTitle,
} from '../shared';
import {
  canonicalModel,
  elapsedSeconds,
  formatGiB,
  type HarnessDeviceInfo,
  type HarnessProps,
} from '../harness';
import {
  probeLlama,
  requestStartLlama,
  waitForLlamaHealthy,
} from '../harness-client';
import toolsTitle from '../assets/tools-title.json';
import { t } from '../i18n';

export default function HarnessScreen({ onBack }: { onBack: () => void }) {
  const alive = useRef(true);
  const [device, setDevice] = useState<HarnessDeviceInfo | null>(null);
  const [status, setStatus] = useState<'checking' | 'running' | 'stopped'>('checking');
  const [props, setProps] = useState<HarnessProps | null>(null);
  const [startBusy, setStartBusy] = useState(false);
  const [startStartedAt, setStartStartedAt] = useState<number | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    return () => {
      alive.current = false;
    };
  }, []);

  // One-second ticker while a wait is visible (the NEVER-FAIL timer
  // pattern): the start progress counts up.
  useEffect(() => {
    if (!startBusy) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [startBusy]);

  useEffect(() => {
    Promise.resolve(AuditModule?.getHarnessDevice?.())
      .then((info) => {
        if (info) setDevice(info);
      })
      .catch(() => {});
  }, []);

  const probe = useCallback(async () => {
    setStatus('checking');
    const result = await probeLlama();
    if (!alive.current) return;
    if (result.running) {
      setStatus('running');
      setProps(result.props);
      return;
    }
    setStatus('stopped');
    setProps(null);
  }, []);

  useEffect(() => {
    void probe();
  }, [probe]);

  const startServer = () => {
    if (startBusy) return;
    setStartError(null);
    setStartBusy(true);
    setStartStartedAt(Date.now());
    const fail = () => {
      if (!alive.current) return;
      setStartBusy(false);
      setStartStartedAt(null);
      setStartError(t('harness_start_no_root'));
    };
    requestStartLlama()
      .then(async () => {
        const healthy = await waitForLlamaHealthy(undefined, () => alive.current);
        if (!alive.current) return;
        setStartBusy(false);
        setStartStartedAt(null);
        if (healthy) {
          await probe();
        } else {
          setStartError(t('harness_start_timeout'));
        }
      })
      .catch(fail);
  };

  const model = canonicalModel(props?.alias, props?.ftype);
  const statusLabel =
    status === 'checking'
      ? t('harness_status_checking')
      : status === 'running'
        ? t('harness_status_running')
        : t('harness_status_stopped');
  const startSeconds = elapsedSeconds(startStartedAt, now);

  return (
    <View>
      <ScreenTitle title={t('harness_title')} animation={toolsTitle} />
      <BackRow label={t('tab_apps')} onBack={onBack} />
      <InfoRow title={t('harness_title')} body={t('harness_intro')} />

      <Panel title={t('harness_panel_status')}>
        <Row
          label={t('harness_status_label')}
          value={statusLabel}
          tone={status === 'running' ? 'good' : status === 'stopped' ? 'warn' : undefined}
        />
        <Row label={t('harness_row_model')} value={`${model.name} (${model.quantization})`} />
        <Row
          label={t('harness_row_runtime')}
          value={`llama.cpp ${props?.buildInfo || 'unknown'}`}
        />
        <Row
          label={t('harness_row_context')}
          value={props?.context ? String(props.context) : '—'}
        />
        <Row label={t('harness_row_threads')} value={device ? String(device.threads) : '—'} />
        <Row
          label={t('harness_row_device')}
          value={device ? `${device.model} · ${device.android}` : '—'}
        />
        <Row
          label={t('harness_row_ram')}
          value={
            device
              ? `${formatGiB(device.free_ram_gib)} / ${formatGiB(device.total_ram_gib)}`
              : '—'
          }
        />
        <Row
          label={t('harness_row_battery')}
          value={device ? `${device.battery_pct}% · ${device.thermal}` : '—'}
        />
        <View className="mt-2 flex-row flex-wrap gap-2">
          <GhostButton label={t('harness_refresh')} onPress={() => void probe()} />
          {status !== 'running' ? (
            <TouchableOpacity
              className={`items-center rounded-m3xs border border-cyberYellow bg-cyberYellow px-4 py-2 ${startBusy ? 'opacity-40' : ''}`}
              style={startBusy ? { opacity: 0.5 } : null}
              disabled={startBusy}
              onPress={startServer}
              accessibilityLabel={t('harness_start')}
            >
              <Text className="font-displayBold text-labelLarge uppercase text-consolePage">
                {startBusy
                  ? t('harness_starting', { s: startSeconds })
                  : t('harness_start')}
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
        {startError ? (
          <Text className="mt-2 text-bodySmall text-pDanger">{startError}</Text>
        ) : null}
        <Text className="mt-2 text-bodySmall text-pDim">{t('harness_unrooted_note')}</Text>
      </Panel>
      {/* The floating dock overlays the ScrollView's bottom edge (~170 px);
          the spacer lets the content scroll clear of it. */}
      <View className="h-40" />
    </View>
  );
}
