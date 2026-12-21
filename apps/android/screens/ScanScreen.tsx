/**
 * apps/android/screens/ScanScreen.tsx — the Device scan tab (the free
 * core): real device facts from ScanModule mapped through the scan.ts
 * rules engine (same rules as the web /scan), the backup audit, and the
 * audit sync to the account. Moved verbatim from App.tsx in the hub-shell
 * split (owner order 2026-11-29); no logic changes.
 *
 * @format
 */

import React, { useRef, useState } from 'react';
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
import {
  API_BASE,
  AuditModule,
  Panel,
  PrimaryButton,
  Row,
  ScreenTitle,
  formatAccount,
  useM3,
  type AuditSnapshot,
  type AuditSummary,
} from '../shared';
import { ScanModule } from '../shared';
import scanSweep from '../assets/scan-sweep.json';

export function ScanScreen({
  accountNumber,
  onAccountChange,
  onScanComplete,
  onScanFailedRead,
}: {
  accountNumber: string;
  onAccountChange: (raw: string) => void;
  onScanComplete?: () => void;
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
      setResult(
        analyzeScan({
          getprop: parseGetprop(raw.getpropText ?? ''),
          suPath: raw.suPath ?? null,
          rootPackages: raw.rootPackages ?? [],
        }),
      );
      // Success moment for the one-shot share prompt (App.tsx owns the
      // anti-annoyance gate; repeated calls are harmless there).
      onScanComplete?.();
    } catch (e: any) {
      setScanError(e?.message || 'Scan failed on this device.');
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
      setAuditError(e?.message || 'Backup audit failed on this device.');
    } finally {
      setAuditing(false);
    }
  };

  // Sync the collected snapshot to the account as audit_type "backup".
  const syncAudit = async () => {
    if (syncing || !auditSnapshot.current) return;
    if (!/^\d{16}$/.test(accountNumber)) {
      setSyncOk(false);
      setSyncMsg('Enter the 16-digit account number.');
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
        setSyncMsg('Synced. The audit is on your account — view it at rootmyandroid.com/audit.');
      } else if (res.status === 404) {
        setSyncOk(false);
        setSyncMsg('Account not found. Check the number and try again.');
      } else if (res.status === 400) {
        setSyncOk(false);
        setSyncMsg('That does not look like a valid 16-digit account number.');
      } else {
        setSyncOk(false);
        setSyncMsg(body?.error || 'Could not sync the audit. Please try again.');
      }
    } catch {
      setSyncOk(false);
      setSyncMsg('Network error. Is the device online?');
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
      <ScreenTitle title="Device scan" animation={scanSweep} />
      <Text className="mb-4 text-bodyMedium text-onSurfaceVariant">
        Analyze this device to plan a root or upgrade. Scanning is free.
      </Text>
      <Panel title="Device">
        <Row label="Model" value={result?.model ?? '—'} />
        <Row label="Android" value={result?.android ?? '—'} />
        <Row label="Build" value={result?.build ?? '—'} />
        <Row
          label="Bootloader"
          value={result ? bootloaderLabel(result.bootloader) : '—'}
          tone={result ? bootloaderTone(result.bootloader) : undefined}
        />
        {result ? (
          <Text className="mt-1.5 text-bodySmall text-outline">
            verifiedbootstate={result.verifiedBootState}
            {result.oemUnlockAllowed === null
              ? ''
              : ` · oem_unlock_allowed=${result.oemUnlockAllowed ? 1 : 0}`}
            {'\n'}
            {result.bootloaderEvidence.join(' · ') || 'no bootloader props exposed'}
          </Text>
        ) : null}
      </Panel>
      <Panel title="Root status">
        <Row
          label="Rooted"
          value={result ? (result.rooted ? 'Yes' : 'No') : '—'}
          tone={result ? (result.rooted ? 'good' : 'warn') : undefined}
        />
        <Row
          label="Integrity"
          value={result?.integrity ?? '—'}
          tone={result ? integrityTone(result.integrity) : undefined}
        />
        {result && result.rootedEvidence.length > 0 ? (
          <Text className="mt-1.5 text-bodySmall text-outline">{result.rootedEvidence.join('\n')}</Text>
        ) : null}
        {result ? (
          <Text className="mt-1.5 text-bodySmall text-outline">
            Integrity is derived from bootloader state on-device — not a Play Integrity verdict.
          </Text>
        ) : null}
      </Panel>
      {result ? (
        <Panel title="Build details">
          <Row label="Manufacturer" value={result.manufacturer} />
          <Row label="Codename" value={result.codename} />
          <Row label="Brand" value={result.brand} />
          <Row label="Hardware" value={result.hardware} />
          <Row label="ABI" value={result.abi} />
          <Row label="Build tags" value={result.buildTags} />
          <Row
            label="Security patch"
            value={
              result.securityPatch
                ? `${result.securityPatch} (${result.patchAgeDays === null ? 'age unknown' : `${result.patchAgeDays} days old`})`
                : 'unknown'
            }
          />
          <Row label="Fingerprint" value={result.fingerprint} wide />
        </Panel>
      ) : null}
      <PrimaryButton label={scanning ? 'Scanning…' : 'Run scan'} onPress={runScan} />
      <Text className="mt-3.5 text-bodySmall text-outline">
        Scanning runs on-device. Nothing is sent until you choose to back up.
      </Text>
      {scanError ? <Text className="mt-2 text-bodySmall" style={{ color: m3.warn }}>{scanError}</Text> : null}
      {result ? (
        <Panel
          title={
            propQuery.trim()
              ? `Device properties (${propKeys.length} of ${Object.keys(result.props).length})`
              : `Device properties (${Object.keys(result.props).length})`
          }
        >
          {/* Owner request 2026-11-13: the properties list gets its own
              search + a formatting facelift — key left, value right-aligned,
              alternating row backgrounds. */}
          <TextInput
            className="mb-2 rounded-m3xs border border-outline px-3.5 py-2.5 font-mono text-bodySmall text-onSurface"
            placeholder="Filter properties…"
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
            className="rounded-m3xs border border-outlineVariant bg-surfaceContainerLowest"
            nestedScrollEnabled
            style={{ height: 280 }}
          >
            {propKeys.map((k, i) => (
              <View key={k} className={`flex-row items-start px-2 py-[4px] ${i % 2 === 1 ? 'bg-surfaceContainer' : ''}`}>
                <Text className="w-[45%] font-mono text-[10px] leading-[14px] text-outline" numberOfLines={1} selectable>
                  {k}
                </Text>
                <Text className="flex-1 text-right font-mono text-[10px] leading-[14px] text-onSurfaceVariant" selectable>
                  {result.props[k]}
                </Text>
              </View>
            ))}
            {propKeys.length === 0 ? (
              <Text className="px-2 py-2 font-mono text-[10px] text-outline">No matching properties.</Text>
            ) : null}
          </ScrollView>
          <Text className="mt-2 text-bodySmall text-outline">
            Full getprop dump, read-only from the device. Nothing here leaves the phone.
          </Text>
        </Panel>
      ) : null}
      <Panel title="Backup audit">
        <Text className="mb-4 text-bodyMedium text-onSurfaceVariant">
          Which installed apps are covered by Android backup, and which opted
          out entirely. Read live from the OS — no root required.
        </Text>
        <PrimaryButton label={auditing ? 'Auditing…' : 'Run backup audit'} onPress={runAudit} />
        {auditError ? <Text className="mt-3.5 text-bodySmall" style={{ color: m3.warn }}>{auditError}</Text> : null}
        {audit ? (
          <View>
            <Row label="Participating in backup" value={String(audit.participating)} tone="good" />
            <Row label="Not covered at all" value={String(audit.excluded)} tone="warn" />
            <Row label="Third-party apps installed" value={String(audit.userApps)} />
            {audit.excludedLabels.length > 0 ? (
              <Text className="mt-3.5 text-bodySmall text-outline">
                Opted out of backup: {audit.excludedLabels.slice(0, 12).join(', ')}
                {audit.excludedLabels.length > 12 ? ` +${audit.excludedLabels.length - 12} more` : ''}
              </Text>
            ) : null}
            <Text className="mt-3.5 text-bodySmall text-outline">
              Sync this audit to your account number to see it at rootmyandroid.com/audit.
            </Text>
            <TextInput
              className="mb-1 mt-2 rounded-m3xs border border-outline px-3.5 py-3 text-bodyLarge text-onSurface"
              placeholder="1234 5678 9012 3456"
              placeholderTextColor={m3.onSurfaceVariant}
              keyboardType="number-pad"
              autoCapitalize="none"
              autoCorrect={false}
              value={auditAccount}
              onChangeText={setAuditAccount}
            />
            <PrimaryButton label={syncing ? 'Syncing…' : 'Sync audit to account'} onPress={syncAudit} />
            {syncMsg ? (
              <Text className="mt-3.5 text-bodySmall" style={{ color: syncOk ? m3.primary : m3.warn }}>{syncMsg}</Text>
            ) : null}
          </View>
        ) : null}
      </Panel>
    </View>
  );
}
