/**
 * apps/android/screens/AccountScreens.tsx — the account surface: the
 * account panels (number, GURU wallet, plans), the encrypted-backups
 * section, the invite panel, and the paired-devices section — rendered
 * inside the header profile-modal (owner order 2026-12-20: the Account
 * TAB is REMOVED — 3-tab bar; the profile modal absorbs Invite/Backups/
 * Devices and hosts the direct re-entry field). Every moved body is
 * verbatim from App.tsx (hub-shell split 2026-11-29).
 *
 * @format
 */

import React, { useEffect, useState } from 'react';
import { I18nManager, Modal, Share, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  API_BASE,
  AuditModule,
  ConfirmSheet,
  InfoRow,
  Panel,
  PairedDevice,
  PrimaryButton,
  GhostButton,
  Row,
  fmtBytes,
  formatAccount,
  planCatalog,
  useM3,
  useStorage,
  type PlanEntry,
} from '../shared';
// The app's string lookup (localization scaffold, owner order 2026-12-21).
import { chevronFor, t } from '../i18n';
import { openInAppBrowser } from '../in-app-browser';
import { TelemetryModule } from '../shared';
import {
  PREF_TELEMETRY_CRASH,
  readUsageConsent,
  writeUsageConsent,
} from '../telemetry';
import { backupExpiryHoursLeft, formatGuruUsd, maskAccountTail, parseReferralFields } from '../apps';
import type { ConciergeTextSize } from '../concierge';

/** Row shape returned by POST /v1/backups/list (measured against the live
 * API 2026-11-20: created_at, device_label, kind, r2_key, size_bytes — there
 * is NO `id` field, so the R2 key is the list key). The r.78 wave
 * (2026-12-19) added expires_at: null for permanent (PRO) rows,
 * creation+72h for LITE ephemerals — a lapsed account still sees its
 * countdowns (listBackups is NOT plan-gated; the CTA is the funnel). */
type BackupRow = {
  r2_key?: string;
  device_label?: string | null;
  kind?: string | null;
  size_bytes: number;
  created_at?: string;
  expires_at?: string | null;
};

type PlanCatalogEntry = PlanEntry;

/** Plan detail bottom-sheet (owner-approved design 2026-12-20): tapping
 * a Plans row slides up the full pitch — features, price, term, the
 * honest no-auto-renewal line, and the plain-text buy direction (r.15:
 * the URL is TEXT, never a tappable payment link; the app takes no
 * payment). Same M3 modal bottom-sheet scaffold as ConfirmSheet:
 * slide-in, dimmed backdrop, backdrop tap closes. */
function PlanSheet({
  plan,
  onClose,
  onBeacon,
}: {
  plan: PlanCatalogEntry | null;
  onClose: () => void;
  /** Funnel beacon (admin handoff 2026-12-24): plan_view fires when the
   *  sheet OPENS — the app's #1 sales moment was invisible (0 rows). */
  onBeacon?: (name: string, detail?: string) => void;
}) {
  // plan_view on OPEN (not mount — the sheet renders null between opens;
  // keyed on the plan id so re-opening the same plan still counts).
  useEffect(() => {
    if (plan) onBeacon?.('plan_view', plan.id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plan, plan?.id]);
  if (!plan) return null;
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/60">
        <TouchableOpacity className="flex-1" onPress={onClose} accessibilityLabel={t('plan_sheet_a11y_dismiss')} />
        <SafeAreaView className="rounded-t-m3xl border-t border-cyberCyan bg-surfaceContainerLow px-5 pb-6 pt-4" edges={['bottom']}>
          <View className="mx-auto mb-4 h-1 w-8 rounded-full bg-consoleLine" />
          <Text className="font-display text-titleLarge uppercase text-consoleInk">{plan.label}</Text>
          <Text className="mt-1 font-display text-titleMedium text-cyberYellow">
            {t('plan_price_term', { price: plan.price, period: plan.period })}
          </Text>
          <View className="mt-3">
            {plan.features.map((f) => (
              <View key={f} className="flex-row items-start gap-2 py-0.5">
                <Text className="text-bodyMedium text-cyberCyan">▸</Text>
                <Text className="flex-1 text-bodyMedium text-consoleDim">{f}</Text>
              </View>
            ))}
          </View>
          <Text className="mt-3 text-bodySmall text-consoleFaint">
            {t('plan_sheet_no_renew')}
          </Text>
          <Text className="mt-2 mb-4 text-bodySmall text-consoleFaint">
            {t('plan_sheet_buy')}
          </Text>
          <TouchableOpacity
            className="mt-4 items-center rounded-m3xs border border-cyberCyan bg-consoleInset py-2.5"
            onPress={onClose}
            accessibilityLabel={t('plan_sheet_a11y_close')}
          >
            <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">{t('plan_sheet_close')}</Text>
          </TouchableOpacity>
        </SafeAreaView>
      </View>
    </Modal>
  );
}

export function AccountPanels({
  accountNumber,
  onAccountChange,
  guruBalance,
  planDays,
  textSize,
  onTextSizeChange,
  onOpenGuruTopUp,
  onUsageConsentChange,
  onBeacon,
  funnelEnabled,
  onOpenPricing,
}: {
  accountNumber: string;
  onAccountChange: (raw: string) => void;
  /** Real GURU balance (6-decimal GURU string from the header-chip
   * fetch) — null before the first fetch → dash, never a fake number. */
  guruBalance?: string | null;
  /** Real per-plan day lines — null before the first fetch, [] when no
   * plan is active (owner report 2026-12-20: the panel hardcoded "—"). */
  planDays?: { label: string; value: string }[] | null;
  /** The Concierge conversation text size (owner order 2027-01-01:
   *  "adjustable from ACCOUNT SETTINGS") — the Settings panel. */
  textSize?: ConciergeTextSize;
  onTextSizeChange?: (size: ConciergeTextSize) => void;
  /** Opens the in-app GURU Energy top-up screen (owner order 2027-01-01:
   *  crypto only — mobile users never leave the app to purchase GURU). */
  onOpenGuruTopUp?: () => void;
  /** Mirrors the usage-consent toggle into the app-wide beacon gate
   * (App.tsx usageConsentRef) so revocation is honored at once. */
  onUsageConsentChange?: (on: boolean) => void;
  /** Funnel beacons (admin handoff 2026-12-24): plan_view (PlanSheet
   *  open) + account_created (creation success) — consent-gated inside
   *  the app-wide sink, fires nothing while usage consent is off. */
  onBeacon?: (name: string, detail?: string) => void;
  /** The install-source funnel gate (funnel.ts): non-Play installs open
   *  the Pricing screen from the plan rows; Play-installed builds keep
   *  the PlanSheet + plain-text direction (as-is today). */
  funnelEnabled?: boolean;
  onOpenPricing?: () => void;
}) {
  const m3 = useM3(); // M3 scheme role values (tone colors)
  // Device storage is NOT read here anymore (owner order 2026-12-20:
  // wrong section) — the BackupsPanels' full StatFs panel owns it.
  // Telemetry consent state (posture A, owner rulings 2026-12-15):
  // two INDEPENDENT toggles, default OFF on every flavor, read from the
  // prefs at mount. Crash arming goes through the native module; usage
  // is JS-owned. Busy-dim discipline per the 2026-11-29 ruling.
  const [crashOn, setCrashOn] = useState(false);
  const [usageOn, setUsageOn] = useState(false);
  const [diagBusy, setDiagBusy] = useState<'' | 'crash' | 'usage'>('');

  useEffect(() => {
    (async () => {
      try {
        setCrashOn((await AuditModule?.getPref?.(PREF_TELEMETRY_CRASH)) === '1');
      } catch {}
      setUsageOn(await readUsageConsent());
    })();
  }, []);

  const toggleCrash = async () => {
    setDiagBusy('crash');
    try {
      if (crashOn) {
        await TelemetryModule?.disableCrashReporting?.();
        setCrashOn(false);
      } else {
        await TelemetryModule?.enableCrashReporting?.();
        setCrashOn(true);
      }
    } catch {}
    setDiagBusy('');
  };

  const toggleUsage = async () => {
    setDiagBusy('usage');
    await writeUsageConsent(!usageOn);
    setUsageOn(!usageOn);
    onUsageConsentChange?.(!usageOn);
    setDiagBusy('');
  };
  const [msg, setMsg] = useState('');
  const [ok, setOk] = useState(false);
  // The plan rows build from the ACTIVE dictionary at CALL time (the
  // localization scaffold: strings resolve per-locale, the shape and the
  // money law are jest-pinned via planCatalog()).
  const PLAN_CATALOG = planCatalog();
  // Open plan detail sheet (owner-approved 2026-12-20): null = closed.
  const [detailPlan, setDetailPlan] = useState<PlanCatalogEntry | null>(null);
  // Direct re-entry input (owner order 2026-12-20: the number field MUST
  // also be on the Account/Profile surface, not only the scan-sync panel).
  const [entryNumber, setEntryNumber] = useState('');
  // Switch-to-existing confirmation (owner report 2026-12-20: "i still
  // don't see HOW to change my account"): the re-entry field is
  // ALWAYS visible — with a stored number, adopting a DIFFERENT valid
  // number goes through a ConfirmSheet naming the consequence (the
  // wipe-incident ruling class: every consequential action gets a sheet).
  const [pendingDigits, setPendingDigits] = useState('');
  const [confirmSwitch, setConfirmSwitch] = useState(false);
  // Owner order 2026-12-27: with an account registered the raw input
  // hides behind a "Switch Account" button — this is its bottom sheet
  // (the instruction + the input + the switch action live IN the sheet).
  const [switchSheetOpen, setSwitchSheetOpen] = useState(false);
  // Direct re-entry (owner order 2026-12-20, made always-visible same
  // night after the owner could not find how to change accounts): adopt an
  // EXISTING number — digits-only after stripping, 16 required, fail-closed
  // with the same honest error text as the scan-sync path. Replacing a
  // STORED number requires the switch ConfirmSheet below; with none stored
  // it adopts directly.
  const useExistingAccount = () => {
    const digits = entryNumber.replace(/\D/g, '');
    if (!/^\d{16}$/.test(digits)) {
      setOk(false);
      setMsg(t('acc_invalid_16'));
      return;
    }
    if (accountNumber && digits !== accountNumber) {
      setPendingDigits(digits);
      setConfirmSwitch(true);
      return;
    }
    setEntryNumber('');
    setSwitchSheetOpen(false);
    onAccountChange(digits);
    setOk(true);
    setMsg(t('acc_connected'));
  };

  // r.15 (owner ruling 2026-12-15): NO tappable payment links in-app —
  // store policies ban direct links to outside payment. The direction is
  // PLAIN TEXT only (rendered below); the app never handles payment
  // details. The old openTopUp button + Linking died with the rail going
  // live.

  return (
    <View>
      {/* Owner order 2026-12-27: the screen no longer OPENS with the
          "A 16-digit account number" line — it renders only in the
          no-account state, where the framing actually onboards (with an
          account registered the screen leads with the number itself). */}
      {!accountNumber ? (
        <Text className="mb-4 text-bodyMedium text-pBody">
          {t('acc_intro')}
        </Text>
      ) : null}
      {!accountNumber ? (
        <CreateTopUpBlock accountNumber={accountNumber} onAccountChange={onAccountChange} onBeacon={onBeacon} />
      ) : null}
      <Panel title={t('acc_your_panel')}>
        {/* Real stored number (or "—" when none exists yet) — never a
            transplanted literal (F-Droid gates 5 + 9). Device storage
            moved OUT 2026-12-20 (owner: wrong place) — it was a strict
            subset duplicate of the Backups section's full
            Used/Free/Total StatFs panel, its natural home. */}
        <Row label={t('acc_number')} value={accountNumber ? formatAccount(accountNumber) : '—'} wide={Boolean(accountNumber)} />
        {/* Owner order 2026-12-27: with an account REGISTERED the raw
            input is GONE — a "Switch Account" button bottom-sheets the
            instruction + the input (the owner's bottom-sheet note: the
            UI underuses sheets). With NO account the direct input stays
            (the fresh user's create/enter path). Replacing a stored
            number stays gated by the switch ConfirmSheet — deliberate. */}
        {accountNumber ? (
          <PrimaryButton label={t('acc_switch_open')} onPress={() => setSwitchSheetOpen(true)} />
        ) : (
          <>
            <TextInput
              className="mt-2 rounded-m3xs border border-consoleLine bg-consoleInset px-3.5 py-2.5 font-mono text-bodyMedium text-consoleInk"
              placeholder={t('acc_entry_ph')}
              placeholderTextColor={m3.onSurfaceVariant}
              keyboardType="number-pad"
              autoCapitalize="none"
              autoCorrect={false}
              value={entryNumber}
              onChangeText={setEntryNumber}
            />
            <PrimaryButton label={t('acc_use_btn')} onPress={useExistingAccount} />
          </>
        )}
      </Panel>
      <Text className="mb-4 mt-2 text-bodySmall text-pFaint">
        {accountNumber ? t('acc_note_saved') : t('acc_note_none')}
      </Text>
      {msg ? (
        <Text className={'mb-4 text-bodySmall ' + (ok ? 'text-pOk' : 'text-pWarn')}>
          {msg}
        </Text>
      ) : null}
      {/* fdroid flavor: no billing surface ships in the app (r.14) — but
          the state is REAL, not free: accounts, plans, and balance live on
          the web, direction is plain text only (r.15/r.16, superseding the
          2026-11-13 everything-free posture now that billing is live). */}
      {/* r.16 truthful-fdroid (owner order 2026-12-20: "YES! on
          F-droid"): the REAL GURU balance + REAL plan state render
          on EVERY flavor — state display is not billing UI. The
          sales surfaces (Plans catalog, Create-new) stay on the
          appstore flavor. */}
      {/* GURU wallet panel (owner-approved split 2026-12-20): the
          balance in caps like USD, the EXACT USD mirror (µGURU = µUSD
          at the fixed 1 GURU = $1 peg — identical digits, point moved),
          and the spent-on clarifier — GURU is inference-only and never
          buys plan time (the unit-split ruling, 2026-11-26). Ruled OUT
          same night (owner: "WE DO NOT WANT THAT"): turn-by-turn spend
          history and any turn-price preview — no additional GURU
          details beyond these rows. */}
      <Panel title={t('acc_guru_panel')}>
        <Row label={t('acc_guru_balance')} value={guruBalance ? t('acc_guru_units', { balance: guruBalance }) : '—'} />
        <Row label={t('acc_guru_value')} value={guruBalance ? formatGuruUsd(guruBalance) : '—'} />
        {/* Owner order 2027-01-01: the in-app GURU Energy top-up screen
            (crypto only — mobile users never leave the app to buy GURU). */}
        {accountNumber && onOpenGuruTopUp ? (
          <PrimaryButton label={t('concierge_topup_btn')} onPress={onOpenGuruTopUp} />
        ) : null}
      </Panel>
      {/* Owner orders 2026-12-27 + 2026-12-28: the spent-on line was a Row
          whose rate line broke TERRIBLY — it now renders as a small faded
          caption under the panel (peg form: 1.00 GURU = $1.00 USD — never
          parenthesized, explicit USD), the same class as the
          no-auto-renewal note below it (kept for transparency: GURU buys
          agent turns at the peg, never plan time). */}
      <Text className="mb-4 mt-2 text-bodySmall text-pFaint">
        {t('acc_guru_spent_label')}: {t('acc_guru_spent')}
      </Text>
      <Text className="mb-4 text-bodySmall text-pFaint">
        {t('acc_guru_note')}
      </Text>
      {/* Active plans + time remaining, one labeled line per plan
          (owner order 2026-12-20: labeled individually to avoid any
          confusion); null = not fetched, [] = fetched, none active. */}
      <Panel title={t('acc_plan_panel')}>
        {/* Owner review 2026-12-20: individual labeled rows per active
            plan — Current plan + Time remaining, no confusion. */}
        {planDays && planDays.length > 0
          ? planDays.flatMap((p) => [
              <Row key={`${p.label}-plan`} label={t('acc_current_plan')} value={p.label} />,
              <Row key={`${p.label}-time`} label={t('acc_time_remaining')} value={p.value} />,
            ])
          : <Row label={t('acc_active_plans')} value={planDays ? t('acc_none_yet') : '—'} />}
      </Panel>
      <Text className="mb-4 mt-2 text-bodySmall text-pFaint">
        {t('acc_plan_time_note')}
      </Text>
      {/* FLAVOR CONVERGENCE (owner ruling 2026-12-20 late — AGENTS.md
          payments section): the fdroid flavor gates NOTHING — these
          surfaces render identically on BOTH builds; never fork a
          feature by flavor again. */}
        {/* Plan catalog, decluttered (owner order 2026-12-20: the
            per-plan feature lists were cluttering the screen): one row
            per plan — name, price, term. Feature details live on the
            web pricing page (plain-text direction, r.15 — the app never
            ships billing or tappable payment links). */}
        <Panel title={t('acc_plans_panel')}>
          {PLAN_CATALOG.map((plan) => (
            <TouchableOpacity
              key={plan.id}
              onPress={() => {
                if (funnelEnabled && onOpenPricing) onOpenPricing();
                else setDetailPlan(plan);
              }}
              accessibilityLabel={t('plan_a11y_details', { label: plan.label })}
              className="flex-row items-center"
            >
              <View className="flex-1">
                <Row label={plan.label} value={t('plan_price_term', { price: plan.price, period: plan.period })} />
              </View>
              {/* Clickable affordance (owner review 2026-12-20): the M3
                  list chevron signals the row opens a detail sheet.
                  EXPLICIT flex-row (regression fix 2026-12-20: the
                  bare-touchable column layout let the chevron swallow
                  the row on-device — labels vanished, chevrons only). */}
              <Text className="text-titleMedium text-cyberCyan" style={{ paddingStart: 4 }}>{chevronFor(I18nManager.isRTL)}</Text>
            </TouchableOpacity>
          ))}
        </Panel>
      {/* Diagnostics & privacy (telemetry posture A, owner rulings
          2026-12-15): renders on EVERY flavor — the consent gate, not
          the build, is the control. Both toggles are independent,
          reversible, and OFF by default; crash reports arm the native
          SDK immediately, usage statistics gate the first-party beacon
          (no identifiers — the server derives the same anonymous hash it
          uses for the website). */}
      {/* Owner order 2027-01-01: the Concierge conversation text size is
          adjustable from Account settings (default medium = 16px — a
          little larger than the old 14px bodyMedium). */}
      <Panel title={t('acc_settings_panel')}>
        <Text className="mb-2 text-bodyMedium text-consoleInk">{t('acc_text_size')}</Text>
        <View className="flex-row gap-2">
          {(['small', 'medium', 'large'] as const).map((size) => {
            const active = (textSize ?? 'medium') === size;
            const label =
              size === 'small'
                ? t('acc_text_size_small')
                : size === 'medium'
                  ? t('acc_text_size_medium')
                  : t('acc_text_size_large');
            return (
              <TouchableOpacity
                key={size}
                className={`flex-1 items-center rounded-m3xs border py-2.5 ${active ? 'border-cyberYellow bg-cyberYellow' : 'border-cyberCyan bg-consoleInset'}`}
                onPress={() => onTextSizeChange?.(size)}
                accessibilityLabel={label}
                accessibilityState={{ selected: active }}
              >
                <Text className={`font-mono text-labelLarge font-bold uppercase ${active ? 'text-consolePage' : 'text-cyberCyan'}`}>
                  {label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </Panel>
      <Panel title={t('diag_panel')}>
        <TouchableOpacity
          className={`flex-row items-center justify-between py-2 ${diagBusy === 'crash' ? 'opacity-50' : ''}`}
          onPress={() => { void toggleCrash(); }}
          disabled={diagBusy !== ''}
          accessibilityLabel={t('diag_a11y_crash')}
          accessibilityRole="switch"
          accessibilityState={{ checked: crashOn }}
        >
          <Text className="flex-1 text-bodyMedium text-consoleInk">{t('diag_crash')}</Text>
          <Text className="font-mono text-labelLarge font-bold uppercase" style={{ color: crashOn ? m3.primary : m3.outline }}>
            {diagBusy === 'crash' ? '…' : crashOn ? t('diag_on') : t('diag_off')}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          className={`flex-row items-center justify-between py-2 ${diagBusy === 'usage' ? 'opacity-50' : ''}`}
          onPress={() => { void toggleUsage(); }}
          disabled={diagBusy !== ''}
          accessibilityLabel={t('diag_a11y_usage')}
          accessibilityRole="switch"
          accessibilityState={{ checked: usageOn }}
        >
          <Text className="flex-1 text-bodyMedium text-consoleInk">{t('diag_usage')}</Text>
          <Text className="font-mono text-labelLarge font-bold uppercase" style={{ color: usageOn ? m3.primary : m3.outline }}>
            {diagBusy === 'usage' ? '…' : usageOn ? t('diag_on') : t('diag_off')}
          </Text>
        </TouchableOpacity>
        <Text className="mb-1 mt-1 text-bodySmall text-consoleDim">
          {t('diag_note_a')}
          <Text
            className="text-bodySmall font-medium text-cyberCyan"
            onPress={() => openInAppBrowser('https://rootmyandroid.com/privacy')}
          >
            {t('diag_privacy_link')}
          </Text>
          {t('diag_note_b')}
        </Text>
      </Panel>
      <PlanSheet plan={detailPlan} onClose={() => setDetailPlan(null)} onBeacon={onBeacon} />
      {/* Create-new-account gate (owner incident 2026-12-20: the button
          fired instantly and replaced the stored number with NO warning).
          The old account is NOT deleted — it stays on our servers — but
          this device loses access to it unless the number is written down. */}
      {/* Switch Account bottom sheet (owner order 2026-12-27): the raw
          re-entry input no longer clutters the registered state — the
          button opens THIS sheet carrying the credential warning + the
          input + the switch action; the ConfirmSheet consequence gate
          still fires on a valid different number (useExistingAccount
          routes it). */}
      {switchSheetOpen && (
        <Modal visible transparent animationType="slide" onRequestClose={() => setSwitchSheetOpen(false)}>
          <View className="flex-1 justify-end bg-black/60">
            <TouchableOpacity
              className="flex-1"
              onPress={() => setSwitchSheetOpen(false)}
              accessibilityLabel={t('confirm_a11y_dismiss')}
            />
            <SafeAreaView className="rounded-t-m3xl border-t border-cyberCyan bg-surfaceContainerLow px-5 pb-6 pt-4" edges={['bottom']}>
              <View className="mx-auto mb-4 h-1 w-8 rounded-full bg-consoleLine" />
              <Text className="font-display text-titleLarge uppercase text-consoleInk">{t('acc_switch_title')}</Text>
              <Text className="mt-2 text-bodyMedium text-consoleBody">{t('acc_note_saved')}</Text>
              <TextInput
                className="mt-4 rounded-m3xs border border-consoleLine bg-consoleInset px-3.5 py-2.5 font-mono text-bodyMedium text-consoleInk"
                placeholder={t('acc_entry_ph_saved')}
                placeholderTextColor={m3.onSurfaceVariant}
                keyboardType="number-pad"
                autoCapitalize="none"
                autoCorrect={false}
                value={entryNumber}
                onChangeText={setEntryNumber}
              />
              <View className="mt-4 flex-row gap-3">
                <TouchableOpacity
                  className="flex-1 items-center rounded-m3xs border border-cyberCyan bg-consoleInset py-2.5"
                  onPress={() => setSwitchSheetOpen(false)}
                  accessibilityLabel={t('confirm_a11y_cancel')}
                >
                  <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">{t('confirm_cancel')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  className="flex-1 items-center rounded-m3xs border border-cyberYellow bg-cyberYellow py-2.5"
                  onPress={useExistingAccount}
                  accessibilityLabel={t('confirm_a11y_cancel')}
                >
                  <Text className="font-displayBold text-labelLarge uppercase text-consolePage">{t('acc_switch_btn')}</Text>
                </TouchableOpacity>
              </View>
            </SafeAreaView>
          </View>
        </Modal>
      )}
      {/* Switch-to-existing confirmation (owner report 2026-12-20):
          adopting a different number with one stored is gated — the
          consequence named, reversible by the same field. */}
      {confirmSwitch && (
        <ConfirmSheet
          title={t('acc_switch_title')}
          message={t('acc_switch_msg', { from: maskAccountTail(accountNumber ?? '') })}
          confirmLabel={t('acc_switch_confirm')}
          onCancel={() => {
            setConfirmSwitch(false);
            setPendingDigits('');
          }}
          onConfirm={() => {
            setConfirmSwitch(false);
            setSwitchSheetOpen(false);
            setEntryNumber('');
            onAccountChange(pendingDigits);
            setPendingDigits('');
            setOk(true);
            setMsg(t('acc_connected'));
          }}
        />
      )}
    </View>
  );
}

/**
 * The create + top-up block (owner order 2026-12-27): POSITIONAL — the
 * FIRST section of the account surface when NO account is signed in (the
 * fresh user's primary action), the LAST section of the modal when one
 * is (a signed-in user is not invited to make a new account mid-screen;
 * App.tsx renders it after About). Owns its whole create flow: the
 * confirm gate (owner incident 2026-12-20 — every consequential action
 * gets a ConfirmSheet), the POST, the feedback line, the funnel beacon.
 */
export function CreateTopUpBlock({
  accountNumber,
  onAccountChange,
  onBeacon,
}: {
  accountNumber: string | null;
  onAccountChange: (digits: string) => void;
  onBeacon?: (name: string) => void;
}) {
  const [busy, setBusy] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [msg, setMsg] = useState('');
  const [ok, setOk] = useState(true);

  const createAccount = async () => {
    if (busy) return;
    setBusy(true);
    setMsg('');
    try {
      const res = await fetch(`${API_BASE}/accounts`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{}',
      });
      const body = await res.json().catch(() => null);
      if (res.ok && body?.account_number) {
        onAccountChange(String(body.account_number).replace(/\s/g, ''));
        setOk(true);
        setMsg(t('acc_created'));
        // Funnel junction beacon (admin handoff 2026-12-24): the app-side
        // dimensioned account_created row — the server's own events row
        // (source=server) counts the same creation without dimensions.
        onBeacon?.('account_created');
      } else {
        setOk(false);
        setMsg(body?.error || t('acc_create_failed'));
      }
    } catch {
      setOk(false);
      setMsg(t('acc_network'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View>
      <Text className="mb-4 mt-2 text-bodySmall text-pFaint">
        {t('acc_pricing_note')}
      </Text>
      <GhostButton label={busy ? t('acc_creating') : t('acc_create_new')} onPress={() => setConfirmOpen(true)} />
      <Text className="mt-2 mb-4 text-bodySmall text-pFaint">
        {t('acc_topup_short')}
      </Text>
      <InfoRow title={t('acc_topup_title')} body={t('acc_topup_note')} />
      {msg ? (
        <Text className={'mt-1 text-bodySmall ' + (ok ? 'text-pOk' : 'text-pWarn')}>
          {msg}
        </Text>
      ) : null}
      {confirmOpen && (
        <ConfirmSheet
          title={t('acc_replace_title')}
          message={
            accountNumber
              ? t('acc_replace_msg_saved', { tail: maskAccountTail(accountNumber) })
              : t('acc_replace_msg_fresh')
          }
          confirmLabel={t('acc_replace_confirm')}
          onCancel={() => setConfirmOpen(false)}
          onConfirm={() => {
            setConfirmOpen(false);
            void createAccount();
          }}
        />
      )}
    </View>
  );
}

/**
 * Backups: the payload (the backup-audit snapshot) is serialized and
 * encrypted with the Keystore-held AES-256-GCM key (AuditModule
 * .encryptBackup) BEFORE it leaves the app; the API stores only the
 * ciphertext in R2 (POST /v1/backups). The list comes back from
 * POST /v1/backups/list.
 */
export function BackupsPanels({ accountNumber }: { accountNumber: string }) {
  const storage = useStorage();
  const [backups, setBackups] = useState<BackupRow[]>([]);
  const [used, setUsed] = useState<number | null>(null);
  const [limit, setLimit] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [ok, setOk] = useState(false);

  const refresh = async (account: string) => {
    const res = await fetch(`${API_BASE}/backups/list`, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ account_number: account }),
    });
    const body = await res.json().catch(() => null);
    if (res.ok && body?.ok) {
      setBackups(Array.isArray(body.backups) ? body.backups : []);
      setUsed(typeof body.used_bytes === 'number' ? body.used_bytes : null);
      setLimit(typeof body.limit_bytes === 'number' ? body.limit_bytes : null);
    }
  };

  useEffect(() => {
    if (!/^\d{16}$/.test(accountNumber)) return;
    refresh(accountNumber).catch(() => {});
  }, [accountNumber]);

  const runBackup = async () => {
    if (busy) return;
    const account = accountNumber.replace(/\s/g, '');
    if (!/^\d{16}$/.test(account)) {
      setOk(false);
      setMsg(t('backups_need_account'));
      return;
    }
    setBusy(true);
    setMsg('');
    try {
      const snapshot = await AuditModule.collectBackupAudit();
      const plaintext = JSON.stringify({ kind: 'backup', captured_at: new Date().toISOString(), snapshot });
      const enc = await AuditModule.encryptBackup(plaintext);
      const res = await fetch(`${API_BASE}/backups`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          account_number: account,
          device_label: await AuditModule.getDeviceName(),
          kind: 'backup',
          size_bytes: enc.size_bytes,
          data: enc.data_b64,
        }),
      });
      const body = await res.json().catch(() => null);
      if (res.ok) {
        setOk(true);
        setMsg(t('backups_stored'));
        await refresh(account);
      } else {
        setOk(false);
        setMsg(body?.error === 'storage_limit' ? t('backups_limit') : body?.error || t('backups_upload_failed'));
      }
    } catch (e: any) {
      setOk(false);
      setMsg(e?.message || t('backups_failed'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View>
      <InfoRow title={t('backups_sheet_title')} body={t('backups_intro')} />
      <Panel title={t('backups_storage_panel')}>
        {/* Real StatFs figures (AuditModule.getStorage) — "—" until the
            read lands, never a transplanted placeholder (gate 5). */}
        <Row label={t('backups_used')} value={storage ? fmtBytes(storage.used_bytes) : '—'} />
        <Row label={t('backups_free')} value={storage ? fmtBytes(storage.free_bytes) : '—'} />
        <Row label={t('backups_total')} value={storage ? fmtBytes(storage.total_bytes) : '—'} />
      </Panel>
      <Panel title={t('backups_panel', { n: backups.length })}>
        {used !== null ? (
          <Row
            label={t('backups_account_storage')}
            value={limit !== null ? t('backups_used_of', { used: fmtBytes(used), limit: fmtBytes(limit) }) : fmtBytes(used)}
          />
        ) : null}
        {backups.length === 0 ? (
          <Text className="py-1 text-bodyMedium text-consoleDim">
            {t('backups_empty')}
          </Text>
        ) : (
          backups.map((b, i) => {
            const expiry = backupExpiryHoursLeft(b.expires_at);
            return (
              <View key={b.r2_key || String(i)} className="flex-row items-center py-2">
                <View className="flex-1">
                  <Text className="text-bodyLarge font-medium text-consoleInk">
                    {b.device_label || t('backups_this_device')}
                  </Text>
                  <Text className="mt-0.5 text-bodySmall text-consoleDim">
                    {`${t('backups_meta_size', { size: fmtBytes(b.size_bytes) })}${b.created_at ? t('backups_meta_date', { date: new Date(b.created_at).toLocaleDateString() }) : ''}${expiry !== null ? t('backups_meta_expiry', { h: expiry }) : ''}`}
                  </Text>
                </View>
              </View>
            );
          })
        )}
      </Panel>
      <PrimaryButton label={busy ? t('backups_encrypting') : t('backups_new')} onPress={runBackup} />
      {msg ? (
        <Text className={'mt-2 mb-4 text-bodySmall ' + (ok ? 'text-pOk' : 'text-pWarn')}>
          {msg}
        </Text>
      ) : null}
    </View>
  );
}

/** r.38/r.79: the Invite card (referral handoff §4). Self-fetches the
 * referral fields off the account wire (GET /v1/accounts/{n}) — the same
 * panel-local pattern as BackupsPanels. No card while referral_code is
 * null (fail-closed: the API returns null while the salt is unset).
 * Nothing drives traffic here yet. */
export function InvitePanel({ accountNumber }: { accountNumber: string }) {
  const [fields, setFields] = useState<{ code: string; earned: string } | null>(null);

  useEffect(() => {
    if (!/^\d{16}$/.test(accountNumber)) return;
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/accounts/${accountNumber}`);
        const body = await res.json().catch(() => null);
        setFields(parseReferralFields(body));
      } catch {
        // offline/failure: no card — never a placeholder code
      }
    })();
  }, [accountNumber]);

  if (fields === null) return null;

  const share = () => {
    const link = `https://rootmyandroid.com/r/${fields.code}`;
    Share.share({ message: t('invite_share_msg', { code: fields.code, link }) }).catch(() => {});
  };

  return (
    <Panel title={t('invite_panel')}>
      <Row label={t('invite_code')} value={fields.code} />
      <Row label={t('invite_earned')} value={t('invite_earned_units', { earned: fields.earned })} />
      <InfoRow title={t('invite_panel')} body={t('invite_note')} />
      <View className="mt-2">
        <GhostButton label={t('invite_share')} onPress={share} />
      </View>
    </Panel>
  );
}

export function DevicesPanels({ devices, onPair, onRemove }: { devices: PairedDevice[]; onPair: () => void; onRemove: (id: string) => void }) {
  const m3 = useM3(); // M3 scheme role values (tone colors)
  return (
    <View>
      <InfoRow title={t('devices_panel', { n: devices.length })} body={t('devices_intro')} />
      <Panel title={t('devices_panel', { n: devices.length })}>
        {devices.length === 0 ? (
          <Text className="py-1 text-bodyMedium text-consoleDim">
            {t('devices_empty')}
          </Text>
        ) : (
          devices.map((d) => (
            <View key={d.id} className="flex-row items-center py-2">
              <View className="flex-1">
                <Text className="text-bodyLarge font-medium text-consoleInk">{d.label}</Text>
                <Text className="mt-0.5 text-bodySmall text-consoleDim">
                  {t('devices_paired_at', { date: new Date(d.paired_at).toLocaleDateString() })}
                </Text>
              </View>
              <TouchableOpacity className="px-2 py-1" onPress={() => onRemove(d.id)}>
                <Text className="font-mono text-labelLarge font-bold uppercase" style={{ color: m3.warn }}>
                  {t('devices_remove')}
                </Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </Panel>
      <PrimaryButton label={t('devices_pair_new')} onPress={onPair} />
      <Text className="mt-2 mb-4 text-bodySmall text-pFaint">
        {t('devices_note')}
      </Text>
    </View>
  );
}


