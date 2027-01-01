/**
 * apps/android/screens/PricingScreen.tsx — the scan-report funnel's
 * Pricing screen (owner rulings 2026-12-30: "PRICING SCREEN WITH ALL 4
 * OPTIONS", "FEWER SCREENS THE BETTER, DIRECT PAYPAL BUTTONS ARE IDEAL",
 * "THIS PAGE SHOULD BE LINKED TO DIRECTLY FROM THE FREE SCAN REPORT",
 * "PRIORITIZE CREDIT CARD + PAYPAL (SAME AS THE PAYMENT COMPONENT ON
 * WEB)", "PLEASE USE PAYPAL 'BEST PRACTICES'").
 *
 * Reachable ONLY on non-Play installs (F-Droid + direct APK — the
 * funnelEnabled gate in App.tsx; Play-installed builds keep the
 * plain-text direction and never open this screen). All four plans render
 * in the planCatalog() order (Rootz LITE, Rootz PRO, Guardian Angel
 * LITE, Guardian Angel PRO — the ROOTZ-FIRST law) with a DIRECT PayPal
 * button per plan (no PlanSheet interstitial).
 *
 * Checkout = the api's PayPal Orders v2 rail (verified contract,
 * rootmyandroid-api/src/index.js:2271-2311): POST
 * /v1/billing/paypal/checkout { account_number, plan } → order_id +
 * approve_url; the pending order is stored in prefs (funnel.ts
 * PendingOrder) and approve_url opens in the browser via the native
 * ACTION_VIEW intent (Linking.openURL — never a dead webview). The return
 * detection (GET /v1/billing/paypal/order/{id} + capture) lives in
 * App.tsx (the account-screen / foreground check → PaymentSheet below).
 *
 * @format
 */

import React, { useState } from 'react';
import { Linking, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  AuditModule,
  GhostButton,
  Panel,
  PREF_PENDING_ORDER,
  PrimaryButton,
  planCatalog,
  type PlanEntry,
} from '../shared';
import { t } from '../i18n';
import { GuaranteeSeal } from '../GuaranteeSeal';
import {
  apiPlanIdOf,
  serializePendingOrder,
  startPaypalCheckout,
} from '../funnel';

/** Insert a line break after the em-dash separator so the feature's
 *  description starts on its own line (owner order 2027-01-01: "please
 *  use a line-break after the `--` on each line, so that wrapping can
 *  look more natural"). */
function featureBreak(f: string): string {
  return f.replace(/ — /, ' —\n').replace(/——/, '——\n');
}

export function PricingScreen({
  accountNumber,
  coverage,
  onOpenAccount,
  onOpenScan,
  onBeacon,
}: {
  accountNumber: string;
  /** Plan-catalog ids the account already covers ('current' | 'covered',
   *  apps.ts planCoverageOf) — a covered plan shows a state label instead
   *  of an enabled Upgrade button (owner order 2027-01-01). */
  coverage: Record<string, 'current' | 'covered'>;
  onOpenAccount: () => void;
  onOpenScan: () => void;
  onBeacon: (name: string, detail?: string) => void;
}) {
  const plans = planCatalog();
  const digits = accountNumber.replace(/\D/g, '');
  const hasAccount = /^\d{16}$/.test(digits);
  const [busy, setBusy] = useState('');
  const [msg, setMsg] = useState('');
  const [msgWarn, setMsgWarn] = useState(false);

  const buy = async (plan: PlanEntry) => {
    if (busy) return;
    if (!hasAccount) {
      setMsgWarn(true);
      setMsg(t('pricing_no_account'));
      return;
    }
    const apiPlan = apiPlanIdOf(plan.id);
    if (!apiPlan) {
      setMsgWarn(true);
      setMsg(t('pricing_err_start'));
      return;
    }
    setBusy(plan.id);
    setMsg('');
    // Funnel beacon (admin handoff 2026-12-30 §3): the buy CTA tap, keyed
    // on the app plan id (the plan_view / report_checkout_click keying).
    onBeacon('report_checkout_click', plan.id);
    try {
      // The fresh-checkout wire (funnel.ts startPaypalCheckout — the
      // expiry rule: every button re-runs checkout, a fresh order each
      // time; the approve_url is never persisted).
      const outcome = await startPaypalCheckout(digits, apiPlan, plan.label);
      if (!outcome.ok) {
        setMsgWarn(true);
        setMsg(
          outcome.kind === 'unavailable'
            ? t('pricing_err_unavailable')
            : outcome.kind === 'account'
              ? t('pricing_err_account')
              : outcome.kind === 'network'
                ? t('pricing_err_network')
                : t('pricing_err_start'),
        );
        return;
      }
      // PayPal best practice: the pending order id is stored locally at
      // checkout start — the return detection (App.tsx) polls the order
      // status / captures on the next foreground and never trusts the
      // browser redirect as truth. The PendingOrder stores NO approveUrl
      // (the expiry rule: a pending order re-runs checkout for a fresh
      // order; an old approval URL is never re-opened).
      try {
        await AuditModule?.setPref?.(
          PREF_PENDING_ORDER,
          serializePendingOrder({ ...outcome.checkout.pending, plan: plan.id }),
        );
      } catch {}
      setMsgWarn(false);
      setMsg(t('pricing_working'));
      // The native intent (ACTION_VIEW) — the browser / Custom Tab
      // approval flow; the api redirects the return to the web /account
      // (hardcoded return_url, index.js:2295-2296), the buyer returns to
      // the app and the account screen detects the payment.
      try {
        await Linking.openURL(outcome.checkout.approveUrl);
      } catch {
        setMsgWarn(true);
        setMsg(t('pricing_err_start'));
      }
    } catch {
      setMsgWarn(true);
      setMsg(t('pricing_err_network'));
    } finally {
      setBusy('');
    }
  };

  return (
    <View>
      <Text className="mb-4 text-bodyMedium text-pBody">{t('pricing_intro')}</Text>
      {/* The 14-day money-back guarantee (owner order 2027-01-01: at the
          top of the Plans page, just below the intro paragraph — the
          web GuaranteeSeal certificate twin). */}
      <View className="mb-4 flex-row items-center gap-3 rounded-m3xs border border-cyberCyan bg-surfaceContainerHigh px-4 py-3">
        <GuaranteeSeal size={64} color="#3DDC84" />
        <View className="flex-1">
          <Text className="font-displayBold text-labelLarge uppercase text-cyberCyan">
            {t('pricing_guarantee_title')}
          </Text>
          <Text className="mt-1 text-bodySmall text-consoleBody">
            {t('pricing_guarantee_note')}
          </Text>
        </View>
      </View>
      {!hasAccount ? (
        <Panel title={t('pricing_title')}>
          <Text className="mb-1 text-bodyMedium text-consoleBody">{t('pricing_no_account')}</Text>
          <PrimaryButton label={t('pricing_create_account')} onPress={onOpenAccount} />
          <GhostButton label={t('pricing_run_scan')} onPress={onOpenScan} />
        </Panel>
      ) : null}
      {plans.map((plan) => (
        // Extra vertical padding between the plan cards (owner order
        // 2027-01-01: "some more vertical padding between the plans, to
        // make them a bit more distinct") — the wrapper's mb-3 adds to
        // the Panel's own mb-4.
        <View key={plan.id} className="mb-3">
          <Panel title={plan.label}>
            <Text className="font-display text-titleLarge text-cyberYellow">
              {t('plan_price_term', { price: plan.price, period: plan.period })}
            </Text>
            <View className="mt-2">
              {plan.features.map((f) => (
                <View key={f} className="flex-row items-start gap-2 py-0.5">
                  <Text className="text-bodyMedium text-cyberCyan">▸</Text>
                  <Text className="flex-1 text-bodyMedium text-consoleBody">{featureBreak(f)}</Text>
                </View>
              ))}
            </View>
            {coverage[plan.id] ? (
              <View
                className="mt-3 items-center rounded-m3xs border border-cyberCyan bg-consoleInset py-3"
                accessibilityLabel={
                  coverage[plan.id] === 'current'
                    ? t('pricing_current_plan')
                    : t('pricing_covered_plan')
                }
              >
                <Text className="font-displayBold text-labelLarge uppercase tracking-[0.5px] text-cyberCyan">
                  {coverage[plan.id] === 'current'
                    ? t('pricing_current_plan')
                    : t('pricing_covered_plan')}
                </Text>
              </View>
            ) : (
              <TouchableOpacity
                className={`mt-3 items-center rounded-m3xs border py-3 ${
                  busy === plan.id
                    ? 'border-cyberYellow bg-cyberYellow opacity-50'
                    : 'border-cyberYellow bg-cyberYellow'
                }`}
                onPress={() => { void buy(plan); }}
                disabled={busy !== ''}
                accessibilityLabel={t('pricing_buy_btn', { label: plan.label, price: plan.price })}
              >
                <Text className="font-displayBold text-labelLarge uppercase tracking-[0.5px] text-consolePage">
                  {busy === plan.id
                    ? t('pricing_working')
                    : t(plan.id.endsWith('-pro') ? 'pricing_upgrade_pro' : 'pricing_upgrade_lite')}
                </Text>
              </TouchableOpacity>
            )}
          </Panel>
        </View>
      ))}
      {msg ? (
        <Text className={`mb-2 text-bodySmall ${msgWarn ? 'text-pDanger' : 'text-pDim'}`}>
          {msg}
        </Text>
      ) : null}
      <Panel title={t('pricing_pay_title')}>
        <Text className="text-bodyMedium font-medium text-consoleInk">{t('pricing_pay_note')}</Text>
        <Text className="mt-1 text-bodySmall text-consoleDim">{t('pricing_checkout_note')}</Text>
        <Text className="mt-1 text-bodySmall text-consoleFaint">{t('pricing_payee_note')}</Text>
      </Panel>
    </View>
  );
}

/** The PayPal return-detection bottom sheet (owner ruling 2026-12-30:
 *  "the account screen ... should be wired to detect a recent payment and
 *  then offer a clear notification, perhaps a bottom sheet"). House
 *  console bottom-sheet chrome (same Modal/slide/dim discipline as
 *  ConfirmSheet, never Alert.alert). */
export function PaymentSheet({
  kind,
  planLabel,
  days,
  onFinish,
  onDismiss,
}: {
  kind: 'confirmed' | 'pending' | 'error' | 'cancelled';
  planLabel?: string;
  days?: number;
  onFinish?: () => void;
  onDismiss: () => void;
}) {
  const title =
    kind === 'confirmed'
      ? t('pay_sheet_confirmed_title')
      : kind === 'pending'
        ? t('pay_sheet_pending_title')
        : kind === 'cancelled'
          ? t('pay_sheet_cancelled_title')
          : t('pay_sheet_error_title');
  const message =
    kind === 'confirmed'
      ? planLabel && days && days > 0
        ? t('pay_sheet_confirmed_msg', { plan: planLabel, days })
        : t('pay_sheet_confirmed_msg_plain')
      : kind === 'pending'
        ? t('pay_sheet_pending_msg')
        : kind === 'cancelled'
          ? t('pay_sheet_cancelled_msg')
          : t('pay_sheet_error');
  return (
    <View className="flex-1 justify-end bg-black/60">
      <TouchableOpacity className="flex-1" onPress={onDismiss} accessibilityLabel={t('confirm_a11y_dismiss')} />
      <SafeAreaView className="rounded-t-m3xl border-t border-cyberCyan bg-surfaceContainerLow px-5 pb-6 pt-4" edges={['bottom']}>
        <View className="mx-auto mb-4 h-1 w-8 rounded-full bg-consoleLine" />
        <Text className="font-display text-titleLarge uppercase text-consoleInk">{title}</Text>
        <Text className="mt-2 text-bodyMedium text-consoleBody">{message}</Text>
        {kind === 'pending' && onFinish ? (
          <PrimaryButton label={t('pay_sheet_finish')} onPress={onFinish} />
        ) : null}
        <TouchableOpacity
          className="mt-3 items-center rounded-m3xs border border-cyberCyan bg-consoleInset py-2.5"
          onPress={onDismiss}
          accessibilityLabel={t('pay_sheet_dismiss')}
        >
          <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">{t('pay_sheet_dismiss')}</Text>
        </TouchableOpacity>
      </SafeAreaView>
    </View>
  );
}
