/**
 * apps/android/screens/DiscoverScreen.tsx — the DISCOVER tab (owner order
 * 2027-01-01: "change the name + nav icon on EXPLORE screen to 'DISCOVER'
 * / DISCOVER will become an infinite scrolling social feed / DISCOVER
 * will also have a 'web browser' (modal) to view (external) links / move
 * Root & ROM over to the EXPLORE screen/tab").
 *
 * The feed reads the site's /discover.json manifest (the Why Root?
 * solutions, guides, kernels and promo films) and pages through it
 * forever (the pager loops). Every card opens its link in the in-app
 * WebBrowserModal (WebBrowser.tsx); the URL bar opens any address there
 * too. Root & ROM lives here as the tab's tool row.
 *
 * @format
 */

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  Share,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Panel, ScreenTitle, ToolRow, useM3 } from '../shared';
import {
  DISCOVER_FEED_URL,
  DISCOVER_PAGE_SIZE,
  nextFeedPage,
  normalizeBrowserUrl,
  parseDiscoverFeed,
  type DiscoverFeedItem,
} from '../discover';
import { WebBrowserModal } from './WebBrowser';
import toolsTitle from '../assets/tools-title.json';
import { t } from '../i18n';

type FeedRow = { item: DiscoverFeedItem; key: string };

function kindLabel(kind: DiscoverFeedItem['kind']): string {
  switch (kind) {
    case 'why':
      return t('discover_kind_why');
    case 'guide':
      return t('discover_kind_guide');
    case 'kernel':
      return t('discover_kind_kernel');
    case 'promo':
      return t('discover_kind_promo');
  }
}

export function DiscoverScreen({ onOpenRootRom }: { onOpenRootRom: () => void }) {
  const m3 = useM3();
  const [items, setItems] = useState<DiscoverFeedItem[] | null>(null);
  const [error, setError] = useState(false);
  const [rows, setRows] = useState<FeedRow[]>([]);
  const cursorRef = useRef(0);
  const [browserUrl, setBrowserUrl] = useState<string | null>(null);
  const [urlInput, setUrlInput] = useState('');
  const [urlError, setUrlError] = useState(false);

  const load = useCallback(() => {
    setError(false);
    setItems(null);
    setRows([]);
    cursorRef.current = 0;
    fetch(DISCOVER_FEED_URL)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error('http'))))
      .then((data) => {
        const parsed = parseDiscoverFeed(data);
        setItems(parsed);
        const first = nextFeedPage(parsed, 0, DISCOVER_PAGE_SIZE);
        cursorRef.current = first.cursor;
        setRows(first.page.map((item, i) => ({ item, key: `${item.id}#${i}` })));
      })
      .catch(() => setError(true));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Infinite scroll: each end-of-list appends the next page; the pager
  // loops back to the start when the manifest runs out.
  const loadMore = () => {
    if (!items || items.length === 0) return;
    const next = nextFeedPage(items, cursorRef.current, DISCOVER_PAGE_SIZE);
    cursorRef.current = next.cursor;
    setRows((prev) => {
      const base = prev.length;
      return [...prev, ...next.page.map((item, i) => ({ item, key: `${item.id}#${base + i}` }))];
    });
  };

  const openUrl = () => {
    const normalized = normalizeBrowserUrl(urlInput);
    if (!normalized) {
      setUrlError(true);
      return;
    }
    setUrlError(false);
    setBrowserUrl(normalized);
  };

  const header = (
    <View>
      <ScreenTitle title={t('discover_title')} animation={toolsTitle} />
      <Text className="mb-4 text-bodyMedium text-pBody">{t('discover_intro')}</Text>
      <Panel title={t('hub_rootrom_name')}>
        <ToolRow
          name={t('hub_rootrom_name')}
          desc={t('hub_rootrom_desc')}
          onPress={onOpenRootRom}
        />
      </Panel>
      <Panel title={t('discover_browser_title')}>
        <View className="flex-row items-center gap-2">
          <TextInput
            className="flex-1 rounded-m3xs border border-consoleLine bg-consoleInset px-3.5 py-2.5 font-mono text-bodyMedium text-consoleInk"
            placeholder={t('discover_browser_placeholder')}
            placeholderTextColor={m3.onSurfaceVariant}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="url"
            value={urlInput}
            onChangeText={(v) => {
              setUrlInput(v);
              if (urlError) setUrlError(false);
            }}
            onSubmitEditing={openUrl}
          />
          <TouchableOpacity
            className="items-center rounded-m3xs border border-cyberCyan bg-consoleInset px-3.5 py-2.5"
            onPress={openUrl}
            accessibilityLabel={t('discover_browser_go')}
          >
            <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">{t('discover_browser_go')}</Text>
          </TouchableOpacity>
        </View>
        {urlError ? (
          <Text className="mt-2 text-bodySmall" style={{ color: m3.error }}>
            {t('discover_browser_invalid')}
          </Text>
        ) : null}
      </Panel>
      <Text className="mb-2 font-display text-titleSmall uppercase tracking-[0.8px] text-consoleInk">
        {t('discover_feed_title')}
      </Text>
      {error ? (
        <Panel>
          <Text className="text-bodyMedium text-consoleDim">{t('discover_feed_error')}</Text>
          <TouchableOpacity
            className="mt-3 items-center rounded-m3xs border border-cyberCyan bg-consoleInset py-2.5"
            onPress={load}
            accessibilityLabel={t('discover_feed_retry')}
          >
            <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">{t('discover_feed_retry')}</Text>
          </TouchableOpacity>
        </Panel>
      ) : null}
      {!error && items === null ? (
        <View className="mb-4 flex-row items-center gap-2">
          <ActivityIndicator color={m3.primary} />
          <Text className="text-bodyMedium text-consoleDim">{t('discover_feed_loading')}</Text>
        </View>
      ) : null}
      {items !== null && items.length === 0 ? (
        <Text className="mb-4 text-bodyMedium text-consoleDim">{t('discover_feed_empty')}</Text>
      ) : null}
    </View>
  );

  return (
    <View className="flex-1">
      <FlatList
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: 12, paddingTop: 20, paddingBottom: 32 }}
        data={rows}
        keyExtractor={(row) => row.key}
        ListHeaderComponent={header}
        onEndReached={loadMore}
        onEndReachedThreshold={0.6}
        ListFooterComponent={
          rows.length > 0 ? (
            <Text className="py-3 text-center text-bodySmall text-consoleFaint">
              {t('discover_feed_more')}
            </Text>
          ) : undefined
        }
        renderItem={({ item: row }) => {
          const item = row.item;
          return (
            <Panel>
              {item.image ? (
                <Image
                  source={{ uri: item.image }}
                  style={{ width: '100%', aspectRatio: 16 / 9, marginBottom: 10 }}
                  resizeMode="cover"
                />
              ) : null}
              <View className="mb-1.5 flex-row items-center gap-2">
                <Text className="rounded-m3xs border border-cyberCyan bg-consoleInset px-2 py-0.5 font-mono text-labelSmall font-bold uppercase text-cyberCyan">
                  {kindLabel(item.kind)}
                </Text>
                {item.date ? (
                  <Text className="text-labelSmall text-consoleFaint">{item.date}</Text>
                ) : null}
              </View>
              <Text className="font-display text-titleSmall uppercase text-consoleInk">{item.title}</Text>
              {item.text ? (
                <Text className="mt-1.5 text-bodyMedium text-consoleBody">{item.text}</Text>
              ) : null}
              <View className="mt-3 flex-row gap-2">
                <TouchableOpacity
                  className="flex-1 items-center rounded-m3xs border border-cyberCyan bg-consoleInset py-2.5"
                  onPress={() => setBrowserUrl(item.url)}
                  accessibilityLabel={`${t('discover_open')} ${item.title}`}
                >
                  <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">{t('discover_open')}</Text>
                </TouchableOpacity>
                <TouchableOpacity
                  className="items-center rounded-m3xs border border-consoleLine bg-consoleInset px-3.5 py-2.5"
                  onPress={() => {
                    Share.share({ message: item.url }).catch(() => {});
                  }}
                  accessibilityLabel={`${t('discover_share')} ${item.title}`}
                >
                  <Text className="font-mono text-labelLarge font-bold uppercase text-consoleDim">{t('discover_share')}</Text>
                </TouchableOpacity>
              </View>
            </Panel>
          );
        }}
      />
      {browserUrl ? (
        <WebBrowserModal url={browserUrl} onClose={() => setBrowserUrl(null)} />
      ) : null}
    </View>
  );
}
