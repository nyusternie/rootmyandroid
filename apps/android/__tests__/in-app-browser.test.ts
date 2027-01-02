/**
 * apps/android/__tests__/in-app-browser.test.ts — the app-wide in-app
 * browser opener (owner order 2027-01-02: all links open in our own
 * embedded browser — the Explore WebBrowserModal host). Pins: a
 * registered host receives the URL; the helper falls back to
 * Linking.openURL only when no host is mounted; clearing the host
 * restores the fallback.
 *
 * @format
 */

import { Linking } from 'react-native';
import { openInAppBrowser, setInAppBrowserHost } from '../in-app-browser';

describe('in-app-browser', () => {
  afterEach(() => {
    setInAppBrowserHost(null);
    jest.restoreAllMocks();
  });

  it('routes the URL to the registered host', () => {
    const seen: string[] = [];
    const spy = jest.spyOn(Linking, 'openURL').mockImplementation(() => Promise.resolve());
    setInAppBrowserHost((url) => seen.push(url));
    openInAppBrowser('https://rootmyandroid.com/guides/what-is-rooting');
    expect(seen).toEqual(['https://rootmyandroid.com/guides/what-is-rooting']);
    expect(spy).not.toHaveBeenCalled();
  });

  it('falls back to the system browser when no host is mounted', () => {
    const spy = jest.spyOn(Linking, 'openURL').mockImplementation(() => Promise.resolve());
    openInAppBrowser('https://rootmyandroid.com/why');
    expect(spy).toHaveBeenCalledWith('https://rootmyandroid.com/why');
  });

  it('clearing the host restores the fallback', () => {
    const seen: string[] = [];
    setInAppBrowserHost((url) => seen.push(url));
    setInAppBrowserHost(null);
    const spy = jest.spyOn(Linking, 'openURL').mockImplementation(() => Promise.resolve());
    openInAppBrowser('https://rootmyandroid.com/privacy');
    expect(seen).toEqual([]);
    expect(spy).toHaveBeenCalledWith('https://rootmyandroid.com/privacy');
  });
});
