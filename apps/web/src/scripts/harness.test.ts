// @vitest-environment happy-dom
// src/scripts/harness.test.ts — boundary tests for the /harness page logic.
// The page markup is rebuilt in the fixture below (every #id and
// [data-field] node the module grabs), the module is imported FRESH per
// test and started with a dispatched DOMContentLoaded (happy-dom does not
// replay it on import), the /v1 calls run through the REAL api.js client
// against a routed fetch stub (same pattern as support.test.ts), and the
// relay leg is mocked at the module boundary (vi.mock('../lib/harness-relay.js'))
// — runRelayCommand itself is fully covered with real crypto in
// harness-relay.test.ts. Coverage plan Phase 2 (admin handoff 2026-12-21).
import { describe, expect, it, vi, afterEach } from 'vitest'
import { Window } from 'happy-dom'
import type { RelayResult } from '../lib/harness-relay.js'

// The relay leg is the harness-relay module's problem (covered there with
// real protocol crypto); here it is a controlled stand-in.
vi.mock('../lib/harness-relay.js', () => ({
  runRelayCommand: vi.fn(async () => ({
    ok: true,
    stdout: '',
    stderr: '',
    code: null,
    name: null,
    tier: 'shell',
    version: '26.12.19',
  })),
}))

const BASE = 'https://rootmyandroid.com/v1'
const ACCOUNT = '1234567890123456'
const ACCOUNT_SPACED = '1234 5678 9012 3456' // formatAccountNumber output
const DEVICE = 'ab'.repeat(32)
const DEVICE2 = 'cd'.repeat(32)
const TOKEN = 'e'.repeat(64)

type FetchMock = ReturnType<typeof vi.fn>
type FetchCall = [input: RequestInfo | URL, init?: RequestInit]
const callsOf = (m: FetchMock): FetchCall[] => m.mock.calls as unknown as FetchCall[]

function bodyOf(init?: RequestInit): Record<string, unknown> {
  return init?.body ? JSON.parse(String(init.body)) : {}
}

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

// A valid v1 snapshot fixture (HARNESS_SAMPLE's shape, distinct values so
// source paths are distinguishable from the shipped sample).
const SNAPSHOT = {
  schema: 1,
  collected_at: '2026-12-21T10:00:00Z',
  device: {
    id: DEVICE,
    name: 'Pixel 5',
    model: 'redfin',
    android: 'Android 14',
    total_ram_gib: 7.29,
    free_ram_gib: 3.71,
    thermal: 'nominal',
    battery_pct: 84,
    last_sync: '2026-12-21T09:00:00Z',
  },
  runtime: {
    name: 'llama.cpp',
    version: 'v0.9.0',
    backend: 'CPU',
    threads: 4,
    overhead_gib: 0.12,
  },
  agents: [
    {
      id: 'rootz-agent',
      name: 'Rootz Agent',
      runtime: 'llama.cpp',
      model: 'Qwen3-4B-Instruct-2507',
      quantization: 'Q4_K_M',
      parameters_b: 4.02,
      context: 8192,
      model_gib: 2.33,
      resident_gib: 2.68,
      status: 'running',
      endpoint: '127.0.0.1:8399',
      last_heartbeat: '2026-12-21T09:55:00Z',
      capabilities: ['read-only audit', 'shell plan'],
    },
  ],
}

const PAGE = `
<input id="account-number" readonly disabled>
<select id="device-select"></select>
<button id="load-devices-btn">Load devices</button>
<button id="sync-btn">Sync agents</button>
<div id="plan-required" class="hidden"><a href="/pricing">Upgrade</a></div>
<button id="demo-btn">Load sample</button>
<p id="sync-status"></p>
<div id="setup-action"></div>
<p id="sync-source"></p>
<span id="snapshot-badge"></span>
<p id="snapshot-note"></p>
<div id="agent-list"></div>
<template id="agent-card-template">
  <article>
    <span data-field="name"></span><span data-field="runtime"></span>
    <span data-field="model"></span><span data-field="quant"></span>
    <span data-field="params"></span><span data-field="context"></span>
    <span data-field="weights"></span><span data-field="resident"></span>
    <span data-field="endpoint"></span><span data-field="heartbeat"></span>
    <span data-field="status"></span><div data-field="capabilities"></div>
  </article>
</template>
<div id="chat-log"></div>
<form id="chat-form"><textarea id="chat-input"></textarea>
  <button id="chat-send-btn">Send</button></form>
<button id="chat-copy-btn">Copy Chat</button>
<button id="chat-clear-btn">Clear</button>
<p id="chat-status"></p>
<button id="relay-test-btn">Test relay</button>
<p id="relay-test-status"></p>
<details id="relay-test-detail" class="hidden"><pre id="relay-test-detail-text"></pre></details>
<details id="relay-setup"></details>
<p id="device-name" data-field="device-name"></p><p id="device-model" data-field="device-model"></p>
<p id="device-total-ram" data-field="device-total-ram"></p><p id="device-free-ram" data-field="device-free-ram"></p>
<p id="device-thermal" data-field="device-thermal"></p><p id="device-battery" data-field="device-battery"></p>
<p id="runtime-name" data-field="runtime-name"></p><p id="runtime-backend" data-field="runtime-backend"></p>
<p id="collected-at" data-field="collected-at"></p><p id="last-sync" data-field="last-sync"></p>
<p id="stat-agents" data-field="stat-agents"></p><p id="stat-running" data-field="stat-running"></p>
<p id="stat-free" data-field="stat-free"></p><p id="budget-used" data-field="budget-used"></p>
<p id="budget-free" data-field="budget-free"></p><p id="budget-pct" data-field="budget-pct"></p>
<p id="budget-headroom" data-field="budget-headroom"></p><div id="budget-fill" data-field="budget-fill"></div>
<p id="daemon-version"></p>
`

// A FRESH Window per test: harness.ts registers its DOMContentLoaded
// listener on the shared document and never removes it, so re-importing
// against one document accumulates live stale instances (every dispatch
// would re-run every prior test's page). A private window pins each test
// to exactly one instance.
let win: Window

async function freshStart(
  fetchMock: FetchMock,
  seed?: () => void,
): Promise<void> {
  vi.resetModules()
  win = new Window()
  vi.stubGlobal('document', win.document)
  vi.stubGlobal('window', win)
  vi.stubGlobal('localStorage', win.localStorage)
  win.document.body.innerHTML = PAGE
  seed?.()
  vi.stubGlobal('fetch', fetchMock)
  await import('./harness')
  // happy-dom does not replay DOMContentLoaded on import — dispatch it on
  // this test's private document (the module's listener is on it).
  win.document.dispatchEvent(new win.Event('DOMContentLoaded'))
}

// byId takes the BARE id (no hash prefix) — the styling gate (rule 14)
// scans source text for hand-rolled hex colors, and a hash-prefixed
// account-number selector string parses as a 3-char hex.
function byId<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id)
  if (!node) throw new Error(`missing #${id}`)
  return node as T
}

function field(name: string): HTMLElement {
  return document.querySelector(`[data-field="${name}"]`) as HTMLElement
}

function status(): string {
  return byId<HTMLParagraphElement>('sync-status').textContent ?? ''
}

// ACCOUNT-ENTRY IS /account-ONLY (ruling 2026-12-22): the field is
// display-only; tests seed the store /account writes.
function seedAccount(text: string): void {
  localStorage.setItem('rma.guardian.account', text)
}

// Default happy /v1 routing: one paired device + a live harness snapshot.
function happyFetch(overrides: {
  devices?: () => Response
  harness?: () => Response
  audits?: () => Response
} = {}): FetchMock {
  return vi.fn(async (input: RequestInfo | URL) => {
    const url = String(input)
    if (url === `${BASE}/relay/devices/list`) {
      return (
        overrides.devices?.() ??
        jsonResponse(200, {
          ok: true,
          devices: [{ device_id: DEVICE, device_name: 'Pixel 5' }],
        })
      )
    }
    if (url === `${BASE}/harness/agents/list`) {
      return (
        overrides.harness?.() ??
        jsonResponse(200, { ok: true, snapshot: SNAPSHOT, received_at: '2026-12-21T10:05:00Z' })
      )
    }
    if (url === `${BASE}/device/audit/list`) {
      return (
        overrides.audits?.() ?? jsonResponse(200, { ok: true, audits: [] })
      )
    }
    return jsonResponse(404, { ok: false, error: 'not_found' })
  })
}

// Reach the mock fn through the mocked module (same specifier the page uses).
const relay = async (): Promise<{ runRelayCommand: ReturnType<typeof vi.fn> }> => {
  const mod = (await import('../lib/harness-relay.js')) as unknown as {
    runRelayCommand: ReturnType<typeof vi.fn>
  }
  // The mock fn outlives vi.resetModules (the factory's mock is cached) —
  // clear the ledger so each test reads only its own calls.
  mod.runRelayCommand.mockClear()
  return mod
}

afterEach(() => {
  // Tear the private window down first — a pending 450 ms debounce timer
  // on a live window would fire into a LATER test and hit that test's
  // fetch stub (measured: stale timers phantom-doubled the call counts).
  win.happyDOM?.close()
  vi.unstubAllGlobals()
})

describe('harness page — boot + device picker', () => {
  it('boots onto the empty NOT SYNCED state with no stored account (P4)', async () => {
    await freshStart(vi.fn(async () => jsonResponse(404, { ok: false })))
    expect(byId<HTMLSpanElement>('snapshot-badge').textContent).toBe('NOT SYNCED')
    // The empty registry panel — no sample agent card until Load sample.
    expect(document.querySelectorAll('#agent-list article').length).toBe(0)
    expect(status()).toContain('account page')
    expect(byId<HTMLElement>('setup-action').textContent).toContain(
      'Get your 16-digit account',
    )
    // Empty device list placeholder.
    expect(byId<HTMLSelectElement>('device-select').options[0].textContent).toBe(
      'No devices paired to this account yet',
    )
  })

  it('auto-loads a stored account: devices listed, device auto-synced from the dedicated route', async () => {
    const fetchMock = happyFetch()
    await freshStart(fetchMock, () => {
      localStorage.setItem('rma.harness.account', ACCOUNT_SPACED)
    })

    await vi.waitFor(() => {
      expect(status()).toBe('Snapshot synced.')
    })
    const select = byId<HTMLSelectElement>('device-select')
    expect(select.options.length).toBe(1)
    expect(select.value).toBe(DEVICE)
    expect(select.options[0].textContent).toContain('Pixel 5 — abababab…')
    // The stored account was restored into the input.
    expect(byId<HTMLInputElement>('account-number').value).toBe(ACCOUNT_SPACED)
    // LIVE badge + plain source line.
    expect(byId<HTMLSpanElement>('snapshot-badge').textContent).toBe('LIVE SNAPSHOT')
    expect(byId<HTMLParagraphElement>('sync-source').textContent).toContain('Synced · updated')
    expect(byId<HTMLElement>('setup-action').textContent).toContain('Refresh snapshot')
    // The snapshot fields rendered from the route payload.
    expect(field('device-name').textContent).toBe('Pixel 5')
    expect(field('stat-agents').textContent).toBe('1')
    expect(field('stat-running').textContent).toBe('1')
    expect(field('budget-used').textContent).toBe('2.80 GiB')
    // The selected device persisted for the next visit.
    expect(localStorage.getItem('rma.harness.device')).toBe(DEVICE)
  })

  it('load devices: 404 says the account was not found', async () => {
    await freshStart(happyFetch({ devices: () => jsonResponse(404, { ok: false, error: 'account_not_found' }) }), () => seedAccount(ACCOUNT))
    byId<HTMLButtonElement>('load-devices-btn').click()
    await vi.waitFor(() => {
      expect(status()).toContain('Account not found — check the 16-digit number.')
    })
  })

  it('load devices: no stored account → the honest account-page prompt, zero requests', async () => {
    const fetchMock = happyFetch()
    await freshStart(fetchMock)
    byId<HTMLButtonElement>('load-devices-btn').click()
    expect(status()).toContain('account page')
    expect(callsOf(fetchMock).length).toBe(0)
  })

  it('load devices: zero paired accounts say so honestly', async () => {
    await freshStart(happyFetch({ devices: () => jsonResponse(200, { ok: true, devices: [] }) }), () => seedAccount(ACCOUNT))
    byId<HTMLButtonElement>('load-devices-btn').click()
    await vi.waitFor(() => {
      expect(status()).toContain('No devices paired to this account yet')
    })
    expect(byId<HTMLSelectElement>('device-select').options[0].textContent).toBe(
      'No devices paired to this account yet',
    )
  })

  it('the disabled field cannot type-load: boot auto-loads the store once (r. account-entry)', async () => {
    const fetchMock = happyFetch()
    await freshStart(fetchMock, () => seedAccount(ACCOUNT))
    await vi.waitFor(() => {
      expect(status()).toBe('Snapshot synced.')
    })
    const listCalls = callsOf(fetchMock).filter(([u]) => String(u).endsWith('/relay/devices/list'))
    expect(listCalls.length).toBe(1)
    expect(bodyOf(listCalls[0][1])).toEqual({ account_number: ACCOUNT })
    // The page never writes the store — /account owns it.
    expect(localStorage.getItem('rma.guardian.account')).toBe(ACCOUNT)
  })

  it('the legacy rma.harness.account key still boots the page (pre-ruling visitors)', async () => {
    const fetchMock = happyFetch()
    await freshStart(fetchMock, () => {
      localStorage.setItem('rma.harness.account', ACCOUNT_SPACED)
    })
    await vi.waitFor(() => {
      expect(status()).toBe('Snapshot synced.')
    })
    const listCalls = callsOf(fetchMock).filter(([u]) => String(u).endsWith('/relay/devices/list'))
    expect(listCalls.length).toBe(1)
    expect(bodyOf(listCalls[0][1])).toEqual({ account_number: ACCOUNT })
  })
})

describe('harness page — snapshot sync (r.102 gating)', () => {
  it('402 plan_required: its own state — no audit fallback, the /pricing CTA shows', async () => {
    const fetchMock = happyFetch({
      devices: () => jsonResponse(200, { ok: true, devices: [{ device_id: DEVICE, device_name: 'Pixel 5' }] }),
      harness: () => jsonResponse(402, { ok: false, error: 'plan_required' }),
    })
    await freshStart(fetchMock, () => {
      localStorage.setItem('rma.harness.account', ACCOUNT_SPACED)
    })
    await vi.waitFor(() => {
      expect(status()).toContain('needs an active Rootz LITE or Rootz PRO term')
    })
    expect(byId<HTMLElement>('plan-required').classList.contains('hidden')).toBe(false)
    // r.102: the audit fallback is 404-only — no audit call was made.
    expect(callsOf(fetchMock).some(([u]) => String(u).endsWith('/device/audit/list'))).toBe(false)
  })

  it('404 account_not_found: the account error, no audit fallback', async () => {
    const fetchMock = happyFetch({
      devices: () => jsonResponse(200, { ok: true, devices: [{ device_id: DEVICE, device_name: 'Pixel 5' }] }),
      harness: () => jsonResponse(404, { ok: false, error: 'account_not_found' }),
    })
    await freshStart(fetchMock, () => {
      localStorage.setItem('rma.harness.account', ACCOUNT_SPACED)
    })
    await vi.waitFor(() => {
      expect(status()).toContain('Account not found — check the 16-digit number.')
    })
    expect(callsOf(fetchMock).some(([u]) => String(u).endsWith('/device/audit/list'))).toBe(false)
  })

  it('404 (no snapshot yet): the audit fallback renders that device snapshot', async () => {
    const fetchMock = happyFetch({
      devices: () => jsonResponse(200, { ok: true, devices: [{ device_id: DEVICE, device_name: 'Pixel 5' }] }),
      harness: () => jsonResponse(404, { ok: false, error: 'not_found' }),
      audits: () =>
        jsonResponse(200, {
          ok: true,
          audits: [{ device_id: DEVICE, snapshot: SNAPSHOT }],
        }),
    })
    await freshStart(fetchMock, () => {
      localStorage.setItem('rma.harness.account', ACCOUNT_SPACED)
    })
    await vi.waitFor(() => {
      expect(status()).toBe('Snapshot synced.')
    })
    expect(byId<HTMLParagraphElement>('sync-source').textContent).toContain('Synced · updated')
    expect(field('device-name').textContent).toBe('Pixel 5')
    expect(localStorage.getItem('rma.harness.device')).toBe(DEVICE)
  })

  it('404 + audit with NO row for the device: the empty NOT SYNCED state (P4)', async () => {
    const fetchMock = happyFetch({
      devices: () => jsonResponse(200, { ok: true, devices: [{ device_id: DEVICE, device_name: 'Pixel 5' }] }),
      harness: () => jsonResponse(404, { ok: false, error: 'not_found' }),
      audits: () => jsonResponse(200, { ok: true, audits: [{ device_id: DEVICE2, snapshot: SNAPSHOT }] }),
    })
    await freshStart(fetchMock, () => {
      localStorage.setItem('rma.harness.account', ACCOUNT_SPACED)
    })
    await vi.waitFor(() => {
      expect(status()).toContain('No harness snapshot for this device yet')
    })
    expect(byId<HTMLSpanElement>('snapshot-badge').textContent).toBe('NOT SYNCED')
    expect(document.querySelectorAll('#agent-list article').length).toBe(0)
    expect(byId<HTMLElement>('setup-action').textContent).toContain('Retry sync')
  })

  it('429 on the harness route: the API retry_after lands in the message', async () => {
    const fetchMock = happyFetch({
      devices: () => jsonResponse(200, { ok: true, devices: [{ device_id: DEVICE, device_name: 'Pixel 5' }] }),
      harness: () => jsonResponse(429, { ok: false, error: 'rate_limited', retry_after: 60 }),
    })
    await freshStart(fetchMock, () => {
      localStorage.setItem('rma.harness.account', ACCOUNT_SPACED)
    })
    await vi.waitFor(() => {
      expect(status()).toContain('Too many harness requests — retry in 60s.')
    })
  })

  it('a network failure while reading the snapshot stays honest', async () => {
    const fetchMock = vi.fn(async (input: RequestInfo | URL) => {
      const url = String(input)
      if (url === `${BASE}/relay/devices/list`) {
        return jsonResponse(200, { ok: true, devices: [{ device_id: DEVICE, device_name: 'Pixel 5' }] })
      }
      throw new TypeError('fetch failed')
    })
    await freshStart(fetchMock, () => {
      localStorage.setItem('rma.harness.account', ACCOUNT_SPACED)
    })
    await vi.waitFor(() => {
      expect(status()).toBe('Network error while reading the snapshot.')
    })
  })

  it('the demo button reloads the labeled sample without any account request', async () => {
    const fetchMock = happyFetch()
    await freshStart(fetchMock, () => {
      localStorage.setItem('rma.harness.account', ACCOUNT_SPACED)
    })
    await vi.waitFor(() => {
      expect(status()).toBe('Snapshot synced.')
    })
    const callsBefore = callsOf(fetchMock).length
    byId<HTMLButtonElement>('demo-btn').click()
    expect(status()).toContain('Sample snapshot loaded')
    expect(byId<HTMLSpanElement>('snapshot-badge').textContent).toBe('SAMPLE')
    expect(byId<HTMLParagraphElement>('sync-source').textContent).toContain('no account request was made')
    expect(callsOf(fetchMock).length).toBe(callsBefore)
  })

  it('gates the relay when the synced rootzd is older than 26.12.22 (C)', async () => {
    const oldSnapshot = { ...SNAPSHOT, daemon: { name: 'rootzd', version: '26.12.20' } }
    const fetchMock = happyFetch({
      harness: () => jsonResponse(200, { ok: true, snapshot: oldSnapshot, received_at: '2026-12-21T10:05:00Z' }),
    })
    await freshStart(fetchMock, () => {
      localStorage.setItem('rma.harness.account', ACCOUNT_SPACED)
    })
    await vi.waitFor(() => {
      expect(status()).toContain('older than v26.12.22')
    })
    expect(byId<HTMLElement>('daemon-version').textContent).toBe('rootzd 26.12.20')
    const { runRelayCommand } = await relay()
    byId<HTMLButtonElement>('relay-test-btn').click()
    expect(byId<HTMLParagraphElement>('relay-test-status').textContent).toContain(
      'cannot approve browsers',
    )
    expect(runRelayCommand).not.toHaveBeenCalled()
  })
})

describe('harness page — model chat through the relay', () => {
  async function bootWithDevice(): Promise<void> {
    await freshStart(happyFetch(), () => {
      localStorage.setItem('rma.harness.account', ACCOUNT_SPACED)
    })
    await vi.waitFor(() => {
      expect(status()).toBe('Snapshot synced.')
    })
  }

  it('refuses to chat before an account/device is present', async () => {
    await freshStart(happyFetch())
    byId<HTMLButtonElement>('chat-send-btn').click()
    expect(byId<HTMLParagraphElement>('chat-status').textContent).toContain(
      'Enter your 16-digit account number above first.',
    )
  })

  it('sends the __harness_model__ command and renders the model reply', async () => {
    await bootWithDevice()
    const { runRelayCommand } = await relay()
    runRelayCommand.mockResolvedValueOnce({
      ok: true, stdout: 'Reboot to bootloader, then flash.\n', stderr: '', code: 0,
      name: 'Pixel 5', tier: 'root', version: '26.12.19',
    } as RelayResult)
    byId<HTMLTextAreaElement>('chat-input').value = 'how do I flash?'
    byId<HTMLFormElement>('chat-form').dispatchEvent(
      new Event('submit', { bubbles: true, cancelable: true }),
    )
    await vi.waitFor(() => {
      expect(byId<HTMLParagraphElement>('chat-status').textContent).toBe('Reply received.')
    })
    const bubbles = [...document.querySelectorAll('#chat-log > div')]
    expect(bubbles.length).toBe(2)
    expect(bubbles[0].textContent).toBe('how do I flash?')
    expect(bubbles[1].textContent).toContain('Reboot to bootloader')
    // The command wire: __harness_model__ + ChatML messages JSON.
    const arg = runRelayCommand.mock.calls[0][0] as Record<string, unknown>
    expect(arg.account).toBe(ACCOUNT_SPACED)
    expect(arg.device).toBe(DEVICE)
    expect(String(arg.command).startsWith('__harness_model__')).toBe(true)
    const payload = JSON.parse(String(arg.command).slice('__harness_model__'.length))
    expect(payload.temperature).toBe(0.6)
    expect(payload.n_predict).toBe(256)
    // The device-evidence block is prepended (never stored in chatHistory).
    expect(payload.messages).toHaveLength(2)
    expect(payload.messages[0].role).toBe('user')
    expect(payload.messages[0].content).toContain('Device snapshot from this phone')
    expect(payload.messages[0].content).toContain('RAM: 7.29 GiB total, 3.71 GiB free')
    expect(payload.messages[0].content).toContain('never invent app names')
    expect(payload.messages[1]).toEqual({ role: 'user', content: 'how do I flash?' })
  })

  it('renders light markdown in assistant bubbles (bold + bullets) and keeps raw text in history', async () => {
    await bootWithDevice()
    const { runRelayCommand } = await relay()
    runRelayCommand.mockResolvedValueOnce({
      ok: true, stdout: '**Storage**: free up space\n- item one\n- item two', stderr: '', code: 0,
      name: null, tier: 'root', version: '27.1.4',
    } as RelayResult)
    byId<HTMLTextAreaElement>('chat-input').value = 'disk?'
    byId<HTMLButtonElement>('chat-send-btn').click()
    await vi.waitFor(() => {
      expect(byId<HTMLParagraphElement>('chat-status').textContent).toBe('Reply received.')
    })
    const bubbles = [...document.querySelectorAll('#chat-log > div')]
    const reply = bubbles[bubbles.length - 1] as HTMLElement
    expect(reply.querySelector('strong')?.textContent).toBe('Storage')
    expect(reply.textContent).toContain('• item one')
    expect(reply.textContent).not.toContain('**')
    const saved = JSON.parse(localStorage.getItem(`rma.harness.chat.${DEVICE}`) ?? '[]')
    expect(saved[1].content).toBe('**Storage**: free up space\n- item one\n- item two')
  })

  it('an empty model reply is called out honestly, not rendered as a success', async () => {
    await bootWithDevice()
    const { runRelayCommand } = await relay()
    runRelayCommand.mockResolvedValueOnce({
      ok: true, stdout: '   \n', stderr: '', code: 0, name: null, tier: 'shell', version: '26.12.19',
    } as RelayResult)
    byId<HTMLTextAreaElement>('chat-input').value = 'hi'
    byId<HTMLButtonElement>('chat-send-btn').click()
    await vi.waitFor(() => {
      expect(byId<HTMLParagraphElement>('chat-status').textContent).toContain('Empty reply')
    })
    expect([...document.querySelectorAll('#chat-log > div')].pop()!.textContent).toContain(
      'The model returned an empty reply.',
    )
  })

  it('wireless_adb_not_ready: the friendly setup card opens with the steps', async () => {
    await bootWithDevice()
    const { runRelayCommand } = await relay()
    runRelayCommand.mockResolvedValueOnce({
      ok: false, stdout: '', stderr: 'wireless adb not ready', code: null,
      name: null, tier: 'shell', version: '', error: 'wireless_adb_not_ready',
    } as RelayResult)
    byId<HTMLTextAreaElement>('chat-input').value = 'ping'
    byId<HTMLButtonElement>('chat-send-btn').click()
    await vi.waitFor(() => {
      expect(byId<HTMLParagraphElement>('chat-status').textContent).toContain(
        'Wireless debugging is not ready on the phone',
      )
    })
    expect(byId<HTMLDetailsElement>('relay-setup').open).toBe(true)
  })

  it('the relay test button reports the device identity from a real exec', async () => {
    await bootWithDevice()
    const { runRelayCommand } = await relay()
    runRelayCommand.mockResolvedValueOnce({
      ok: true, stdout: 'uid=0(root)\n', stderr: '', code: 0,
      name: 'Pixel 5', tier: 'root', version: '26.12.19',
    } as RelayResult)
    byId<HTMLButtonElement>('relay-test-btn').click()
    await vi.waitFor(() => {
      expect(byId<HTMLParagraphElement>('relay-test-status').textContent).toContain(
        'Relay ready — Pixel 5 · root · v26.12.19. uid=0(root)',
      )
    })
    // The probe command carries the done marker the daemon echoes.
    const arg = runRelayCommand.mock.calls[0][0] as Record<string, unknown>
    expect(String(arg.command)).toContain('__ROOTZ_WEB_DONE__')
    expect(arg.doneMarker).toBe('__ROOTZ_WEB_DONE__')
  })

  it('clearing the chat empties the log and the history (device switch also clears)', async () => {
    await bootWithDevice()
    const { runRelayCommand } = await relay()
    runRelayCommand.mockResolvedValue({
      ok: true, stdout: 'ok', stderr: '', code: 0, name: null, tier: 'shell', version: '26.12.19',
    } as RelayResult)
    byId<HTMLTextAreaElement>('chat-input').value = 'first'
    byId<HTMLButtonElement>('chat-send-btn').click()
    await vi.waitFor(() => {
      expect(document.querySelectorAll('#chat-log > div').length).toBe(2)
    })
    byId<HTMLButtonElement>('chat-clear-btn').click()
    expect(document.querySelectorAll('#chat-log > div').length).toBe(0)
    expect(byId<HTMLParagraphElement>('chat-status').textContent).toContain('Chat cleared.')
  })

  it('approval_timeout: the chat says to approve on the phone (B)', async () => {
    await bootWithDevice()
    const { runRelayCommand } = await relay()
    runRelayCommand.mockResolvedValueOnce({
      ok: false, stdout: '', stderr: 'No one approved this browser on the device (60 s).', code: null,
      name: null, tier: '', version: '', error: 'approval_timeout',
    } as RelayResult)
    byId<HTMLTextAreaElement>('chat-input').value = 'hi'
    byId<HTMLButtonElement>('chat-send-btn').click()
    await vi.waitFor(() => {
      expect(byId<HTMLParagraphElement>('chat-status').textContent).toContain(
        'No one approved this browser on the phone within 60 s',
      )
    })
  })

  it('shows a thinking bubble + live progress while the model runs (elapsed ticker)', async () => {
    await bootWithDevice()
    const { runRelayCommand } = await relay()
    let resolveRun: (r: RelayResult) => void = () => {}
    runRelayCommand.mockReturnValueOnce(
      new Promise<RelayResult>((res) => {
        resolveRun = res
      }),
    )
    byId<HTMLTextAreaElement>('chat-input').value = 'disk space?'
    byId<HTMLButtonElement>('chat-send-btn').click()
    await vi.waitFor(() => {
      expect(document.querySelector('#chat-log .support-thinking')).not.toBeNull()
    })
    const call = runRelayCommand.mock.calls[0][0] as { onStatus?: (s: string) => void }
    call.onStatus?.('Phone: llama-server: starting on demand (cold model load — up to 180 s)')
    expect(byId<HTMLParagraphElement>('chat-status').textContent).toContain(
      'Phone: llama-server: starting on demand (cold model load — up to 180 s)',
    )
    resolveRun({ ok: true, stdout: 'ok', stderr: '', code: 0, name: null, tier: 'root', version: '27.1.2' } as RelayResult)
    await vi.waitFor(() => {
      expect(byId<HTMLParagraphElement>('chat-status').textContent).toBe('Reply received.')
    })
    expect(document.querySelector('#chat-log .support-thinking')).toBeNull()
  })

  it('persists the conversation in localStorage per device and restores it on reload (D)', async () => {
    await bootWithDevice()
    const { runRelayCommand } = await relay()
    runRelayCommand.mockResolvedValueOnce({
      ok: true, stdout: '2.8 GB free', stderr: '', code: 0, name: 'Pixel 5', tier: 'root', version: '27.1.3',
    } as RelayResult)
    byId<HTMLTextAreaElement>('chat-input').value = 'how much ram?'
    byId<HTMLButtonElement>('chat-send-btn').click()
    await vi.waitFor(() => {
      expect(byId<HTMLParagraphElement>('chat-status').textContent).toBe('Reply received.')
    })
    const saved = JSON.parse(localStorage.getItem(`rma.harness.chat.${DEVICE}`) ?? '[]')
    expect(saved).toEqual([
      { role: 'user', content: 'how much ram?' },
      { role: 'assistant', content: '2.8 GB free' },
    ])
    // Reload: a fresh window seeded with the same account + saved chat restores the bubbles.
    await freshStart(happyFetch(), () => {
      localStorage.setItem('rma.guardian.account', ACCOUNT_SPACED)
      localStorage.setItem(`rma.harness.chat.${DEVICE}`, JSON.stringify(saved))
    })
    await vi.waitFor(() => {
      expect(status()).toBe('Snapshot synced.')
    })
    await vi.waitFor(() => {
      expect(document.querySelectorAll('#chat-log > div').length).toBe(2)
    })
    expect(document.querySelectorAll('#chat-log > div')[1].textContent).toBe('2.8 GB free')
  })

  it('Clear chat removes the stored conversation (D)', async () => {
    await bootWithDevice()
    const { runRelayCommand } = await relay()
    runRelayCommand.mockResolvedValueOnce({
      ok: true, stdout: 'ok', stderr: '', code: 0, name: null, tier: 'root', version: '27.1.3',
    } as RelayResult)
    byId<HTMLTextAreaElement>('chat-input').value = 'hi'
    byId<HTMLButtonElement>('chat-send-btn').click()
    await vi.waitFor(() => {
      expect(byId<HTMLParagraphElement>('chat-status').textContent).toBe('Reply received.')
    })
    expect(localStorage.getItem(`rma.harness.chat.${DEVICE}`)).not.toBeNull()
    byId<HTMLButtonElement>('chat-clear-btn').click()
    expect(localStorage.getItem(`rma.harness.chat.${DEVICE}`)).toBeNull()
  })

  it('Copy Chat copies the role-prefixed transcript and toasts (E)', async () => {
    await bootWithDevice()
    const { runRelayCommand } = await relay()
    runRelayCommand.mockResolvedValueOnce({
      ok: true, stdout: 'hi there', stderr: '', code: 0, name: null, tier: 'root', version: '27.1.3',
    } as RelayResult)
    byId<HTMLTextAreaElement>('chat-input').value = 'hello'
    byId<HTMLButtonElement>('chat-send-btn').click()
    await vi.waitFor(() => {
      expect(byId<HTMLParagraphElement>('chat-status').textContent).toBe('Reply received.')
    })
    const writeText = vi.fn(async () => {})
    vi.stubGlobal('navigator', { clipboard: { writeText } })
    byId<HTMLButtonElement>('chat-copy-btn').click()
    await vi.waitFor(() => {
      expect(writeText).toHaveBeenCalledWith('You: hello\n\nRootz Agent: hi there')
    })
    expect(document.querySelector('.toast')?.textContent).toBe('Chat copied.')
  })
})
