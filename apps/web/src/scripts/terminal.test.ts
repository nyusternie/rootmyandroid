// @vitest-environment happy-dom
// src/scripts/terminal.test.ts — boundary tests for the /terminal page: the
// full browser relay session with REAL protocol crypto. The WebSocket class
// is faked at the global boundary (a controllable in-memory socket); every
// other protocol byte is genuine — the client hello comes from the real
// clientHello(), the welcome from the real daemonHello() daemon role, and
// the sealed frames round-trip through the real ChaCha20Poly1305 AEAD
// (same pattern as harness-relay.test.ts). The device-list leg runs
// through the real api.js client against a fetch stub. Coverage plan
// Phase 2 (admin handoff 2026-12-21).
import { describe, expect, it, vi, afterEach } from 'vitest'
import { Window } from 'happy-dom'
import { ChaCha20Poly1305 } from '@stablelib/chacha20poly1305'
import { generateKeyPairFromSeed } from '@stablelib/ed25519'
import { randomBytes as rbytes } from '@stablelib/random'
import {
  daemonHello,
  deviceIdFromPubkey,
  encodeFrame,
  encodeInner,
  parseFrame,
  parseInner,
  type Frame,
  type Inner,
} from '../lib/e2e.js'

const BASE = 'https://rootmyandroid.com/v1'
const ACCOUNT = '1234567890123456'
const ACCOUNT_SPACED = '1234 5678 9012 3456'
const DEVICE = 'ab'.repeat(32)

type FetchMock = ReturnType<typeof vi.fn>

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

// ---- In-memory WebSocket -------------------------------------------------------
class FakeWebSocket {
  static CONNECTING = 0
  static OPEN = 1
  static CLOSING = 2
  static CLOSED = 3
  static instances: FakeWebSocket[] = []
  url: string
  readyState = 0
  sent: string[] = []
  private listeners = new Map<string, Array<(ev: unknown) => void>>()

  constructor(url: string) {
    this.url = url
    FakeWebSocket.instances.push(this)
  }

  addEventListener(type: string, cb: (ev: unknown) => void): void {
    const list = this.listeners.get(type) ?? []
    list.push(cb)
    this.listeners.set(type, list)
  }

  send(data: string): void {
    this.sent.push(String(data))
  }

  close(): void {
    this.readyState = FakeWebSocket.CLOSED
    this.dispatch('close', { code: 1000 })
  }

  /** The server side of the socket: readyState transitions with the event,
   *  exactly like a real WebSocket. */
  serverOpen(): void {
    this.readyState = FakeWebSocket.OPEN
    this.dispatch('open', {})
  }

  dispatch(type: string, ev: unknown): void {
    for (const cb of this.listeners.get(type) ?? []) cb(ev)
  }
}

const origWebSocket = globalThis.WebSocket

// ---- Daemon-side AEAD ---------------------------------------------------------
function daemonSeal(key: Uint8Array, sid: Uint8Array, inner: Inner): string {
  const nonce = rbytes(12)
  const d = new ChaCha20Poly1305(key).seal(nonce, encodeInner(inner))
  return encodeFrame({ kind: 'enc', sid, n: nonce, d })
}

/** Seal a raw inner-JSON payload (for daemon→client-only kinds the
 *  client encoder deliberately cannot build, e.g. approval_required). */
function daemonSealRaw(key: Uint8Array, sid: Uint8Array, json: Record<string, unknown>): string {
  const nonce = rbytes(12)
  const d = new ChaCha20Poly1305(key).seal(nonce, new TextEncoder().encode(JSON.stringify(json)))
  return encodeFrame({ kind: 'enc', sid, n: nonce, d })
}

function openInnerFrom(frameText: string, key: Uint8Array): Inner | null {
  const frame = parseFrame(frameText)
  if (frame.kind !== 'enc') return null
  const pt = new ChaCha20Poly1305(key).open(frame.n, frame.d)
  return pt ? parseInner(pt) : null
}

const PAGE = `
<input id="account-number" readonly disabled>
<select id="device-select"></select>
<button id="load-devices-btn">Load</button>
<button id="connect-btn">Connect</button>
<button id="disconnect-btn" disabled>Disconnect</button>
<p id="conn-status"></p>
<div id="terminal-log"></div>
<button id="clear-btn">Clear</button>
<form id="command-form"><input id="command-input" disabled></form>
<button id="send-btn" disabled>Send</button>
<p id="devinfo-id"></p><p id="devinfo-name"></p>
<p id="devinfo-tier"></p><p id="devinfo-version"></p>
`

let win: Window = new Window()

async function freshStart(
  fetchMock: FetchMock,
  seed?: () => void,
  url = '/',
): Promise<void> {
  win.happyDOM.close()
  vi.resetModules()
  FakeWebSocket.instances = []
  win = new Window()
  vi.stubGlobal('document', win.document)
  vi.stubGlobal('window', win)
  vi.stubGlobal('localStorage', win.localStorage)
  win.location.href = `https://rootmyandroid.com${url}`
  vi.stubGlobal('location', win.location)
  win.document.body.innerHTML = PAGE
  seed?.()
  ;(globalThis as { WebSocket: unknown }).WebSocket = FakeWebSocket
  vi.stubGlobal('fetch', fetchMock)
  await import('./terminal')
  win.document.dispatchEvent(new win.Event('DOMContentLoaded'))
}

afterEach(() => {
  win.happyDOM.close()
  ;(globalThis as { WebSocket: unknown }).WebSocket = origWebSocket
  vi.unstubAllGlobals()
})

function node(id: string): HTMLElement {
  const el = win.document.getElementById(id)
  if (!el) throw new Error(`missing ${id}`)
  return el as unknown as HTMLElement
}

const status = (): string => node('conn-status').textContent ?? ''
const logText = (): string => node('terminal-log').textContent ?? ''

// ACCOUNT-ENTRY IS /account-ONLY (ruling 2026-12-22): the field is
// display-only; tests seed the store /account writes.
function seedAccount(text: string): void {
  localStorage.setItem('rma.guardian.account', text)
}

function devicesFetch(overrides: () => Response = () =>
  jsonResponse(200, {
    ok: true,
    devices: [{ device_id: DEVICE, device_name: 'Pixel 5' }],
  }),
): FetchMock {
  return devicesFetchWith(DEVICE, overrides)
}

// Secure-sync routes (key-mode connect): enroll derives the client_id the
// way the api does — SHA-256 hex of the raw 32-byte pubkey — and the
// challenge issues a fixed base64url 32-byte challenge.
async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes.slice().buffer)
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function b64ToBytesTest(value: string): Uint8Array {
  const bin = atob(value.replace(/-/g, '+').replace(/_/g, '/'))
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return bytes
}

function devicesFetchWith(device: string, overrides?: () => Response): FetchMock {
  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    if (url === `${BASE}/relay/devices/list`) {
      return (
        overrides?.() ??
        jsonResponse(200, { ok: true, devices: [{ device_id: device, device_name: 'Pixel 5' }] })
      )
    }
    if (url === `${BASE}/relay/clients`) {
      const body = JSON.parse(String(init?.body)) as { client_pubkey: string }
      const clientId = await sha256Hex(b64ToBytesTest(body.client_pubkey))
      return jsonResponse(201, { ok: true, client_id: clientId, evicted_client_name: null })
    }
    if (url === `${BASE}/relay/client-challenge`) {
      let bin = ''
      for (let i = 0; i < 32; i++) bin += String.fromCharCode((i * 11 + 5) & 0xff)
      const challenge = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
      return jsonResponse(200, { ok: true, challenge, expires_at: 1, ttl_seconds: 300 })
    }
    return jsonResponse(404, { ok: false, error: 'not_found' })
  })
}

/** Drive connect → open → hello → real welcome. Returns the daemon key/sid. */
function driveSession(daemonSeed: Uint8Array): { key: Uint8Array; sid: Uint8Array } {
  ;(node('connect-btn') as HTMLButtonElement).click()
  const sock = FakeWebSocket.instances.at(-1)!
  sock.serverOpen()
  const hello = parseFrame(sock.sent[0])
  const daemon = daemonHello(daemonSeed, hello as Frame)
  sock.dispatch('message', { data: daemon.welcome })
  if (hello.kind === 'hello') return { key: daemon.key, sid: hello.sid }
  throw new Error('no hello')
}

/** Open a session with a device whose identity key matches the given seed. */
function bootAndConnect(fetchMock: FetchMock, daemonSeed: Uint8Array): FakeWebSocket {
  void fetchMock
  const device = 'ab'.repeat(32)
  const sock = FakeWebSocket.instances.at(-1)!
  return sock
}

function sendCommand(cmd: string): void {
  const input = node('command-input') as HTMLInputElement
  input.value = cmd
  const form = node('command-form') as unknown as HTMLFormElement
  form.dispatchEvent(
    new win.Event('submit', { bubbles: true, cancelable: true }) as unknown as Event,
  )
}

describe('terminal page — boot + device list', () => {
  it('boots with no account onto the placeholder; a ?device= link is offered anyway', async () => {
    await freshStart(devicesFetch(), undefined, `/?device=${'cd'.repeat(32)}`)
    const select = node('device-select') as HTMLSelectElement
    expect(select.options.length).toBe(1)
    expect(select.options[0].textContent).toContain('Device from your link — cdcdcdcd…')
    expect(select.value).toBe('cd'.repeat(32))
  })

  it('auto-loads a stored account and prefers the ?device= link in the picker', async () => {
    const fetchMock = devicesFetch()
    await freshStart(fetchMock, () => {
      localStorage.setItem('rma.terminal.account', ACCOUNT_SPACED)
      localStorage.setItem('rma.terminal.device', DEVICE)
    }, `/?device=${'cd'.repeat(32)}`)
    await vi.waitFor(() => {
      expect(status()).toBe('Device found — press Connect.')
    })
    const select = node('device-select') as HTMLSelectElement
    expect(select.options.length).toBe(2)
    // The linked device wins over the last-used one.
    expect(select.value).toBe('cd'.repeat(32))
    // Wire: the list call.
    const call = (fetchMock.mock.calls as unknown as Array<[RequestInfo, RequestInit]>).find(
      ([u]) => String(u).endsWith('/relay/devices/list'),
    )
    expect(JSON.parse(String(call?.[1]?.body))).toEqual({ account_number: ACCOUNT })
  })

  it('list failures: 404/429/500/network each land their own status', async () => {
    const cases: Array<[() => Response | Promise<Response>, string]> = [
      [() => jsonResponse(404, { ok: false }), 'Account not found — check the 16-digit number.'],
      [() => jsonResponse(429, { ok: false }), 'Too many device-list requests — wait a minute, then retry.'],
      [() => jsonResponse(500, { ok: false }), 'Could not load devices. Retry in a moment.'],
    ]
    for (const [responder, expected] of cases) {
      await freshStart(devicesFetch(responder as () => Response), () => seedAccount(ACCOUNT))
      ;(node('load-devices-btn') as HTMLButtonElement).click()
      await vi.waitFor(() => {
        expect(status()).toBe(expected)
      })
    }
    await freshStart(
      vi.fn(async () => {
        throw new TypeError('fetch failed')
      }),
      () => seedAccount(ACCOUNT),
    )
    ;(node('load-devices-btn') as HTMLButtonElement).click()
    await vi.waitFor(() => {
      expect(status()).toBe('Network error. Is the API reachable?')
    })
  })

  it('the disabled field cannot type-load: boot auto-loads the store once; refresh re-reads it (r. account-entry)', async () => {
    const fetchMock = devicesFetch()
    await freshStart(fetchMock, () => seedAccount(ACCOUNT))
    await vi.waitFor(() => {
      expect(status()).toContain('Device found')
    })
    const bootCalls = (fetchMock.mock.calls as unknown as Array<[RequestInfo]>).filter(([u]) =>
      String(u).endsWith('/relay/devices/list'),
    ).length
    expect(bootCalls).toBe(1)
    ;(node('load-devices-btn') as HTMLButtonElement).click()
    await vi.waitFor(() => {
      expect(
        (fetchMock.mock.calls as unknown as Array<[RequestInfo]>).filter(([u]) =>
          String(u).endsWith('/relay/devices/list'),
        ).length,
      ).toBe(bootCalls + 1)
    })
  })

  it('connect guards: no stored account, or none picked, never opens a socket', async () => {
    await freshStart(devicesFetch())
    ;(node('connect-btn') as HTMLButtonElement).click()
    expect(status()).toContain('account page')
    const seeded = await freshStart(devicesFetch(), () => seedAccount(ACCOUNT))
    void seeded
    ;(node('connect-btn') as HTMLButtonElement).click()
    expect(status()).toBe('Pick a device from the list (or load your account first).')
    expect(FakeWebSocket.instances.length).toBe(0)
  })
})

describe('terminal page — the live E2E session', () => {
  async function connectReady(daemonSeed: Uint8Array): Promise<{
    sock: FakeWebSocket
    key: Uint8Array
    sid: Uint8Array
    device: string
  }> {
    // The device id IS the daemon identity's pubkey hash (processWelcome
    // verifies the welcome against the picked id — any mismatch aborts).
    const device = deviceIdFromPubkey(generateKeyPairFromSeed(daemonSeed).publicKey)
    await freshStart(devicesFetchWith(device), () => {
      localStorage.setItem('rma.terminal.account', ACCOUNT_SPACED)
    })
    await vi.waitFor(() => {
      expect(status()).toBe('Device found — press Connect.')
    })
    ;(node('connect-btn') as HTMLButtonElement).click()
    // The dial is async (enroll + challenge fetches) — wait for the socket.
    await vi.waitFor(() => {
      if (FakeWebSocket.instances.length < 1) throw new Error('socket not opened yet')
    })
    const sock = FakeWebSocket.instances.at(-1)!
    // KEY MODE (secure sync): the connect URL carries the device ONLY —
    // the account number is no longer a tunnel credential.
    expect(sock.url).toBe(`wss://relay.rootmyandroid.com/connect?device=${device}`)
    sock.serverOpen()
    // The socket's first message is the client_auth handshake; the relay
    // answers client_authed once the device holder approves.
    const auth = JSON.parse(sock.sent[0]) as { type: string; client_id: string }
    expect(auth.type).toBe('client_auth')
    sock.dispatch('message', {
      data: JSON.stringify({ type: 'client_authed', client_id: auth.client_id }),
    })
    await vi.waitFor(() => {
      if (sock.sent.length < 2) throw new Error('hello not sent yet')
    })
    const hello = parseFrame(sock.sent[1])
    const daemon = daemonHello(daemonSeed, hello as Frame)
    sock.dispatch('message', { data: daemon.welcome })
    if (hello.kind !== 'hello') throw new Error('no hello')
    await vi.waitFor(() => {
      expect(status()).toBe('Connected — E2E encrypted ✓')
    })
    return { sock, key: daemon.key, sid: hello.sid, device }
  }

  it('connects end-to-end with real crypto: hello → welcome → session_info → stdout/stderr', async () => {
    const daemonSeed = rbytes(32)
    const { sock, key, sid, device } = await connectReady(daemonSeed)
    expect(node('devinfo-id').textContent).toBe(device)

    sock.dispatch('message', {
      data: daemonSeal(key, sid, { kind: 'session_info', name: 'Pixel 5', tier: 'root', version: '26.12.19' }),
    })
    expect(node('devinfo-name').textContent).toBe('Pixel 5')
    expect(node('devinfo-tier').textContent).toBe('root')
    expect(node('devinfo-version').textContent).toBe('v26.12.19')

    sock.dispatch('message', {
      data: daemonSeal(key, sid, { kind: 'stdout', d: new TextEncoder().encode('uid=0(root)') }),
    })
    sock.dispatch('message', {
      data: daemonSeal(key, sid, { kind: 'stderr', d: new TextEncoder().encode('warning!') }),
    })
    expect(logText()).toContain('uid=0(root)')
    expect(logText()).toContain('warning!')

    // A command typed into the connected session is sealed as stdin.
    sendCommand('getprop ro.product.model')
    const stdin = openInnerFrom(sock.sent.at(-1)!, key)
    expect(stdin?.kind).toBe('stdin')
    expect(new TextDecoder().decode((stdin as { d: Uint8Array }).d)).toBe('getprop ro.product.model\n')
    expect(logText()).toContain('$ getprop ro.product.model')
  })

  it('a command submitted before the handshake queues and rides the session once welcome lands', async () => {
    const daemonSeed = rbytes(32)
    const device = deviceIdFromPubkey(generateKeyPairFromSeed(daemonSeed).publicKey)
    await freshStart(devicesFetchWith(device), () => {
      localStorage.setItem('rma.terminal.account', ACCOUNT_SPACED)
    })
    await vi.waitFor(() => {
      expect(status()).toBe('Device found — press Connect.')
    })
    ;(node('connect-btn') as HTMLButtonElement).click()
    await vi.waitFor(() => {
      if (FakeWebSocket.instances.length < 1) throw new Error('socket not opened yet')
    })
    const sock = FakeWebSocket.instances.at(-1)!
    sock.serverOpen()
    const auth = JSON.parse(sock.sent[0]) as { type: string; client_id: string }
    expect(auth.type).toBe('client_auth')
    sock.dispatch('message', {
      data: JSON.stringify({ type: 'client_authed', client_id: auth.client_id }),
    })
    await vi.waitFor(() => {
      if (sock.sent.length < 2) throw new Error('hello not sent yet')
    })
    // The visitor types while the handshake is still in flight: with no
    // session yet the command queues AND a fresh hello goes out.
    sendCommand('id')
    expect(sock.sent.length).toBe(3) // client_auth + the open-time hello + the retry hello
    expect(parseFrame(sock.sent[2]).kind).toBe('hello')
    // The welcome must answer the hello the SESSION is bound to — the
    // retry hello (the module's `session` is the latest one).
    const hello = parseFrame(sock.sent[2])
    const daemon = daemonHello(daemonSeed, hello as Frame)
    sock.dispatch('message', { data: daemon.welcome })
    if (hello.kind !== 'hello') throw new Error('no hello')
    await vi.waitFor(() => {
      expect(status()).toBe('Connected — E2E encrypted ✓')
    })
    // The queued command rode the session as sealed stdin.
    const sealedStdin = sock.sent.slice(3).find((f) => parseFrame(f).kind === 'enc')
    const stdin = sealedStdin ? openInnerFrom(sealedStdin, daemon.key) : null
    expect(new TextDecoder().decode((stdin as { d: Uint8Array }).d)).toBe('id\n')
  })

  it('approval_required renders the holder-decides waiting state (v26.12.1)', async () => {
    const { sock, key, sid } = await connectReady(rbytes(32))
    sock.dispatch('message', {
      data: daemonSealRaw(key, sid, {
        type: 'approval_required', id: '7', risk: 'caution', command: 'pm disable-user x', ttl_secs: 180,
      }),
    })
    expect(logText()).toContain('approval required (id 7, risk caution)')
    expect(logText()).toContain('the device holder decides on the phone (180s)')
    expect(logText()).toContain('— waiting for the device holder…')
  })

  it('exit ends the session; the NEXT command re-handshakes (fresh hello)', async () => {
    const daemonSeed = rbytes(32)
    const { sock, key, sid } = await connectReady(daemonSeed)
    const before = sock.sent.length
    sock.dispatch('message', { data: daemonSeal(key, sid, { kind: 'exit', code: 0 }) })
    expect(logText()).toContain('— shell exited (code 0) —')
    expect(status()).toContain('session ended; the next command starts a fresh session')
    sendCommand('uname -a')
    expect(sock.sent.length).toBe(before + 1)
    expect(parseFrame(sock.sent.at(-1)!).kind).toBe('hello')
  })

  it('multibyte UTF-8 split across two stdout frames decodes as one glyph run', async () => {
    const { sock, key, sid } = await connectReady(rbytes(32))
    const bytes = new TextEncoder().encode('héllo→')
    sock.dispatch('message', {
      data: daemonSeal(key, sid, { kind: 'stdout', d: bytes.slice(0, 2) }),
    })
    sock.dispatch('message', {
      data: daemonSeal(key, sid, { kind: 'stdout', d: bytes.slice(2) }),
    })
    expect(logText()).toContain('héllo→')
  })

  it('a tampered enc frame aborts the session (AEAD authentication)', async () => {
    const { sock, key, sid } = await connectReady(rbytes(32))
    const sealed = daemonSeal(key, sid, { kind: 'stdout', d: new TextEncoder().encode('x') })
    // Frames are JSON + base64 — flip one char INSIDE the sealed payload
    // (d), not the envelope, so the AEAD tag check is what fails.
    const obj = JSON.parse(sealed) as { d: string }
    const mid = Math.floor(obj.d.length / 2)
    obj.d = obj.d.slice(0, mid) + (obj.d[mid] === 'A' ? 'B' : 'A') + obj.d.slice(mid + 1)
    sock.dispatch('message', { data: JSON.stringify(obj) })
    expect(status()).toContain('Encrypted frame failed authentication — session aborted')
    expect((node('connect-btn') as HTMLButtonElement).disabled).toBe(false)
  })

  it('a frame addressed to another client sid is ignored, not fatal', async () => {
    const { sock, key } = await connectReady(rbytes(32))
    const otherSid = rbytes(8)
    sock.dispatch('message', {
      data: daemonSeal(key, otherSid, { kind: 'stdout', d: new TextEncoder().encode('not for you') }),
    })
    expect(logText()).not.toContain('not for you')
    expect(status()).toBe('Connected — E2E encrypted ✓')
  })

  it('the session_limit error frame gets its dedicated busy copy', async () => {
    const { sock, sid } = await connectReady(rbytes(32))
    sock.dispatch('message', {
      data: encodeFrame({ kind: 'error', sid, error: 'session_limit' }),
    })
    expect(logText()).toContain('The device is busy (too many sessions)')
  })

  it('mid-session relay close codes map to their honest statuses; unknown stays generic', async () => {
    const cases: Array<[number, string]> = [
      [4401, 'Relay rejected the connection — click Connect to redial.'],
      [4403, 'This device pairing was revoked.'],
      [4404, 'Device is offline — start rootzd on the device, then retry.'],
      [4408, 'The approval window closed — click Connect to redial.'],
      [4429, 'Rate limited by the relay — retry shortly.'],
      [1012, 'Relay is restarting — click Connect to redial.'],
      [4999, 'Disconnected (code 4999).'],
    ]
    for (const [code, expected] of cases) {
      await freshStart(devicesFetch(), () => {
        localStorage.setItem('rma.terminal.account', ACCOUNT_SPACED)
      })
      await vi.waitFor(() => {
        expect(status()).toBe('Device found — press Connect.')
      })
      ;(node('connect-btn') as HTMLButtonElement).click()
      await vi.waitFor(() => {
        if (FakeWebSocket.instances.length < 1) throw new Error('socket not opened yet')
      })
      const sock = FakeWebSocket.instances.at(-1)!
      sock.serverOpen()
      const auth = JSON.parse(sock.sent[0]) as { type: string; client_id: string }
      sock.dispatch('message', {
        data: JSON.stringify({ type: 'client_authed', client_id: auth.client_id }),
      })
      await vi.waitFor(() => {
        if (sock.sent.length < 2) throw new Error('hello not sent yet')
      })
      sock.readyState = FakeWebSocket.OPEN
      sock.dispatch('close', { code })
      await vi.waitFor(() => {
        expect(status()).toBe(expected)
      })
      expect((node('connect-btn') as HTMLButtonElement).disabled).toBe(false)
    }
  })

  it('ceremony dial failures land their honest statuses (secure sync)', async () => {
    const cases: Array<[number, string | undefined, string]> = [
      // denied by the device holder (with the relay's reason string)
      [4403, 'client_denied', 'The device holder denied this browser — ask them, then retry (60 s cooldown).'],
      // unattended ceremony fail-closes at 60 s
      [4408, 'approval_timeout', 'No one approved this browser on the device (60 s) — unlock the phone and retry.'],
      // the browser's key was revoked on the account (kill switch)
      [4403, 'client_revoked', "This browser\u2019s access was revoked on your account — clear this site\u2019s stored data to register a fresh client."],
      // device offline
      [4404, 'device_offline', 'Device is offline — start rootzd on the device, then retry.'],
    ]
    for (const [code, reason, expected] of cases) {
      await freshStart(devicesFetch(), () => {
        localStorage.setItem('rma.terminal.account', ACCOUNT_SPACED)
      })
      await vi.waitFor(() => {
        expect(status()).toBe('Device found — press Connect.')
      })
      ;(node('connect-btn') as HTMLButtonElement).click()
      await vi.waitFor(() => {
        if (FakeWebSocket.instances.length < 1) throw new Error('socket not opened yet')
      })
      const sock = FakeWebSocket.instances.at(-1)!
      sock.serverOpen()
      sock.dispatch('close', { code, reason })
      await vi.waitFor(() => {
        expect(status()).toBe(expected)
      })
      expect((node('connect-btn') as HTMLButtonElement).disabled).toBe(false)
    }
  })

  it('Disconnect sends the sealed close frame and tears down honestly', async () => {
    const { sock, key } = await connectReady(rbytes(32))
    ;(node('disconnect-btn') as HTMLButtonElement).click()
    const inner = openInnerFrom(sock.sent.at(-1)!, key)
    expect(inner?.kind).toBe('close')
    expect(status()).toBe('Disconnected.')
    expect((node('connect-btn') as HTMLButtonElement).disabled).toBe(false)
  })

  it('Clear empties the log', async () => {
    const { sock, key, sid } = await connectReady(rbytes(32))
    sock.dispatch('message', {
      data: daemonSeal(key, sid, { kind: 'stdout', d: new TextEncoder().encode('junk') }),
    })
    expect(logText()).toContain('junk')
    ;(node('clear-btn') as HTMLButtonElement).click()
    expect(logText()).toBe('')
  })
})
