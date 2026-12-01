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
import { Text, TouchableOpacity, View } from 'react-native';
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
      title: `Clear ${label}'s cache?`,
      message: `Frees ${fmtBytes(bytes)} by deleting only the contents of the app's cache and code-cache directories. App data, settings, accounts and files are never touched — the cache/data line is enforced by the rootzd operation itself, and the app rebuilds its cache as it runs.`,
      confirmLabel: 'Clear cache',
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
              setCleanupNote(`Freed ${fmtBytes(parsed.freed_bytes)} from ${label}.`);
            } else {
              setCleanupNote(`Cache clear for ${label} failed — is root granted?`);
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
      <BackRow label="Device" onBack={onBack} />
      <ScreenTitle title="Disk cleanup" animation={toolsTitle} />
      <Text className="mb-4 text-bodyMedium text-onSurfaceVariant">
        Reclaimable cache on this phone — per-app clears with the rootzd
        operation (root), cache-side only.
      </Text>
      {!cleanupOk && cleanupTried ? (
        <TouchableOpacity
          className="mb-3 self-start rounded-full bg-secondaryContainer px-4 py-2.5"
          onPress={() => {
            loadCleanup();
          }}
        >
          <Text className="text-labelLarge font-medium text-onSecondaryContainer">
            Retry loading cache state with root (rootzd)
          </Text>
        </TouchableOpacity>
      ) : null}
      {/* Disk Cleanup (owner order 2026-11-28, third feature): the
          cache-side utility, at the top of the tab — one glance shows the
          reclaimable total and the biggest hogs. Analysis + writes both ride
          the dedicated rootzd op — the cache/data line is structural there,
          and stated here (owner requirement: the copy states the boundary). */}
      <Panel title="Disk cleanup">
        {cleanupOk ? (
          <>
            <Row
              label="Cache, all apps"
              value={fmtBytes(totalCacheBytes(cleanupList))}
            />
            {topCacheApps(cleanupList, apps, 5).map((c) => (
              <TouchableOpacity
                key={c.package}
                className="flex-row items-center py-2"
                onPress={() => clearCache(c.package, c.label, c.bytes)}
                disabled={clearBusy !== null}
                style={clearBusy !== null ? { opacity: 0.5 } : undefined}
                accessibilityLabel={`Clear cache for ${c.label}`}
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
                  {clearBusy === c.package ? 'Clearing…' : fmtBytes(c.bytes)}
                </Text>
                <Text className="ml-1 text-[22px] text-onSurfaceVariant">›</Text>
              </TouchableOpacity>
            ))}
            {cleanupNote ? (
              <Text className="mt-2 text-bodySmall text-primary">{cleanupNote}</Text>
            ) : null}
            <Text className="mt-2 text-bodySmall text-outline">
              Only the contents of an app's cache and code-cache directories
              are ever deleted — app data, settings, accounts and files are
              never touched (never `pm clear`). The app rebuilds its cache
              as it runs. Tap any row to clear that app's cache.
            </Text>
          </>
        ) : (
          <Text className="py-1 text-bodySmall text-outline">
            Per-app cache clearing needs root with the rootzd module
            installed. Without root an app cannot clear another app's cache;
            Android's own path is App Info → Storage → Clear cache.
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
