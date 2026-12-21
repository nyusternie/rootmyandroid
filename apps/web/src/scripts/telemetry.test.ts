// @vitest-environment happy-dom
// src/scripts/telemetry.test.ts — boundary tests for the web crash lane:
// the Sentry init contract (same-origin tunnel, release tag, no session
// tracking) and the PII scrubber (account numbers and every URL query
// string never leave the page). @sentry/browser is mocked at the module
// boundary — the scrubber itself is the REAL beforeSend from telemetry.ts.
// Coverage plan Phase 3 (admin handoff 2026-12-21).
import { describe, expect, it, vi, afterEach } from 'vitest'

const initOpts = vi.fn()
vi.mock('@sentry/browser', () => ({ init: initOpts }))

async function freshStart(): Promise<void> {
  vi.resetModules()
  initOpts.mockReset()
  await import('./telemetry')
}

afterEach(() => {
  vi.unstubAllGlobals()
})

// The event shape Sentry passes to beforeSend (only the fields the
// scrubber touches).
function syntheticEvent(overrides: Record<string, unknown> = {}): Record<string, any> {
  return {
    request: {
      url: 'https://rootmyandroid.com/account?paid=1&token=SECRET',
      headers: { 'user-agent': 'x' },
    },
    exception: { values: [{ type: 'Error', value: 'account 1234567890123456 not found' }] },
    message: 'paid order 987654321098 failed',
    breadcrumbs: [
      { message: 'resume token abc123456789012 tried' },
      { data: { from: '/support?code=abcd', n: '445566778899' } },
    ],
    ...overrides,
  }
}

describe('telemetry crash lane', () => {
  it('inits with the same-origin tunnel, the release tag, production, no session tracking', async () => {
    await freshStart()
    expect(initOpts).toHaveBeenCalledTimes(1)
    const opts = initOpts.mock.calls[0][0] as Record<string, unknown>
    expect(opts.tunnel).toBe('/v1/telemetry')
    expect(opts.environment).toBe('production')
    expect(opts.release).toBe('rootmyandroid-web@26.12.9')
    expect(opts.autoSessionTracking).toBe(false)
    // The DSN points at the GlitchTip project through the allowlist path —
    // the browser never contacts glitchtip.com directly (the tunnel is
    // same-origin), but the DSN configures the project id.
    expect(String(opts.dsn)).toContain('app.glitchtip.com/30775')
    expect(typeof opts.beforeSend).toBe('function')
  })

  it('beforeSend strips the query string and the headers from the request', async () => {
    await freshStart()
    const beforeSend = (initOpts.mock.calls[0][0] as { beforeSend: (e: unknown) => unknown })
      .beforeSend
    const event = syntheticEvent()
    const out = beforeSend(event) as ReturnType<typeof syntheticEvent>
    expect(out.request.url).toBe('https://rootmyandroid.com/account')
    expect(out.request.headers).toBeUndefined()
    // The event still passes through (returned, not dropped).
    expect(out.exception.values[0].type).toBe('Error')
  })

  it('beforeSend redacts long digit runs in exceptions, messages, and breadcrumbs', async () => {
    await freshStart()
    const beforeSend = (initOpts.mock.calls[0][0] as { beforeSend: (e: unknown) => unknown })
      .beforeSend
    const out = beforeSend(syntheticEvent()) as ReturnType<typeof syntheticEvent>
    expect(out.exception.values[0].value).toBe('account [digits] not found')
    expect(out.message).toBe('paid order [digits] failed')
    expect(out.breadcrumbs[0].message).toBe('resume token abc[digits] tried')
    expect(out.breadcrumbs[1].data.from).toBe('/support?code=abcd') // no digit run — unchanged
    expect(out.breadcrumbs[1].data.n).toBe('[digits]')
  })

  it('beforeSend survives events without optional sections', async () => {
    await freshStart()
    const beforeSend = (initOpts.mock.calls[0][0] as { beforeSend: (e: unknown) => unknown })
      .beforeSend
    const out = beforeSend({ message: 'boom 12345' }) as { message: string }
    // Short digit runs (under 6) survive — only secret-shaped runs redact.
    expect(out.message).toBe('boom 12345')
  })
})
