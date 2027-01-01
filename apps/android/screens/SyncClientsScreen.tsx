/**
 * apps/android/screens/SyncClientsScreen.tsx — the secure-sync client
 * ceremony, the on-phone TAP UI for rooted devices (owner orders
 * 2026-12-22: "EVERY CLIENT requires DIRECT HUMAN APPROVAL ON THE
 * PHYSICAL DEVICE"). rootzd holds each unknown client PENDING behind
 * the 0600 approvals socket; this screen is the holder's decision
 * surface: Approve/Deny the pending asks, see every approved client,
 * arm the strict prompt policy (every connect re-asks, even known
 * clients), and FORGET all clients (the one-tap mass revoke). All ops
 * ride RootzdLaneModule over su — the module's chrome casts, the pure
 * parse in apps.ts (parseRootzdClients), never a guessed row. Deny is
 * direct (reversible — the client re-asks after the node's cooldown);
 * Approve + Forget ride ConfirmSheet with consequence copy (trust
 * extension / mass revoke); every async button disables + dims with
 * Working labels (owner ruling 2026-11-29); Alert.alert stays banned.
 *
 * @format
 */

import React, { useCallback, useEffect, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import {
  parseRootzdClients,
  parseRootzdSwitchOutcome,
  type RootzdClientsSummary,
} from '../apps';
import {
  BackRow,
  ConfirmSheet,
  Panel,
  RootzdLaneModule,
  Row,
  ScreenTitle,
  InfoRow,
  ensureNotificationPermission,
} from '../shared';
import toolsTitle from '../assets/tools-title.json';
import { t } from '../i18n';

export default function SyncClientsScreen({ onBack }: { onBack: () => void }) {
  const [summary, setSummary] = useState<RootzdClientsSummary | null>(null);
  const [unavailable, setUnavailable] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [busyMode, setBusyMode] = useState(false);
  const [busyForget, setBusyForget] = useState(false);
  const [outcome, setOutcome] = useState<{ ok: boolean; message: string } | null>(null);
  const [approveAsk, setApproveAsk] = useState<string | null>(null);
  const [forgetOpen, setForgetOpen] = useState(false);

  const refresh = useCallback(() => {
    Promise.resolve(RootzdLaneModule?.rootzdClientsList?.())
      .then((raw) => {
        const parsed = parseRootzdClients(String(raw ?? ''));
        setSummary(parsed);
        setUnavailable(parsed.ok ? null : parsed.raw || t('clients_unavailable'));
      })
      .catch((e: unknown) => {
        setSummary(null);
        setUnavailable(String((e as { message?: string })?.message ?? e ?? t('clients_unavailable')));
      });
  }, []);

  useEffect(() => {
    refresh();
  }, [refresh]);

  // The approval notification (RootzdNoticeReceiver) needs
  // POST_NOTIFICATIONS on Android 13+ — ask once when the screen opens.
  useEffect(() => {
    void ensureNotificationPermission();
  }, []);

  // A pending ask decays at 60 s (the node fail-closes its socket); the
  // seconds-left column goes stale between renders — a 5 s re-read keeps
  // the countdown + late expiries honest (the daemon sweeps every 5 s).
  useEffect(() => {
    if (!summary?.pending.length) return;
    const timer = setInterval(refresh, 5000);
    return () => clearInterval(timer);
  }, [summary?.pending.length, refresh]);

  const decide = (id: string, approve: boolean) => {
    setBusyId(id);
    setOutcome(null);
    Promise.resolve(RootzdLaneModule?.rootzdClientsDecide?.(id, approve))
      .then((raw) => {
        setOutcome(parseRootzdSwitchOutcome(String(raw ?? '')));
      })
      .catch((e: unknown) => {
        setOutcome({
          ok: false,
          message: String((e as { message?: string })?.message ?? e ?? t('clients_unavailable')),
        });
      })
      .finally(() => {
        setBusyId(null);
        refresh();
      });
  };

  const toggleMode = () => {
    if (!summary) return;
    setBusyMode(true);
    setOutcome(null);
    Promise.resolve(RootzdLaneModule?.rootzdClientsSetPromptMode?.(!summary.everyPrompt))
      .then((raw) => {
        setOutcome(parseRootzdSwitchOutcome(String(raw ?? '')));
      })
      .catch((e: unknown) => {
        setOutcome({
          ok: false,
          message: String((e as { message?: string })?.message ?? e ?? t('clients_unavailable')),
        });
      })
      .finally(() => {
        setBusyMode(false);
        refresh();
      });
  };

  const forgetAll = () => {
    setBusyForget(true);
    setOutcome(null);
    Promise.resolve(RootzdLaneModule?.rootzdClientsForget?.())
      .then((raw) => {
        setOutcome(parseRootzdSwitchOutcome(String(raw ?? '')));
      })
      .catch((e: unknown) => {
        setOutcome({
          ok: false,
          message: String((e as { message?: string })?.message ?? e ?? t('clients_unavailable')),
        });
      })
      .finally(() => {
        setBusyForget(false);
        refresh();
      });
  };

  return (
    <View>
      <ScreenTitle title={t('clients_title')} animation={toolsTitle} />
      <BackRow label={t('hub_title')} onBack={onBack} />
      <InfoRow title={t('clients_title')} body={t('clients_intro')} />
      {outcome ? (
        <Text
          className={'mb-2 text-bodySmall ' + (outcome.ok ? 'text-pOk' : 'text-pDanger')}
        >
          {outcome.ok ? `✓ ${outcome.message}` : `✗ ${outcome.message}`}
        </Text>
      ) : null}
      {unavailable ? (
        <Panel title={t('clients_unavailable_title')}>
          <Row label={t('clients_state')} value={unavailable} tone="warn" wide />
        </Panel>
      ) : summary ? (
        <View>
          {/* Pending asks — the trust centerpiece. Approve extends
              trust (ConfirmSheet: consequence named); Deny is direct —
              the client can re-ask after the node's cooldown. */}
          <Panel title={t('clients_pending_title')}>
            {summary.pending.length === 0 ? (
              <Text className="py-1 text-bodyMedium text-consoleDim">
                {t('clients_pending_empty')}
              </Text>
            ) : (
              summary.pending.map((c) => (
                <View key={c.id} className="py-2">
                  <Row label={t('clients_name')} value={c.name} />
                  <Row label={t('clients_type')} value={c.type} />
                  <Row label={t('clients_id')} value={c.id} />
                  <Row
                    label={t('clients_left')}
                    value={t('clients_left_val', { n: c.leftSec })}
                    tone={c.leftSec <= 10 ? 'warn' : undefined}
                  />
                  <View className="mt-2 flex-row gap-2">
                    <TouchableOpacity
                      className={`items-center rounded-m3xs border border-cyberYellow bg-cyberYellow px-4 py-2 ${busyId === c.id ? 'opacity-40' : ''}`}
                      onPress={() => setApproveAsk(c.id)}
                      disabled={busyId === c.id}
                    >
                      <Text className="font-displayBold text-labelLarge uppercase text-consolePage">
                        {busyId === c.id
                          ? t('clients_working')
                          : t('clients_approve')}
                      </Text>
                    </TouchableOpacity>
                    <TouchableOpacity
                      className={`items-center rounded-m3xs border border-error bg-consoleInset px-4 py-2 ${busyId === c.id ? 'opacity-40' : ''}`}
                      onPress={() => decide(c.id, false)}
                      disabled={busyId === c.id}
                    >
                      <Text className="font-mono text-labelLarge font-bold uppercase text-error">
                        {busyId === c.id
                          ? t('clients_working')
                          : t('clients_deny')}
                      </Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </Panel>
          {/* Approved clients — the on-device trust anchor, visible. */}
          <Panel title={t('clients_known_title')}>
            {summary.known.length === 0 ? (
              <Text className="py-1 text-bodyMedium text-consoleDim">
                {t('clients_known_empty')}
              </Text>
            ) : (
              summary.known.map((c) => (
                <View key={c.id} className="py-1.5">
                  <Row label={c.name} value={c.type} />
                  <Row label={t('clients_id')} value={c.id} />
                </View>
              ))
            )}
            {/* The strict policy (owner ruling 2026-12-22): arm it and
                even KNOWN clients re-ask on every connect. */}
            <Row
              label={t('clients_prompt_every')}
              value={summary.everyPrompt ? t('clients_on') : t('clients_off')}
              tone={summary.everyPrompt ? 'good' : undefined}
            />
            <Text className="mt-1 text-bodySmall text-consoleDim">
              {t('clients_prompt_every_desc')}
            </Text>
            <TouchableOpacity
              className={`mt-2 items-center rounded-m3xs border border-cyberCyan bg-consoleInset px-4 py-2 ${busyMode ? 'opacity-40' : ''}`}
              onPress={toggleMode}
              disabled={busyMode}
            >
              <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">
                {busyMode
                  ? t('clients_working')
                  : summary.everyPrompt
                    ? t('clients_prompt_restore')
                    : t('clients_prompt_arm')}
              </Text>
            </TouchableOpacity>
            <TouchableOpacity
              className={`mt-2 items-center rounded-m3xs border border-error bg-consoleInset px-4 py-2 ${busyForget || summary.known.length + summary.pending.length === 0 ? 'opacity-40' : ''}`}
              onPress={() => setForgetOpen(true)}
              disabled={busyForget || summary.known.length + summary.pending.length === 0}
            >
              <Text className="font-mono text-labelLarge font-bold uppercase text-error">
                {busyForget ? t('clients_working') : t('clients_forget')}
              </Text>
            </TouchableOpacity>
          </Panel>
        </View>
      ) : (
        <Panel title={t('clients_unavailable_title')}>
          <Text className="py-1 text-bodyMedium text-consoleDim">
            {t('clients_loading')}
          </Text>
        </Panel>
      )}
      {/* Approve = extending trust — the consequence is named before the
          tap lands (ConfirmSheet, never Alert.alert — house pattern). */}
      {approveAsk ? (
        <ConfirmSheet
          title={t('clients_approve_sheet_title')}
          message={t('clients_approve_sheet_msg', { name: approveAsk })}
          confirmLabel={t('clients_approve')}
          busy={busyId === approveAsk}
          onCancel={() => setApproveAsk(null)}
          onConfirm={() => {
            const id = approveAsk;
            setApproveAsk(null);
            decide(id, true);
          }}
        />
      ) : null}
      {/* Forget = the mass revoke — every known client wiped, every
          pending denied: all of them re-ask on their next connect. */}
      {forgetOpen ? (
        <ConfirmSheet
          title={t('clients_forget_sheet_title')}
          message={t('clients_forget_sheet_msg')}
          confirmLabel={t('clients_forget')}
          destructive
          busy={busyForget}
          onCancel={() => setForgetOpen(false)}
          onConfirm={() => {
            setForgetOpen(false);
            forgetAll();
          }}
        />
      ) : null}
    </View>
  );
}
