// src/lib/harness-relay.test.ts — boundary tests for the /harness relay
// runner. The WebSocket is stubbed at the global (the module only uses
// `new WebSocket(url)` + addEventListener/send/close); every frame on the
// wire is REAL protocol crypto — the daemon role from e2e.ts (daemonHello)
// answers the client hello, and sealed inner frames are produced with the
// same @stablelib primitives the daemon uses (the e2e.test.ts pattern).
// Coverage plan Phase 1 (admin handoff 2026-12-21): this was the largest
// fully-untested lib module (293 lines, 0%).
import { describe, expect, it, beforeEach, afterEach, vi } from 'vitest'
import { ChaCha20Poly1305 } from '@stablelib/chacha20poly1305'
import { generateKeyPairFromSeed, verify } from '@stablelib/ed25519'
import { randomBytes } from '@stablelib/random'
import {
  daemonHello,
  deviceIdFromPubkey,
  encodeFrame,
  encodeInner,
  parseFrame,
  parseInner,
} from './e2e'
import { runRelayCommand } from './harness-relay'

class FakeWebSocket {
  static instances: FakeWebSocket[] = []
  static throwOnConstruct = false
  url: string
  sent: string[] = []
  closed = false
  private listeners = new Map<string, Array<(e: unknown) => void>>()

  constructor(url: string) {
    if (FakeWebSocket.throwOnConstruct) throw new Error('no relay here')
    this.url = url
    FakeWebSocket.instances.push(this)
  }

  addEventListener(type: string, fn: (e: unknown) => void): void {
    const list = this.listeners.get(type) ?? []
    list.push(fn)
    this.listeners.set(type, list)
  }

  send(data: string): void {
    this.sent.push(data)
  }

  close(): void {
    this.closed = true
  }

  dispatch(type: string, event: unknown): void {
    for (const fn of this.listeners.get(type) ?? []) fn(event)
  }
}

const origWebSocket = globalThis.WebSocket

// Secure-sync stubs (key-mode connect, owner orders 2026-12-22): the dial
// enrolls this browser's keypair + fetches a single-use challenge through
// the REAL api.js wire (fetch stubbed below) and stores its seed in
// localStorage (memory-backed here — the node environment has none).
const store = new Map<string, string>()
const memoryLocalStorage = {
  getItem: (key: string) => store.get(key) ?? null,
  setItem: (key: string, value: string) => void store.set(key, value),
}

async function sha256Hex(bytes: Uint8Array): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', bytes.slice().buffer)
  return Array.from(new Uint8Array(digest))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('')
}

function b64ToBytes(value: string): Uint8Array {
  const bin = atob(value)
  const bytes = new Uint8Array(bin.length)
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i)
  return bytes
}

/** The enroll/challenge fetch the dial performs — the api.js wrapper runs
 *  for real on top of this. Also verifies the client_auth signature the
 *  socket sends (the exact convention the relay node checks). */
let lastEnrollPubkey = ''
let lastChallenge = ''
function secureSyncFetchMock() {
  return vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const url = String(input)
    const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : {}
    if (url.endsWith('/relay/clients')) {
      lastEnrollPubkey = String(body.client_pubkey)
      const clientId = await sha256Hex(b64ToBytes(lastEnrollPubkey))
      return jsonResponse(201, { ok: true, client_id: clientId, evicted_client_name: null })
    }
    if (url.endsWith('/relay/client-challenge')) {
      const bytes = new Uint8Array(32).map((_, i) => (i * 7 + 3) & 0xff)
      let bin = ''
      for (const b of bytes) bin += String.fromCharCode(b)
      lastChallenge = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
      return jsonResponse(200, { ok: true, challenge: lastChallenge, expires_at: 1, ttl_seconds: 300 })
    }
    return jsonResponse(404, { ok: false, error: 'not_found' })
  })
}

function jsonResponse(status: number, body: unknown) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

beforeEach(() => {
  FakeWebSocket.instances = []
  FakeWebSocket.throwOnConstruct = false
  store.clear()
  lastEnrollPubkey = ''
  lastChallenge = ''
  ;(globalThis as { WebSocket: unknown }).WebSocket = FakeWebSocket
  vi.stubGlobal('localStorage', memoryLocalStorage)
  vi.stubGlobal('fetch', secureSyncFetchMock())
})

afterEach(() => {
  ;(globalThis as { WebSocket: unknown }).WebSocket = origWebSocket
  vi.unstubAllGlobals()
})

// Daemon-side sealing: the daemon seals with the same session key the
// client derived (spec §2.3) — the test plays the daemon honestly.
function daemonSeal(key: Uint8Array, sid: Uint8Array, inner: unknown): string {
  const nonce = randomBytes(12)
  const d = new ChaCha20Poly1305(key).seal(nonce, encodeInner(inner as never))
  return encodeFrame({ kind: 'enc', sid, n: nonce, d })
}

interface Handshake {
  key: Uint8Array
  sid: Uint8Array
}

// Key-mode dial phase: the socket's first message is the client_auth
// handshake (Ed25519 over the issued challenge — verified here with the
// enrolled pubkey), answered by the relay's client_authed control frame.
async function driveDial(ws: FakeWebSocket): Promise<void> {
  ws.dispatch('open', {})
  const auth = JSON.parse(ws.sent[0]) as {
    type: string
    client_id: string
    challenge: string
    signature: string
  }
  expect(auth.type).toBe('client_auth')
  // The exact convention the node verifies: sig over the DECODED
  // challenge, standard base64, verified with the enrolled pubkey.
  const challengeBytes = b64ToBytes(auth.challenge.replace(/-/g, '+').replace(/_/g, '/'))
  const sig = b64ToBytes(auth.signature)
  expect(sig.length).toBe(64)
  const pub = b64ToBytes(lastEnrollPubkey)
  expect(verify(pub, challengeBytes, sig)).toBe(true)
  ws.dispatch('message', { data: JSON.stringify({ type: 'client_authed', client_id: auth.client_id }) })
}

// Complete the E2E handshake on the captured socket: the client's hello
// (sent after client_authed) is answered with a real daemonHello welcome.
async function driveHandshake(ws: FakeWebSocket, daemonSeed: Uint8Array): Promise<Handshake> {
  await driveDial(ws)
  // The dial resolves on client_authed; runRelayCommand's continuation
  // sends the E2E hello a few microtask ticks later — wait for it.
  await vi.waitFor(() => {
    if (ws.sent.length < 2) throw new Error('hello not sent yet')
  })
  const hello = parseFrame(ws.sent[1])
  const daemon = daemonHello(daemonSeed, hello)
  ws.dispatch('message', { data: daemon.welcome })
  return { key: daemon.key, sid: (hello.kind === 'hello' ? hello.sid : daemon.key) as Uint8Array }
}

/** The dial is async (enroll + challenge fetches before the socket): wait
 *  for the WebSocket to exist, then hand it back. vi.waitFor resolves when
 *  the callback STOPS THROWING — a false return would resolve instantly. */
async function dialSocket(): Promise<FakeWebSocket> {
  await vi.waitFor(() => {
    if (FakeWebSocket.instances.length < 1) throw new Error('socket not opened yet')
  })
  return lastSocket()
}

function lastSocket(): FakeWebSocket {
  const ws = FakeWebSocket.instances.at(-1)
  if (!ws) throw new Error('no socket opened')
  return ws
}

function openInnerFrom(frameText: string, key: Uint8Array) {
  const frame = parseFrame(frameText)
  if (frame.kind !== 'enc') return null
  const pt = new ChaCha20Poly1305(key).open(frame.n, frame.d)
  return pt ? parseInner(pt) : null
}

describe('runRelayCommand', () => {
  it('runs the full happy path: hello → welcome → stdin → session_info → stdout → exit 0', async () => {
    const daemonSeed = randomBytes(32)
    const device = deviceIdFromPubkey(generateKeyPairFromSeed(daemonSeed).publicKey)
    const statuses: string[] = []
    const p = runRelayCommand({
      account: '1234567890123456',
      device,
      command: 'id',
      onStatus: (s) => statuses.push(s),
    })
    const ws = await dialSocket()
    // KEY MODE (secure sync): NO account param on the connect URL — the
    // account number is no longer a tunnel credential.
    expect(ws.url).toContain('wss://relay.rootmyandroid.com/connect?')
    expect(ws.url).toContain(`device=${encodeURIComponent(device)}`)
    expect(ws.url).not.toContain('account=')

    const { key, sid } = await driveHandshake(ws, daemonSeed)
    expect(statuses[0]).toBe('Registering this browser for secure sync…')
    expect(statuses[1]).toBe('Requesting a connect challenge…')
    expect(statuses[2]).toBe('Connecting through the relay…')
    expect(statuses[3]).toBe('Waiting for approval on the device — check the phone (up to 60 s)…')
    expect(statuses[4]).toBe('Handshaking with the device…')

    // The stdin frame the client sent after the welcome is sealed with the
    // session key and carries the command + newline.
    const stdinInner = openInnerFrom(ws.sent[2], key)
    expect(stdinInner?.kind).toBe('stdin')
    expect(new TextDecoder().decode((stdinInner as { d: Uint8Array }).d)).toBe('id\n')
    expect(statuses[5]).toBe('Sent — waiting for the device…')

    ws.dispatch('message', { data: daemonSeal(key, sid, { kind: 'session_info', name: 'Pixel 5', tier: 'shell', version: '26.11.26' }) })
    expect(statuses[6]).toBe('Connected — Pixel 5 · shell · v26.11.26')

    // Non-string data is ignored by the guard.
    ws.dispatch('message', { data: null })

    ws.dispatch('message', { data: daemonSeal(key, sid, { kind: 'stdout', d: new TextEncoder().encode('uid=2000(shell)') }) })
    ws.dispatch('message', { data: daemonSeal(key, sid, { kind: 'exit', code: 0 }) })

    const res = await p
    expect(res.ok).toBe(true)
    expect(res.code).toBe(0)
    expect(res.stdout).toBe('uid=2000(shell)')
    expect(res.stderr).toBe('')
    expect(res.name).toBe('Pixel 5')
    expect(res.tier).toBe('shell')
    expect(res.version).toBe('26.11.26')
    expect(res.error).toBeUndefined()
    // The runner closes the session cleanly: a sealed close frame + ws.close().
    expect(parseFrame(ws.sent[3]).kind).toBe('enc')
    expect(ws.closed).toBe(true)
  })

  it('resolves on the doneMarker with its numeric code and trims stdout at the marker', async () => {
    const daemonSeed = randomBytes(32)
    const device = deviceIdFromPubkey(generateKeyPairFromSeed(daemonSeed).publicKey)
    const marker = '__ROOTZ_HARNESS_DONE__'
    const p = runRelayCommand({ account: '1234567890123456', device, command: 'bench', doneMarker: marker })
    const ws = await dialSocket()
    const { key, sid } = await driveHandshake(ws, daemonSeed)
    ws.dispatch('message', {
      data: daemonSeal(key, sid, { kind: 'stdout', d: new TextEncoder().encode(`tpsmc: 12.5\n${marker}0\n`) }),
    })
    const res = await p
    expect(res.ok).toBe(true)
    expect(res.code).toBe(0)
    expect(res.stdout).toBe('tpsmc: 12.5')
  })

  it('treats a nonzero doneMarker code as a failed run', async () => {
    const daemonSeed = randomBytes(32)
    const device = deviceIdFromPubkey(generateKeyPairFromSeed(daemonSeed).publicKey)
    const p = runRelayCommand({ account: '1234567890123456', device, command: 'x', doneMarker: 'DONE__' })
    const ws = await dialSocket()
    const { key, sid } = await driveHandshake(ws, daemonSeed)
    ws.dispatch('message', {
      data: daemonSeal(key, sid, { kind: 'stdout', d: new TextEncoder().encode('partial\nDONE__3\n') }),
    })
    const res = await p
    expect(res.ok).toBe(false)
    expect(res.code).toBe(3)
    expect(res.stdout).toBe('partial')
  })

  it('parks with wireless_adb_not_ready when the daemon stderr says so', async () => {
    const daemonSeed = randomBytes(32)
    const device = deviceIdFromPubkey(generateKeyPairFromSeed(daemonSeed).publicKey)
    const p = runRelayCommand({ account: '1234567890123456', device, command: 'id' })
    const ws = await dialSocket()
    const { key, sid } = await driveHandshake(ws, daemonSeed)
    ws.dispatch('message', {
      data: daemonSeal(key, sid, { kind: 'stderr', d: new TextEncoder().encode('relay: wireless adb not ready') }),
    })
    const res = await p
    expect(res.ok).toBe(false)
    expect(res.error).toBe('wireless_adb_not_ready')
    expect(res.stderr).toContain('wireless adb not ready')
  })

  it('keeps the wireless_adb_not_ready park even when a clean exit 0 follows (settled guard)', async () => {
    const daemonSeed = randomBytes(32)
    const device = deviceIdFromPubkey(generateKeyPairFromSeed(daemonSeed).publicKey)
    const p = runRelayCommand({ account: '1234567890123456', device, command: 'id' })
    const ws = await dialSocket()
    const { key, sid } = await driveHandshake(ws, daemonSeed)
    // The not-ready text parks the session the moment it arrives on stderr;
    // the exit-0 frame that follows cannot re-settle the promise.
    ws.dispatch('message', {
      data: daemonSeal(key, sid, { kind: 'stderr', d: new TextEncoder().encode('wireless ADB not ready') }),
    })
    ws.dispatch('message', { data: daemonSeal(key, sid, { kind: 'exit', code: 0 }) })
    const res = await p
    expect(res.ok).toBe(false)
    expect(res.code).toBeNull()
    expect(res.error).toBe('wireless_adb_not_ready')
  })

  it('fails a nonzero exit with device_error', async () => {
    const daemonSeed = randomBytes(32)
    const device = deviceIdFromPubkey(generateKeyPairFromSeed(daemonSeed).publicKey)
    const p = runRelayCommand({ account: '1234567890123456', device, command: 'false' })
    const ws = await dialSocket()
    const { key, sid } = await driveHandshake(ws, daemonSeed)
    ws.dispatch('message', { data: daemonSeal(key, sid, { kind: 'stdout', d: new TextEncoder().encode('boom\n') }) })
    ws.dispatch('message', { data: daemonSeal(key, sid, { kind: 'stderr', d: new TextEncoder().encode('sh: boom\n') }) })
    ws.dispatch('message', { data: daemonSeal(key, sid, { kind: 'exit', code: 127 }) })
    const res = await p
    expect(res.ok).toBe(false)
    expect(res.code).toBe(127)
    expect(res.error).toBe('device_error')
    // The stream decoders flush on exit — both channels are complete.
    expect(res.stdout).toBe('boom\n')
    expect(res.stderr).toBe('sh: boom\n')
  })

  it('skips enc frames sealed for another session (sid mismatch) and still completes', async () => {
    const daemonSeed = randomBytes(32)
    const device = deviceIdFromPubkey(generateKeyPairFromSeed(daemonSeed).publicKey)
    const p = runRelayCommand({ account: '1234567890123456', device, command: 'id' })
    const ws = await dialSocket()
    const { key, sid } = await driveHandshake(ws, daemonSeed)
    const otherSid = randomBytes(16)
    ws.dispatch('message', { data: daemonSeal(key, otherSid, { kind: 'stdout', d: new TextEncoder().encode('not for us') }) })
    ws.dispatch('message', { data: daemonSeal(key, sid, { kind: 'exit', code: 0 }) })
    const res = await p
    expect(res.ok).toBe(true)
    expect(res.stdout).toBe('')
  })

  it('aborts with device_error when an enc frame fails authentication (openInner null)', async () => {
    const daemonSeed = randomBytes(32)
    const device = deviceIdFromPubkey(generateKeyPairFromSeed(daemonSeed).publicKey)
    const p = runRelayCommand({ account: '1234567890123456', device, command: 'id' })
    const ws = await dialSocket()
    const { sid } = await driveHandshake(ws, daemonSeed)
    // Sealed with a key that is NOT the session key → AEAD open fails.
    const forged = daemonSeal(randomBytes(32), sid, { kind: 'stdout', d: new TextEncoder().encode('x') })
    ws.dispatch('message', { data: forged })
    const res = await p
    expect(res.ok).toBe(false)
    expect(res.error).toBe('device_error')
  })

  it('fails the handshake when the welcome is signed by a different device', async () => {
    const daemonSeed = randomBytes(32)
    const imposterSeed = randomBytes(32)
    const dialed = deviceIdFromPubkey(generateKeyPairFromSeed(daemonSeed).publicKey)
    const p = runRelayCommand({ account: '1234567890123456', device: dialed, command: 'id' })
    const ws = await dialSocket()
    await driveDial(ws)
    await vi.waitFor(() => {
      if (ws.sent.length < 2) throw new Error('hello not sent yet')
    })
    const daemon = daemonHello(imposterSeed, parseFrame(ws.sent[1]))
    ws.dispatch('message', { data: daemon.welcome })
    const res = await p
    expect(res.ok).toBe(false)
    expect(res.error).toBe('handshake')
  })

  it('maps a protocol error frame to device_error', async () => {
    const daemonSeed = randomBytes(32)
    const device = deviceIdFromPubkey(generateKeyPairFromSeed(daemonSeed).publicKey)
    const p = runRelayCommand({ account: '1234567890123456', device, command: 'id' })
    const ws = await dialSocket()
    await driveHandshake(ws, daemonSeed)
    ws.dispatch('message', { data: encodeFrame({ kind: 'error', sid: null, error: 'session_gone' }) })
    const res = await p
    expect(res.ok).toBe(false)
    expect(res.error).toBe('device_error')
  })

  it('reports relay_error when the socket errors', async () => {
    const daemonSeed = randomBytes(32)
    const device = deviceIdFromPubkey(generateKeyPairFromSeed(daemonSeed).publicKey)
    const p = runRelayCommand({ account: '1234567890123456', device, command: 'id' })
    const ws = await dialSocket()
    await driveDial(ws)
    await vi.waitFor(() => {
      if (ws.sent.length < 2) throw new Error('hello not sent yet')
    })
    ws.dispatch('error', {})
    const res = await p
    expect(res.ok).toBe(false)
    expect(res.error).toBe('relay_error')
  })

  it('swallows throws from the close-path send/close (already-closing guards)', async () => {
    const daemonSeed = randomBytes(32)
    const device = deviceIdFromPubkey(generateKeyPairFromSeed(daemonSeed).publicKey)
    const p = runRelayCommand({ account: '1234567890123456', device, command: 'id' })
    const ws = await dialSocket()
    const { key, sid } = await driveHandshake(ws, daemonSeed)
    // After the handshake the session holds a key, so finish() tries to
    // seal a close frame and then close the socket — both throws must be
    // swallowed (the relay was already going down).
    ws.send = () => {
      throw new Error('send failed')
    }
    ws.close = () => {
      throw new Error('close failed')
    }
    ws.dispatch('message', { data: daemonSeal(key, sid, { kind: 'exit', code: 0 }) })
    const res = await p
    expect(res.ok).toBe(true)
    expect(res.code).toBe(0)
  })

  it('reports relay_closed when the tunnel drops before the command settles', async () => {
    const daemonSeed = randomBytes(32)
    const device = deviceIdFromPubkey(generateKeyPairFromSeed(daemonSeed).publicKey)
    const p = runRelayCommand({ account: '1234567890123456', device, command: 'id' })
    const ws = await dialSocket()
    await driveDial(ws)
    await vi.waitFor(() => {
      if (ws.sent.length < 2) throw new Error('hello not sent yet')
    })
    ws.dispatch('close', {})
    const res = await p
    expect(res.ok).toBe(false)
    expect(res.error).toBe('relay_closed')
  })

  it('reports relay_error when the WebSocket constructor throws', async () => {
    FakeWebSocket.throwOnConstruct = true
    const res = await runRelayCommand({ account: '1234567890123456', device: 'abc', command: 'id' })
    expect(res.ok).toBe(false)
    expect(res.error).toBe('relay_error')
    expect(res.stdout).toBe('')
  })

  it('maps a 4408 approval timeout close to approval_timeout (B)', async () => {
    const p = runRelayCommand({ account: '1234567890123456', device: 'ab'.repeat(32), command: 'id' })
    const ws = await dialSocket()
    ws.dispatch('close', { code: 4408, reason: 'approval_timeout' })
    const res = await p
    expect(res.ok).toBe(false)
    expect(res.error).toBe('approval_timeout')
    expect(res.stderr).toBe('No one approved this browser on the device (60 s).')
  })

  it('maps a 4401 challenge close to challenge_failed with its own detail (B)', async () => {
    const p = runRelayCommand({ account: '1234567890123456', device: 'ab'.repeat(32), command: 'id' })
    const ws = await dialSocket()
    ws.dispatch('close', { code: 4401, reason: 'invalid_signature' })
    const res = await p
    expect(res.ok).toBe(false)
    expect(res.error).toBe('challenge_failed')
    expect(res.stderr).toBe(
      'The connect challenge was rejected (expired or invalid signature) — retry.',
    )
  })

  it('times out with the partial stdout when nothing settles in time', async () => {
    const daemonSeed = randomBytes(32)
    const device = deviceIdFromPubkey(generateKeyPairFromSeed(daemonSeed).publicKey)
    const p = runRelayCommand({ account: '1234567890123456', device, command: 'id', timeoutMs: 250 })
    const ws = await dialSocket()
    const { key, sid } = await driveHandshake(ws, daemonSeed)
    ws.dispatch('message', { data: daemonSeal(key, sid, { kind: 'stdout', d: new TextEncoder().encode('partial output') }) })
    const res = await p
    expect(res.ok).toBe(false)
    expect(res.error).toBe('timeout')
    expect(res.code).toBeNull()
    expect(res.stdout).toBe('partial output')
  })

  it('sends a 5 s keepalive inner frame during the wait (relay DO eviction guard)', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] })
    try {
      const daemonSeed = randomBytes(32)
      const device = deviceIdFromPubkey(generateKeyPairFromSeed(daemonSeed).publicKey)
      const p = runRelayCommand({ account: '1234567890123456', device, command: 'id' })
      const ws = await dialSocket()
      const { key, sid } = await driveHandshake(ws, daemonSeed)
      const before = ws.sent.length
      vi.advanceTimersByTime(5000)
      expect(ws.sent.length).toBe(before + 1)
      const frame = parseFrame(ws.sent.at(-1)!)
      expect(frame.kind).toBe('enc')
      if (frame.kind === 'enc') {
        const pt = new ChaCha20Poly1305(key).open(frame.n, frame.d)
        expect(pt).not.toBeNull()
        expect(JSON.parse(new TextDecoder().decode(pt!))).toEqual({ type: 'keepalive' })
      }
      ws.dispatch('message', { data: daemonSeal(key, sid, { kind: 'exit', code: 0 }) })
      const res = await p
      expect(res.ok).toBe(true)
    } finally {
      vi.useRealTimers()
    }
  })

  it('surfaces the daemon progress stderr lines through onStatus (live model-load notice)', async () => {
    const daemonSeed = randomBytes(32)
    const device = deviceIdFromPubkey(generateKeyPairFromSeed(daemonSeed).publicKey)
    const statuses: string[] = []
    const p = runRelayCommand({
      account: '1234567890123456',
      device,
      command: 'id',
      onStatus: (s) => statuses.push(s),
    })
    const ws = await dialSocket()
    const { key, sid } = await driveHandshake(ws, daemonSeed)
    ws.dispatch('message', {
      data: daemonSeal(key, sid, {
        kind: 'stderr',
        d: new TextEncoder().encode('llama-server: starting on demand (cold model load — up to 180 s)\n'),
      }),
    })
    ws.dispatch('message', { data: daemonSeal(key, sid, { kind: 'exit', code: 0 }) })
    const res = await p
    expect(res.ok).toBe(true)
    expect(statuses).toContain('Phone: llama-server: starting on demand (cold model load — up to 180 s)')
  })
})
