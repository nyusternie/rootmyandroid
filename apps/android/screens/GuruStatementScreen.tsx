/**
 * apps/android/screens/GuruStatementScreen.tsx — the GURU History (owner
 * order 2026-12-28: "a detailed usage/billing statement for the users,
 * targeted when they click on GURU balance in the HEADER"; retitled
 * 'GURU History' same day). The platform's
 * FIRST ledger surface: the header chip (with an account signed in) opens
 * this full-screen modal instead of the Account modal — the profile icon
 * keeps the Account modal; the chip's 'Set up' state (no account) still
 * opens Account where creation lives.
 *
 * Data: POST /v1/guru {account_number} — the balance plus the last 20
 * guru_ledger rows (rootmyandroid-api src/lib/guru.js getGuruBalance; the
 * api caps the ledger at 20 rows, stated honestly on screen). Amounts are
 * integer µGURU strings on the wire; the pure parsers in apps.ts
 * (parseGuruStatement / ledgerClassOf / formatGuruDelta / statementWhen)
 * own every display decision — jest-pinned there, this file owns paint.
 *
 * Statement laws carried: the balance keeps its exact 6-decimal ledger
 * display with the USD mirror beside it (the /account panel's own pair);
 * the ledger's reference column is NEVER rendered (it carries payment ids
 * and other accounts' numbers — the account number IS the credential, the
 * /rewards masked-row law); the balance panel carries the TOP UP GURU
 * ENERGY button opening the in-app GURU Energy top-up screen (owner
 * order 2027-01-01: "when i click on the GURU balance, it brings up my
 * GURU HISTORY, but there is no path to get to the TOP-UP SCREEN FROM
 * HERE" — the crypto-only in-app screen; no website redirects).
 *
 * @format
 */

import React, { useCallback, useEffect, useState } from 'react';
import { AppState, Image, ScrollView, Text, TouchableOpacity, useColorScheme, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  API_BASE,
  Panel,
  PrimaryButton,
  Row,
  useM3,
} from '../shared';
import {
  GuruLedgerRow,
  LedgerClass,
  formatGuruBalance,
  formatGuruDelta,
  formatGuruUsd,
  ledgerClassOf,
  parseGuruStatement,
  statementWhen,
} from '../apps';
import { t } from '../i18n';
import patternDark from '../assets/pattern-dark.png';
import patternLight from '../assets/pattern-light.png';

/** The localized label for a row's ledger class. */
function classLabel(cls: LedgerClass): string {
  switch (cls) {
    case 'topup':
      return t('statement_row_topup');
    case 'turn_sage':
      return t('statement_row_sage');
    case 'turn_elder':
      return t('statement_row_elder');
    case 'referral':
      return t('statement_row_referral');
    case 'voucher':
      return t('statement_row_voucher');
    default:
      return t('statement_row_other');
  }
}

export function GuruStatementScreen({
  accountNumber,
  onClose,
  onOpenTopUp,
}: {
  accountNumber: string;
  onClose: () => void;
  /** Opens the in-app GURU Energy top-up screen (owner order 2027-01-01:
   *  the GURU History had no path to the top-up screen). */
  onOpenTopUp?: () => void;
}) {
  const m3 = useM3();
  const scheme = useColorScheme();
  const [rows, setRows] = useState<GuruLedgerRow[] | null>(null);
  const [balance, setBalance] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    if (busy || !/^\d{16}$/.test(accountNumber)) return;
    setBusy(true);
    setFailed(false);
    fetch(`${API_BASE}/guru`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ account_number: accountNumber }),
    })
      .then(res => (res.ok ? res.json() : null))
      .then(body => {
        const parsed = parseGuruStatement(body);
        if (parsed) {
          setRows(parsed.rows);
          setBalance(formatGuruBalance(parsed.balanceMicro));
        } else {
          setFailed(true);
        }
      })
      .catch(() => setFailed(true))
      .finally(() => setBusy(false));
  }, [accountNumber, busy]);

  // Load on open; the foreground AppState refetch heals a failed one-shot
  // (the account-chip refetch pattern).
  useEffect(() => {
    load();
    const sub = AppState.addEventListener('change', s => {
      if (s === 'active') load();
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [accountNumber]);

  return (
    <SafeAreaView className="flex-1 bg-pPage" edges={['top', 'bottom']}>
      {/* flat base + pattern (NO body gradient — owner order); the same
          modal chrome as the Account modal: the console header band + the
          neon bottom hairline. */}
      <Image
        source={scheme === 'dark' ? patternDark : patternLight}
        style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
        resizeMode="repeat"
      />
      <View className="flex-row items-center justify-between border-b border-consoleLine bg-surfaceContainer px-5 pb-3 pt-5">
        <Text className="font-display text-titleLarge uppercase text-consoleInk">{t('statement_title')}</Text>
        <TouchableOpacity className="px-3 py-2" onPress={onClose} accessibilityLabel={t('statement_a11y_close')}>
          <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">{t('account_done')}</Text>
        </TouchableOpacity>
        <View className="absolute bottom-0 left-0 right-0 h-[2px] flex-row">
          <View className="flex-1 bg-cyberYellow" />
          <View className="flex-1 bg-cyberCyan" />
          <View className="flex-1 bg-primary" />
        </View>
      </View>
      <ScrollView className="flex-1" contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 20, paddingBottom: 32 }}>
        {/* the balance block — the /account GURU panel's own rows, verbatim */}
        <Panel title={t('acc_guru_panel')}>
          <Row
            label={t('acc_guru_balance')}
            value={balance ? t('acc_guru_units', { balance }) : '—'}
          />
          <Row label={t('acc_guru_value')} value={balance ? formatGuruUsd(balance) : '—'} />
          <Text className="mt-2 text-bodySmall text-consoleDim">{t('acc_guru_spent')}</Text>
          {/* Owner order 2027-01-01: the GURU History's path to the in-app
              GURU Energy top-up screen (crypto only — the same PrimaryButton
              as the Account GURU panel). */}
          {onOpenTopUp ? (
            <PrimaryButton label={t('concierge_topup_btn')} onPress={onOpenTopUp} />
          ) : null}
        </Panel>

        <Panel title={t('statement_recent')}>
          {failed && rows === null ? (
            <>
              <Text className="text-bodyMedium text-consoleDim">{t('statement_load_failed')}</Text>
              <TouchableOpacity
                className="mt-3 items-center rounded-m3xs border border-cyberCyan bg-consoleInset px-4 py-2"
                style={busy ? { opacity: 0.5 } : null}
                disabled={busy}
                onPress={load}
                accessibilityLabel={t('statement_retry')}
              >
                <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">{t('statement_retry')}</Text>
              </TouchableOpacity>
            </>
          ) : rows === null ? (
            <Text className="text-bodyMedium text-consoleDim">{busy ? '…' : '—'}</Text>
          ) : rows.length === 0 ? (
            <Text className="text-bodyMedium text-consoleDim">{t('statement_empty')}</Text>
          ) : (
            <>
              {rows.map((row, i) => {
                const cls = ledgerClassOf(row);
                const charge = row.deltaMicro.startsWith('-');
                return (
                  <View key={i} className="py-2">
                    <View className="flex-row items-center justify-between">
                      <Text className="flex-1 pr-2 text-bodyMedium font-medium text-consoleInk">
                        {classLabel(cls)}
                      </Text>
                      <Text
                        className="text-bodyMedium font-medium"
                        style={{ color: charge ? m3.warn : m3.primary }}
                      >
                        {formatGuruDelta(row.deltaMicro)} GURU
                      </Text>
                    </View>
                    <View className="mt-0.5 flex-row items-center justify-between">
                      <Text className="font-mono text-labelSmall text-consoleFaint">{statementWhen(row.createdAtIso)}</Text>
                      <Text className="text-labelSmall text-consoleDim">
                        {t('statement_balance_after', { balance: formatGuruBalance(row.balanceAfterMicro) })}
                      </Text>
                    </View>
                  </View>
                );
              })}
              <Text className="mt-2 text-bodySmall text-consoleFaint">{t('statement_cap_note')}</Text>
            </>
          )}
        </Panel>

        {/* the standing GURU note — plain text, the web-only top-up law */}
        <Text className="mb-4 mt-2 text-bodySmall text-pFaint" selectable>
          {t('acc_guru_note')}
        </Text>
      </ScrollView>
    </SafeAreaView>
  );
}
