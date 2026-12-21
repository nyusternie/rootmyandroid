// src/lib/harness-relay.test.ts — boundary tests for the /harness relay
// runner. The WebSocket is stubbed at the global (the module only uses
// `new WebSocket(url)` + addEventListener/send/close); every frame on the
// wire is REAL protocol crypto — the daemon role from e2e.ts (daemonHello)
// answers the client hello, and sealed inner frames are produced with the
// same @stablelib primitives the daemon uses (the e2e.test.ts pattern).
// Coverage plan Phase 1 (admin handoff 2026-12-21): this was the largest
// fully-untested lib module (293 lines, 0%).
import { describe, expect, it, beforeEach, afterEach } from 'vitest'
import { ChaCha20Poly1305 } from '@stablelib/chacha20poly1305'
import { generateKeyPairFromSeed } from '@stablelib/ed25519'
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

beforeEach(() => {
  FakeWebSocket.instances = []
  FakeWebSocket.throwOnConstruct = false
  ;(globalThis as { WebSocket: unknown }).WebSocket = FakeWebSocket
})

afterEach(() => {
  ;(globalThis as { WebSocket: unknown }).WebSocket = origWebSocket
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

// Complete the E2E handshake on the captured socket: the client's hello
// (sent on open) is answered with a real daemonHello welcome.
function driveHandshake(ws: FakeWebSocket, daemonSeed: Uint8Array): Handshake {
  ws.dispatch('open', {})
  const hello = parseFrame(ws.sent[0])
  const daemon = daemonHello(daemonSeed, hello)
  ws.dispatch('message', { data: daemon.welcome })
  return { key: daemon.key, sid: (hello.kind === 'hello' ? hello.sid : daemon.key) as Uint8Array }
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
    const ws = lastSocket()
    expect(ws.url).toContain('wss://relay.rootmyandroid.com/connect?')
    expect(ws.url).toContain(`device=${encodeURIComponent(device)}`)
    expect(ws.url).toContain('account=1234567890123456')

    const { key, sid } = driveHandshake(ws, daemonSeed)
    expect(statuses[0]).toBe('Connecting through the relay…')
    expect(statuses[1]).toBe('Handshaking with the device…')

    // The stdin frame the client sent after the welcome is sealed with the
    // session key and carries the command + newline.
    const stdinInner = openInnerFrom(ws.sent[1], key)
    expect(stdinInner?.kind).toBe('stdin')
    expect(new TextDecoder().decode((stdinInner as { d: Uint8Array }).d)).toBe('id\n')
    expect(statuses[2]).toBe('Sent — waiting for the device…')

    ws.dispatch('message', { data: daemonSeal(key, sid, { kind: 'session_info', name: 'Pixel 5', tier: 'shell', version: '26.11.26' }) })
    expect(statuses[3]).toBe('Connected — Pixel 5 · shell · v26.11.26')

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
    expect(parseFrame(ws.sent[2]).kind).toBe('enc')
    expect(ws.closed).toBe(true)
  })

  it('resolves on the doneMarker with its numeric code and trims stdout at the marker', async () => {
    const daemonSeed = randomBytes(32)
    const device = deviceIdFromPubkey(generateKeyPairFromSeed(daemonSeed).publicKey)
    const marker = '__ROOTZ_HARNESS_DONE__'
    const p = runRelayCommand({ account: '1234567890123456', device, command: 'bench', doneMarker: marker })
    const ws = lastSocket()
    const { key, sid } = driveHandshake(ws, daemonSeed)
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
    const ws = lastSocket()
    const { key, sid } = driveHandshake(ws, daemonSeed)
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
    const ws = lastSocket()
    const { key, sid } = driveHandshake(ws, daemonSeed)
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
    const ws = lastSocket()
    const { key, sid } = driveHandshake(ws, daemonSeed)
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
    const ws = lastSocket()
    const { key, sid } = driveHandshake(ws, daemonSeed)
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
    const ws = lastSocket()
    const { key, sid } = driveHandshake(ws, daemonSeed)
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
    const ws = lastSocket()
    const { sid } = driveHandshake(ws, daemonSeed)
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
    const ws = lastSocket()
    ws.dispatch('open', {})
    const daemon = daemonHello(imposterSeed, parseFrame(ws.sent[0]))
    ws.dispatch('message', { data: daemon.welcome })
    const res = await p
    expect(res.ok).toBe(false)
    expect(res.error).toBe('handshake')
  })

  it('maps a protocol error frame to device_error', async () => {
    const daemonSeed = randomBytes(32)
    const device = deviceIdFromPubkey(generateKeyPairFromSeed(daemonSeed).publicKey)
    const p = runRelayCommand({ account: '1234567890123456', device, command: 'id' })
    const ws = lastSocket()
    driveHandshake(ws, daemonSeed)
    ws.dispatch('message', { data: encodeFrame({ kind: 'error', sid: null, error: 'session_gone' }) })
    const res = await p
    expect(res.ok).toBe(false)
    expect(res.error).toBe('device_error')
  })

  it('reports relay_error when the socket errors', async () => {
    const daemonSeed = randomBytes(32)
    const device = deviceIdFromPubkey(generateKeyPairFromSeed(daemonSeed).publicKey)
    const p = runRelayCommand({ account: '1234567890123456', device, command: 'id' })
    const ws = lastSocket()
    ws.dispatch('open', {})
    ws.dispatch('error', {})
    const res = await p
    expect(res.ok).toBe(false)
    expect(res.error).toBe('relay_error')
  })

  it('swallows throws from the close-path send/close (already-closing guards)', async () => {
    const daemonSeed = randomBytes(32)
    const device = deviceIdFromPubkey(generateKeyPairFromSeed(daemonSeed).publicKey)
    const p = runRelayCommand({ account: '1234567890123456', device, command: 'id' })
    const ws = lastSocket()
    const { key, sid } = driveHandshake(ws, daemonSeed)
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
    const ws = lastSocket()
    ws.dispatch('open', {})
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

  it('times out with the partial stdout when nothing settles in time', async () => {
    const daemonSeed = randomBytes(32)
    const device = deviceIdFromPubkey(generateKeyPairFromSeed(daemonSeed).publicKey)
    const p = runRelayCommand({ account: '1234567890123456', device, command: 'id', timeoutMs: 25 })
    const ws = lastSocket()
    const { key, sid } = driveHandshake(ws, daemonSeed)
    ws.dispatch('message', { data: daemonSeal(key, sid, { kind: 'stdout', d: new TextEncoder().encode('partial output') }) })
    const res = await p
    expect(res.ok).toBe(false)
    expect(res.error).toBe('timeout')
    expect(res.code).toBeNull()
    expect(res.stdout).toBe('partial output')
  })
})
