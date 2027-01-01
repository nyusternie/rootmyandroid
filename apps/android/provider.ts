/**
 * apps/android/provider.ts — "Bring Your Own AI Provider" (Rootz PRO,
 * owner order 2027-01-01): the pure config / validation / request-shape
 * core for a user-supplied OpenAI-compatible chat endpoint. The config
 * { baseUrl, apiKey, model } lives in the app-private pref
 * `provider_config` (AuditModule prefs) and is only ever sent to the
 * endpoint the holder names — never to our servers.
 *
 * WIRE (the OpenAI chat-completions shape):
 *   POST {baseUrl}/chat/completions
 *     Authorization: Bearer <apiKey>
 *     { model, messages: [{role, content}], temperature, max_tokens }
 *   → { choices: [{ message: { content } }] }
 *
 * @format
 */

export interface ProviderConfig {
  baseUrl: string;
  apiKey: string;
  model: string;
}

export interface ProviderMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export type ProviderFieldError = 'url' | 'key' | 'model';

/** The AuditModule pref key (app-private prefs). */
export const PROVIDER_PREF = 'provider_config';

/** Trim + strip trailing slashes (the endpoint join stays clean). */
export function normalizeProviderBaseUrl(raw: string): string {
  return String(raw ?? '').trim().replace(/\/+$/, '');
}

export function normalizeProviderConfig(cfg: ProviderConfig): ProviderConfig {
  return {
    baseUrl: normalizeProviderBaseUrl(cfg.baseUrl),
    apiKey: String(cfg.apiKey ?? '').trim(),
    model: String(cfg.model ?? '').trim(),
  };
}

/** The first invalid field, or null when the config is usable. */
export function providerConfigError(cfg: ProviderConfig): ProviderFieldError | null {
  const url = normalizeProviderBaseUrl(cfg.baseUrl);
  if (!/^https?:\/\/[^\s/]+/i.test(url)) return 'url';
  if (!String(cfg.apiKey ?? '').trim()) return 'key';
  if (!String(cfg.model ?? '').trim()) return 'model';
  return null;
}

/** Corrupted / absent storage degrades to null — the local harness lane
 *  then stays on the on-device model. */
export function parseProviderConfig(raw: string | null | undefined): ProviderConfig | null {
  try {
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    const p = parsed as Record<string, unknown>;
    const cfg = normalizeProviderConfig({
      baseUrl: typeof p.baseUrl === 'string' ? p.baseUrl : '',
      apiKey: typeof p.apiKey === 'string' ? p.apiKey : '',
      model: typeof p.model === 'string' ? p.model : '',
    });
    return providerConfigError(cfg) === null ? cfg : null;
  } catch {
    return null;
  }
}

export function serializeProviderConfig(cfg: ProviderConfig): string {
  return JSON.stringify(normalizeProviderConfig(cfg));
}

/** POST {baseUrl}/chat/completions — the joined endpoint. */
export function providerEndpoint(baseUrl: string): string {
  return `${normalizeProviderBaseUrl(baseUrl)}/chat/completions`;
}

/** The OpenAI-compatible chat body. */
export function providerRequestBody(
  cfg: ProviderConfig,
  messages: ProviderMessage[],
): Record<string, unknown> {
  return {
    model: String(cfg.model ?? '').trim(),
    messages,
    temperature: 0.6,
    max_tokens: 1024,
    stream: false,
  };
}

/** choices[0].message.content → trimmed reply, or null. */
export function parseProviderReply(body: unknown): string | null {
  if (!body || typeof body !== 'object') return null;
  const b = body as { choices?: Array<{ message?: { content?: unknown } }> };
  const content = b.choices?.[0]?.message?.content;
  if (typeof content !== 'string') return null;
  const trimmed = content.trim();
  return trimmed.length > 0 ? trimmed : null;
}

/** The system evidence + conversation history → provider messages. */
export function providerMessages(evidence: string, history: { role: string; content: string }[]): ProviderMessage[] {
  const out: ProviderMessage[] = [];
  if (evidence) out.push({ role: 'system', content: evidence });
  for (const m of history) {
    if (m.role === 'user' || m.role === 'assistant') {
      out.push({ role: m.role, content: m.content });
    }
  }
  return out;
}
