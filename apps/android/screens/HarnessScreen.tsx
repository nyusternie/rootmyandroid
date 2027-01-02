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
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import {
  AuditModule,
  BackRow,
  GhostButton,
  InfoRow,
  Panel,
  Row,
  ScreenTitle,
  ToolRow,
  useM3,
  useRootzInstaller,
} from '../shared';
import {
  PROVIDER_PREF,
  normalizeProviderConfig,
  parseProviderConfig,
  providerConfigError,
  serializeProviderConfig,
  type ProviderConfig,
} from '../provider';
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

export default function HarnessScreen({
  onBack,
  rootzPro,
  onOpenPricing,
}: {
  onBack: () => void;
  /** Rootz PRO active on this account — gates the Bring Your Own AI
   *  Provider panel (owner order 2027-01-01: a Rootz PRO feature). */
  rootzPro: boolean;
  onOpenPricing: () => void;
}) {
  const m3 = useM3();
  const rootz = useRootzInstaller();
  const alive = useRef(true);
  const [device, setDevice] = useState<HarnessDeviceInfo | null>(null);
  const [status, setStatus] = useState<'checking' | 'running' | 'stopped'>('checking');
  const [props, setProps] = useState<HarnessProps | null>(null);
  const [startBusy, setStartBusy] = useState(false);
  const [startStartedAt, setStartStartedAt] = useState<number | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [now, setNow] = useState(() => Date.now());
  // Bring Your Own AI Provider (Rootz PRO, owner order 2027-01-01): the
  // saved OpenAI-compatible endpoint (null = none) + the edit fields.
  const [provider, setProvider] = useState<ProviderConfig | null>(null);
  const [provUrl, setProvUrl] = useState('');
  const [provKey, setProvKey] = useState('');
  const [provModel, setProvModel] = useState('');
  const [provError, setProvError] = useState<string | null>(null);
  const [provSaved, setProvSaved] = useState(false);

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
    Promise.resolve(AuditModule?.getPref?.(PROVIDER_PREF))
      .then((raw) => {
        if (!alive.current) return;
        const cfg = parseProviderConfig(String(raw ?? ''));
        setProvider(cfg);
        if (cfg) {
          setProvUrl(cfg.baseUrl);
          setProvKey(cfg.apiKey);
          setProvModel(cfg.model);
        }
      })
      .catch(() => {});
  }, []);

  const saveProvider = async () => {
    setProvSaved(false);
    const cfg = normalizeProviderConfig({ baseUrl: provUrl, apiKey: provKey, model: provModel });
    const err = providerConfigError(cfg);
    if (err) {
      setProvError(t(err === 'url' ? 'provider_err_url' : err === 'key' ? 'provider_err_key' : 'provider_err_model'));
      return;
    }
    setProvError(null);
    try {
      await AuditModule?.setPref?.(PROVIDER_PREF, serializeProviderConfig(cfg));
      setProvider(cfg);
      setProvSaved(true);
    } catch {
      setProvError(t('provider_err_save'));
    }
  };

  const removeProvider = async () => {
    try {
      await AuditModule?.setPref?.(PROVIDER_PREF, '');
    } catch {
      // storage unavailable — the in-memory state still clears
    }
    setProvider(null);
    setProvUrl('');
    setProvKey('');
    setProvModel('');
    setProvError(null);
    setProvSaved(false);
  };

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
      {/* A visible one-line purpose (owner order 2027-01-01: "i have no
          idea what the purpose of the 'AI & Automation' screen is for") —
          the long explainer stays behind LEARN MORE (the HelpSheet law). */}
      <Text className="mb-2 text-bodyMedium text-pBody">{t('harness_lede')}</Text>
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
        {/* Owner order 2027-01-01: "THE 'REFRESH' AND 'START LLAMA-SERVER'
            BUTTON ARE DIFFERENT HEIGHT ... PLEASE MAKE THEM UNIFORM HEIGHT
            AND FIX THE HORIZONTAL PADDING" — both are plain HUD chips now:
            same py-2.5, same px-4, same min height (the old GhostButton
            carried a top margin inside the row and py-2 on the start). */}
        <View className="mt-2 flex-row flex-wrap items-stretch gap-2">
          <TouchableOpacity
            className="min-h-[44px] items-center justify-center rounded-m3xs border border-cyberCyan bg-consoleInset px-4 py-2.5"
            onPress={() => void probe()}
            accessibilityLabel={t('harness_refresh')}
          >
            <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">
              {t('harness_refresh')}
            </Text>
          </TouchableOpacity>
          {status !== 'running' ? (
            <TouchableOpacity
              className={`min-h-[44px] items-center justify-center rounded-m3xs border border-cyberYellow bg-cyberYellow px-4 py-2.5 ${startBusy ? 'opacity-40' : ''}`}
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

      {/* The Rootz app (owner order 2027-01-01: "Root My Android should
          install Rootz for the user"): Rootz owns the wireless-ADB stack
          + the on-demand llama-server start; install it from here when
          it is missing, open it to pair. */}
      <Panel title={t('rootrom_rootz_panel')}>
        <ToolRow
          name={rootz.status?.installed ? t('rootrom_rootz_installed_name') : t('rootrom_rootz_install_name')}
          desc={
            rootz.status?.installed
              ? t('rootrom_rootz_installed_desc', { version: rootz.status.versionName ?? t('rootrom_rootz_unknown') })
              : t('rootrom_rootz_install_desc')
          }
          note={
            rootz.busy
              ? t('rootrom_rootz_downloading')
              : rootz.message ||
                (rootz.status?.canInstall === false ? t('rootrom_rootz_allow') : undefined)
          }
          onPress={() => {
            void rootz.install();
          }}
        />
        {rootz.status?.installed ? (
          <ToolRow
            name={t('rootrom_rootz_open_name')}
            desc={t('rootrom_rootz_open_desc')}
            onPress={() => {
              void rootz.open();
            }}
          />
        ) : null}
      </Panel>

      {/* Bring Your Own AI Provider (Rootz PRO, owner order 2027-01-01):
          a user-supplied OpenAI-compatible endpoint for the harness chat
          (the local lane switches to it when a config is saved). */}
      <Panel title={t('provider_title')}>
        <Text className="mb-2 text-bodySmall text-pBody">{t('provider_intro')}</Text>
        {!rootzPro ? (
          <>
            <Text className="mb-2 text-bodySmall text-pDim">{t('provider_pro_required')}</Text>
            <TouchableOpacity
              className="items-center rounded-m3xs border border-cyberYellow bg-cyberYellow py-2.5"
              onPress={onOpenPricing}
              accessibilityLabel={t('provider_upgrade')}
            >
              <Text className="font-displayBold text-labelLarge uppercase text-consolePage">
                {t('provider_upgrade')}
              </Text>
            </TouchableOpacity>
          </>
        ) : (
          <>
            <Text className="mb-1 text-labelLarge font-medium text-consoleInk">{t('provider_row_url')}</Text>
            <TextInput
              className="mb-2 rounded-m3xs border border-consoleLine bg-consoleInset px-3.5 py-2.5 font-mono text-bodySmall text-consoleInk"
              placeholder={t('provider_ph_url')}
              placeholderTextColor={m3.onSurfaceVariant}
              autoCapitalize="none"
              autoCorrect={false}
              value={provUrl}
              onChangeText={setProvUrl}
              accessibilityLabel={t('provider_row_url')}
            />
            <Text className="mb-1 text-labelLarge font-medium text-consoleInk">{t('provider_row_key')}</Text>
            <TextInput
              className="mb-2 rounded-m3xs border border-consoleLine bg-consoleInset px-3.5 py-2.5 font-mono text-bodySmall text-consoleInk"
              placeholder={t('provider_ph_key')}
              placeholderTextColor={m3.onSurfaceVariant}
              autoCapitalize="none"
              autoCorrect={false}
              secureTextEntry
              value={provKey}
              onChangeText={setProvKey}
              accessibilityLabel={t('provider_row_key')}
            />
            <Text className="mb-1 text-labelLarge font-medium text-consoleInk">{t('provider_row_model')}</Text>
            <TextInput
              className="mb-2 rounded-m3xs border border-consoleLine bg-consoleInset px-3.5 py-2.5 font-mono text-bodySmall text-consoleInk"
              placeholder={t('provider_ph_model')}
              placeholderTextColor={m3.onSurfaceVariant}
              autoCapitalize="none"
              autoCorrect={false}
              value={provModel}
              onChangeText={setProvModel}
              accessibilityLabel={t('provider_row_model')}
            />
            {provError ? (
              <Text className="mb-2 text-bodySmall text-pDanger">{provError}</Text>
            ) : null}
            {provSaved ? (
              <Text className="mb-2 text-bodySmall text-pBody">{t('provider_saved')}</Text>
            ) : null}
            <View className="mt-1 flex-row flex-wrap gap-2">
              <TouchableOpacity
                className="items-center rounded-m3xs border border-cyberCyan bg-cyberCyan px-4 py-2"
                onPress={() => void saveProvider()}
                accessibilityLabel={t('provider_save')}
              >
                <Text className="font-displayBold text-labelLarge uppercase text-consolePage">
                  {t('provider_save')}
                </Text>
              </TouchableOpacity>
              {provider ? (
                <GhostButton label={t('provider_remove')} onPress={() => void removeProvider()} />
              ) : null}
            </View>
          </>
        )}
      </Panel>
      {/* The floating dock overlays the ScrollView's bottom edge (~170 px);
          the spacer lets the content scroll clear of it. */}
      <View className="h-40" />
    </View>
  );
}
