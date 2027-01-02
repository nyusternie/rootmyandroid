/**
 * apps/android/in-app-browser.ts — the app-wide in-app browser opener.
 *
 * Owner order 2027-01-02: "ALL THE GUIDES ARE OPENING IN EXTERNAL
 * BROWSER, BUT I WANT ALL LINKS OPENING IN OUR OWN EMBEDDED BROWSER
 * (UNDER EXPLORE)". Every in-app link (guides, /why, privacy, the
 * About rows, app pages) now opens the Discover tab's WebBrowserModal
 * (the native RMAWebView) instead of leaving the app via
 * Linking.openURL. The modal host is mounted ONCE at the App root
 * (App.tsx) and registers here; the helper falls back to the system
 * browser only when no host is mounted (unit tests / headless).
 *
 * Payment surfaces stay on the system browser by design: the PayPal
 * approve URL and the crypto wallet deep-links ride Linking.openURL
 * (ACTION_VIEW) — never a webview (PricingScreen / ConciergeScreen).
 *
 * @format
 */

import { Linking } from 'react-native';

type InAppBrowserListener = (url: string) => void;

let host: InAppBrowserListener | null = null;

/** Registers the single root browser-modal host (App.tsx). */
export function setInAppBrowserHost(fn: InAppBrowserListener | null): void {
  host = fn;
}

/** Opens `url` in the app's embedded browser (the Explore WebBrowserModal). */
export function openInAppBrowser(url: string): void {
  if (host) {
    host(url);
    return;
  }
  Linking.openURL(url).catch(() => {
    // No host and no system browser — the caller stays inert.
  });
}
