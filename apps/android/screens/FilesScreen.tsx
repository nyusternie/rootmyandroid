/**
 * apps/android/screens/FilesScreen.tsx — the File Explorer (owner order
 * 2026-11-29, reference github.com/d4rken-org/butler — ideas only, GPL
 * code never copied). READ-ONLY v1: browse + file facts + capped text
 * previews. No write, no delete, no rename — and NEVER the relay lane
 * (owner confirmation 2026-11-29: arbitrary root file reads through
 * /terminal would bypass the whole approval/guard discipline; this
 * screen is local UI only).
 *
 * Two lanes, same JSON schemas (one parser set in apps.ts):
 *   • root — rootzd `fs list` / `fs read` over su (the measured
 *     namespace rules live in rootzd: /data/user*, /data/user_de, /data/app
 *     through /proc/1/root; everything else plain). Full facts incl.
 *     mode/owner/group; symlinks are listed with targets but never
 *     followed or read in v1.
 *   • SAF — the non-root tier (owner preference 2026-11-29): the holder
 *     picks the storage tree ONCE in the system picker; we browse it via
 *     DocumentsContract with a persisted grant. No "all files"
 *     permission. mode/owner/group are null there (never invented).
 *
 * Busy-state discipline (owner order 2026-11-29): every async action
 * disables AND dims its control with a Working… label.
 *
 * @format
 */

import React, { useEffect, useState } from 'react';
import {
  BackHandler,
  Modal,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView as SafeAreaRoot } from 'react-native-safe-area-context';
import {
  decodeBase64,
  looksBinary,
  parseFsListJson,
  parseFsReadJson,
  utf8Decode,
  type FsEntry,
} from '../apps';
import {
  AppsModule,
  Panel,
  Row,
  SafFilesModule,
  ScreenTitle,
  fmtBytes,
  useM3,
} from '../shared';
import toolsTitle from '../assets/tools-title.json';

type FsLane = 'root' | 'saf';

/** Parent path (string-normalized, '/' stays '/'). */
function parentOf(path: string): string {
  if (path === '/') return '/';
  const trimmed = path.replace(/\/+$/, '');
  const i = trimmed.lastIndexOf('/');
  return i <= 0 ? '/' : trimmed.slice(0, i);
}

/** Quick locations for the root lane (the measured, useful roots). */
const ROOT_QUICK: Array<{ label: string; path: string }> = [
  { label: '/', path: '/' },
  { label: '/data', path: '/data' },
  { label: '/data/data', path: '/data/data' },
  { label: '/data/app', path: '/data/app' },
  { label: '/data/local/tmp', path: '/data/local/tmp' },
  { label: '/storage/emulated/0', path: '/storage/emulated/0' },
  { label: '/system', path: '/system' },
  { label: '/vendor', path: '/vendor' },
];

function fmtMtime(ms: number | null): string {
  if (ms === null || ms <= 0) return 'unknown';
  return new Date(ms).toLocaleString();
}

export function FilesScreen() {
  const m3 = useM3(); // M3 scheme role values (tone colors)
  const [lane, setLane] = useState<FsLane>('saf');
  const [rootTierOk, setRootTierOk] = useState(false);
  const [rootTierTried, setRootTierTried] = useState(false);

  // Path state: root lane keeps an absolute path; SAF keeps the display
  // path the module builds ('' until the first listing names the root).
  const [rootPath, setRootPath] = useState('/');
  const [safPath, setSafPath] = useState('');
  const [safHasTree, setSafHasTree] = useState<boolean | null>(null);

  // Listing state.
  const [entries, setEntries] = useState<FsEntry[] | null>(null);
  const [listBusy, setListBusy] = useState(false);
  const [listError, setListError] = useState('');

  // Detail sheet + preview state.
  const [selected, setSelected] = useState<FsEntry | null>(null);
  const [readBusy, setReadBusy] = useState(false);
  const [preview, setPreview] = useState<{ kind: 'text' | 'binary' | 'failed'; text?: string } | null>(null);

  // Tree-picker busy (the system dialog can take a while to come back).
  const [pickBusy, setPickBusy] = useState(false);

  const loadList = (target: string) => {
    setListBusy(true);
    setListError('');
    const call =
      lane === 'root'
        ? AppsModule?.rootzdFsList?.(target)
        : SafFilesModule?.safList?.(target || '/');
    Promise.resolve(call)
      .then((out) => {
        const parsed = parseFsListJson(String(out ?? ''));
        if (parsed) {
          setEntries(parsed.entries);
          if (lane === 'saf' && !safPath) setSafPath(parsed.path);
        } else {
          setEntries([]);
          setListError('Listing failed — the path could not be read.');
        }
      })
      .catch((e: any) => {
        setEntries([]);
        setListError(String(e?.message || e || 'Listing failed.'));
      })
      .finally(() => setListBusy(false));
  };

  // Mount: probe both lanes — rootzd (one su call, same Magisk-prompt
  // cadence every root tier screen has) and the SAF tree grant.
  useEffect(() => {
    Promise.resolve(AppsModule?.rootzdFsList?.('/'))
      .then((out) => {
        if (parseFsListJson(String(out ?? ''))) setRootTierOk(true);
      })
      .catch(() => {})
      .finally(() => setRootTierTried(true));
    Promise.resolve(SafFilesModule?.safHasTree?.())
      .then((has) => {
        if (typeof has === 'boolean') setSafHasTree(has);
      })
      .catch(() => {});
  }, []);

  // Default lane: root when the probe answered, SAF otherwise.
  useEffect(() => {
    if (rootTierTried && rootTierOk) setLane('root');
  }, [rootTierTried, rootTierOk]);

  // Load the current directory whenever lane or path changes.
  const currentPath = lane === 'root' ? rootPath : safPath;
  useEffect(() => {
    if (lane === 'root' && !rootTierTried) return;
    if (lane === 'saf' && safHasTree === null) return;
    if (lane === 'saf' && safHasTree === false) return;
    loadList(currentPath || '/');
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [lane, rootPath, safPath, rootTierTried, safHasTree]);

  // Hardware back: up one directory (the tab itself is the root level).
  const canGoUp = lane === 'root' ? rootPath !== '/' : safPath !== '' && safPath !== '/';
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (selected !== null) {
        setSelected(null);
        setPreview(null);
        return true;
      }
      if (canGoUp) {
        goUp();
        return true;
      }
      return false;
    });
    return () => sub.remove();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [selected, canGoUp, lane, rootPath, safPath]);

  const goUp = () => {
    if (lane === 'root') {
      setRootPath(parentOf(rootPath));
    } else {
      setSafPath(parentOf(safPath || '/'));
    }
  };

  const openEntry = (e: FsEntry) => {
    if (!e.dir) {
      setSelected(e);
      setPreview(null);
      return;
    }
    setSelected(null);
    if (lane === 'root') setRootPath(e.path);
    else setSafPath(e.path);
  };

  const runPreview = (e: FsEntry) => {
    setReadBusy(true);
    setPreview(null);
    const call = lane === 'root' ? AppsModule?.rootzdFsRead?.(e.path) : SafFilesModule?.safRead?.(e.path);
    Promise.resolve(call)
      .then((out) => {
        const parsed = parseFsReadJson(String(out ?? ''));
        const bytes = parsed ? decodeBase64(parsed.data_b64) : null;
        if (!parsed || bytes === null) {
          setPreview({ kind: 'failed' });
        } else if (looksBinary(bytes)) {
          setPreview({ kind: 'binary' });
        } else {
          setPreview({ kind: 'text', text: utf8Decode(bytes) });
        }
      })
      .catch(() => setPreview({ kind: 'failed' }))
      .finally(() => setReadBusy(false));
  };

  const pickTree = () => {
    setPickBusy(true);
    Promise.resolve(SafFilesModule?.safPickTree?.())
      .then((granted) => {
        if (granted) {
          setSafHasTree(true);
          setSafPath('');
          loadList('/');
        }
      })
      .catch(() => {})
      .finally(() => setPickBusy(false));
  };

  const switchLane = (next: FsLane) => {
    if (next === lane) return;
    if (next === 'root' && !rootTierOk) return; // the toggle is disabled anyway
    setSelected(null);
    setPreview(null);
    setEntries(null);
    setLane(next);
  };

  const fmtLine = (e: FsEntry): string => {
    const bits: string[] = [];
    if (e.mode) bits.push(e.mode);
    if (e.owner !== null) bits.push(`${e.owner}:${e.group ?? '?'}`);
    bits.push(e.dir ? 'folder' : fmtBytes(e.size));
    return bits.join(' · ');
  };

  return (
    <View>
      <ScreenTitle title="Files" animation={toolsTitle} />
      <Text className="mb-4 text-bodyMedium text-onSurfaceVariant">
        Browse this phone — root tier with full file facts, or the storage
        tree you grant. Read-only: nothing is ever edited or deleted.
      </Text>
      {/* Lane toggle: root (when rootzd answered) or SAF storage — an
          M3 segmented-button pair (one pill outline, the selected segment
          fills secondaryContainer). */}
      <View className="mb-4 flex-row overflow-hidden rounded-full border border-outline">
        <TouchableOpacity
          className={`flex-1 items-center py-2.5 ${
            lane === 'root' ? 'bg-secondaryContainer' : ''
          }`}
          onPress={() => switchLane('root')}
          disabled={!rootTierOk || listBusy}
          style={rootTierOk ? undefined : { opacity: 0.5 }}
          accessibilityLabel="Browse with root"
        >
          <Text
            className="text-labelLarge font-medium"
            style={{ color: lane === 'root' && rootTierOk ? m3.onSecondaryContainer : m3.onSurfaceVariant }}
          >
            {rootTierOk ? 'System (root)' : 'System — needs rootzd'}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          className={`flex-1 items-center border-l border-outline py-2.5 ${
            lane === 'saf' ? 'bg-secondaryContainer' : ''
          }`}
          onPress={() => switchLane('saf')}
          disabled={listBusy}
          accessibilityLabel="Browse your storage"
        >
          <Text
            className="text-labelLarge font-medium"
            style={{ color: lane === 'saf' ? m3.onSecondaryContainer : m3.onSurfaceVariant }}
          >
            Your storage (no root)
          </Text>
        </TouchableOpacity>
      </View>
      {lane === 'root' && !rootTierOk && rootTierTried ? (
        <Panel>
          <Text className="text-bodyMedium text-onSurfaceVariant">
            The root tier needs root with the rootzd module installed.
            Without root an app cannot read system paths or other apps'
            private storage — use the storage lane instead.
          </Text>
        </Panel>
      ) : null}
      {lane === 'saf' ? (
        <Panel>
          {safHasTree === false ? (
            <>
              <Text className="mb-3 text-bodyMedium text-onSurfaceVariant">
                Pick the storage to browse — Android opens its own picker
                and remembers your choice. Only that tree is ever visible;
                revoke it anytime in system settings.
              </Text>
              <TouchableOpacity
                className="items-center rounded-full bg-primary py-2.5"
                onPress={pickTree}
                disabled={pickBusy}
                style={pickBusy ? { opacity: 0.5 } : undefined}
                accessibilityLabel="Choose folder in system picker"
              >
                <Text className="text-labelLarge font-medium text-onPrimary">
                  {pickBusy ? 'Opening picker…' : 'Choose folder'}
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <Text className="text-bodySmall text-outline">
              Browsing the tree you granted in the system picker. Revoke or
              change it in Android Settings → Apps → Root My Android.
            </Text>
          )}
        </Panel>
      ) : null}
      {lane === 'root' ? (
        <View className="mb-3 flex-row flex-wrap gap-2">
          {ROOT_QUICK.map((q) => (
            <TouchableOpacity
              key={q.path}
              className={`rounded-m3sm border px-2 py-1 ${
                rootPath === q.path ? 'border-secondaryContainer bg-secondaryContainer' : 'border-outline'
              }`}
              onPress={() => {
                setSelected(null);
                setRootPath(q.path);
              }}
              disabled={listBusy}
              style={listBusy ? { opacity: 0.5 } : undefined}
              accessibilityLabel={`Go to ${q.label}`}
            >
              <Text
                className="font-mono text-[11px]"
                style={{ color: rootPath === q.path ? m3.onSecondaryContainer : m3.onSurfaceVariant }}
              >
                {q.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}
      {/* Current path + Up. */}
      {(lane === 'saf' ? safHasTree === true : rootTierOk) ? (
        <View className="mb-3 flex-row items-center gap-3">
          <TouchableOpacity
            className="rounded-full border border-outline px-4 py-2"
            onPress={goUp}
            disabled={!canGoUp || listBusy}
            style={!canGoUp || listBusy ? { opacity: 0.5 } : undefined}
            accessibilityLabel="Go to parent folder"
          >
            <Text className="text-labelLarge font-medium text-primary">↑ Up</Text>
          </TouchableOpacity>
          <View className="flex-1">
            <Text className="font-mono text-bodySmall text-onSurfaceVariant" numberOfLines={2} selectable>
              {currentPath || '/'}
            </Text>
          </View>
        </View>
      ) : null}
      {listError ? (
        <TouchableOpacity
          className="mb-3 self-start rounded-full bg-secondaryContainer px-4 py-2.5"
          onPress={() => loadList(currentPath || '/')}
          disabled={listBusy}
          style={listBusy ? { opacity: 0.5 } : undefined}
          accessibilityLabel="Retry listing"
        >
          <Text className="text-labelLarge font-medium text-onSecondaryContainer">{listError} Tap to retry.</Text>
        </TouchableOpacity>
      ) : null}
      <Panel>
        {listBusy && entries === null ? (
          <Text className="py-2 text-bodyMedium text-onSurfaceVariant">Reading {currentPath || '/'}…</Text>
        ) : entries === null ? (
          <Text className="py-2 text-bodyMedium text-onSurfaceVariant">Nothing loaded yet.</Text>
        ) : entries.length === 0 ? (
          <Text className="py-2 text-bodyMedium text-onSurfaceVariant">
            {listError ? '' : 'This folder is empty.'}
          </Text>
        ) : (
          entries.map((e) =>
            e.symlink ? (
              // Symlinks never navigate and never read in v1 (the target is
              // shown) — a plain row, not a dead control (gate 10).
              <View key={e.path} className="py-2">
                <Text className="text-bodyLarge font-medium text-onSurface" numberOfLines={1}>
                  {e.name} →
                </Text>
                <Text className="mt-0.5 text-bodySmall text-onSurfaceVariant" numberOfLines={1}>
                  {e.symlink_target ?? 'unknown target'}
                </Text>
              </View>
            ) : (
              <TouchableOpacity
                key={e.path}
                className="flex-row items-center py-2"
                onPress={() => openEntry(e)}
                disabled={listBusy}
                style={listBusy ? { opacity: 0.5 } : undefined}
                accessibilityLabel={e.dir ? `Open folder ${e.name}` : `Details for ${e.name}`}
              >
                <View className="flex-1">
                  <Text className="text-bodyLarge font-medium text-onSurface" numberOfLines={1}>
                    {e.dir ? `▸ ${e.name}` : e.name}
                  </Text>
                  <Text className="mt-0.5 text-bodySmall text-onSurfaceVariant" numberOfLines={1}>
                    {fmtLine(e)}
                  </Text>
                </View>
                <Text className="ml-3 text-[22px] text-onSurfaceVariant">{e.dir ? '' : '›'}</Text>
              </TouchableOpacity>
            ),
          )
        )}
      </Panel>
      <Text className="mt-2 text-bodySmall text-outline">
        Read-only explorer: browse and inspect, never modify. Previews
        read the first 256 KiB of a file. Nothing here is ever relayed to
        another device or edited.
      </Text>

      {/* File detail sheet. */}
      <Modal visible={selected !== null} animationType="slide" onRequestClose={() => { setSelected(null); setPreview(null); }}>
        <SafeAreaRoot className="flex-1 bg-surface" edges={['top', 'bottom']}>
          <View className="flex-row items-center justify-between bg-surfaceContainer px-5 pb-3 pt-5">
            <Text className="flex-1 pr-3 text-titleLarge text-onSurface" numberOfLines={1}>
              {selected?.name ?? ''}
            </Text>
            <TouchableOpacity
              className="px-3 py-2"
              onPress={() => {
                setSelected(null);
                setPreview(null);
              }}
            >
              <Text className="text-labelLarge font-medium text-primary">Done</Text>
            </TouchableOpacity>
          </View>
          <ScrollView className="flex-1" contentContainerStyle={{ padding: 20, paddingBottom: 32 }}>
            {(() => {
              const e = selected;
              if (!e) return null;
              return (
                <>
                  <Panel title="File">
                    <Row label="Path" value={e.path} wide />
                    <Row
                      label="Type"
                      value={
                        e.dir ? 'folder' : e.symlink ? `symlink → ${e.symlink_target ?? 'unknown'}` : 'file'
                      }
                    />
                    <Row label="Size" value={fmtBytes(e.size)} />
                    <Row label="Modified" value={fmtMtime(e.mtime_ms)} />
                    {lane === 'root' ? (
                      <>
                        <Row label="Mode" value={e.mode ?? 'unknown'} />
                        <Row
                          label="Owner"
                          value={e.owner !== null ? `${e.owner}:${e.group ?? '?'}` : 'unknown'}
                        />
                      </>
                    ) : null}
                  </Panel>
                  {!e.dir && !e.symlink ? (
                    <>
                      <TouchableOpacity
                        className="items-center rounded-full border py-2.5"
                        style={[{ borderColor: m3.primary }, readBusy ? { opacity: 0.5 } : undefined]}
                        onPress={() => runPreview(e)}
                        disabled={readBusy}
                        accessibilityLabel={`Preview ${e.name} as text`}
                      >
                        <Text className="text-labelLarge font-medium text-primary">
                          {readBusy ? 'Reading…' : 'Preview text (first 256 KiB)'}
                        </Text>
                      </TouchableOpacity>
                      {e.size > 262144 ? (
                        <Text className="mt-2 text-bodySmall text-outline">
                          This file is {fmtBytes(e.size)} — only the first
                          256 KiB is read, and large previews can take a
                          moment.
                        </Text>
                      ) : null}
                      {preview?.kind === 'text' ? (
                        <View className="mt-3">
                          <ScrollView
                            className="rounded-m3xs border border-outlineVariant bg-surfaceContainerLowest"
                            nestedScrollEnabled
                            style={{ height: 320 }}
                          >
                            <Text className="p-2 font-mono text-[11px] leading-[16px] text-onSurface" selectable>
                              {preview.text}
                            </Text>
                          </ScrollView>
                          <Text className="mt-2 text-bodySmall text-outline">
                            Decoded as UTF-8 on this device; invalid
                            sequences render as �. The bytes never leave
                            the phone.
                          </Text>
                        </View>
                      ) : null}
                      {preview?.kind === 'binary' ? (
                        <Text className="mt-2 text-bodyMedium text-onSurfaceVariant">
                          Binary file — no text preview (a NUL byte was
                          found in the first 512 bytes).
                        </Text>
                      ) : null}
                      {preview?.kind === 'failed' ? (
                        <Text className="mt-2 text-bodyMedium" style={{ color: m3.warn }}>
                          The preview could not be read on this device.
                        </Text>
                      ) : null}
                    </>
                  ) : null}
                  {e.symlink ? (
                    <Text className="mt-2 text-bodySmall text-outline">
                      Symlinks are listed but never followed or read in v1 —
                      the target shown above is where they point.
                    </Text>
                  ) : null}
                </>
              );
            })()}
          </ScrollView>
        </SafeAreaRoot>
      </Modal>
    </View>
  );
}
