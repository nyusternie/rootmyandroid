/**
 * apps/android/harness-client.ts — the llama-server runtime client shared
 * by the AI Harness screen and the Concierge's Local AI Harness lane:
 * health/props probes, the on-demand start (rooted su → the Rootz app's
 * wireless-ADB broadcast → honest failure), the /health poll loop, and
 * the /completion request. No React — the screens own their state; the
 * pure prompt/markdown/evidence core stays in ./harness.ts.
 *
 * @format
 */

import { RootzdLaneModule } from './shared';
import {
  completionBody,
  HARNESS_LLAMA_URL,
  parseLlamaProps,
  type HarnessProps,
} from './harness';
import {
  parseProviderReply,
  providerEndpoint,
  providerRequestBody,
  type ProviderConfig,
  type ProviderMessage,
} from './provider';

export const LLAMA_FETCH_TIMEOUT_MS = 4000;
export const LLAMA_START_TIMEOUT_MS = 180_000;
// 5 min: the Pixel 3 CPU runs Qwen3-4B at ~4 tok/s and the agent prompt
// (evidence + tool catalog + history) adds prompt-eval time — a 3-min cap
// cancelled a live step (measured 2027-01-01).
export const LLAMA_COMPLETION_TIMEOUT_MS = 300_000;
export const PROVIDER_COMPLETION_TIMEOUT_MS = 120_000;

export async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
  signal?: AbortSignal,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  // The caller's cancel signal (the CANCEL button) aborts the same
  // controller — the fetch rejects with AbortError and llama-server
  // cancels the running task (measured: "stop: cancel task" in the log).
  const onAbort = () => controller.abort();
  if (signal) {
    if (signal.aborted) controller.abort();
    else signal.addEventListener('abort', onAbort);
  }
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', onAbort);
  }
}

export function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/** GET /health → true only on HTTP 200 (the server is up and the model
 *  finished loading — llama-server answers 503 while loading). */
export async function fetchLlamaHealth(): Promise<boolean> {
  try {
    const res = await fetchWithTimeout(
      `${HARNESS_LLAMA_URL}/health`,
      { method: 'GET' },
      LLAMA_FETCH_TIMEOUT_MS,
    );
    return res.status === 200;
  } catch {
    return false;
  }
}

/** GET /props → the parsed generation settings, or null when the server
 *  is unreachable / the body is unreadable. */
export async function fetchLlamaProps(): Promise<HarnessProps | null> {
  try {
    const res = await fetchWithTimeout(
      `${HARNESS_LLAMA_URL}/props`,
      { method: 'GET' },
      LLAMA_FETCH_TIMEOUT_MS,
    );
    if (res.status !== 200) return null;
    return parseLlamaProps(await res.text());
  } catch {
    return null;
  }
}

export async function probeLlama(): Promise<{ running: boolean; props: HarnessProps | null }> {
  const running = await fetchLlamaHealth();
  if (!running) return { running: false, props: null };
  return { running: true, props: await fetchLlamaProps() };
}

/** Fire the on-demand start via the Rootz app's wireless-ADB broadcast
 *  (owner order 2027-01-01: "we are NOT using `su` until we get non-root
 *  working 100%" — the Rootz app owns the wireless-ADB stack and starts
 *  llama-server on demand). Rejects when the broadcast is unavailable —
 *  the caller renders the honest line. */
export async function requestStartLlama(): Promise<void> {
  if (RootzdLaneModule?.requestRootzStartLlama) {
    await Promise.resolve(RootzdLaneModule.requestRootzStartLlama());
    return;
  }
  throw new Error('NO_ROOT_PATH');
}

/** Poll /health until healthy or the deadline; resolves true when the
 *  server answered 200. `alive()` lets the screen stop the loop on
 *  unmount (never a timer zombie). */
export async function waitForLlamaHealthy(
  timeoutMs: number = LLAMA_START_TIMEOUT_MS,
  alive: () => boolean = () => true,
): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline && alive()) {
    await sleep(1000);
    if (!alive()) return false;
    if (await fetchLlamaHealth()) return true;
  }
  return false;
}

/** POST /completion (daemon-parity body) → the trimmed reply content. */
export async function requestCompletion(prompt: string, signal?: AbortSignal): Promise<string> {
  const res = await fetchWithTimeout(
    `${HARNESS_LLAMA_URL}/completion`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(completionBody(prompt)),
    },
    LLAMA_COMPLETION_TIMEOUT_MS,
    signal,
  );
  const json = (await res.json()) as { content?: string };
  return String(json?.content ?? '').trim();
}

/** POST {baseUrl}/chat/completions — the Bring Your Own AI Provider chat
 *  request (OpenAI-compatible; the key rides the Authorization header).
 *  Returns the trimmed reply content, or null on any failure. */
export async function requestProviderCompletion(
  cfg: ProviderConfig,
  messages: ProviderMessage[],
  signal?: AbortSignal,
): Promise<string | null> {
  try {
    const res = await fetchWithTimeout(
      providerEndpoint(cfg.baseUrl),
      {
        method: 'POST',
        headers: {
          'content-type': 'application/json',
          authorization: `Bearer ${cfg.apiKey}`,
        },
        body: JSON.stringify(providerRequestBody(cfg, messages)),
      },
      PROVIDER_COMPLETION_TIMEOUT_MS,
      signal,
    );
    if (!res.ok) return null;
    const body = await res.json().catch(() => null);
    return parseProviderReply(body);
  } catch {
    return null;
  }
}
