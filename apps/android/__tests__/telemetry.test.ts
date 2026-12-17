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
  appOpenDetail,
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
