/**
 * apps/android/screens/HarnessScreen.tsx — the on-device AI harness (the
 * mobile /harness twin): the llama-server status panel (health + props +
 * the device snapshot), the rooted start button (rootzd parity: the
 * same on-demand command), and the chat with the on-device Rootz Agent
 * — POSTs directly to 127.0.0.1:8399/completion (the model is local;
 * no relay, no account needed). The evidence block + guardrail ride
 * every request (web /harness parity) and assistant replies render
 * light markdown (bold / bullets / headings).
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
  RootzdLaneModule,
  ScreenTitle,
  useM3,
} from '../shared';
import {
  buildChatMlPrompt,
  canonicalModel,
  completionBody,
  elapsedSeconds,
  evidenceBlock,
  formatGiB,
  HARNESS_LLAMA_URL,
  markdownLines,
  parseLlamaProps,
  promptWithinCap,
  type HarnessDeviceInfo,
  type HarnessMessage,
  type HarnessProps,
} from '../harness';
import toolsTitle from '../assets/tools-title.json';
import { t } from '../i18n';

const FETCH_TIMEOUT_MS = 4000;
const COMPLETION_TIMEOUT_MS = 180_000;
const START_TIMEOUT_MS = 180_000;

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
  }
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** Light markdown for assistant bubbles (the web appendMarkdown twin). */
function MarkdownReply({ text, color }: { text: string; color: string }) {
  const lines = markdownLines(text);
  return (
    <Text selectable className="text-bodyMedium" style={{ color }}>
      {lines.map((line, i) => (
        <Text key={i}>
          {i > 0 ? '\n' : ''}
          {line.kind === 'bullet' ? '• ' : ''}
          {line.parts.map((part, j) =>
            part.bold || line.kind === 'heading' ? (
              <Text key={j} style={{ fontWeight: '700' }}>
                {part.text}
              </Text>
            ) : (
              <Text key={j}>{part.text}</Text>
            ),
          )}
        </Text>
      ))}
    </Text>
  );
}

export default function HarnessScreen({ onBack }: { onBack: () => void }) {
  const m3 = useM3();
  const alive = useRef(true);
  const [device, setDevice] = useState<HarnessDeviceInfo | null>(null);
  const [status, setStatus] = useState<'checking' | 'running' | 'stopped'>('checking');
  const [props, setProps] = useState<HarnessProps | null>(null);
  const [startBusy, setStartBusy] = useState(false);
  const [startStartedAt, setStartStartedAt] = useState<number | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [messages, setMessages] = useState<HarnessMessage[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [busyStartedAt, setBusyStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [chatError, setChatError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      alive.current = false;
    };
  }, []);

  // One-second ticker while a wait is visible (the NEVER-FAIL timer
  // pattern): the start progress + the thinking row count up.
  useEffect(() => {
    if (!busy && !startBusy) return;
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [busy, startBusy]);

  useEffect(() => {
    Promise.resolve(AuditModule?.getHarnessDevice?.())
      .then((info) => {
        if (info) setDevice(info);
      })
      .catch(() => {});
  }, []);

  const probe = useCallback(async () => {
    setStatus('checking');
    try {
      const res = await fetchWithTimeout(
        `${HARNESS_LLAMA_URL}/health`,
        { method: 'GET' },
        FETCH_TIMEOUT_MS,
      );
      if (res.status === 200) {
        setStatus('running');
        try {
          const p = await fetchWithTimeout(
            `${HARNESS_LLAMA_URL}/props`,
            { method: 'GET' },
            FETCH_TIMEOUT_MS,
          );
          setProps(parseLlamaProps(await p.text()));
        } catch {
          setProps(null);
        }
        return;
      }
    } catch {
      // server not reachable — the honest STOPPED state below
    }
    setStatus('stopped');
    setProps(null);
  }, []);

  useEffect(() => {
    void probe();
  }, [probe]);

  const pollHealth = () => {
    const deadline = Date.now() + START_TIMEOUT_MS;
    const poll = async () => {
      while (Date.now() < deadline && alive.current) {
        await sleep(1000);
        if (!alive.current) return;
        try {
          const res = await fetchWithTimeout(
            `${HARNESS_LLAMA_URL}/health`,
            { method: 'GET' },
            FETCH_TIMEOUT_MS,
          );
          if (res.status === 200) {
            setStartBusy(false);
            setStartStartedAt(null);
            await probe();
            return;
          }
        } catch {
          // still loading — keep polling until the deadline
        }
      }
      if (!alive.current) return;
      setStartBusy(false);
      setStartStartedAt(null);
      setStartError(t('harness_start_timeout'));
    };
    void poll();
  };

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
    // Non-rooted path: ask the Rootz app to start llama-server over its
    // wireless-ADB lane (explicit broadcast).
    const requestRootz = () => {
      if (!RootzdLaneModule?.requestRootzStartLlama) {
        fail();
        return;
      }
      Promise.resolve(RootzdLaneModule.requestRootzStartLlama())
        .then(() => pollHealth())
        .catch(fail);
    };
    if (!RootzdLaneModule?.startLlamaServer) {
      requestRootz();
      return;
    }
    Promise.resolve(RootzdLaneModule.startLlamaServer())
      .then(() => pollHealth())
      .catch(requestRootz);
  };

  const send = async () => {
    const text = input.trim();
    if (!text || busy) return;
    setChatError(null);
    setInput('');
    const next: HarnessMessage[] = [...messages, { role: 'user', content: text }];
    setMessages(next);
    if (status !== 'running') {
      setChatError(t('harness_not_running'));
      return;
    }
    setBusy(true);
    setBusyStartedAt(Date.now());
    try {
      const history = next.slice(-8);
      const evidence = device ? evidenceBlock(device, props, true) : '';
      const wire: HarnessMessage[] = evidence
        ? [{ role: 'user', content: evidence }, ...history]
        : history;
      const prompt = buildChatMlPrompt(wire);
      if (!promptWithinCap(prompt)) {
        setChatError(t('harness_too_long'));
        return;
      }
      const res = await fetchWithTimeout(
        `${HARNESS_LLAMA_URL}/completion`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(completionBody(prompt)),
        },
        COMPLETION_TIMEOUT_MS,
      );
      const json = (await res.json()) as { content?: string };
      const content = String(json?.content ?? '').trim();
      if (!content) {
        setChatError(t('harness_empty_reply'));
        return;
      }
      if (!alive.current) return;
      setMessages([...next, { role: 'assistant', content }]);
    } catch {
      if (alive.current) setChatError(t('harness_chat_error'));
    } finally {
      if (alive.current) {
        setBusy(false);
        setBusyStartedAt(null);
      }
    }
  };

  const model = canonicalModel(props?.alias, props?.ftype);
  const statusLabel =
    status === 'checking'
      ? t('harness_status_checking')
      : status === 'running'
        ? t('harness_status_running')
        : t('harness_status_stopped');
  const startSeconds = elapsedSeconds(startStartedAt, now);
  const thinkSeconds = elapsedSeconds(busyStartedAt, now);

  return (
    <View>
      <ScreenTitle title={t('harness_title')} animation={toolsTitle} />
      <BackRow label={t('hub_title')} onBack={onBack} />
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

      <Panel title={t('harness_panel_chat')}>
        {messages.length === 0 && !busy ? (
          <Text className="py-1 text-bodyMedium text-consoleDim">{t('harness_chat_empty')}</Text>
        ) : null}
        {messages.map((message, i) =>
          message.role === 'user' ? (
            <View key={i} className="my-1 max-w-[85%] self-end px-1">
              <View
                className="rounded-m3xs border border-consoleLine px-4 py-2.5"
                style={{ backgroundColor: m3.primaryContainer }}
              >
                <Text
                  selectable
                  style={{ color: m3.onPrimaryContainer }}
                  className="text-bodyMedium"
                >
                  {message.content}
                </Text>
              </View>
            </View>
          ) : (
            <View key={i} className="my-1 max-w-[85%] self-start px-1">
              <View className="rounded-m3xs border border-consoleLine bg-surfaceContainerHigh px-4 py-2.5">
                <MarkdownReply text={message.content} color={m3.onSurface} />
              </View>
            </View>
          ),
        )}
        {busy ? (
          <View className="my-1 max-w-[85%] self-start px-1">
            <View className="rounded-m3xs border border-consoleLine bg-surfaceContainerHigh px-4 py-2.5">
              <Text className="text-bodyMedium text-consoleDim">
                {t('harness_thinking', { s: thinkSeconds })}
              </Text>
            </View>
          </View>
        ) : null}
        {chatError ? (
          <Text className="mt-1 text-bodySmall text-pDanger">{chatError}</Text>
        ) : null}
        <View className="mt-2 flex-row gap-2">
          <TextInput
            className="flex-1 rounded-m3xs border border-consoleLine bg-consoleInset px-3.5 py-2.5 text-bodyMedium text-consoleInk"
            placeholder={t('harness_chat_ph')}
            placeholderTextColor={m3.onSurfaceVariant}
            multiline
            maxLength={4000}
            value={input}
            onChangeText={setInput}
            accessibilityLabel={t('harness_chat_ph')}
          />
          <TouchableOpacity
            className="items-center justify-center rounded-m3xs border border-cyberYellow bg-cyberYellow px-4"
            style={busy || !input.trim() ? { opacity: 0.5 } : null}
            disabled={busy || !input.trim()}
            onPress={() => void send()}
            accessibilityLabel={t('harness_send')}
          >
            <Text className="font-displayBold text-labelLarge uppercase text-consolePage">
              {t('harness_send')}
            </Text>
          </TouchableOpacity>
        </View>
        {messages.length > 0 ? (
          <View className="mt-2">
            <GhostButton label={t('harness_clear')} onPress={() => { setMessages([]); setChatError(null); }} />
          </View>
        ) : null}
        <Text className="mt-2 text-bodySmall text-pDim">{t('harness_chat_note')}</Text>
      </Panel>
      {/* The floating dock overlays the ScrollView's bottom edge (~170 px);
          the spacer lets the chat composer scroll clear of it. */}
      <View className="h-40" />
    </View>
  );
}
