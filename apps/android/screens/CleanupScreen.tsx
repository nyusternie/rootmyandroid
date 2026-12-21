/**
 * apps/android/screens/CleanupScreen.tsx — the Disk Cleanup full screen
 * (owner order 2026-11-28, the third next-build feature; promoted from a
 * panel of the old Apps tab to its own screen in the hub-shell makeover
 * 2026-11-29). Per-package reclaimable cache bytes + per-app clears
 * through the DEDICATED rootzd op — cache and code_cache contents only,
 * never `pm clear`, never app data (the cache/data line is structural in
 * the op and stated in the copy).
 *
 * @format
 */

import React, { useEffect, useState } from 'react';
import { I18nManager, Text, TouchableOpacity, View } from 'react-native';
import {
  parseRootzdCleanupListJson,
  parseRootzdCleanupResultJson,
  topCacheApps,
  totalCacheBytes,
  type AppEntry,
  type CleanupSizes,
} from '../apps';
import {
  AppsModule,
  BackRow,
  ConfirmSheet,
  Panel,
  Row,
  ScreenTitle,
  fmtBytes,
} from '../shared';
import toolsTitle from '../assets/tools-title.json';
import { chevronFor, t } from '../i18n';

export function CleanupScreen({ onBack }: { onBack: () => void }) {
  // Inventory (read-only PackageManager listing): labels for the cache rows —
  // packages without an inventory entry keep the raw package name.
  const [apps, setApps] = useState<AppEntry[] | null>(null);
  useEffect(() => {
    Promise.resolve(AppsModule?.listApps?.())
      .then((list) => {
        if (Array.isArray(list)) setApps(list);
      })
      .catch(() => {});
  }, []);

  // Per-package reclaimable cache bytes from the dedicated rootzd analysis
  // (cache + code_cache — the cache/data line is structural in the op
  // itself). Same su lane as App Manager; the retry row re-runs it.
  const [cleanupTried, setCleanupTried] = useState(false);
  const [cleanupList, setCleanupList] = useState<CleanupSizes | null>(null);
  const [cleanupOk, setCleanupOk] = useState(false);
  const [cleanupNote, setCleanupNote] = useState('');
  const loadCleanup = () => {
    setCleanupTried(true);
    Promise.resolve(AppsModule?.rootzdCleanupList?.())
      .then((out) => {
        const parsed = parseRootzdCleanupListJson(String(out ?? ''));
        if (parsed) {
          setCleanupList(parsed);
          setCleanupOk(true);
        }
      })
      .catch(() => {});
  };
  useEffect(() => {
    loadCleanup();
  }, []);

  // Async-op busy state (owner order 2026-11-29): the row disables AND
  // dims (opacity 0.5) with a Working… label — one slot per package.
  const [clearBusy, setClearBusy] = useState<string | null>(null);

  // Disk Cleanup clear flow (owner order 2026-11-28): the confirm states
  // the cache/data line (owner requirement — it lives in the UI copy),
  // the dedicated rootzd op enforces it structurally (only cache/ and
  // code_cache/ contents can ever be deleted; never `pm clear`). Rows
  // live here since the hub-shell split (the detail-sheet button kept
  // its own copy in App Manager); the note is local to this screen.
  const clearCache = (pkg: string, label: string, bytes: number) => {
    setConfirm({
      title: t('cleanup_confirm_title', { label }),
      message: t('cleanup_confirm_msg', { size: fmtBytes(bytes) }),
      confirmLabel: t('cleanup_confirm_label'),
      action: () => {
        void (async () => {
          setClearBusy(pkg);
          try {
            const out = await Promise.resolve(
              AppsModule?.rootzdCleanupClear?.(pkg),
            ).catch(() => null);
            const parsed =
              out === null ? null : parseRootzdCleanupResultJson(String(out));
            if (parsed) {
              setCleanupNote(t('cleanup_freed', { size: fmtBytes(parsed.freed_bytes), label }));
            } else {
              setCleanupNote(t('cleanup_failed', { label }));
            }
          } finally {
            setClearBusy(null);
          }
          loadCleanup();
        })();
      },
    });
  };

  // Bottom-sheet confirmation state (owner request 2026-11-29: our own
  // confirms render as bottom sheets (ConfirmSheet), never Alert popups).
  const [confirm, setConfirm] = useState<{
    title: string;
    message: string;
    confirmLabel: string;
    destructive?: boolean;
    action: () => void;
  } | null>(null);

  return (
    <View>
      <BackRow label={t('hub_title')} onBack={onBack} />
      <ScreenTitle title={t('cleanup_title')} animation={toolsTitle} />
      <Text className="mb-4 text-bodyMedium text-onSurfaceVariant">
        {t('cleanup_intro')}
      </Text>
      {!cleanupOk && cleanupTried ? (
        <TouchableOpacity
          className="mb-3 self-start rounded-full bg-secondaryContainer px-4 py-2.5"
          onPress={() => {
            loadCleanup();
          }}
        >
          <Text className="text-labelLarge font-medium text-onSecondaryContainer">
            {t('cleanup_retry')}
          </Text>
        </TouchableOpacity>
      ) : null}
      {/* Disk Cleanup (owner order 2026-11-28, third feature): the
          cache-side utility, at the top of the tab — one glance shows the
          reclaimable total and the biggest hogs. Analysis + writes both ride
          the dedicated rootzd op — the cache/data line is structural there,
          and stated here (owner requirement: the copy states the boundary). */}
      <Panel title={t('cleanup_panel')}>
        {cleanupOk ? (
          <>
            <Row
              label={t('cleanup_row_all')}
              value={fmtBytes(totalCacheBytes(cleanupList))}
            />
            {topCacheApps(cleanupList, apps, 5).map((c) => (
              <TouchableOpacity
                key={c.package}
                className="flex-row items-center py-2"
                onPress={() => clearCache(c.package, c.label, c.bytes)}
                disabled={clearBusy !== null}
                style={clearBusy !== null ? { opacity: 0.5 } : undefined}
                accessibilityLabel={t('cleanup_a11y', { label: c.label })}
              >
                <View className="flex-1">
                  <Text className="text-bodyLarge font-medium text-onSurface" numberOfLines={1}>
                    {c.label}
                  </Text>
                  <Text className="mt-0.5 text-bodySmall text-onSurfaceVariant" numberOfLines={1}>
                    {c.package}
                  </Text>
                </View>
                <Text className="ml-3 text-bodySmall text-onSurfaceVariant">
                  {clearBusy === c.package ? t('cleanup_clearing') : fmtBytes(c.bytes)}
                </Text>
                <Text className="text-[22px] text-onSurfaceVariant" style={{ marginStart: 4 }}>{chevronFor(I18nManager.isRTL)}</Text>
              </TouchableOpacity>
            ))}
            {cleanupNote ? (
              <Text className="mt-2 text-bodySmall text-primary">{cleanupNote}</Text>
            ) : null}
            <Text className="mt-2 text-bodySmall text-outline">
              {t('cleanup_note')}
            </Text>
          </>
        ) : (
          <Text className="py-1 text-bodySmall text-outline">
            {t('cleanup_need_root')}
          </Text>
        )}
      </Panel>

      {confirm ? (
        <ConfirmSheet
          title={confirm.title}
          message={confirm.message}
          confirmLabel={confirm.confirmLabel}
          destructive={confirm.destructive}
          onCancel={() => setConfirm(null)}
          onConfirm={() => {
            const run = confirm.action;
            setConfirm(null);
            run();
          }}
        />
      ) : null}
    </View>
  );
}
