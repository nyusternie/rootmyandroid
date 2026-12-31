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
  I18nManager,
  Image,
  Modal,
  ScrollView,
  Text,
  TouchableOpacity,
  useColorScheme,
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
  InfoRow,
} from '../shared';
import { useTheme } from '../theme-context';
import toolsTitle from '../assets/tools-title.json';
import patternDark from '../assets/pattern-dark.png';
import patternLight from '../assets/pattern-light.png';
import { chevronFor, dirMarkFor, t } from '../i18n';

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
  if (ms === null || ms <= 0) return t('common_unknown');
  return new Date(ms).toLocaleString();
}

export function FilesScreen() {
  const m3 = useM3(); // M3 scheme role values (tone colors)
  const scheme = useColorScheme();
  const theme = useTheme();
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
      <ScreenTitle title={t('files_title')} animation={toolsTitle} />
      <InfoRow title={t('files_title')} body={t('files_intro')} />
      {/* Lane toggle: root (when rootzd answered) or SAF storage — an
          M3 segmented-button pair (one pill outline, the selected segment
          fills secondaryContainer). */}
      <View className="mb-4 flex-row overflow-hidden rounded-m3xs border border-consoleLine bg-consoleInset">
        <TouchableOpacity
          className={`flex-1 items-center py-2.5 ${
            lane === 'root' ? 'bg-surfaceContainerHigh' : ''
          }`}
          onPress={() => switchLane('root')}
          disabled={!rootTierOk || listBusy}
          style={rootTierOk ? undefined : { opacity: 0.5 }}
          accessibilityLabel={t('files_lane_root_a11y')}
        >
          <Text
            className="font-mono text-labelLarge font-bold uppercase"
            style={{ color: lane === 'root' && rootTierOk ? m3.warn : m3.onSurfaceVariant }}
          >
            {rootTierOk ? t('files_lane_root_label') : t('files_lane_root_off')}
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          className={`flex-1 items-center border-l border-consoleLine py-2.5 ${
            lane === 'saf' ? 'bg-surfaceContainerHigh' : ''
          }`}
          onPress={() => switchLane('saf')}
          disabled={listBusy}
          accessibilityLabel={t('files_lane_saf_a11y')}
        >
          <Text
            className="font-mono text-labelLarge font-bold uppercase"
            style={{ color: lane === 'saf' ? m3.warn : m3.onSurfaceVariant }}
          >
            {t('files_lane_saf_label')}
          </Text>
        </TouchableOpacity>
      </View>
      {lane === 'root' && !rootTierOk && rootTierTried ? (
        <Panel>
          <Text className="text-bodyMedium text-consoleDim">
            {t('files_root_needed')}
          </Text>
        </Panel>
      ) : null}
      {lane === 'saf' ? (
        <Panel>
          {safHasTree === false ? (
            <>
              <Text className="mb-4 text-bodyMedium text-consoleDim">
                {t('files_saf_pick_intro')}
              </Text>
              <TouchableOpacity
                className="items-center rounded-m3xs border border-cyberYellow bg-cyberYellow py-2.5"
                onPress={pickTree}
                disabled={pickBusy}
                style={pickBusy ? { opacity: 0.5 } : undefined}
                accessibilityLabel={t('files_saf_choose_a11y')}
              >
                <Text className="font-displayBold text-labelLarge uppercase text-consolePage">
                  {pickBusy ? t('files_saf_picking') : t('files_saf_choose')}
                </Text>
              </TouchableOpacity>
            </>
          ) : (
            <Text className="text-bodySmall text-consoleFaint">
              {t('files_saf_browsing')}
            </Text>
          )}
        </Panel>
      ) : null}
      {lane === 'root' ? (
        <View className="mb-4 flex-row flex-wrap gap-2">
          {ROOT_QUICK.map((q) => (
            <TouchableOpacity
              key={q.path}
              className={`rounded-m3xs border px-2 py-1 ${
                rootPath === q.path ? 'border-cyberYellow bg-surfaceContainerHigh' : 'border-consoleLine bg-consoleInset'
              }`}
              onPress={() => {
                setSelected(null);
                setRootPath(q.path);
              }}
              disabled={listBusy}
              style={listBusy ? { opacity: 0.5 } : undefined}
              accessibilityLabel={t('files_go_to', { label: q.label })}
            >
              <Text
                className="font-mono text-[11px]"
                style={{ color: rootPath === q.path ? m3.warn : m3.onSurfaceVariant }}
              >
                {q.label}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : null}
      {/* Current path + Up. */}
      {(lane === 'saf' ? safHasTree === true : rootTierOk) ? (
        <View className="mb-4 flex-row items-center gap-3">
          <TouchableOpacity
            className="rounded-m3xs border border-cyberCyan bg-consoleInset px-4 py-2"
            onPress={goUp}
            disabled={!canGoUp || listBusy}
            style={!canGoUp || listBusy ? { opacity: 0.5 } : undefined}
            accessibilityLabel={t('files_up_a11y')}
          >
            <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">{t('files_up')}</Text>
          </TouchableOpacity>
          <View className="flex-1">
            <Text className="font-mono text-bodySmall text-pBody" numberOfLines={2} selectable>
              {currentPath || '/'}
            </Text>
          </View>
        </View>
      ) : null}
      {listError ? (
        <TouchableOpacity
          className="mb-3 self-start rounded-m3xs border border-cyberCyan bg-consoleInset px-4 py-2.5"
          onPress={() => loadList(currentPath || '/')}
          disabled={listBusy}
          style={listBusy ? { opacity: 0.5 } : undefined}
          accessibilityLabel={t('files_retry_a11y')}
        >
          <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">{t('files_list_error', { error: listError })}</Text>
        </TouchableOpacity>
      ) : null}
      <Panel>
        {listBusy && entries === null ? (
          <Text className="py-2 text-bodyMedium text-consoleDim">{t('files_reading_path', { path: currentPath || '/' })}</Text>
        ) : entries === null ? (
          <Text className="py-2 text-bodyMedium text-consoleDim">{t('files_nothing')}</Text>
        ) : entries.length === 0 ? (
          <Text className="py-2 text-bodyMedium text-consoleDim">
            {listError ? '' : t('files_empty')}
          </Text>
        ) : (
          entries.map((e) =>
            e.symlink ? (
              // Symlinks never navigate and never read in v1 (the target is
              // shown) — a plain row, not a dead control (gate 10).
              <View key={e.path} className="py-2">
                <Text className="text-bodyLarge font-medium text-consoleInk" numberOfLines={1}>
                  {e.name} →
                </Text>
                <Text className="mt-0.5 text-bodySmall text-consoleDim" numberOfLines={1}>
                  {e.symlink_target ?? t('files_unknown_target')}
                </Text>
              </View>
            ) : (
              <TouchableOpacity
                key={e.path}
                className="flex-row items-center py-2"
                onPress={() => openEntry(e)}
                disabled={listBusy}
                style={listBusy ? { opacity: 0.5 } : undefined}
                accessibilityLabel={e.dir ? t('files_open_folder_a11y', { name: e.name }) : t('files_details_a11y', { name: e.name })}
              >
                <View className="flex-1">
                  <Text className="text-bodyLarge font-medium text-consoleInk" numberOfLines={1}>
                    {e.dir ? `${dirMarkFor(I18nManager.isRTL)} ${e.name}` : e.name}
                  </Text>
                  <Text className="mt-0.5 text-bodySmall text-consoleDim" numberOfLines={1}>
                    {fmtLine(e)}
                  </Text>
                </View>
                <Text className="text-[22px] text-cyberCyan" style={{ marginStart: 12 }}>{e.dir ? '' : chevronFor(I18nManager.isRTL)}</Text>
              </TouchableOpacity>
            ),
          )
        )}
      </Panel>
      <Text className="mt-2 text-bodySmall text-pFaint">
        {t('files_footer')}
      </Text>

      {/* File detail sheet. */}
      <Modal visible={selected !== null} animationType="slide" onRequestClose={() => { setSelected(null); setPreview(null); }}>
        <SafeAreaRoot className="flex-1 bg-pPage" edges={['top', 'bottom']}>
          {theme.meta.pattern ? (
            <Image
              source={scheme === 'dark' ? patternDark : patternLight}
              style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
              resizeMode="repeat"
            />
          ) : null}
          <View className="flex-row items-center justify-between border-b border-consoleLine bg-surfaceContainer px-5 pb-3 pt-5">
            <Text className="flex-1 pr-3 font-display text-titleLarge uppercase text-consoleInk" numberOfLines={1}>
              {selected?.name ?? ''}
            </Text>
            <TouchableOpacity
              className="px-3 py-2"
              onPress={() => {
                setSelected(null);
                setPreview(null);
              }}
            >
              <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">{t('common_done')}</Text>
            </TouchableOpacity>
            {theme.meta.decor ? (
              <View className="absolute bottom-0 left-0 right-0 h-[2px] flex-row">
                <View className="flex-1 bg-cyberYellow" />
                <View className="flex-1 bg-cyberCyan" />
                <View className="flex-1 bg-primary" />
              </View>
            ) : null}
          </View>
          <ScrollView className="flex-1" contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 20, paddingBottom: 32 }}>
            {(() => {
              const e = selected;
              if (!e) return null;
              return (
                <>
                  <Panel title={t('files_panel_file')}>
                    <Row label={t('files_path')} value={e.path} wide />
                    <Row
                      label={t('files_type')}
                      value={
                        e.dir
                          ? t('files_type_folder')
                          : e.symlink
                            ? t('files_type_symlink', { target: e.symlink_target ?? t('common_unknown') })
                            : t('files_type_file')
                      }
                    />
                    <Row label={t('files_size')} value={fmtBytes(e.size)} />
                    <Row label={t('files_modified')} value={fmtMtime(e.mtime_ms)} />
                    {lane === 'root' ? (
                      <>
                        <Row label={t('files_mode')} value={e.mode ?? t('common_unknown')} />
                        <Row
                          label={t('files_owner')}
                          value={e.owner !== null ? `${e.owner}:${e.group ?? '?'}` : t('common_unknown')}
                        />
                      </>
                    ) : null}
                  </Panel>
                  {!e.dir && !e.symlink ? (
                    <>
                      <TouchableOpacity
                        className="items-center rounded-m3xs border border-cyberCyan bg-consoleInset py-2.5"
                        style={readBusy ? { opacity: 0.5 } : undefined}
                        onPress={() => runPreview(e)}
                        disabled={readBusy}
                        accessibilityLabel={t('files_preview_a11y', { name: e.name })}
                      >
                        <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">
                          {readBusy ? t('files_reading') : t('files_preview_btn')}
                        </Text>
                      </TouchableOpacity>
                      {e.size > 262144 ? (
                        <Text className="mt-2 text-bodySmall text-consoleFaint">
                          {t('files_large_note', { size: fmtBytes(e.size) })}
                        </Text>
                      ) : null}
                      {preview?.kind === 'text' ? (
                        <View className="mt-3">
                          <ScrollView
                            className="rounded-m3xs border border-consoleLine bg-consoleInset"
                            nestedScrollEnabled
                            style={{ height: 320 }}
                          >
                            <Text className="p-2 font-mono text-[11px] leading-[16px] text-consoleInk" selectable>
                              {preview.text}
                            </Text>
                          </ScrollView>
                          <Text className="mt-2 text-bodySmall text-consoleFaint">
                            {t('files_preview_meta')}
                          </Text>
                        </View>
                      ) : null}
                      {preview?.kind === 'binary' ? (
                        <Text className="mt-2 text-bodyMedium text-consoleDim">
                          {t('files_binary')}
                        </Text>
                      ) : null}
                      {preview?.kind === 'failed' ? (
                        <Text className="mt-2 text-bodyMedium" style={{ color: m3.warn }}>
                          {t('files_preview_failed')}
                        </Text>
                      ) : null}
                    </>
                  ) : null}
                  {e.symlink ? (
                    <Text className="mt-2 text-bodySmall text-consoleFaint">
                      {t('files_symlink_note')}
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
