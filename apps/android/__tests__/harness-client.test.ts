/**
 * apps/android/__tests__/harness-client.test.ts — the fetchWithTimeout
 * caller cancel signal (the CANCEL button, owner order 2027-01-01:
 * "can we have a way to CANCEL a request/prompt?").
 *
 * @format
 */

import { fetchWithTimeout } from '../harness-client';

describe('fetchWithTimeout', () => {
  const originalFetch = globalThis.fetch;

  afterEach(() => {
    globalThis.fetch = originalFetch;
  });

  it('aborts the fetch when the caller signal aborts', async () => {
    const ctl = new AbortController();
    let seen: AbortSignal | undefined;
    globalThis.fetch = jest.fn((_url: string, init?: RequestInit) => {
      seen = init?.signal ?? undefined;
      return new Promise((_resolve, reject) => {
        init?.signal?.addEventListener('abort', () => {
          const err = new Error('aborted');
          err.name = 'AbortError';
          reject(err);
        });
      });
    }) as unknown as typeof fetch;
    const promise = fetchWithTimeout(
      'http://127.0.0.1:8399/completion',
      { method: 'POST' },
      5000,
      ctl.signal,
    );
    ctl.abort();
    await expect(promise).rejects.toThrow('aborted');
    expect(seen?.aborted).toBe(true);
  });

  it('resolves normally without a caller signal', async () => {
    globalThis.fetch = jest.fn(async () => ({ ok: true })) as unknown as typeof fetch;
    const res = await fetchWithTimeout('http://127.0.0.1:8399/health', { method: 'GET' }, 5000);
    expect(res.ok).toBe(true);
  });
});
