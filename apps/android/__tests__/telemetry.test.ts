/**
 * apps/android/__tests__/telemetry.test.ts — pure-core tests for the
 * first-party telemetry module (ruling 18, 2026-12-15): the first-crash
 * classifier and the consent-gated beacon queue. UI wiring
 * (App.tsx sheets/toggles) is gate-10 + on-device territory.
 */
import {
  BATCH_MAX,
  classifyStartup,
  createTelemetrySink,
  appDims,
  appOpenDetail,
  sanitizeDims,
  shouldAskForShare,
} from '../telemetry';

describe('classifyStartup (first-crash detector)', () => {
  it('first launch: no marker yet', () => {
    expect(classifyStartup(null)).toBe('first');
    expect(classifyStartup(undefined)).toBe('first');
    expect(classifyStartup('')).toBe('first');
  });
  it('stale active marker = the app closed unexpectedly', () => {
    expect(classifyStartup('active')).toBe('crash');
  });
  it('recorded end = clean', () => {
    expect(classifyStartup('ended')).toBe('clean');
  });
});

describe('the four funnel dimensions (admin handoff 2026-12-24)', () => {
  const now = () => 1700000000000;

  it('dims ride EVERY queued event — flavor, app_version, android, locale top-level per the wire contract', async () => {
    const post = jest.fn().mockResolvedValue({});
    const dims = () => ({ flavor: 'fdroid', app_version: '26.12.23', android: '14', locale: 'en' });
    const sink = createTelemetrySink({ allowed: () => true, post, now, dims });
    sink.record('plan_view', 'rootz_pro');
    sink.record('account_created');
    await sink.flush();
    const body = JSON.parse(post.mock.calls[0][0]);
    expect(body.events).toEqual([
      { name: 'plan_view', detail: 'rootz_pro', ts: 1700000000, flavor: 'fdroid', app_version: '26.12.23', android: '14', locale: 'en' },
      { name: 'account_created', ts: 1700000000, flavor: 'fdroid', app_version: '26.12.23', android: '14', locale: 'en' },
    ]);
  });

  it('no dims provider = the legacy {name, detail, ts} payload (back-compat pin)', async () => {
    const post = jest.fn().mockResolvedValue({});
    const sink = createTelemetrySink({ allowed: () => true, post, now });
    sink.record('screen_view', 'device');
    await sink.flush();
    const body = JSON.parse(post.mock.calls[0][0]);
    expect(body.events).toEqual([{ name: 'screen_view', detail: 'device', ts: 1700000000 }]);
  });

  it('dims are read at RECORD time — consent revoked mid-flight carries no stale dims', async () => {
    const post = jest.fn().mockResolvedValue({});
    let dims: () => { flavor: string } = () => ({ flavor: 'appstore' });
    const sink = createTelemetrySink({ allowed: () => true, post, now, dims: () => dims() });
    sink.record('app_open');
    dims = () => ({ flavor: 'fdroid' });
    sink.record('app_open');
    await sink.flush();
    const body = JSON.parse(post.mock.calls[0][0]);
    expect(body.events[0].flavor).toBe('appstore');
    expect(body.events[1].flavor).toBe('fdroid');
  });

  it('sanitizeDims mirrors the server guards — junk is dropped, never sent to die as NULL', () => {
    expect(sanitizeDims({ flavor: 'fdroid', app_version: '26.12.23', android: '14', locale: 'en' })).toEqual({
      flavor: 'fdroid',
      app_version: '26.12.23',
      android: '14',
      locale: 'en',
    });
    // flavor outside the ruling-18 vocabulary (fdroid | appstore | sideload)
    expect(sanitizeDims({ flavor: 'play' })).toEqual({});
    // version tokens: coarse dot-separated only, max 20 chars (api cleanVersion)
    expect(sanitizeDims({ app_version: '26.12.23 (beta)' })).toEqual({});
    expect(sanitizeDims({ app_version: 'x'.repeat(21) })).toEqual({});
    expect(sanitizeDims({ android: '14' })).toEqual({ android: '14' });
    // locale: letters/hyphen 2-20 (api cleanLang)
    expect(sanitizeDims({ locale: 'en' })).toEqual({ locale: 'en' });
    expect(sanitizeDims({ locale: 'e' })).toEqual({});
    expect(sanitizeDims({ locale: 'en US!' })).toEqual({});
    expect(sanitizeDims(null)).toEqual({});
    expect(sanitizeDims(undefined)).toEqual({});
  });

  it('appDims: flavor + locale synchronously; version only when cached; android absent in jest runtimes', () => {
    const d = appDims('26.12.23');
    // jest runs the appstore build-flavor constant; the i18n default is 'en'.
    expect(d.flavor).toBe('appstore');
    expect(d.app_version).toBe('26.12.23');
    expect(d.locale).toBe('en');
    // Platform.constants carries no Release under jest — the field is
    // dropped (server stores NULL), never junk.
    expect(d.android).toBeUndefined();
    // No cached version yet (pre-native-call events): absent, not faked.
    const early = appDims(null);
    expect(early.app_version).toBeUndefined();
  });
});

describe('createTelemetrySink (consent-gated queue)', () => {
  const now = () => 1700000000000;

  it('records NOTHING while usage consent is off — not collect-and-hold', async () => {
    const post = jest.fn().mockResolvedValue({});
    const sink = createTelemetrySink({ allowed: () => false, post, now });
    sink.record('app_open', 'appstore|sdk34');
    sink.record('screen_view', 'device');
    await sink.flush();
    expect(post).not.toHaveBeenCalled();
  });

  it('posts a batch of events as JSON, epoch-seconds timestamps', async () => {
    const post = jest.fn().mockResolvedValue({});
    const sink = createTelemetrySink({ allowed: () => true, post, now });
    sink.record('app_open', 'appstore|sdk34');
    sink.record('screen_view', 'device');
    await sink.flush();
    expect(post).toHaveBeenCalledTimes(1);
    const body = JSON.parse(post.mock.calls[0][0]);
    expect(body.events).toEqual([
      { name: 'app_open', detail: 'appstore|sdk34', ts: 1700000000 },
      { name: 'screen_view', detail: 'device', ts: 1700000000 },
    ]);
  });

  it('never sends more than 10 events per request and keeps the rest queued', async () => {
    const post = jest.fn().mockResolvedValue({});
    const sink = createTelemetrySink({ allowed: () => true, post, now });
    for (let i = 0; i < 25; i++) sink.record('screen_view', `s${i}`);
    // Hitting BATCH_MAX auto-flushes the first batch synchronously; the
    // in-flight flush blocks the concurrent ones, and the drain-continue
    // chain finishes the remainder on microtasks — yield a macrotask tick
    // so the chain settles, then flush once more as the belt-and-braces.
    await sink.flush();
    await new Promise<void>((r) => setTimeout(() => r(), 0));
    await sink.flush();
    const all = post.mock.calls.map((c) => JSON.parse(c[0]).events.length);
    expect(all.every((n: number) => n <= BATCH_MAX)).toBe(true);
    expect(all.reduce((a: number, b: number) => a + b, 0)).toBe(25);
  });

  it('drops silently when the endpoint fails — no retry loop, nothing kept', async () => {
    const post = jest.fn().mockRejectedValue(new Error('endpoint does not exist yet'));
    const sink = createTelemetrySink({ allowed: () => true, post, now });
    sink.record('session_duration', '42');
    await sink.flush();
    expect(post).toHaveBeenCalledTimes(1);
    // The failed batch is gone: a second flush posts nothing.
    await sink.flush();
    expect(post).toHaveBeenCalledTimes(1);
  });

  it('consent revoked mid-flight: the gate is evaluated at record time', async () => {
    let consent = true;
    const post = jest.fn().mockResolvedValue({});
    const sink = createTelemetrySink({ allowed: () => consent, post, now });
    sink.record('screen_view', 'before');
    consent = false;
    sink.record('screen_view', 'after');
    await sink.flush();
    const body = JSON.parse(post.mock.calls[0][0]);
    expect(body.events.map((e: { detail?: string }) => e.detail)).toEqual(['before']);
  });
});

describe('appOpenDetail', () => {
  it('carries the build flavor and the Android SDK level only', () => {
    const d = appOpenDetail();
    expect(/^(fdroid|appstore)\|sdk\d+$/.test(d)).toBe(true);
  });
});

describe('shouldAskForShare (anti-annoyance gate)', () => {
  it('asks at most ONCE EVER — any recorded ask (even without an answer) is final', () => {
    expect(shouldAskForShare('asked', false)).toBe(false);
    expect(shouldAskForShare(null, false)).toBe(true);
    expect(shouldAskForShare('', false)).toBe(true);
  });
  it('never asks in the same session as another ask (crash-consent sheet)', () => {
    expect(shouldAskForShare(null, true)).toBe(false);
  });
});
