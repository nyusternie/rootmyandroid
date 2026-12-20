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
import { Linking, Modal, Share, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import {
  API_BASE,
  AuditModule,
  PLAN_CATALOG,
  ConfirmSheet,
  Panel,
  PairedDevice,
  PrimaryButton,
  GhostButton,
  Row,
  fmtBytes,
  formatAccount,
  useM3,
  useStorage,
} from '../shared';
import { TelemetryModule } from '../shared';
import {
  PREF_TELEMETRY_CRASH,
  readUsageConsent,
  writeUsageConsent,
} from '../telemetry';
import { backupExpiryHoursLeft, formatGuruUsd, maskAccountTail, parseReferralFields } from '../apps';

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

type PlanCatalogEntry = (typeof PLAN_CATALOG)[number];

/** Plan detail bottom-sheet (owner-approved design 2026-12-20): tapping
 * a Plans row slides up the full pitch — features, price, term, the
 * honest no-auto-renewal line, and the plain-text buy direction (r.15:
 * the URL is TEXT, never a tappable payment link; the app takes no
 * payment). Same M3 modal bottom-sheet scaffold as ConfirmSheet:
 * slide-in, dimmed backdrop, backdrop tap closes. */
function PlanSheet({ plan, onClose }: { plan: PlanCatalogEntry | null; onClose: () => void }) {
  const m3 = useM3();
  if (!plan) return null;
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View className="flex-1 justify-end bg-black/60">
        <TouchableOpacity className="flex-1" onPress={onClose} accessibilityLabel="Dismiss plan details" />
        <SafeAreaView className="rounded-t-m3xl bg-surfaceContainerLow px-5 pb-6 pt-4" edges={['bottom']}>
          <View className="mx-auto mb-4 h-1 w-8 rounded-full bg-outlineVariant" />
          <Text className="text-titleLarge text-onSurface">{plan.label}</Text>
          <Text className="mt-1 text-bodyMedium font-medium" style={{ color: m3.primary }}>
            {plan.price} / {plan.period}
          </Text>
          <View className="mt-3">
            {plan.features.map((f) => (
              <View key={f} className="flex-row items-start gap-2 py-0.5">
                <Text className="text-bodyMedium" style={{ color: m3.primary }}>•</Text>
                <Text className="flex-1 text-bodyMedium text-onSurfaceVariant">{f}</Text>
              </View>
            ))}
          </View>
          <Text className="mt-3 text-bodySmall text-outline">
            No auto-renewal — stack top-ups anytime.
          </Text>
          <Text className="mt-1 text-bodySmall text-outline">
            To buy: visit https://rootmyandroid.com/account
          </Text>
          <TouchableOpacity
            className="mt-4 items-center rounded-full border border-outline py-2.5"
            onPress={onClose}
            accessibilityLabel="Close plan details"
          >
            <Text className="text-labelLarge font-medium text-primary">Close</Text>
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
  onUsageConsentChange,
}: {
  accountNumber: string;
  onAccountChange: (raw: string) => void;
  /** Real GURU balance (6-decimal GURU string from the header-chip
   * fetch) — null before the first fetch → dash, never a fake number. */
  guruBalance?: string | null;
  /** Real per-plan day lines — null before the first fetch, [] when no
   * plan is active (owner report 2026-12-20: the panel hardcoded "—"). */
  planDays?: { label: string; value: string }[] | null;
  /** Mirrors the usage-consent toggle into the app-wide beacon gate
   * (App.tsx usageConsentRef) so revocation is honored at once. */
  onUsageConsentChange?: (on: boolean) => void;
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
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const [ok, setOk] = useState(false);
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
  // Create-new-account confirmation (owner incident 2026-12-20: the button
  // fired instantly and replaced the stored number with NO warning — every
  // consequential action gets a ConfirmSheet per the 2026-11-29 ruling).
  const [confirmNewAccount, setConfirmNewAccount] = useState(false);

  // Real account creation: POST /v1/accounts returns a fresh 16-digit
  // number (no email, no personal data). The number is the only credential
  // and cannot be recovered — it is stored on this device.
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
        setMsg('Account created. Write the number down — it cannot be recovered.');
      } else {
        setOk(false);
        setMsg(body?.error || 'Could not create an account. Try again.');
      }
    } catch {
      setOk(false);
      setMsg('Network error. Is the device online?');
    } finally {
      setBusy(false);
    }
  };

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
      setMsg('That does not look like a valid 16-digit account number.');
      return;
    }
    if (accountNumber && digits !== accountNumber) {
      setPendingDigits(digits);
      setConfirmSwitch(true);
      return;
    }
    setEntryNumber('');
    onAccountChange(digits);
    setOk(true);
    setMsg('Account connected.');
  };

  // r.15 (owner ruling 2026-12-15): NO tappable payment links in-app —
  // store policies ban direct links to outside payment. The direction is
  // PLAIN TEXT only (rendered below); the app never handles payment
  // details. The old openTopUp button + Linking died with the rail going
  // live.

  return (
    <View>
      <Text className="mb-4 text-bodyMedium text-onSurfaceVariant">
        A 16-digit account number — no email, no password, no personal data.
      </Text>
      <Panel title="Your account">
        {/* Real stored number (or "—" when none exists yet) — never a
            transplanted literal (F-Droid gates 5 + 9). Device storage
            moved OUT 2026-12-20 (owner: wrong place) — it was a strict
            subset duplicate of the Backups section's full
            Used/Free/Total StatFs panel, its natural home. */}
        <Row label="Account number" value={accountNumber ? formatAccount(accountNumber) : '—'} wide={Boolean(accountNumber)} />
        {/* Direct re-entry (owner order 2026-12-20): the number field
            lives here too, not only in the scan-sync panel. ALWAYS
            visible — replacing a stored number is gated by the switch
            ConfirmSheet (owner could not find how to change accounts;
            the gate keeps it deliberate). */}
        <>
          <TextInput
            className="mt-2 rounded-m3xs border border-outline px-3.5 py-2.5 font-mono text-bodyMedium text-onSurface"
            placeholder={accountNumber ? 'Enter a different 16-digit number' : '1234 5678 9012 3456'}
            placeholderTextColor={m3.onSurfaceVariant}
            keyboardType="number-pad"
            autoCapitalize="none"
            autoCorrect={false}
            value={entryNumber}
            onChangeText={setEntryNumber}
          />
          <PrimaryButton
            label={accountNumber ? 'Switch to this account' : 'Use this account'}
            onPress={useExistingAccount}
          />
        </>
      </Panel>
      <Text className="mb-3.5 mt-3.5 text-bodySmall text-outline">
        {accountNumber
          ? 'This number is the only credential — it cannot be recovered. It stays on this device.'
          : 'No account connected yet. Paste an existing 16-digit number above, or create one below.'}
      </Text>
      {msg ? (
        <Text className="mb-3 text-bodySmall" style={{ color: ok ? m3.primary : m3.warn }}>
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
      <Panel title="GURU balance">
        <Row label="GURU balance" value={guruBalance ? `${guruBalance} GURU` : '—'} />
        <Row label="Value" value={guruBalance ? formatGuruUsd(guruBalance) : '—'} />
        <Row label="Spent on" value="AI agent turns — Sage & The Elder (1 GURU = $1)" wide />
      </Panel>
      <Text className="mb-3.5 mt-1 text-bodySmall text-outline">
        No auto-renewal, no auto-charge — top up anytime at https://rootmyandroid.com/guru
      </Text>
      {/* Active plans + time remaining, one labeled line per plan
          (owner order 2026-12-20: labeled individually to avoid any
          confusion); null = not fetched, [] = fetched, none active. */}
      <Panel title="Plan time">
        {/* Owner review 2026-12-20: individual labeled rows per active
            plan — Current plan + Time remaining, no confusion. */}
        {planDays && planDays.length > 0
          ? planDays.flatMap((p) => [
              <Row key={`${p.label}-plan`} label="Current plan" value={p.label} />,
              <Row key={`${p.label}-time`} label="Time remaining" value={p.value} />,
            ])
          : <Row label="Active plans" value={planDays ? 'None yet' : '—'} />}
      </Panel>
      <Text className="mb-3.5 mt-1 text-bodySmall text-outline">
        Prepaid time — stack top-ups anytime, never auto-renews.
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
        <Panel title="Plans">
          {PLAN_CATALOG.map((plan) => (
            <TouchableOpacity
              key={plan.id}
              onPress={() => setDetailPlan(plan)}
              accessibilityLabel={`${plan.label} details`}
              className="flex-row items-center"
            >
              <View className="flex-1">
                <Row label={plan.label} value={`${plan.price} / ${plan.period}`} />
              </View>
              {/* Clickable affordance (owner review 2026-12-20): the M3
                  list chevron signals the row opens a detail sheet.
                  EXPLICIT flex-row (regression fix 2026-12-20: the
                  bare-touchable column layout let the chevron swallow
                  the row on-device — labels vanished, chevrons only). */}
              <Text className="pl-1 text-titleMedium text-outline">›</Text>
            </TouchableOpacity>
          ))}
        </Panel>
        <Text className="mb-3.5 mt-1 text-bodySmall text-outline">
          Compare plans and features: https://rootmyandroid.com/pricing
        </Text>
        <GhostButton label={busy ? 'Creating…' : 'Create new account'} onPress={() => setConfirmNewAccount(true)} />
        <Text className="mt-3.5 text-bodySmall text-outline">
          Top up on the web: visit https://rootmyandroid.com/account —
          plans are term-limited upgrades, add time whenever you like, no
            auto-renewal, no stored card. Your account number is the only
            credential. Keep it safe — it cannot be recovered.
          </Text>
      {/* Diagnostics & privacy (telemetry posture A, owner rulings
          2026-12-15): renders on EVERY flavor — the consent gate, not
          the build, is the control. Both toggles are independent,
          reversible, and OFF by default; crash reports arm the native
          SDK immediately, usage statistics gate the first-party beacon
          (no identifiers — the server derives the same anonymous hash it
          uses for the website). */}
      <Panel title="Diagnostics">
        <TouchableOpacity
          className={`flex-row items-center justify-between py-2 ${diagBusy === 'crash' ? 'opacity-50' : ''}`}
          onPress={() => { void toggleCrash(); }}
          disabled={diagBusy !== ''}
          accessibilityLabel="Toggle anonymous crash reports"
          accessibilityRole="switch"
          accessibilityState={{ checked: crashOn }}
        >
          <Text className="flex-1 text-bodyMedium text-onSurface">Crash reports</Text>
          <Text className="text-labelLarge font-medium" style={{ color: crashOn ? m3.primary : m3.outline }}>
            {diagBusy === 'crash' ? '…' : crashOn ? 'On' : 'Off'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          className={`flex-row items-center justify-between py-2 ${diagBusy === 'usage' ? 'opacity-50' : ''}`}
          onPress={() => { void toggleUsage(); }}
          disabled={diagBusy !== ''}
          accessibilityLabel="Toggle anonymous usage statistics"
          accessibilityRole="switch"
          accessibilityState={{ checked: usageOn }}
        >
          <Text className="flex-1 text-bodyMedium text-onSurface">Usage statistics</Text>
          <Text className="text-labelLarge font-medium" style={{ color: usageOn ? m3.primary : m3.outline }}>
            {diagBusy === 'usage' ? '…' : usageOn ? 'On' : 'Off'}
          </Text>
        </TouchableOpacity>
        <Text className="mb-1 mt-1 text-bodySmall text-onSurfaceVariant">
          Both are anonymous, off by default, and never include account numbers
          or device identifiers. See the{' '}
          <Text
            className="text-bodySmall font-medium text-primary"
            onPress={() => { try { Linking.openURL('https://rootmyandroid.com/privacy'); } catch {} }}
          >
            privacy policy
          </Text>{' '}
          for what is collected and how long it is kept.
        </Text>
      </Panel>
      <PlanSheet plan={detailPlan} onClose={() => setDetailPlan(null)} />
      {/* Create-new-account gate (owner incident 2026-12-20: the button
          fired instantly and replaced the stored number with NO warning).
          The old account is NOT deleted — it stays on our servers — but
          this device loses access to it unless the number is written down. */}
      {/* Switch-to-existing confirmation (owner report 2026-12-20):
          adopting a different number with one stored is gated — the
          consequence named, reversible by the same field. */}
      {confirmSwitch && (
        <ConfirmSheet
          title="Switch account?"
          message={`This switches this device from ${maskAccountTail(accountNumber ?? '')} to the new number. Your current account is NOT deleted — its plans, GURU balance, and devices stay on our servers, and you can switch back anytime by entering its number here again.`}
          confirmLabel="Switch account"
          onCancel={() => {
            setConfirmSwitch(false);
            setPendingDigits('');
          }}
          onConfirm={() => {
            setConfirmSwitch(false);
            setEntryNumber('');
            onAccountChange(pendingDigits);
            setPendingDigits('');
            setOk(true);
            setMsg('Account connected.');
          }}
        />
      )}
      {confirmNewAccount && (
        <ConfirmSheet
          title="Replace this account?"
          message={
            accountNumber
              ? `Creating a new account replaces the number stored on this device. Your current account ${maskAccountTail(accountNumber)} — with its plans, GURU balance, and devices — is NOT deleted, but this device can no longer reach it unless you write the number down first.`
              : 'A fresh 16-digit account number will be created and stored on this device. Write it down — it cannot be recovered.'
          }
          confirmLabel="Create new account"
          onCancel={() => setConfirmNewAccount(false)}
          onConfirm={() => {
            setConfirmNewAccount(false);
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
  const m3 = useM3(); // M3 scheme role values (tone colors)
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
      setMsg('Create or enter an account number first (Account → Create new account).');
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
        setMsg('Backup stored — encrypted on this device before upload.');
        await refresh(account);
      } else {
        setOk(false);
        setMsg(body?.error === 'storage_limit' ? 'Storage limit reached for this account.' : body?.error || 'Backup upload failed.');
      }
    } catch (e: any) {
      setOk(false);
      setMsg(e?.message || 'Backup failed on this device.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <View>
      <Text className="mb-4 text-bodyMedium text-onSurfaceVariant">
        Encrypted on this device with a key only you hold. We can't read or
        recover them. Open source under the MIT License — anyone can review
        the encryption at github.com/nyusternie/rootmyandroid.
      </Text>
      <Panel title="Device storage">
        {/* Real StatFs figures (AuditModule.getStorage) — "—" until the
            read lands, never a transplanted placeholder (gate 5). */}
        <Row label="Used" value={storage ? fmtBytes(storage.used_bytes) : '—'} />
        <Row label="Free" value={storage ? fmtBytes(storage.free_bytes) : '—'} />
        <Row label="Total" value={storage ? fmtBytes(storage.total_bytes) : '—'} />
      </Panel>
      <Panel title={`Backups (${backups.length})`}>
        {used !== null ? (
          <Row label="Account storage" value={`${fmtBytes(used)}${limit ? ` of ${fmtBytes(limit)}` : ''}`} />
        ) : null}
        {backups.length === 0 ? (
          <Text className="py-1 text-bodyMedium text-onSurfaceVariant">
            No backups yet. Tap “New backup” to encrypt this device's audit
            snapshot and store it on your account.
          </Text>
        ) : (
          backups.map((b, i) => {
            const expiry = backupExpiryHoursLeft(b.expires_at);
            return (
              <View key={b.r2_key || String(i)} className="flex-row items-center py-2">
                <View className="flex-1">
                  <Text className="text-bodyLarge font-medium text-onSurface">
                    {b.device_label || 'This device'}
                  </Text>
                  <Text className="mt-0.5 text-bodySmall text-onSurfaceVariant">
                    {fmtBytes(b.size_bytes)} · encrypted
                    {b.created_at ? ` · ${new Date(b.created_at).toLocaleDateString()}` : ''}
                    {/* r.78: the countdown CTA is the funnel moment (owner:
                        "LOVE IT!!") — expires in Xh, keep it forever with
                        Guardian PRO. */}
                    {expiry !== null
                      ? ` · expires in ${expiry}h — keep it forever with Guardian PRO`
                      : ''}
                  </Text>
                </View>
              </View>
            );
          })
        )}
      </Panel>
      <PrimaryButton label={busy ? 'Encrypting…' : 'New backup'} onPress={runBackup} />
      {msg ? (
        <Text className="mt-3.5 text-bodySmall" style={{ color: ok ? m3.primary : m3.warn }}>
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
    Share.share({ message: `My Root My Android invite code: ${fields.code} — ${link}` }).catch(() => {});
  };

  return (
    <Panel title="Invite a friend">
      <Row label="Your invite code" value={fields.code} />
      <Row label="Rewards earned" value={`${fields.earned} GURU`} />
      <Text className="mt-2 text-bodySmall text-onSurfaceVariant">
        When a friend links your code, referral rewards credit both of you as
        their milestones complete (first scan, plan upgrades).
      </Text>
      <View className="mt-3">
        <GhostButton label="Share invite link" onPress={share} />
      </View>
    </Panel>
  );
}

export function DevicesPanels({ devices, onPair, onRemove }: { devices: PairedDevice[]; onPair: () => void; onRemove: (id: string) => void }) {
  const m3 = useM3(); // M3 scheme role values (tone colors)
  return (
    <View>
      <Text className="mb-4 text-bodyMedium text-onSurfaceVariant">
        Devices paired on this phone. A pairing code is scanned with the
        camera and stored on the device — nothing is uploaded.
      </Text>
      <Panel title={`Paired devices (${devices.length})`}>
        {devices.length === 0 ? (
          <Text className="py-1 text-bodyMedium text-onSurfaceVariant">
            No devices paired yet. Tap “Pair a new device” and scan the code
            shown by the device or web client.
          </Text>
        ) : (
          devices.map((d) => (
            <View key={d.id} className="flex-row items-center py-2">
              <View className="flex-1">
                <Text className="text-bodyLarge font-medium text-onSurface">{d.label}</Text>
                <Text className="mt-0.5 text-bodySmall text-onSurfaceVariant">
                  paired {new Date(d.paired_at).toLocaleDateString()}
                </Text>
              </View>
              <TouchableOpacity className="px-2 py-1" onPress={() => onRemove(d.id)}>
                <Text className="text-labelLarge font-medium" style={{ color: m3.warn }}>
                  Remove
                </Text>
              </TouchableOpacity>
            </View>
          ))
        )}
      </Panel>
      <PrimaryButton label="Pair a new device" onPress={onPair} />
      <Text className="mt-3.5 text-bodySmall text-outline">
        Pairing stores the scanned code in this app only. Remove a device to
        forget it.
      </Text>
    </View>
  );
}


