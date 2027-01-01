/**
 * apps/android/screens/TerminalScreen.tsx — the in-app Terminal (the web
 * /terminal twin, owner order 2027-01-01: "add our MOBILE integrations
 * for /terminal and /guardian"). The app is a secure-sync CLIENT: the
 * stored account loads the paired Rootz devices (POST
 * /v1/relay/devices/list), Connect runs the key-mode handshake (enroll
 * the app's Ed25519 key once, single-use challenge, client_auth → the
 * ON-DEVICE APPROVAL CEREMONY), and the E2E shell session rides the
 * relay socket (e2e.ts, apps/rootzd/docs/e2e-protocol.md). Rootz PRO
 * feature (402 plan_required → the Plans screen).
 *
 * Full parity with the web page: the Connect panel (account, picker,
 * Refresh list, Connect/Disconnect, status), the First-time setup steps,
 * the Device panel (device_id/model/tier/daemon) and the Shell panel
 * (live log, Clear, command input + Send, the note).
 *
 * @format
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollView, Text, TextInput, TouchableOpacity, View, type ScrollViewInstance } from 'react-native';
import {
  AuditModule,
  BackRow,
  GhostButton,
  InfoRow,
  Panel,
  Row,
  ScreenTitle,
  ensureNotificationPermission,
  useM3,
} from '../shared';
import { consoleInk } from '../cyber-theme';
import toolsTitle from '../assets/tools-title.json';
import { t, type I18nKey } from '../i18n';
import {
  clientHello,
  hex,
  openInner,
  parseFrame,
  processWelcome,
  sealInner,
  setRandomSource,
  utf8Encode,
  Utf8Decoder,
  type ClientSession,
} from '../e2e';
import { appRandomSource } from '../random';
import {
  dialKeyMode,
  listRelayDevices,
  type DialStage,
  type RelayStorage,
} from '../relay-client';
import {
  buildDeviceOptions,
  closeCodeKey,
  dialErrorKey,
  formatAccountNumber,
  parseRelayDevices,
  storedDigits,
  type DeviceOption,
} from '../terminal';

const TERM_DEVICE_PREF = 'rma.terminal.device';

// RN has no WebCrypto — the Terminal's crypto draws from the native
// SecureRandom (AuditModule.secureRandom; random.ts).
setRandomSource(appRandomSource);

/** AuditModule prefs → the relay-client async storage (the app's store). */
const prefStorage: RelayStorage = {
  get: (key: string) => {
    try {
      return Promise.resolve(AuditModule?.getPref?.(key) ?? null).catch(() => null);
    } catch {
      return Promise.resolve(null);
    }
  },
  set: (key: string, value: string) => {
    try {
      return Promise.resolve(AuditModule?.setPref?.(key, value))
        .then(() => undefined)
        .catch(() => undefined);
    } catch {
      return Promise.resolve(undefined);
    }
  },
};

type LogKind = 'plain' | 'ok' | 'warn' | 'marker';
type LogLine = { id: number; text: string; kind: LogKind };
type StatusTone = 'ok' | 'warn' | 'muted';

export default function TerminalScreen({
  accountNumber,
  onBack,
  onOpenPricing,
  onBeacon,
}: {
  accountNumber: string;
  onBack: () => void;
  onOpenPricing?: () => void;
  onBeacon?: (name: string, detail?: string) => void;
}) {
  const m3 = useM3();
  const [options, setOptions] = useState<DeviceOption[]>([]);
  const [selectedId, setSelectedId] = useState('');
  const [loading, setLoading] = useState(false);
  const [connected, setConnected] = useState(false);
  const [status, setStatus] = useState<{
    key: I18nKey;
    params?: Record<string, string | number>;
    tone: StatusTone;
  }>({ key: 'term_status_not_connected', tone: 'muted' });
  const [log, setLog] = useState<LogLine[]>([]);
  const [command, setCommand] = useState('');
  const [info, setInfo] = useState({ id: '—', name: '—', tier: '—', version: '—' });

  const wsRef = useRef<WebSocket | null>(null);
  const sessionRef = useRef<ClientSession | null>(null);
  const pendingStdinRef = useRef<Uint8Array[]>([]);
  const outDecoderRef = useRef(new Utf8Decoder());
  const errDecoderRef = useRef(new Utf8Decoder());
  const logIdRef = useRef(0);
  const logScrollRef = useRef<ScrollViewInstance | null>(null);
  const loadedAccountRef = useRef('');
  const loadingAccountRef = useRef('');

  const setStatusKey = useCallback((key: I18nKey, tone: StatusTone, params?: Record<string, string | number>) => {
    setStatus({ key, tone, params });
  }, []);

  const appendLog = useCallback((text: string, kind: LogKind = 'plain') => {
    const id = ++logIdRef.current;
    setLog((prev) => [...prev, { id, text, kind }]);
  }, []);

  const appendMarker = useCallback(
    (text: string) => {
      appendLog(`\n${text}\n`, 'marker');
    },
    [appendLog],
  );

  useEffect(() => {
    if (!log.length) return;
    const timer = setTimeout(() => {
      try {
        logScrollRef.current?.scrollToEnd({ animated: false });
      } catch {
        /* not laid out yet */
      }
    }, 30);
    return () => clearTimeout(timer);
  }, [log.length]);

  const resetSession = useCallback(() => {
    sessionRef.current = null;
    pendingStdinRef.current = [];
    outDecoderRef.current = new Utf8Decoder();
    errDecoderRef.current = new Utf8Decoder();
  }, []);

  const teardown = useCallback(
    (messageKey: I18nKey, params?: Record<string, string | number>) => {
      resetSession();
      const sock = wsRef.current;
      wsRef.current = null;
      if (sock && sock.readyState <= 1) {
        try {
          sock.close();
        } catch {
          /* already closing */
        }
      }
      setConnected(false);
      setStatusKey(messageKey, 'warn', params);
    },
    [resetSession, setStatusKey],
  );

  const handshakeAndSend = useCallback((bytes?: Uint8Array) => {
    const ws = wsRef.current;
    if (!ws || ws.readyState !== 1) return;
    if (bytes) pendingStdinRef.current.push(bytes);
    const hello = clientHello();
    sessionRef.current = hello.session;
    ws.send(hello.frame);
  }, []);

  const loadDevices = useCallback(async () => {
    const digits = storedDigits(accountNumber);
    if (digits.length !== 16) {
      setStatusKey('term_status_create_account', 'warn');
      return;
    }
    setLoading(true);
    loadingAccountRef.current = digits;
    setStatusKey('term_status_loading', 'muted');
    try {
      const res = await listRelayDevices(digits);
      if (res.ok) {
        const rows = parseRelayDevices(res.data);
        const stored = await prefStorage.get(TERM_DEVICE_PREF);
        const opts = buildDeviceOptions(rows, stored ?? undefined);
        setOptions(opts);
        setSelectedId(opts[0]?.id ?? '');
        loadedAccountRef.current = digits;
        if (rows.length === 1) setStatusKey('term_status_one_device', 'ok');
        else if (rows.length) setStatusKey('term_status_n_devices', 'ok', { n: rows.length });
        else setStatusKey('term_status_no_devices', 'warn');
      } else if (res.status === 404) {
        // A failed lookup must not keep the account cached: correcting the
        // number has to reload.
        loadedAccountRef.current = '';
        setStatusKey('term_status_account_not_found', 'warn');
      } else if (res.status === 429) {
        loadedAccountRef.current = '';
        setStatusKey('term_status_rate_limited', 'warn');
      } else {
        loadedAccountRef.current = '';
        setStatusKey('term_status_load_failed', 'warn');
      }
    } catch {
      loadedAccountRef.current = '';
      setStatusKey('term_status_network', 'warn');
    } finally {
      loadingAccountRef.current = '';
      setLoading(false);
    }
  }, [accountNumber, setStatusKey]);

  // Pre-fill from the stored account: one list request on mount (the web
  // page-load auto-load). The account prop arrives async at boot — the
  // ref guard keeps it to one request per account.
  useEffect(() => {
    const digits = storedDigits(accountNumber);
    if (digits.length === 16 && loadedAccountRef.current !== digits && loadingAccountRef.current !== digits) {
      void loadDevices();
    }
  }, [accountNumber, loadDevices]);

  // The paired device's approval notification (RootzdNoticeReceiver) needs
  // POST_NOTIFICATIONS on Android 13+ — ask once when this screen opens
  // (the device holder approves new clients from the notification → Sync
  // Clients). Best-effort: a denial never blocks the Terminal.
  useEffect(() => {
    void ensureNotificationPermission();
  }, []);

  const dialStageStatus = useCallback(
    (stage: DialStage, detail?: string) => {
      if (stage === 'enrolling') {
        if (detail) setStatusKey('term_stage_enrolling_evicted', 'muted', { name: detail.replace(/^oldest client evicted: /, '') });
        else setStatusKey('term_stage_enrolling', 'muted');
      } else if (stage === 'challenge') setStatusKey('term_stage_challenge', 'muted');
      else if (stage === 'connecting') setStatusKey('term_stage_connecting', 'muted');
      else if (stage === 'awaiting_approval') setStatusKey('term_stage_awaiting_approval', 'muted');
    },
    [setStatusKey],
  );

  const connect = useCallback(() => {
    const digits = storedDigits(accountNumber);
    const device = selectedId.trim().toLowerCase();
    if (digits.length !== 16) {
      setStatusKey('term_status_create_account', 'warn');
      return;
    }
    if (!/^[0-9a-f]{64}$/.test(device)) {
      setStatusKey('term_status_pick_device', 'warn');
      return;
    }
    void prefStorage.set(TERM_DEVICE_PREF, device);

    setConnected(true);
    onBeacon?.('terminal_connect');

    // Key-mode connect (secure sync): enroll/reuse this app's keypair,
    // fetch the single-use challenge, then client_auth → the device holder
    // approves on the phone → client_authed → the E2E session rides on.
    void dialKeyMode({
      device,
      account: formatAccountNumber(digits),
      storage: prefStorage,
      onStage: dialStageStatus,
    }).then((dial) => {
      if (!dial.ok) {
        setConnected(false);
        setStatusKey(dialErrorKey(dial.error), 'warn');
        return;
      }
      onBeacon?.('terminal_ceremony', 'approved');
      const sock = dial.socket;
      wsRef.current = sock;

      // The dialer already consumed client_authed; the socket is open and
      // bridged — the E2E session starts exactly as before.
      handshakeAndSend();

      sock.addEventListener('message', (event) => {
        if (typeof event.data !== 'string' || wsRef.current !== sock) return;
        const frame = parseFrame(event.data);
        switch (frame.kind) {
          case 'welcome': {
            const session = sessionRef.current;
            if (!session) return;
            try {
              processWelcome(session, frame, device);
            } catch (e) {
              onBeacon?.('terminal_error', 'handshake');
              teardown('term_status_handshake_failed', {
                error: e instanceof Error ? e.message : String(e),
              });
              return;
            }
            onBeacon?.('terminal_e2e');
            setStatusKey('term_status_connected', 'ok');
            setInfo((prev) => ({ ...prev, id: device }));
            const queued = pendingStdinRef.current;
            pendingStdinRef.current = [];
            for (const bytes of queued) {
              try {
                wsRef.current?.send(sealInner(session, { kind: 'stdin', d: bytes }));
              } catch {
                /* socket going away */
              }
            }
            return;
          }
          case 'enc': {
            const session = sessionRef.current;
            if (!session) return;
            if (hex(frame.sid) !== hex(session.sid)) return; // broadcast for another client (relay semantics)
            const inner = openInner(session, frame);
            if (!inner) {
              onBeacon?.('terminal_error', 'decrypt');
              teardown('term_status_decrypt_failed');
              return;
            }
            switch (inner.kind) {
              case 'stdout':
                appendLog(outDecoderRef.current.decode(inner.d, { stream: true }), 'ok');
                return;
              case 'stderr':
                appendLog(errDecoderRef.current.decode(inner.d, { stream: true }), 'warn');
                return;
              case 'session_info':
                setInfo((prev) => ({
                  ...prev,
                  name: inner.name ?? t('term_dev_name_unknown'),
                  tier: inner.tier,
                  version: `v${inner.version}`,
                }));
                return;
              case 'approval_required':
                // A gated line is held on the device awaiting the device
                // holder's on-phone decision — the remote client can never
                // decide; it renders the waiting state (v26.12.1).
                appendMarker(
                  t('term_marker_approval', {
                    id: inner.id,
                    risk: inner.risk,
                    ttl: inner.ttlSecs,
                  }),
                );
                appendLog(t('term_marker_waiting', { command: inner.command }), 'warn');
                return;
              case 'exit':
                appendMarker(
                  inner.code === null
                    ? t('term_marker_exit_unknown')
                    : t('term_marker_exit', { code: inner.code }),
                );
                setStatusKey('term_status_shell_exited', 'ok');
                resetSession();
                return;
              default:
                return;
            }
          }
          case 'error': {
            appendMarker(
              frame.error === 'session_limit'
                ? t('term_err_session_limit')
                : t('term_err_device', { error: frame.error || t('term_dev_name_unknown') }),
            );
            return;
          }
          default:
            return;
        }
      });

      sock.addEventListener('close', (event) => {
        if (wsRef.current !== sock) return;
        resetSession();
        wsRef.current = null;
        setConnected(false);
        const code = event.code ?? 0;
        setStatusKey(closeCodeKey(code), 'warn', { code });
      });

      sock.addEventListener('error', () => {
        // The paired close event carries the details.
      });
    }).catch(() => {
      // Never leave the status stuck on a stage: an unexpected throw ends
      // the attempt with the honest retry line.
      setConnected(false);
      setStatusKey('term_err_unexpected', 'warn');
    });
  }, [accountNumber, selectedId, dialStageStatus, onBeacon, setStatusKey, handshakeAndSend, teardown, appendLog, appendMarker, resetSession]);

  const disconnect = useCallback(() => {
    const ws = wsRef.current;
    const session = sessionRef.current;
    if (ws && ws.readyState === 1 && session?.key) {
      try {
        ws.send(sealInner(session, { kind: 'close' }));
      } catch {
        /* socket already going away */
      }
    }
    teardown('term_status_disconnected');
  }, [teardown]);

  const send = useCallback(() => {
    const cmd = command;
    if (!cmd) return;
    setCommand('');
    appendMarker(t('term_echo_cmd', { cmd }));
    onBeacon?.('terminal_command');
    const bytes = utf8Encode(`${cmd}\n`);
    const session = sessionRef.current;
    if (session?.key) {
      const ws = wsRef.current;
      if (ws && ws.readyState === 1) {
        try {
          ws.send(sealInner(session, { kind: 'stdin', d: bytes }));
        } catch {
          /* socket going away */
        }
      }
    } else {
      // Fresh session needed (first command, or the previous shell exited).
      handshakeAndSend(bytes);
    }
  }, [command, appendMarker, onBeacon, handshakeAndSend]);

  // Close the socket on unmount (the web beforeunload twin).
  useEffect(() => {
    return () => {
      const sock = wsRef.current;
      if (sock && sock.readyState <= 1) {
        try {
          sock.close();
        } catch {
          /* already closing */
        }
      }
    };
  }, []);

  const statusColor =
    status.tone === 'ok' ? m3.primary : status.tone === 'warn' ? m3.warn : m3.onSurfaceVariant;
  const logColor: Record<LogKind, string> = {
    plain: consoleInk.body,
    ok: m3.primary,
    warn: m3.warn,
    marker: m3.tertiary,
  };

  return (
    <View>
      <ScreenTitle title={t('term_title')} animation={toolsTitle} />
      <BackRow label={t('tab_apps')} onBack={onBack} />
      <InfoRow title={t('term_title')} body={t('term_intro')} />

      <Panel title={t('term_connect_title')}>
        <Text className="mb-2 text-bodyMedium text-consoleBody">{t('term_connect_desc')}</Text>
        {/* Owner order 2027-01-01: "WHY DOES THE TERMINAL PAGE HAVE 'ENTER
            YOUR 16-DIGIT ACCOUNT NUMBER'?? THAT IS ONLY ON THE ACCOUNT PAGE
            (OR MAYBE AUTO-GENERATED BY THE SCAN PROCESS)" — the account is
            the stored one (the Account page / the free scan own it): a
            display row when present, an honest pointer when not — never an
            input, never a placeholder. */}
        {storedDigits(accountNumber).length === 16 ? (
          <Row
            label={t('term_account_label')}
            value={formatAccountNumber(storedDigits(accountNumber))}
            wide
          />
        ) : (
          <Text className="mb-2 text-bodySmall text-consoleDim">{t('term_no_account_note')}</Text>
        )}
        {/* Device picker — the account's paired devices (radio rows). */}
        <View className="mb-1">
          {options.length === 0 || (options.length === 1 && !options[0].id) ? (
            <Text className="py-1.5 text-bodyMedium text-consoleDim">
              {t('term_no_devices_opt')}
            </Text>
          ) : (
            options.map((opt) => {
              const active = opt.id === selectedId;
              return (
                <TouchableOpacity
                  key={opt.id}
                  className="flex-row items-center py-1.5"
                  onPress={() => setSelectedId(opt.id)}
                  accessibilityState={{ selected: active }}
                >
                  <Text className="mr-2 text-bodyMedium" style={{ color: active ? m3.tertiary : m3.onSurfaceVariant }}>
                    {active ? '●' : '○'}
                  </Text>
                  <Text
                    className="flex-1 text-bodyMedium"
                    style={{ color: active ? consoleInk.ink : consoleInk.body }}
                  >
                    {opt.label}
                  </Text>
                </TouchableOpacity>
              );
            })
          )}
        </View>
        <GhostButton
          label={loading ? t('term_status_loading') : t('term_refresh_list')}
          onPress={loading ? undefined : () => void loadDevices()}
        />
        <View className="mt-1 flex-row gap-2">
          <View className="flex-1">
            <TouchableOpacity
              className={`mt-1 items-center rounded-m3xs border py-3 ${connected ? 'border-outlineVariant bg-surfaceContainerHighest' : 'border-cyberYellow bg-cyberYellow'}`}
              onPress={connected ? undefined : connect}
              disabled={connected}
              accessibilityState={{ disabled: connected }}
            >
              <Text
                className={`font-displayBold text-labelLarge uppercase tracking-[0.5px] ${connected ? 'text-outline' : 'text-consolePage'}`}
              >
                {t('term_connect')}
              </Text>
            </TouchableOpacity>
          </View>
          <View className="flex-1">
            <TouchableOpacity
              className={`mt-1 items-center rounded-m3xs border py-3 ${connected ? 'border-cyberCyan bg-consoleInset' : 'border-outlineVariant bg-surfaceContainerHighest'}`}
              onPress={connected ? disconnect : undefined}
              disabled={!connected}
              accessibilityState={{ disabled: !connected }}
            >
              <Text
                className={`font-mono text-labelLarge font-bold uppercase ${connected ? 'text-cyberCyan' : 'text-outline'}`}
              >
                {t('term_disconnect')}
              </Text>
            </TouchableOpacity>
          </View>
        </View>
        <Text className="mt-2 text-bodyMedium" style={{ color: statusColor }}>
          {t(status.key, status.params)}
        </Text>
        {status.key === 'term_err_plan_required' && onOpenPricing ? (
          <GhostButton label={t('term_plan_cta')} onPress={onOpenPricing} />
        ) : null}
      </Panel>

      <Panel title={t('term_setup_title')}>
        <Text className="mb-2 text-bodyMedium text-consoleBody">{t('term_setup_1')}</Text>
        <Text className="mb-2 text-bodyMedium text-consoleBody">{t('term_setup_2')}</Text>
        <Text className="mb-2 text-bodyMedium text-consoleBody">{t('term_setup_3')}</Text>
        <Text className="mb-2 text-bodyMedium text-consoleBody">{t('term_setup_4')}</Text>
        <Text className="text-bodySmall text-consoleDim">{t('term_setup_reboot')}</Text>
      </Panel>

      <Panel title={t('term_device_title')}>
        <Row label={t('term_dev_id')} value={info.id} wide />
        <Row label={t('term_dev_model')} value={info.name} />
        <Row label={t('term_dev_tier')} value={info.tier} />
        <Row label={t('term_dev_daemon')} value={info.version} />
      </Panel>

      <Panel title={t('term_shell_title')}>
        <ScrollView
          ref={logScrollRef}
          className="mb-2 rounded-m3xs border border-consoleLine bg-consoleInset"
          style={{ maxHeight: 260, minHeight: 90 }}
          contentContainerStyle={{ padding: 10 }}
          nestedScrollEnabled
        >
          {log.length === 0 ? (
            <Text className="font-mono text-bodySmall text-consoleFaint">{t('term_log_empty')}</Text>
          ) : (
            log.map((line) => (
              <Text key={line.id} className="font-mono text-bodySmall" style={{ color: logColor[line.kind] }}>
                {line.text}
              </Text>
            ))
          )}
        </ScrollView>
        <TouchableOpacity
          className="mb-2 items-center self-start rounded-m3xs border border-cyberCyan bg-consoleInset px-4 py-2"
          onPress={() => setLog([])}
        >
          <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">
            {t('term_clear')}
          </Text>
        </TouchableOpacity>
        <View className="flex-row gap-2">
          <TextInput
            className="flex-1 rounded-m3xs border border-consoleLine bg-consoleInset px-3.5 py-2.5 font-mono text-bodyMedium text-consoleInk"
            value={command}
            onChangeText={setCommand}
            editable={connected}
            placeholder={t('term_command_placeholder')}
            placeholderTextColor={m3.onSurfaceVariant}
            autoCapitalize="none"
            autoCorrect={false}
            autoComplete="off"
            spellCheck={false}
            onSubmitEditing={send}
            returnKeyType="send"
          />
          <TouchableOpacity
            className={`items-center justify-center rounded-m3xs border px-4 py-2.5 ${connected ? 'border-cyberYellow bg-cyberYellow' : 'border-outlineVariant bg-surfaceContainerHighest'}`}
            onPress={connected ? send : undefined}
            disabled={!connected}
            accessibilityState={{ disabled: !connected }}
          >
            <Text
              className={`font-displayBold text-labelLarge uppercase ${connected ? 'text-consolePage' : 'text-outline'}`}
            >
              {t('term_send')}
            </Text>
          </TouchableOpacity>
        </View>
        <Text className="mt-2 text-bodySmall text-consoleDim">{t('term_shell_note')}</Text>
      </Panel>
    </View>
  );
}
