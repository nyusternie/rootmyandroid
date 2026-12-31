/**
 * apps/android/screens/ScanScreen.tsx — the Device scan tab (the free
 * core): real device facts from ScanModule mapped through the scan.ts
 * rules engine (same rules as the web /scan), the backup audit, and the
 * audit sync to the account. Moved verbatim from App.tsx in the hub-shell
 * split (owner order 2026-11-29); no logic changes.
 *
 * @format
 */

import React, { useEffect, useRef, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import {
  analyzeScan,
  bootloaderLabel,
  bootloaderTone,
  integrityTone,
  parseGetprop,
  scanReadFailure,
  type ScanResult,
} from '../scan';
// The app's string lookup (localization scaffold, owner order 2026-12-21).
import { t } from '../i18n';
import {
  API_BASE,
  AuditModule,
  GhostButton,
  Panel,
  PrimaryButton,
  Row,
  ScreenTitle,
  formatAccount,
  openSite,
  useM3,
  type AuditSnapshot,
  type AuditSummary,
  InfoRow,
} from '../shared';
import { ScanModule } from '../shared';
import scanSweep from '../assets/scan-sweep.json';
import { parseCreatedAccount } from '../funnel';

export function ScanScreen({
  accountNumber,
  onAccountChange,
  onScanComplete,
  onScanFailedRead,
  funnelEnabled,
  onOpenPricing,
  onBeacon,
}: {
  accountNumber: string;
  onAccountChange: (raw: string) => void;
  onScanComplete?: () => void;
  /** The install-source gate (funnel.ts): F-Droid + direct APK get the
   *  report payment block; Play-installed builds keep the plain-text
   *  direction (as-is today — no block). */
  funnelEnabled: boolean;
  /** Opens the new Pricing screen (the report block's CTA). */
  onOpenPricing: () => void;
  /** Funnel beacons (admin handoff 2026-12-30 §3): report_plan_view +
   *  account_created ride the app-wide sink. */
  onBeacon: (name: string, detail?: string) => void;
  /** Fired with the NATIVE failure reason (getpropError, or the pre-fix
   *  no-error-field marker) when the failed-read honesty contract trips —
   *  App.tsx wires it to the consent-gated telemetry sink (scan_error)
   *  per the admin handoff ask 4: the next occurrence becomes visible
   *  in the analytics lane without the user reporting it. */
  onScanFailedRead?: (reason: string) => void;
}) {
  const m3 = useM3(); // M3 scheme role values (tone colors, placeholder tint)
  const [scanning, setScanning] = useState(false);
  const [scanError, setScanError] = useState('');
  const [result, setResult] = useState<ScanResult | null>(null);
  const [auditing, setAuditing] = useState(false);
  const [audit, setAudit] = useState<AuditSummary | null>(null);
  const [auditError, setAuditError] = useState('');
  // The sync field edits the SHARED account number (persisted in prefs), so
  // an account created in the Account modal prefills here.
  const auditAccount = accountNumber ? formatAccount(accountNumber) : '';
  const setAuditAccount = onAccountChange;
  const [syncing, setSyncing] = useState(false);
  const [syncMsg, setSyncMsg] = useState('');
  const [syncOk, setSyncOk] = useState(false);
  // Device-properties filter (owner request 2026-11-13: the properties
  // list needs its own search — case-insensitive substring over key AND
  // value).
  const [propQuery, setPropQuery] = useState('');
  const auditSnapshot = useRef<AuditSnapshot | null>(null);
  // Auto-created account state (owner order 2026-12-30: auto-create a new
  // account after the free device scan — the same as web, where the save
  // panel auto-mints; no Create button).
  const [autoCreating, setAutoCreating] = useState(false);
  const [autoCreated, setAutoCreated] = useState(false);

  // The report block was seen with a completed report (admin handoff
  // 2026-12-30 §3): report_plan_view keyed on the lead plan id
  // ('rootz-lite' — the app catalog id, the plan_view keying precedent).
  useEffect(() => {
    if (result && funnelEnabled) onBeacon('report_plan_view', 'rootz-lite');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [result, funnelEnabled]);

  // Auto-create the account after a completed scan (owner order
  // 2026-12-30: "PLEASE AUTO-CREATE A NEW ACCOUNT AFTER THE FREE DEVICE
  // SCAN — NOTE: THIS IS THE SAME AS WEB"; the web auto-mints at the save
  // panel, apps/web/src/scripts/scan.ts ensureSaveAccountNumber). The
  // number is stored via onAccountChange and shows in the audit sync
  // field below; account_created fires through the app-wide sink.
  const ensureAccount = async () => {
    if (autoCreating) return;
    if (/^\d{16}$/.test(accountNumber)) return;
    setAutoCreating(true);
    try {
      const res = await fetch(`${API_BASE}/accounts`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: '{}',
      });
      const body = await res.json().catch(() => null);
      const digits = parseCreatedAccount(body);
      if (res.ok && digits) {
        onAccountChange(digits);
        setAutoCreated(true);
        onBeacon('account_created');
      }
    } catch {
      // Silent: the scan result stays; the Account screen still creates.
    } finally {
      setAutoCreating(false);
    }
  };

  // Real scan: raw device facts from the native ScanModule, mapped through
  // the scan.ts rules engine (same rules as the web /scan; absent values
  // render "unknown" — never a guess). READ-ONLY on the device.
  const runScan = async () => {
    if (scanning) return;
    setScanning(true);
    setScanError('');
    try {
      const raw = await ScanModule.collectScan();
      // The failed-read honesty contract (admin handoff
      // HANDOFF-2026-12-20-fdroid-scan-bug.md ask 2): a null getpropText
      // is an exec failure on our side, NOT a table of "unknown" rows —
      // render the explicit bug state with the native reason instead.
      const failure = scanReadFailure(raw);
      if (failure) {
        setScanError(failure);
        // Ask 4 (same handoff): the silent-null path reports the native
        // reason to the telemetry lane — 'no error field' marks a pre-fix
        // native module (an old-module read that can only fail blank).
        onScanFailedRead?.(
          typeof raw.getpropError === 'string' && raw.getpropError !== ''
            ? raw.getpropError
            : 'no error field',
        );
        return;
      }
      const scanResult = analyzeScan({
        getprop: parseGetprop(raw.getpropText ?? ''),
        suPath: raw.suPath ?? null,
        rootPackages: raw.rootPackages ?? [],
      });
      setResult(scanResult);
      // The funnel's first step (the web's scan_ready_root twin): the
      // completed scan with a coarse device-state verdict only — no
      // identifiers (privacy policy §3). Consent-gated inside the sink.
      onBeacon('scan_complete', `${scanResult.rooted ? 'rooted' : 'unrooted'}|${scanResult.bootloader}`);
      // Success moment for the one-shot share prompt (App.tsx owns the
      // anti-annoyance gate; repeated calls are harmless there).
      onScanComplete?.();
      // Auto-create the account after the scan (same as web) — no
      // account yet → mint one now, never gate the report on it.
      void ensureAccount();
    } catch (e: any) {
      setScanError(e?.message || t('scan_failed'));
    } finally {
      setScanning(false);
    }
  };

  // Real scan: backup participation of every installed app, read from the OS.
  const runAudit = async () => {
    if (auditing) return;
    setAuditing(true);
    setAuditError('');
    setSyncMsg('');
    try {
      const snapshot = await AuditModule.collectBackupAudit();
      auditSnapshot.current = snapshot;
      const excludedLabels = snapshot.packages
        .filter((p) => !p.allow_backup && !p.system_app)
        .map((p) => p.label)
        .sort();
      setAudit({
        participating: snapshot.counts.participating,
        excluded: snapshot.counts.excluded,
        userApps: snapshot.counts.user_apps,
        excludedLabels,
      });
    } catch (e: any) {
      setAuditError(e?.message || t('scan_audit_failed'));
    } finally {
      setAuditing(false);
    }
  };

  // Sync the collected snapshot to the account as audit_type "backup".
  const syncAudit = async () => {
    if (syncing || !auditSnapshot.current) return;
    if (!/^\d{16}$/.test(accountNumber)) {
      setSyncOk(false);
      setSyncMsg(t('scan_enter_account'));
      return;
    }
    setSyncing(true);
    setSyncMsg('');
    try {
      const [deviceId, deviceName] = await Promise.all([
        AuditModule.getDeviceId(),
        AuditModule.getDeviceName(),
      ]);
      const res = await fetch(`${API_BASE}/device/audit`, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          account_number: accountNumber,
          device_id: deviceId,
          audit_type: 'backup',
          device_name: deviceName,
          collected_at: new Date().toISOString(),
          snapshot: auditSnapshot.current,
        }),
      });
      const body = await res.json().catch(() => null);
      if (res.ok) {
        setSyncOk(true);
        setSyncMsg(t('scan_synced'));
      } else if (res.status === 404) {
        setSyncOk(false);
        setSyncMsg(t('scan_sync_404'));
      } else if (res.status === 400) {
        setSyncOk(false);
        setSyncMsg(t('scan_sync_400'));
      } else {
        setSyncOk(false);
        setSyncMsg(body?.error || t('scan_sync_generic'));
      }
    } catch {
      setSyncOk(false);
      setSyncMsg(t('scan_sync_network'));
    } finally {
      setSyncing(false);
    }
  };

  const propKeys = result
    ? Object.keys(result.props)
        .filter((k) => {
          if (!propQuery.trim()) return true;
          const q = propQuery.toLowerCase();
          return k.toLowerCase().includes(q) || result.props[k].toLowerCase().includes(q);
        })
        .sort()
    : [];

  return (
    <View>
      <ScreenTitle title={t('scan_title')} animation={scanSweep} />
      <Text className="mb-4 text-bodyMedium text-pBody">
        {t('scan_intro')}
      </Text>
      <Panel title={t('scan_device_panel')}>
        <Row label={t('scan_model')} value={result?.model ?? '—'} />
        <Row label={t('scan_android')} value={result?.android ?? '—'} />
        <Row label={t('scan_build')} value={result?.build ?? '—'} />
        <Row
          label={t('scan_bootloader')}
          value={result ? bootloaderLabel(result.bootloader) : '—'}
          tone={result ? bootloaderTone(result.bootloader) : undefined}
        />
        {result ? (
          <Text className="mt-1.5 text-bodySmall text-consoleFaint">
            verifiedbootstate={result.verifiedBootState}
            {result.oemUnlockAllowed === null
              ? ''
              : ` · oem_unlock_allowed=${result.oemUnlockAllowed ? 1 : 0}`}
            {'\n'}
            {result.bootloaderEvidence.join(' · ') || t('scan_no_bootloader_props')}
          </Text>
        ) : null}
      </Panel>
      <Panel title={t('scan_root_panel')}>
        <Row
          label={t('scan_rooted')}
          value={result ? (result.rooted ? t('scan_yes') : t('scan_no')) : '—'}
          tone={result ? (result.rooted ? 'good' : 'warn') : undefined}
        />
        <Row
          label={t('scan_integrity')}
          value={result?.integrity ?? '—'}
          tone={result ? integrityTone(result.integrity) : undefined}
        />
        {result && result.rootedEvidence.length > 0 ? (
          <Text className="mt-1.5 text-bodySmall text-consoleFaint">{result.rootedEvidence.join('\n')}</Text>
        ) : null}
        {result ? (
          <Text className="mt-1.5 text-bodySmall text-consoleFaint">
            {t('scan_integrity_note')}
          </Text>
        ) : null}
      </Panel>
      {/* THE SCAN-REPORT FUNNEL BLOCK (owner orders 2026-12-30: "from the
          mobile app FREE REPORT, WE MUST FUNNEL DIRECTLY TO PAYMENT" +
          "FOR THE DEVICE SCAN FUNNEL, LET'S FOCUS ON ROOTZ LITE/PRO NOT SO
          MUCH THE GUARDIAN ANGEL" + "THIS PAGE SHOULD BE LINKED TO DIRECTLY
          FROM THE FREE SCAN REPORT"): directly under the Root panel — the
          two Rootz plans + the CTA opening the Pricing screen (all 4 plans,
          direct PayPal buttons). F-Droid + direct APK only (funnelEnabled);
          Play-installed builds keep the plain-text direction (as-is). */}
      {result && funnelEnabled ? (
        <Panel title={t('scan_upgrade_panel')}>
          <Row
            label={t('plan_rootz_lite_label')}
            value={t('plan_price_term', { price: t('plan_rootz_lite_price'), period: t('plan_rootz_lite_period') })}
            tone="good"
          />
          <Row
            label={t('plan_rootz_pro_label')}
            value={t('plan_price_term', { price: t('plan_rootz_pro_price'), period: t('plan_rootz_pro_period') })}
          />
          <Text className="mt-1.5 text-bodySmall text-consoleDim">{t('scan_upgrade_auto')}</Text>
          <PrimaryButton label={t('scan_upgrade_cta')} onPress={onOpenPricing} />
          {/* Owner order 2026-12-31: the /why gallery of solutions linked
              from the free scan report — just below the plan-upgrade CTA. */}
          <GhostButton label={t('scan_why_cta')} onPress={openSite('/why')} />
        </Panel>
      ) : null}
      {result ? (
        <Panel title={t('scan_details_panel')}>
          <Row label={t('scan_manufacturer')} value={result.manufacturer} />
          <Row label={t('scan_codename')} value={result.codename} />
          <Row label={t('scan_brand')} value={result.brand} />
          <Row label={t('scan_hardware')} value={result.hardware} />
          <Row label={t('scan_abi')} value={result.abi} />
          <Row label={t('scan_build_tags')} value={result.buildTags} />
          <Row
            label={t('scan_security_patch')}
            value={
              result.securityPatch
                ? `${result.securityPatch} (${result.patchAgeDays === null ? t('scan_age_unknown') : t('scan_age_days', { days: result.patchAgeDays })})`
                : t('scan_unknown')
            }
          />
          <Row label={t('scan_fingerprint')} value={result.fingerprint} wide />
        </Panel>
      ) : null}
      <PrimaryButton label={scanning ? t('scan_scanning') : t('scan_run')} onPress={runScan} />
      <Text className="mt-2 mb-4 text-bodySmall text-pFaint">
        {t('scan_runs_note')}
      </Text>
      {autoCreating ? (
        <Text className="mb-2 text-bodySmall text-pDim">{t('scan_account_creating')}</Text>
      ) : autoCreated ? (
        <Text className="mb-2 text-bodySmall text-pDim">{t('scan_account_auto')}</Text>
      ) : null}
      {scanError ? <Text className="mt-2 text-bodySmall text-pWarn">{scanError}</Text> : null}
      {result ? (
        <Panel
          title={
            propQuery.trim()
              ? t('scan_props_filtered', { shown: propKeys.length, total: Object.keys(result.props).length })
              : t('scan_props_all', { total: Object.keys(result.props).length })
          }
        >
          {/* Owner request 2026-11-13: the properties list gets its own
              search + a formatting facelift — key left, value right-aligned,
              alternating row backgrounds. */}
          <TextInput
            className="mb-2 rounded-m3xs border border-consoleLine bg-consoleInset px-3.5 py-2.5 font-mono text-bodySmall text-consoleInk"
            placeholder={t('scan_filter_ph')}
            placeholderTextColor={m3.onSurfaceVariant}
            autoCapitalize="none"
            autoCorrect={false}
            value={propQuery}
            onChangeText={setPropQuery}
          />
          {/* Fixed height so the list can't be squeezed away by sibling
              content (the Rootz app's measured layout lesson, 2026-11-09).
              nestedScrollEnabled: this ScrollView sits inside the tab's
              outer ScrollView — without it Android swallows the scroll
              gestures. */}
          <ScrollView
            className="rounded-m3xs border border-consoleLine bg-consoleInset"
            nestedScrollEnabled
            style={{ height: 280 }}
          >
            {propKeys.map((k, i) => (
              <View key={k} className={`flex-row items-start px-2 py-[4px] ${i % 2 === 1 ? 'bg-surfaceContainerHigh' : ''}`}>
                <Text className="w-[45%] font-mono text-[10px] leading-[14px] text-consoleFaint" numberOfLines={1} selectable>
                  {k}
                </Text>
                <Text className="flex-1 text-right font-mono text-[10px] leading-[14px] text-consoleDim" selectable>
                  {result.props[k]}
                </Text>
              </View>
            ))}
            {propKeys.length === 0 ? (
              <Text className="px-2 py-2 font-mono text-[10px] text-consoleFaint">{t('scan_no_props')}</Text>
            ) : null}
          </ScrollView>
          <Text className="mt-2 mb-4 text-bodySmall text-consoleFaint">
            {t('scan_props_note')}
          </Text>
        </Panel>
      ) : null}
      <Panel title={t('scan_audit_panel')}>
        <InfoRow title={t('scan_audit_panel')} body={t('scan_audit_intro')} />
        <PrimaryButton label={auditing ? t('scan_auditing') : t('scan_run_audit')} onPress={runAudit} />
        {auditError ? <Text className="mt-2 text-bodySmall" style={{ color: m3.warn }}>{auditError}</Text> : null}
        {audit ? (
          <View>
            <Row label={t('scan_participating')} value={String(audit.participating)} tone="good" />
            <Row label={t('scan_not_covered')} value={String(audit.excluded)} tone="warn" />
            <Row label={t('scan_user_apps')} value={String(audit.userApps)} />
            {audit.excludedLabels.length > 0 ? (
              <Text className="mt-2 mb-4 text-bodySmall text-consoleFaint">
                {`${t('scan_opted_out', { labels: audit.excludedLabels.slice(0, 12).join(', ') })}${audit.excludedLabels.length > 12 ? t('scan_opted_more', { n: audit.excludedLabels.length - 12 }) : ''}`}
              </Text>
            ) : null}
            <Text className="mt-2 mb-4 text-bodySmall text-consoleFaint">
              {t('scan_sync_intro')}
            </Text>
            <TextInput
              className="mb-1 mt-2 rounded-m3xs border border-consoleLine bg-consoleInset px-3.5 py-3 font-mono text-bodyLarge text-consoleInk"
              placeholder={t('scan_account_ph')}
              placeholderTextColor={m3.onSurfaceVariant}
              keyboardType="number-pad"
              autoCapitalize="none"
              autoCorrect={false}
              value={auditAccount}
              onChangeText={setAuditAccount}
            />
            <PrimaryButton label={syncing ? t('scan_syncing') : t('scan_sync')} onPress={syncAudit} />
            {syncMsg ? (
              <Text className="mt-2 text-bodySmall" style={{ color: syncOk ? m3.primary : m3.warn }}>{syncMsg}</Text>
            ) : null}
          </View>
        ) : null}
      </Panel>
    </View>
  );
}
