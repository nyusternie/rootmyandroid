/**
 * apps/android/__tests__/provider.test.ts — the Bring Your Own AI Provider
 * pure core (provider.ts): config normalization/validation, the pref
 * codec, the OpenAI-compatible request shape, and the reply parser.
 *
 * @format
 */

import {
  PROVIDER_PREF,
  normalizeProviderBaseUrl,
  normalizeProviderConfig,
  parseProviderConfig,
  parseProviderReply,
  providerConfigError,
  providerEndpoint,
  providerMessages,
  providerRequestBody,
  serializeProviderConfig,
} from '../provider';

describe('provider config validation / codec', () => {
  const good = { baseUrl: 'https://api.openai.com/v1/', apiKey: ' sk-test ', model: ' gpt-4o-mini ' };

  it('normalizes the base URL (trim + strip trailing slashes) and the fields', () => {
    expect(normalizeProviderBaseUrl(' https://api.openai.com/v1/// ')).toBe('https://api.openai.com/v1');
    expect(normalizeProviderConfig(good)).toEqual({
      baseUrl: 'https://api.openai.com/v1',
      apiKey: 'sk-test',
      model: 'gpt-4o-mini',
    });
  });

  it('flags the first invalid field', () => {
    expect(providerConfigError({ baseUrl: 'ftp://x', apiKey: 'k', model: 'm' })).toBe('url');
    expect(providerConfigError({ baseUrl: 'https://x', apiKey: '', model: 'm' })).toBe('key');
    expect(providerConfigError({ baseUrl: 'https://x', apiKey: 'k', model: '' })).toBe('model');
    expect(providerConfigError({ baseUrl: 'https://x', apiKey: 'k', model: 'm' })).toBeNull();
    expect(providerConfigError({ baseUrl: 'http://localhost:8080', apiKey: 'k', model: 'm' })).toBeNull();
  });

  it('round-trips through the pref codec; corrupted or invalid storage → null', () => {
    const raw = serializeProviderConfig(good);
    expect(parseProviderConfig(raw)).toEqual({ baseUrl: 'https://api.openai.com/v1', apiKey: 'sk-test', model: 'gpt-4o-mini' });
    expect(parseProviderConfig('')).toBeNull();
    expect(parseProviderConfig('{not json')).toBeNull();
    expect(parseProviderConfig('{"baseUrl":"ftp://x","apiKey":"k","model":"m"}')).toBeNull();
    expect(PROVIDER_PREF).toBe('provider_config');
  });
});

describe('provider request shape / reply parse', () => {
  it('joins the chat-completions endpoint', () => {
    expect(providerEndpoint('https://api.openai.com/v1/')).toBe('https://api.openai.com/v1/chat/completions');
  });

  it('builds the OpenAI-compatible body', () => {
    const body = providerRequestBody(
      { baseUrl: 'https://x', apiKey: 'k', model: 'gpt-4o-mini' },
      [{ role: 'user', content: 'hi' }],
    );
    expect(body).toEqual({
      model: 'gpt-4o-mini',
      messages: [{ role: 'user', content: 'hi' }],
      temperature: 0.6,
      max_tokens: 1024,
      stream: false,
    });
  });

  it('parses choices[0].message.content; empty / malformed → null', () => {
    expect(parseProviderReply({ choices: [{ message: { content: ' hello ' } }] })).toBe('hello');
    expect(parseProviderReply({ choices: [{ message: { content: '  ' } }] })).toBeNull();
    expect(parseProviderReply({ choices: [] })).toBeNull();
    expect(parseProviderReply(null)).toBeNull();
  });

  it('builds the system evidence + history messages (drops unknown roles)', () => {
    expect(
      providerMessages('EVIDENCE', [
        { role: 'user', content: 'u' },
        { role: 'tool', content: 'x' },
        { role: 'assistant', content: 'a' },
      ]),
    ).toEqual([
      { role: 'system', content: 'EVIDENCE' },
      { role: 'user', content: 'u' },
      { role: 'assistant', content: 'a' },
    ]);
    expect(providerMessages('', [{ role: 'user', content: 'u' }])).toEqual([{ role: 'user', content: 'u' }]);
  });
});
