/**
 * apps/android/screens/GuruTopUpScreen.tsx — the in-app GURU Energy
 * top-up screen (owner order 2027-01-01: "I DO NOT WANT TO SEND MOBILE
 * USER TO OUR WEBSITE TO PURCHASE `GURU`, PLEASE CREATE A NEW 'GURU
 * TOP-UP' SCREEN, WITH CRYPTO ONLY" + "please set the NEW screen title
 * to 'GURU Energy'").
 *
 * The wire is the web /guru flow's own (apps/web/src/scripts/guru.ts):
 * POST /v1/billing/guru/payment { account_number, amount, pay_currency }
 * where amount is the integer µGURU string (funnel.ts amountMicroGuru —
 * minimum 1,000,000 = 1.00 GURU = $1.00, the open-top-up ruling
 * 2026-12-21: NO packs). The response is the whitelabel deposit data
 * (payment_id, pay_address, pay_amount, pay_currency, expires_at,
 * price_amount, price_currency) → the deposit sheet with the address,
 * the exact amount, the expiry and the BIP-21 OPEN WALLET button
 * (funnel.ts paymentUri). CRYPTO ONLY — there is no card rail on
 * NOWPayments (cards are PayPal-only, plan-time).
 *
 * @format
 */

import React, { useState } from 'react';
import { Linking, Modal, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Panel, Row, GhostButton, useM3 } from '../shared';
import { t } from '../i18n';
import { amountMicroGuru, paymentUri, startGuruTopUp, type CryptoCheckout } from '../funnel';

/** The common coins (the PricingScreen coin set — one-tap; the input
 *  stays the search for every other ticker). */
const CRYPTO_COINS: { ticker: string; label: string }[] = [
  { ticker: 'btc', label: 'Bitcoin (BTC)' },
  { ticker: 'xmr', label: 'Monero (XMR)' },
  { ticker: 'zec', label: 'Zcash (ZEC)' },
  { ticker: 'bch', label: 'Bitcoin Cash (BCH)' },
  { ticker: 'ltc', label: 'Litecoin (LTC)' },
];

export function GuruTopUpScreen({
  accountNumber,
  guruBalance,
  onOpenAccount,
  onBeacon,
}: {
  accountNumber: string;
  /** Real GURU balance off the App account-state fetch (null = no
   *  account / fetch pending or failed → dash, never a fake number). */
  guruBalance: string | null;
  onOpenAccount: () => void;
  onBeacon: (name: string, detail?: string) => void;
}) {
  const m3 = useM3();
  const digits = accountNumber.replace(/\D/g, '');
  const hasAccount = /^\d{16}$/.test(digits);
  const [amount, setAmount] = useState('');
  const [coinInput, setCoinInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [msgWarn, setMsgWarn] = useState(false);
  const [deposit, setDeposit] = useState<CryptoCheckout | null>(null);
  const [walletNote, setWalletNote] = useState('');

  const create = async (coinRaw: string) => {
    if (busy) return;
    if (!hasAccount) {
      setMsgWarn(true);
      setMsg(t('guru_topup_err_account'));
      return;
    }
    const micro = amountMicroGuru(amount);
    if (!micro) {
      setMsgWarn(true);
      setMsg(t('guru_topup_err_amount'));
      return;
    }
    const coin = String(coinRaw ?? '').trim().toLowerCase();
    if (!/^[a-z0-9]{2,20}$/.test(coin)) {
      setMsgWarn(true);
      setMsg(t('guru_topup_err_coin'));
      return;
    }
    setBusy(true);
    setMsgWarn(false);
    setMsg(t('pricing_crypto_working'));
    onBeacon('guru_topup_click', coin);
    try {
      const outcome = await startGuruTopUp(digits, micro, coin);
      if (!outcome.ok) {
        setMsgWarn(true);
        setMsg(
          outcome.kind === 'amount'
            ? t('guru_topup_err_amount')
            : outcome.kind === 'coin'
              ? t('guru_topup_err_coin')
              : outcome.kind === 'account'
                ? t('guru_topup_err_account')
                : outcome.kind === 'unavailable'
                  ? t('guru_topup_err_unavailable')
                  : outcome.kind === 'network'
                    ? t('pricing_err_network')
                    : t('guru_topup_err_fail'),
        );
        return;
      }
      setMsg('');
      setWalletNote('');
      setDeposit(outcome.checkout);
    } finally {
      setBusy(false);
    }
  };

  return (
    <View>
      <Panel title={t('guru_topup_balance')}>
        <Row
          label={t('acc_guru_balance')}
          value={guruBalance ? t('acc_guru_units', { balance: guruBalance }) : '—'}
        />
      </Panel>
      <Text className="mb-4 mt-2 text-bodySmall text-pFaint">{t('guru_topup_intro')}</Text>
      {!hasAccount ? (
        <View className="mb-4">
          <Text className="mb-2 text-bodyMedium text-consoleBody">{t('guru_topup_no_account')}</Text>
          <GhostButton label={t('guru_topup_open_account')} onPress={onOpenAccount} />
        </View>
      ) : (
        <>
          <Panel title={t('guru_topup_amount')}>
            <TextInput
              className="rounded-m3xs border border-consoleLine bg-consoleInset px-3.5 py-2.5 font-mono text-bodyMedium text-consoleInk"
              placeholder={t('guru_topup_amount_ph')}
              placeholderTextColor={m3.onSurfaceVariant}
              keyboardType="decimal-pad"
              autoCapitalize="none"
              autoCorrect={false}
              value={amount}
              onChangeText={setAmount}
              accessibilityLabel={t('guru_topup_amount')}
            />
          </Panel>
          <Panel title={t('pricing_crypto_pick')}>
            <View className="mb-3 flex-row flex-wrap gap-2">
              {CRYPTO_COINS.map((c) => (
                <TouchableOpacity
                  key={c.ticker}
                  className="min-h-[52px] w-[48%] items-center justify-center rounded-m3xs border border-cyberCyan bg-cyberCyan px-2 py-2"
                  onPress={() => void create(c.ticker)}
                  disabled={busy}
                  accessibilityLabel={c.label}
                >
                  <Text className="text-center font-displayBold text-labelLarge uppercase text-consolePage">
                    {c.label}
                  </Text>
                </TouchableOpacity>
              ))}
            </View>
            <TextInput
              className="mb-2 rounded-m3xs border border-consoleLine bg-consoleInset px-3.5 py-2.5 font-mono text-bodySmall text-consoleInk"
              placeholder={t('pricing_crypto_coin_ph')}
              placeholderTextColor={m3.onSurfaceVariant}
              autoCapitalize="none"
              autoCorrect={false}
              value={coinInput}
              onChangeText={setCoinInput}
              accessibilityLabel={t('pricing_crypto_coin_ph')}
            />
            <TouchableOpacity
              className={`items-center rounded-m3xs border border-cyberYellow bg-cyberYellow py-2.5 ${busy ? 'opacity-50' : ''}`}
              onPress={() => void create(coinInput)}
              disabled={busy}
              accessibilityLabel={t('guru_topup_create')}
            >
              <Text className="font-displayBold text-labelLarge uppercase text-consolePage">
                {busy ? t('pricing_crypto_working') : t('guru_topup_create')}
              </Text>
            </TouchableOpacity>
          </Panel>
          {msg ? (
            <Text className={`mt-2 text-bodySmall ${msgWarn ? 'text-pDanger' : 'text-pDim'}`}>
              {msg}
            </Text>
          ) : null}
        </>
      )}

      {/* The crypto deposit sheet: address + exact amount + expiry +
          the BIP-21 OPEN WALLET button (the PricingScreen sheet twin). */}
      {deposit ? (
        <Modal visible transparent animationType="slide" onRequestClose={() => setDeposit(null)}>
          <View className="flex-1 justify-end bg-black/60">
            <TouchableOpacity
              className="flex-1"
              onPress={() => setDeposit(null)}
              accessibilityLabel={t('confirm_a11y_dismiss')}
            />
            <SafeAreaView className="rounded-t-m3xl border-t border-cyberCyan bg-surfaceContainerLow px-5 pb-6 pt-4" edges={['bottom']}>
              <View className="mx-auto mb-4 h-1 w-8 rounded-full bg-consoleLine" />
              <Text className="mb-2 font-display text-titleLarge uppercase text-consoleInk">
                {t('guru_topup_title')}
              </Text>
              <Text className="mb-1 text-bodySmall text-consoleDim">{t('pricing_crypto_address')}</Text>
              <Text className="mb-2 font-mono text-bodyMedium text-cyberCyan" selectable>
                {deposit.payAddress}
              </Text>
              <Text className="mb-1 text-bodyMedium text-consoleInk" selectable>
                {`${t('pricing_crypto_amount')}: ${deposit.payAmount} ${deposit.payCurrency.toUpperCase()}${deposit.priceAmount ? ` (${deposit.priceAmount} ${deposit.priceCurrency.toUpperCase()})` : ''}`}
              </Text>
              {deposit.expiresAt ? (
                <Text className="mb-2 text-bodySmall text-consoleDim">
                  {`${t('pricing_crypto_expires')}: ${deposit.expiresAt}`}
                </Text>
              ) : null}
              <Text className="mb-3 text-bodySmall text-consoleDim">{t('guru_topup_note')}</Text>
              {(() => {
                const uri = paymentUri(deposit.payCurrency, deposit.payAddress, deposit.payAmount);
                if (!uri) return null;
                return (
                  <TouchableOpacity
                    className="mb-2 items-center rounded-m3xs border border-cyberYellow bg-cyberYellow py-3"
                    onPress={() => {
                      setWalletNote('');
                      Linking.openURL(uri).catch(() => {
                        setWalletNote(t('pricing_crypto_open_failed'));
                      });
                    }}
                    accessibilityLabel={t('pricing_crypto_open_wallet')}
                  >
                    <Text className="font-displayBold text-labelLarge uppercase text-consolePage">
                      {t('pricing_crypto_open_wallet')}
                    </Text>
                  </TouchableOpacity>
                );
              })()}
              {walletNote ? (
                <Text className="mb-2 text-bodySmall text-pDanger">{walletNote}</Text>
              ) : null}
              <TouchableOpacity
                className="items-center rounded-m3xs border border-cyberCyan bg-cyberCyan py-2.5"
                onPress={() => setDeposit(null)}
                accessibilityLabel={t('pricing_crypto_close')}
              >
                <Text className="font-displayBold text-labelLarge uppercase text-consolePage">
                  {t('pricing_crypto_close')}
                </Text>
              </TouchableOpacity>
            </SafeAreaView>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}
