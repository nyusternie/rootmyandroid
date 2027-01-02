/**
 * apps/android/screens/LocalHarnessChat.tsx — the Concierge's Local AI
 * Harness lane (owner order 2026-12-31: "i want CONCIERGE TO SUPPORT
 * 'LOCAL AI HARNESS', WE CAN CALL THE DEFAULT MODEL 'Qwen' and the user
 * should be able to interact FULLY from the Concierge interface"): full
 * local chat with the on-device model — POST 127.0.0.1:8399/completion
 * with the device-evidence block + ChatML prompt (daemon parity), light
 * markdown replies, per-second thinking ticker, Start llama-server
 * (rooted su → the Rootz app's wireless-ADB broadcast → honest error),
 * Clear Chat. Messages persist in app prefs (concierge_local_chat, cap
 * 40) — the local twin of the cloud thread.
 *
 * @format
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import { FlatList, Modal, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AuditModule, ConfirmSheet, useM3 } from '../shared';
import {
  elapsedSeconds,
  evidenceBlock,
  markdownLines,
  parseLocalChat,
  serializeLocalChat,
  type HarnessDeviceInfo,
  type HarnessMessage,
  type HarnessProps,
} from '../harness';
import { formatAgentStep, runAgentLoop, type AgentStep } from '../agent';
import { AGENT_TOOL_SPECS, runAgentTool, setAgentApprovalHandler } from '../agent-tools';
import {
  probeLlama,
  requestCompletion,
  requestProviderCompletion,
  requestStartLlama,
  waitForLlamaHealthy,
} from '../harness-client';
import {
  PROVIDER_PREF,
  parseProviderConfig,
  providerMessages,
  type ProviderConfig,
} from '../provider';
import { t } from '../i18n';
import { SendIcon } from '../icons';
import { PersonaPicker, type Persona } from './PersonaPicker';

const PREF_LOCAL_CHAT = 'concierge_local_chat';

/** Light markdown for model bubbles (the web appendMarkdown twin). */
function MarkdownReply({
  text,
  color,
  textStyle,
}: {
  text: string;
  color: string;
  textStyle?: { fontSize: number; lineHeight: number };
}) {
  const lines = markdownLines(text);
  return (
    <Text selectable className="text-bodyMedium" style={{ color, ...textStyle }}>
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

export function LocalHarnessChat({
  onPickPersona,
  onOpenHarness,
  signedIn,
  guruSupported,
  automated,
  rootzPro,
  onBeacon,
  gurusLocked,
  textStyle,
}: {
  /** Navigate to the Agent Harness screen (Apps → Agent Harness) — the
   *  owner order 2027-01-01: the OPTIONS sheet's SET UP WIRELESS ADB
   *  just sends the user there (that screen will carry the wireless-ADB
   *  controls; the Rootz app owns the wireless-ADB stack). */
  onOpenHarness?: () => void;
  /** The persona row (owner order 2026-12-31: "it should be easy to
   *  switch between Personas") — tapping a Guru returns to the cloud
   *  lane with that pick; Qwen is this lane. */
  onPickPersona: (p: Persona) => void;
  signedIn: boolean;
  guruSupported: boolean;
  automated: boolean;
  /** Rootz PRO active on this account — gates the Bring Your Own AI
   *  Provider lane (owner order 2027-01-01: a Rootz PRO feature). */
  rootzPro: boolean;
  onBeacon?: (name: string, detail?: string) => void;
  /** Owner order 2027-01-01: Sage and The Elder grey out when the
   *  account has NO GURU energy and NO active plan (the picker only). */
  gurusLocked?: boolean;
  /** The Concierge conversation text metrics (owner order 2027-01-01:
   *  a little larger by default + adjustable from Account settings). */
  textStyle?: { fontSize: number; lineHeight: number };
}) {
  const m3 = useM3();
  const alive = useRef(true);
  const [device, setDevice] = useState<HarnessDeviceInfo | null>(null);
  // Bring Your Own AI Provider (Rootz PRO): a saved OpenAI-compatible
  // endpoint switches this lane off the on-device model (see provider.ts).
  const [provider, setProvider] = useState<ProviderConfig | null>(null);
  // The OPTIONS sheet (owner order 2027-01-01): the persistent notes +
  // Clear Chat live behind an OPTIONS button next to Send.
  const [optionsOpen, setOptionsOpen] = useState(false);
  // The guarded-shell approval (owner order 2027-01-01: CAUTION /
  // DANGEROUS shell commands need the holder's ConfirmSheet tap; the
  // agent loop awaits this promise).
  const [approval, setApproval] = useState<{
    cmd: string;
    reason: string;
    risk: 'caution' | 'dangerous';
  } | null>(null);
  const approvalResolver = useRef<((ok: boolean) => void) | null>(null);
  const [status, setStatus] = useState<'checking' | 'running' | 'stopped'>('checking');
  const [props, setProps] = useState<HarnessProps | null>(null);
  const [startBusy, setStartBusy] = useState(false);
  const [startStartedAt, setStartStartedAt] = useState<number | null>(null);
  const [startError, setStartError] = useState<string | null>(null);
  const [messages, setMessages] = useState<HarnessMessage[]>([]);
  // The agent run's steps (owner order 2027-01-01: the local model may
  // call the read-only tools — the task-view rows of the current/last
  // run; transient, the final answer is what persists in the chat).
  const [agentSteps, setAgentSteps] = useState<AgentStep[]>([]);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [busyStartedAt, setBusyStartedAt] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const [chatError, setChatError] = useState<string | null>(null);
  const listRef = useRef<FlatList<HarnessMessage> | null>(null);
  // The in-flight request's abort controller (owner order 2027-01-01:
  // "can we have a way to CANCEL a request/prompt?") — the CANCEL button
  // aborts the fetch; llama-server cancels the task.
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => {
      alive.current = false;
    };
  }, []);

  // The guarded-shell approval hook: the agent-tools shell tool calls
  // this for CAUTION/DANGEROUS lines; a pending approval is denied when
  // the lane unmounts (fail-closed).
  useEffect(() => {
    setAgentApprovalHandler(
      (cmd, reason, risk) =>
        new Promise<boolean>((resolve) => {
          approvalResolver.current = resolve;
          setApproval({ cmd, reason, risk });
        }),
    );
    return () => {
      setAgentApprovalHandler(null);
      const pending = approvalResolver.current;
      approvalResolver.current = null;
      pending?.(false);
    };
  }, []);

  const decideApproval = (ok: boolean) => {
    const resolve = approvalResolver.current;
    approvalResolver.current = null;
    setApproval(null);
    resolve?.(ok);
  };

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
        if (info && alive.current) setDevice(info);
      })
      .catch(() => {});
    Promise.resolve(AuditModule?.getPref?.(PREF_LOCAL_CHAT))
      .then((raw) => {
        if (alive.current) setMessages(parseLocalChat(String(raw ?? '')));
      })
      .catch(() => {});
    Promise.resolve(AuditModule?.getPref?.(PROVIDER_PREF))
      .then((raw) => {
        if (alive.current) setProvider(parseProviderConfig(String(raw ?? '')));
      })
      .catch(() => {});
  }, []);

  const activeProvider = rootzPro ? provider : null;

  const persist = useCallback((next: HarnessMessage[]) => {
    try {
      void AuditModule?.setPref?.(PREF_LOCAL_CHAT, serializeLocalChat(next));
    } catch {
      // storage unavailable — the thread stays in memory for this session
    }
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

  const send = async () => {
    const text = input.trim();
    if (!text || busy) return;
    setChatError(null);
    if (!activeProvider && status !== 'running') {
      setChatError(t('harness_not_running'));
      return;
    }
    setInput('');
    const next: HarnessMessage[] = [...messages, { role: 'user', content: text }];
    setMessages(next);
    persist(next);
    setBusy(true);
    setBusyStartedAt(Date.now());
    const ctl = new AbortController();
    abortRef.current = ctl;
    try {
      const history = next.slice(-8);
      const evidence = device ? evidenceBlock(device, props, true) : '';
      let content: string | null;
      if (activeProvider) {
        // Bring Your Own AI Provider: the evidence rides the system
        // message + the OpenAI-compatible chat history (no ChatML cap —
        // the provider owns its own context window).
        content = await requestProviderCompletion(
          activeProvider,
          providerMessages(evidence, history),
          ctl.signal,
        );
      } else {
        // THE AGENT LOOP (owner order 2027-01-01: "enable TOOLS for our AI
        // agents"): the local model may call the read-only tools
        // (agent-tools.ts) — one JSON action per turn, results fed back
        // (the measured agent-demo protocol; temp 0.6, repeat guard).
        const prior = next.slice(0, -1).slice(-8);
        setAgentSteps([]);
        const outcome = await runAgentLoop(text, {
          specs: AGENT_TOOL_SPECS,
          history: prior,
          complete: (prompt) => requestCompletion(prompt, ctl.signal),
          runTool: runAgentTool,
          onStep: (step) => {
            if (alive.current) setAgentSteps((prev) => [...prev, step]);
          },
        });
        if (ctl.signal.aborted) return; // cancelled by the holder — no error, the user message stays
        if (!outcome.ok) {
          if (alive.current) {
            setChatError(
              outcome.reason === 'prompt_too_long'
                ? t('harness_too_long')
                : outcome.reason === 'complete_failed'
                  ? t('harness_chat_error')
                  : t('agent_no_answer'),
            );
          }
          return;
        }
        content = outcome.summary;
      }
      if (ctl.signal.aborted) return; // cancelled by the holder
      if (!content) {
        if (alive.current) setChatError(t('harness_empty_reply'));
        return;
      }
      // Persist BEFORE the alive guard: a tab switch unmounts the lane
      // mid-run — the reply must still reach the stored chat (owner
      // report 2027-01-01: "my Qwen response is gone now, after
      // switching tabs").
      const done: HarnessMessage[] = [...next, { role: 'assistant', content }];
      persist(done);
      if (!alive.current) return;
      setMessages(done);
      onBeacon?.('concierge_local_harness', 'reply');
    } catch {
      if (ctl.signal.aborted) return; // cancelled — no error row
      if (alive.current) setChatError(t('harness_chat_error'));
    } finally {
      if (abortRef.current === ctl) abortRef.current = null;
      if (alive.current) {
        setBusy(false);
        setBusyStartedAt(null);
      }
    }
  };

  const cancelRun = () => {
    try {
      abortRef.current?.abort();
    } catch {
      // already settled
    }
  };

  const clearChat = () => {
    setMessages([]);
    setAgentSteps([]);
    setChatError(null);
    persist([]);
  };

  const statusLabel =
    status === 'checking'
      ? t('harness_status_checking')
      : status === 'running'
        ? t('harness_status_running')
        : t('harness_status_stopped');
  const startSeconds = elapsedSeconds(startStartedAt, now);
  const thinkSeconds = elapsedSeconds(busyStartedAt, now);
  const sendDisabled = busy || input.trim() === '';

  return (
    <View className="flex-1 pb-3">
      <View className="flex-row items-center justify-between px-1">
        <View className="flex-1">
          {/* Owner order 2027-01-01: the title reads CONCIERGE on every
              lane (Hazel / Gurus / Qwen) — the model rides below. */}
          <Text className="font-display text-titleLarge uppercase text-pInk">{t('tab_concierge')}</Text>
          <Text className="text-bodySmall text-pBody">
            {activeProvider
              ? `${activeProvider.model} · ${t('provider_active')}`
              : `${t('concierge_local_model')} · ${statusLabel}`}
          </Text>
        </View>
      </View>

      {messages.length === 0 && !busy ? (
        <View className="flex-1 items-center justify-center px-4">
          <Text className="text-center text-bodyMedium text-pBody">{t('harness_chat_empty')}</Text>
          <Text className="mt-2 text-center text-bodySmall text-pDim">{t('concierge_local_hint')}</Text>
        </View>
      ) : (
        <FlatList
          ref={listRef}
          className="mt-2 flex-1"
          contentContainerStyle={{ paddingHorizontal: 4, paddingTop: 8, paddingBottom: 8 }}
          data={messages}
          keyExtractor={(_, i) => `m${i}`}
          keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => {
            requestAnimationFrame(() => {
              try {
                listRef.current?.scrollToEnd?.({ animated: false });
              } catch {
                // not laid out yet — the next render retries
              }
            });
          }}
          renderItem={({ item }) =>
            item.role === 'user' ? (
              <View className="my-1 max-w-[85%] self-end px-1">
                <View
                  className="rounded-m3xs border border-consoleLine px-4 py-2.5"
                  style={{ backgroundColor: m3.primaryContainer }}
                >
                  <Text
                    selectable
                    style={{ color: m3.onPrimaryContainer, ...textStyle }}
                    className="text-bodyMedium"
                  >
                    {item.content}
                  </Text>
                </View>
              </View>
            ) : (
              <View className="my-1 max-w-[85%] self-start px-1">
                <Text className="mb-1 text-labelLarge font-medium text-consoleInk">{t('concierge_local_model')}</Text>
                <View className="rounded-m3xs border border-consoleLine bg-surfaceContainerHigh px-4 py-2.5">
                  <MarkdownReply text={item.content} color={m3.onSurface} textStyle={textStyle} />
                </View>
              </View>
            )
          }
          ListFooterComponent={
            busy || agentSteps.length > 0 ? (
              <View className="my-1 max-w-[85%] self-start px-1">
                {agentSteps.filter((s) => s.kind !== 'done').length > 0 ? (
                  <View className="mb-1 rounded-m3xs border border-consoleLine bg-surfaceContainerHigh px-3 py-2">
                    {agentSteps
                      .filter((s) => s.kind !== 'done')
                      .map((step, i) => (
                        <Text
                          key={i}
                          className="font-mono text-labelSmall text-consoleDim"
                          numberOfLines={2}
                        >
                          {formatAgentStep(step)}
                        </Text>
                      ))}
                  </View>
                ) : null}
                {busy ? (
                  <View className="rounded-m3xs border border-consoleLine bg-surfaceContainerHigh px-4 py-2.5">
                    <Text className="text-bodyMedium text-consoleDim">
                      {t('concierge_local_thinking', { s: thinkSeconds })}
                    </Text>
                  </View>
                ) : null}
              </View>
            ) : undefined
          }
        />
      )}

      {startError ? <Text className="mt-2 text-bodySmall text-pDanger">{startError}</Text> : null}
      {chatError ? <Text className="mt-2 text-bodySmall text-pDanger">{chatError}</Text> : null}

      {!activeProvider && status !== 'running' ? (
        <View className="mb-2">
          <TouchableOpacity
            className="items-center rounded-m3xs border border-cyberYellow bg-cyberYellow py-2.5"
            style={startBusy ? { opacity: 0.5 } : null}
            disabled={startBusy}
            onPress={startServer}
            accessibilityLabel={t('harness_start')}
          >
            <Text className="font-displayBold text-labelLarge uppercase text-consolePage">
              {startBusy ? t('harness_starting', { s: startSeconds }) : t('harness_start')}
            </Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* The persona row — Qwen is active; tapping a Guru switches back to
          the cloud lane with that pick (owner order 2026-12-31: "it
          should be easy to switch between Personas"). */}
      <PersonaPicker
        active="qwen"
        onPick={p => onPickPersona(p)}
        signedIn={signedIn}
        guruSupported={guruSupported}
        automated={automated}
        disabled={busy}
        gurusLocked={gurusLocked}
      />

      <View className="flex-row gap-2">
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
          className="items-center justify-center rounded-m3xs border border-cyberCyan bg-cyberCyan px-3"
          onPress={() => setOptionsOpen(true)}
          accessibilityLabel={t('concierge_options')}
        >
          <Text className="font-displayBold text-labelLarge uppercase text-consolePage">{t('concierge_options')}</Text>
        </TouchableOpacity>
        {busy ? (
          <TouchableOpacity
            className="items-center justify-center rounded-m3xs border border-cyberMagenta bg-cyberMagenta px-3"
            onPress={cancelRun}
            accessibilityLabel={t('harness_cancel')}
          >
            <Text className="font-displayBold text-labelLarge uppercase text-consolePage">
              {t('harness_cancel')}
            </Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity
            className="items-center justify-center rounded-m3xs border border-cyberYellow bg-cyberYellow px-4"
            style={sendDisabled ? { opacity: 0.5 } : null}
            disabled={sendDisabled}
            onPress={() => void send()}
            accessibilityLabel={t('harness_send')}
          >
            <SendIcon color={m3.onPrimary} size={20} />
          </TouchableOpacity>
        )}
      </View>

      {/* THE OPTIONS SHEET (owner order 2027-01-01): the non-essential
          notes + Clear Chat live here instead of persisting on the chat. */}
      {approval ? (
        <ConfirmSheet
          title={t('agent_approve_title')}
          message={`${approval.cmd}\n\n${approval.reason}`}
          confirmLabel={t('agent_approve_run')}
          onCancel={() => decideApproval(false)}
          onConfirm={() => decideApproval(true)}
        />
      ) : null}
      {optionsOpen ? (
        <Modal visible transparent animationType="slide" onRequestClose={() => setOptionsOpen(false)}>
          <View className="flex-1 justify-end bg-black/60">
            <TouchableOpacity
              className="flex-1"
              onPress={() => setOptionsOpen(false)}
              accessibilityLabel={t('confirm_a11y_dismiss')}
            />
            <SafeAreaView className="rounded-t-m3xl border-t border-cyberCyan bg-surfaceContainerLow px-5 pb-6 pt-4" edges={['bottom']}>
              <View className="mx-auto mb-4 h-1 w-8 rounded-full bg-consoleLine" />
              <Text className="mb-3 font-display text-titleLarge uppercase text-consoleInk">{t('concierge_options')}</Text>
              <Text className="mb-2 text-bodySmall text-consoleDim">{t('harness_chat_note')}</Text>
              <Text className="mb-2 text-bodySmall text-consoleDim">{t('harness_unrooted_note')}</Text>
              <TouchableOpacity
                className="mt-2 items-center rounded-m3xs border border-cyberCyan bg-cyberCyan py-2.5"
                onPress={() => {
                  setOptionsOpen(false);
                  onOpenHarness?.();
                }}
                accessibilityLabel={t('harness_wireless_adb')}
              >
                <Text className="font-displayBold text-labelLarge uppercase text-consolePage">{t('harness_wireless_adb')}</Text>
              </TouchableOpacity>
              {messages.length > 0 ? (
                <TouchableOpacity
                  className="mt-2 items-center rounded-m3xs border border-cyberCyan bg-cyberCyan py-2.5"
                  onPress={() => {
                    setOptionsOpen(false);
                    clearChat();
                  }}
                  accessibilityLabel={t('harness_clear')}
                >
                  <Text className="font-displayBold text-labelLarge uppercase text-consolePage">{t('harness_clear')}</Text>
                </TouchableOpacity>
              ) : null}
              <TouchableOpacity
                className="mt-2 items-center rounded-m3xs border border-cyberCyan bg-cyberCyan py-2.5"
                onPress={() => setOptionsOpen(false)}
                accessibilityLabel={t('concierge_web_close')}
              >
                <Text className="font-displayBold text-labelLarge uppercase text-consolePage">{t('concierge_web_close')}</Text>
              </TouchableOpacity>
            </SafeAreaView>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}
