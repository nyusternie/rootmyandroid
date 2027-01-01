import {
  NAV_HISTORY_MAX,
  popNav,
  recordNav,
  sameNav,
  type NavSnapshot,
} from '../nav-history';

const SCAN: NavSnapshot = { tab: 'scan', deviceScreen: 'hub' };
const APPS: NavSnapshot = { tab: 'apps', deviceScreen: 'hub' };
const HARNESS: NavSnapshot = { tab: 'apps', deviceScreen: 'harness' };
const DEVICES: NavSnapshot = { tab: 'device', deviceScreen: 'hub' };

describe('nav-history', () => {
  it('sameNav compares tab + deviceScreen', () => {
    expect(sameNav(SCAN, { tab: 'scan', deviceScreen: 'hub' })).toBe(true);
    expect(sameNav(SCAN, APPS)).toBe(false);
  });

  it('recordNav pushes the screen being left', () => {
    const h = recordNav([], SCAN, APPS, false);
    expect(h).toEqual([SCAN]);
  });

  it('recordNav ignores an unchanged snapshot', () => {
    expect(recordNav([], SCAN, SCAN, false)).toEqual([]);
  });

  it('recordNav ignores a back-restore', () => {
    expect(recordNav([SCAN], APPS, SCAN, true)).toEqual([SCAN]);
  });

  it('recordNav collapses a duplicate top', () => {
    const h = recordNav([SCAN], SCAN, APPS, false);
    expect(h).toEqual([SCAN]);
  });

  it('recordNav caps the stack at NAV_HISTORY_MAX', () => {
    let h: NavSnapshot[] = [];
    for (let i = 0; i < NAV_HISTORY_MAX + 10; i++) {
      h = recordNav(h, { tab: 't' + i, deviceScreen: 'hub' }, { tab: 't' + (i + 1), deviceScreen: 'hub' }, false);
    }
    expect(h.length).toBe(NAV_HISTORY_MAX);
    expect(h[0].tab).toBe('t10');
  });

  it('popNav returns the last screen and trims the stack', () => {
    const h = recordNav(recordNav([], SCAN, APPS, false), APPS, HARNESS, false);
    expect(h).toEqual([SCAN, APPS]);
    const r = popNav(h, HARNESS, SCAN);
    expect(r).not.toBeNull();
    expect(r!.target).toEqual(APPS);
    expect(r!.history).toEqual([SCAN]);
  });

  it('popNav skips an entry equal to the current screen', () => {
    const r = popNav([SCAN, APPS], APPS, SCAN);
    expect(r!.target).toEqual(SCAN);
    expect(r!.history).toEqual([]);
  });

  it('popNav falls back to the root when the stack is empty', () => {
    const r = popNav([], DEVICES, SCAN);
    expect(r!.target).toEqual(SCAN);
    expect(r!.history).toEqual([]);
  });

  it('popNav returns null at the root (exit)', () => {
    expect(popNav([], SCAN, SCAN)).toBeNull();
  });
});
