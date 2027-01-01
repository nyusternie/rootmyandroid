/**
 * apps/android/screens/WebBrowser.tsx — the DISCOVER tab's in-app web
 * browser modal (owner order 2027-01-01: "DISCOVER will also have a
 * 'web browser' (modal) to view (external) links"). A full-screen modal
 * hosting the native RMAWebView (WebViewManager.kt) with a compact
 * console header: close, host, reload, open-in-the-system-browser.
 *
 * @format
 */

import React, { useState } from 'react';
import { Linking, Modal, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { RMAWebView } from '../webview';
import { hostOf } from '../discover';
import { t } from '../i18n';

export function WebBrowserModal({ url, onClose }: { url: string; onClose: () => void }) {
  // Bumping the key remounts the WebView = a real reload (the native view
  // has no reload prop; a fresh instance loads `url` again).
  const [reloadKey, setReloadKey] = useState(0);
  return (
    <Modal visible animationType="slide" onRequestClose={onClose}>
      <SafeAreaView className="flex-1 bg-pPage" edges={['top', 'bottom']}>
        <View className="flex-row items-center gap-2 border-b border-consoleLine bg-surfaceContainer px-3 py-2">
          <TouchableOpacity
            className="rounded-m3xs border border-cyberCyan bg-consoleInset px-2.5 py-1"
            onPress={onClose}
            accessibilityLabel={t('discover_browser_close')}
          >
            <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">{t('discover_browser_close')}</Text>
          </TouchableOpacity>
          <Text className="flex-1 text-bodySmall text-consoleDim" numberOfLines={1}>
            {hostOf(url)}
          </Text>
          <TouchableOpacity
            className="rounded-m3xs border border-cyberCyan bg-consoleInset px-2.5 py-1"
            onPress={() => setReloadKey((k) => k + 1)}
            accessibilityLabel={t('discover_browser_reload')}
          >
            <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">{t('discover_browser_reload')}</Text>
          </TouchableOpacity>
          <TouchableOpacity
            className="rounded-m3xs border border-cyberCyan bg-consoleInset px-2.5 py-1"
            onPress={() => {
              Linking.openURL(url).catch(() => {});
            }}
            accessibilityLabel={t('discover_browser_open_external')}
          >
            <Text className="font-mono text-labelLarge font-bold uppercase text-cyberCyan">↗</Text>
          </TouchableOpacity>
        </View>
        <RMAWebView key={reloadKey} url={url} style={{ flex: 1 }} />
      </SafeAreaView>
    </Modal>
  );
}
