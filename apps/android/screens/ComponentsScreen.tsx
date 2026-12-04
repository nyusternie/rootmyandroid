/**
 * apps/android/screens/ComponentsScreen.tsx — the Components Manager
 * full screen (owner rulings 2026-12-04; the fifth Device-hub tool).
 * Per-app component browser: every activity, service, receiver and
 * provider with its enabled state. Listing is the app's own
 * PackageManager read — no shell, no root. TOGGLING is root-only
 * (measured on redfin 2026-12-04: Android 14 hard-denies the shell
 * tier for component state) and runs through rootzd's dedicated
 * component ops — the holder's local writer, this tap being the
 * confirmation; the raw pm verbs stay guarded on the relay lane (pm
 * enable CAUTION, pm disable DANGEROUS). Boundary: family, framework
 * and telephony components are never toggleable; SystemUI and the
 * current launcher toggle behind an explicit consequence warning (the
 * owner's critical warning list).
 *
 * @format
 */

import React, { useEffect, useState } from 'react';
import { Text, TextInput, TouchableOpacity, View } from 'react-native';
import {
  compActionFor,
  compShort,
  compStateLabel,
  filterApps,
  parseRootzdAppsJson,
  sortAppsByLabel,
  type AppEntry,
} from '../apps';
import {
  AppsModule,
  BackRow,
  ConfirmSheet,
  Panel,
  ScreenTitle,
  useM3,
  type ComponentList,
  type ComponentRow,
} from '../shared';
import toolsTitle from '../assets/tools-title.json';

const KINDS = ['activities', 'services', 'receivers', 'providers'] as const;
const KIND_LABELS: Record<(typeof KINDS)[number], string> = {
  activities: 'Activities',
  services: 'Services',
  receivers: 'Receivers',
  providers: 'Providers',
};

export function ComponentsScreen({ onBack }: { onBack: () => void }) {
  const m3 = useM3();
  const [apps, setApps] = useState<AppEntry[] | null>(null);
  const [query, setQuery] = useState('');
  const [sel, setSel] = useState<AppEntry | null>(null);
  const [list, setList] = useState<ComponentList | null>(null);
  const [listTried, setListTried] = useState(false);
  const [launcher, setLauncher] = useState<string | null>(null);
  const [rootOk, setRootOk] = useState(false);
  const [busy, setBusy] = useState(false);
  const [sheet, setSheet] = useState<{ comp: ComponentRow; disable: boolean; reason: string } | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    Promise.resolve(AppsModule?.listApps?.())
      .then((a) => {
        if (a) setApps(a);
      })
      .catch(() => {});
    Promise.resolve(AppsModule?.defaultLauncher?.())
      .then((l) => setLauncher(l ?? null))
      .catch(() => {});
    // Root-tier probe (Device-hub idiom): rootzd answers → the toggle
    // lane exists on this phone.
    Promise.resolve(AppsModule?.rootzdApps?.())
      .then((out) => {
        if (parseRootzdAppsJson(String(out ?? ''))) setRootOk(true);
      })
      .catch(() => {});
  }, []);

  const openApp = (a: AppEntry) => {
    setSel(a);
    setList(null);
    setListTried(false);
    setNotice(null);
    Promise.resolve(AppsModule?.compsList?.(a.package))
      .then((l) => {
        setList(l ?? null);
        setListTried(true);
      })
      .catch(() => setListTried(true));
  };

  const reload = () => {
    if (!sel) return;
    Promise.resolve(AppsModule?.compsList?.(sel.package))
      .then((l) => setList(l ?? null))
      .catch(() => {});
  };

  const pkgDecision = sel ? compActionFor(sel.package, launcher) : null;

  const onCompTap = (c: ComponentRow) => {
    if (!sel || busy) return;
    const disabled = c.state >= 2;
    if (!disabled && pkgDecision?.status === 'refused') {
      setNotice(pkgDecision.reason);
      return;
    }
    if (!rootOk) {
      setNotice('Toggling components needs root with the rootzd module installed — browsing works without it.');
      return;
    }
    if (disabled) {
      setSheet({
        comp: c,
        disable: false,
        reason: 'pm enable through the rootzd operation — the recovery path, never refused. The component returns to running.',
      });
    } else {
      setSheet({
        comp: c,
        disable: true,
        reason:
          (pkgDecision?.status === 'warn' ? `${pkgDecision.reason} ` : '') +
          'pm disable through the rootzd operation — the component stops running until it is re-enabled.',
      });
    }
  };

  const runToggle = () => {
    if (!sheet || !sel) return;
    setBusy(true);
    const name = sheet.comp.name;
    const call = sheet.disable
      ? AppsModule?.rootzdCompDisable?.(sel.package, name)
      : AppsModule?.rootzdCompEnable?.(sel.package, name);
    Promise.resolve(call)
      .then((out) => {
        setNotice(`${compShort(sel.package, name)}: ${String(out ?? '').trim()}`);
        reload();
      })
      .catch((e) => setNotice(`rootzd failed: ${String((e as { message?: string })?.message ?? e)}`))
      .finally(() => {
        setBusy(false);
        setSheet(null);
      });
  };

  const visible = apps ? sortAppsByLabel(filterApps(apps, query)) : [];

  if (!sel) {
    return (
      <View className="flex-1">
        <BackRow label="Device hub" onBack={onBack} />
        <ScreenTitle title="Components" animation={toolsTitle} />
        <Text className="mb-3 text-bodyMedium text-onSurfaceVariant">
          Every activity, service, receiver and provider of any installed app, with its enabled state. Browsing is free; toggling needs the root tier.
        </Text>
        <TextInput
          className="mb-3 rounded-full border border-outline bg-surfaceContainerLowest px-4 py-2.5 text-bodyMedium text-onSurface"
          placeholder="Search apps…"
          placeholderTextColor={m3.onSurfaceVariant}
          autoCapitalize="none"
          autoCorrect={false}
          value={query}
          onChangeText={setQuery}
        />
        <TouchableOpacity
          className="mb-3 items-center rounded-full border border-outline py-2.5"
          onPress={() => {
            setApps(null);
            setQuery('');
            setNotice(null);
            Promise.resolve(AppsModule?.listApps?.())
              .then((a) => {
                if (a) setApps(a);
              })
              .catch(() => {});
          }}
          accessibilityLabel="Refresh the app list"
        >
          <Text className="text-labelLarge font-medium text-primary">Refresh</Text>
        </TouchableOpacity>
        <Panel>
          {apps === null ? (
            <Text className="py-2 text-bodyMedium text-onSurfaceVariant">Reading installed apps…</Text>
          ) : visible.length === 0 ? (
            <Text className="py-2 text-bodyMedium text-onSurfaceVariant">No apps match.</Text>
          ) : (
            visible.map((a) => (
              <TouchableOpacity
                key={a.package}
                className="flex-row items-center py-2"
                onPress={() => openApp(a)}
                accessibilityLabel={`Components of ${a.label}`}
              >
                <View className="flex-1">
                  <Text className="text-bodyMedium text-onSurface">{a.label}</Text>
                  <Text className="text-bodySmall text-onSurfaceVariant">{a.package}</Text>
                </View>
                <Text className="text-labelLarge text-primary">›</Text>
              </TouchableOpacity>
            ))
          )}
        </Panel>
      </View>
    );
  }

  return (
    <View className="flex-1">
      <BackRow
        label="All apps"
        onBack={() => {
          setSel(null);
          setList(null);
          setNotice(null);
        }}
      />
      <ScreenTitle title="Components" animation={toolsTitle} />
      <Panel>
        <Text className="text-titleMedium text-onSurface">{sel.label}</Text>
        <Text className="mt-0.5 text-bodySmall text-onSurfaceVariant">{sel.package}</Text>
        {pkgDecision?.status === 'refused' ? (
          <Text className="mt-2 text-bodySmall" style={{ color: m3.warn }}>
            {pkgDecision.reason}
          </Text>
        ) : null}
        {notice ? (
          <Text className="mt-2 text-bodySmall" style={{ color: m3.primary }} selectable>
            {notice}
          </Text>
        ) : null}
        {list === null ? (
          <Text className="py-2 text-bodyMedium text-onSurfaceVariant">
            {listTried ? 'Components could not be read for this app.' : 'Reading components…'}
          </Text>
        ) : (
          KINDS.map((kind) => {
            const rows = list[kind];
            if (!rows || rows.length === 0) return null;
            return (
              <View key={kind} className="mt-3">
                <Text className="text-labelLarge font-medium text-onSurfaceVariant">
                  {KIND_LABELS[kind]} ({rows.length})
                </Text>
                {rows.map((c) => {
                  const off = c.state >= 2;
                  return (
                    <TouchableOpacity
                      key={c.name}
                      className="flex-row items-center justify-between gap-3 py-1.5"
                      onPress={() => onCompTap(c)}
                      accessibilityLabel={`Component ${compShort(sel.package, c.name)}, ${compStateLabel(c.state)}`}
                    >
                      <Text className="flex-1 text-bodySmall text-onSurface" numberOfLines={1} selectable>
                        {compShort(sel.package, c.name)}
                      </Text>
                      <Text
                        className="text-labelLarge"
                        style={{ color: off ? m3.error : m3.onSurfaceVariant }}
                      >
                        {compStateLabel(c.state)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            );
          })
        )}
      </Panel>
      {sheet ? (
        <ConfirmSheet
          title={sheet.disable ? 'Disable this component?' : 'Re-enable this component?'}
          message={`${compShort(sel.package, sheet.comp.name)} — ${sheet.reason}`}
          confirmLabel={busy ? 'Working…' : sheet.disable ? 'Disable' : 'Re-enable'}
          destructive={sheet.disable}
          busy={busy}
          onCancel={() => {
            if (!busy) setSheet(null);
          }}
          onConfirm={runToggle}
        />
      ) : null}
    </View>
  );
}
