// src/lib/harness-relay.ts — browser-side relay command runner for /harness.
//
// The /harness page uses this for the two-way model chat and the relay
// readiness check. It speaks the same E2E protocol as /terminal
// (apps/rootzd/docs/e2e-protocol.md v1) and the Rootz app daemon.
//
// SECURE SYNC (owner orders 2026-12-22): connects in KEY MODE via
// src/lib/relay-client.ts (dialKeyMode) — this browser's enrolled Ed25519
// keypair authenticates the connect and the DEVICE HOLDER approves on the
// phone before the bridge opens; the account number is no longer a connect
// credential. The E2E session itself is unchanged.
//
// The model command is a protocol extension (e2e-protocol.md §3.1):
// a stdin line beginning `__harness_model__` is handled by the Rootz app
// daemon BEFORE CommandGuard and calls the on-device llama-server. The
// readiness check uses a normal shell line with a done marker because the
// app daemon runs each stdin line as a one-shot and does not emit an exit
// frame for it (only the exact `exit` line does).

import {
  clientHello,
  hex,
  openInner,
  parseFrame,
  processWelcome,
  sealInner,
  type ClientSession,
} from './e2e.js'
import { dialKeyMode, type DialError } from './relay-client.js'

export type RelayError =
  | 'handshake'
  | 'relay_error'
  | 'relay_closed'
  | 'timeout'
  | 'approval_timeout'
  | 'challenge_failed'
  | 'wireless_adb_not_ready'
  | 'device_error'
  | 'approval_denied'
  | 'client_revoked'

/** Honest dial-error mapping for the harness surfaces. */
function dialRelayError(error: DialError): RelayError {
  switch (error) {
    case 'denied':
      return 'approval_denied'
    case 'revoked_client':
      return 'client_revoked'
    case 'timeout':
      // 4408 approval_timeout (or the 70 s safety net): the ceremony was
      // not approved on the phone. Distinct from the command timeout below.
      return 'approval_timeout'
    case 'challenge_failed':
      // 4401: the connect challenge was rejected (expired / consumed /
      // invalid signature) — its own line instead of the generic relay copy.
      return 'challenge_failed'
    case 'offline':
      return 'relay_closed'
    default:
      return 'relay_error'
  }
}

/** The stderr detail for a failed dial (rendered by the error paths). */
function dialStderr(error: DialError): string {
  switch (error) {
    case 'denied':
      return 'The device holder denied this browser.'
    case 'revoked_client':
      return "This browser's access was revoked on the account — clear this site's stored data to register a fresh client."
    case 'timeout':
      return 'No one approved this browser on the device (60 s).'
    case 'challenge_failed':
      return 'The connect challenge was rejected (expired or invalid signature) — retry.'
    case 'offline':
      return 'Device is offline — start rootzd on the device, then retry.'
    case 'plan_required':
      return 'The relay needs an active Rootz plan.'
    default:
      return 'The relay connection failed.'
  }
}

export interface RelayResult {
  ok: boolean
  stdout: string
  stderr: string
  code: number | null
  name: string | null
  tier: string
  version: string
  error?: RelayError
}

export interface RelayOptions {
  account: string
  device: string
  command: string
  /** Resolve when this marker appears in stdout, with its numeric code. */
  doneMarker?: string
  timeoutMs?: number
  onStatus?: (status: string) => void
  /** Browser client-key storage (defaults to localStorage). */
  storage?: { get: (key: string) => string | null; set: (key: string, value: string) => void }
}

export async function runRelayCommand(opts: RelayOptions): Promise<RelayResult> {
  const {
    account,
    device,
    command,
    doneMarker,
    timeoutMs = 30_000,
    onStatus,
  } = opts

  // Key-mode connect (secure sync): enroll/reuse this browser's keypair,
  // fetch the single-use challenge, then the ON-DEVICE APPROVAL CEREMONY —
  // the device holder approves on the phone before the bridge opens.
  const dial = await dialKeyMode({
    device,
    account,
    storage:
      opts.storage ?? {
        get: (key) => localStorage.getItem(key),
        set: (key, value) => localStorage.setItem(key, value),
      },
    onStage: (stage) => {
      if (stage === 'enrolling') onStatus?.('Registering this browser for secure sync…')
      else if (stage === 'challenge') onStatus?.('Requesting a connect challenge…')
      else if (stage === 'connecting') onStatus?.('Connecting through the relay…')
      else if (stage === 'awaiting_approval')
        onStatus?.('Waiting for approval on the device — check the phone (up to 60 s)…')
    },
  })
  if (!dial.ok) {
    return {
      ok: false,
      stdout: '',
      stderr: dialStderr(dial.error),
      code: null,
      name: null,
      tier: '',
      version: '',
      error: dialRelayError(dial.error),
    }
  }

  return new Promise((resolve) => {
    let ws: WebSocket | null = null
    let session: ClientSession | null = null
    let settled = false
    let stdout = ''
    let stderr = ''
    let progressBuffer = ''
    let name: string | null = null
    let tier = ''
    let version = ''
    const outDecoder = new TextDecoder()
    const errDecoder = new TextDecoder()
    let timer: ReturnType<typeof setTimeout> | null = null
    let keepalive: ReturnType<typeof setInterval> | null = null

    const finish = (result: RelayResult): void => {
      if (settled) return
      settled = true
      if (timer) clearTimeout(timer)
      if (keepalive) clearInterval(keepalive)
      if (ws) {
        if (session && session.key) {
          try {
            ws.send(sealInner(session, { kind: 'close' }))
          } catch {
            /* already closing */
          }
        }
        try {
          ws.close()
        } catch {
          /* already closing */
        }
      }
      resolve(result)
    }

    timer = setTimeout(() => {
      finish({
        ok: false,
        stdout,
        stderr,
        code: null,
        name,
        tier,
        version,
        error: 'timeout',
      })
    }, timeoutMs)

    let socket: WebSocket
    socket = dial.socket
    ws = socket

    // The dialer consumed client_authed; the socket is open and bridged —
    // the E2E handshake starts exactly as before.
    const hello = clientHello()
    session = hello.session
    ws.send(hello.frame)
    onStatus?.('Handshaking with the device…')

    socket.addEventListener('message', (event) => {
      if (typeof event.data !== 'string' || !session) return
      const frame = parseFrame(event.data)

      if (frame.kind === 'welcome') {
        try {
          processWelcome(session, frame, device)
        } catch {
          finish({
            ok: false,
            stdout,
            stderr,
            code: null,
            name,
            tier,
            version,
            error: 'handshake',
          })
          return
        }
        const bytes = new TextEncoder().encode(`${command}\n`)
        ws?.send(sealInner(session, { kind: 'stdin', d: bytes }))
        onStatus?.('Sent — waiting for the device…')
        // Relay DO keepalive: an unknown inner frame every 5 s (ignored by
        // both daemons) keeps the Durable Object from evicting during a
        // long wait (the model cold load). An eviction loses the approved
        // key-client set and the reply frames are dropped — handoff
        // docs/HANDOFF-2026-12-31-relay-keyclients-hibernation.md.
        if (!keepalive) {
          keepalive = setInterval(() => {
            if (settled || !session || !session.key) return
            try {
              ws?.send(sealInner(session, { kind: 'keepalive' }))
            } catch {
              /* closing */
            }
          }, 5000)
        }
        return
      }

      if (frame.kind === 'enc') {
        if (hex(frame.sid) !== hex(session.sid)) return
        const inner = openInner(session, frame)
        if (!inner) {
          finish({
            ok: false,
            stdout,
            stderr,
            code: null,
            name,
            tier,
            version,
            error: 'device_error',
          })
          return
        }
        if (inner.kind === 'session_info') {
          name = inner.name
          tier = inner.tier
          version = inner.version
          onStatus?.(
            `Connected — ${inner.name ?? 'device'} · ${inner.tier} · v${inner.version}`,
          )
          return
        }
        if (inner.kind === 'stdout') {
          stdout += outDecoder.decode(inner.d, { stream: true })
          if (doneMarker) {
            const idx = stdout.lastIndexOf(doneMarker)
            if (idx >= 0) {
              const after = stdout.slice(idx + doneMarker.length)
              const match = /^(\d+)\r?\n/.exec(after)
              if (match) {
                stdout = stdout.slice(0, idx).replace(/\n$/, '')
                const code = Number(match[1])
                finish({
                  ok: code === 0,
                  stdout,
                  stderr,
                  code,
                  name,
                  tier,
                  version,
                })
              }
            }
          }
          return
        }
        if (inner.kind === 'stderr') {
          const chunk = errDecoder.decode(inner.d, { stream: true })
          stderr += chunk
          // Surface the daemon's own progress lines LIVE (rootzd's
          // "llama-server: starting on demand (cold model load — up to
          // 180 s)"); the full stderr still rides the error Details.
          progressBuffer += chunk
          let nl = progressBuffer.indexOf('\n')
          while (nl >= 0) {
            const line = progressBuffer.slice(0, nl).trim()
            progressBuffer = progressBuffer.slice(nl + 1)
            if (line) onStatus?.(`Phone: ${line}`)
            nl = progressBuffer.indexOf('\n')
          }
          if (/wireless adb not ready/i.test(stderr)) {
            finish({
              ok: false,
              stdout,
              stderr,
              code: null,
              name,
              tier,
              version,
              error: 'wireless_adb_not_ready',
            })
          }
          return
        }
        if (inner.kind === 'exit') {
          stdout += outDecoder.decode()
          stderr += errDecoder.decode()
          const ok =
            inner.code === 0 && !/wireless adb not ready/i.test(stderr)
          finish({
            ok,
            stdout,
            stderr,
            code: inner.code,
            name,
            tier,
            version,
            error: ok ? undefined : 'device_error',
          })
        }
        return
      }

      if (frame.kind === 'error') {
        finish({
          ok: false,
          stdout,
          stderr,
          code: null,
          name,
          tier,
          version,
          error: 'device_error',
        })
      }
    })

    socket.addEventListener('error', () => {
      finish({
        ok: false,
        stdout,
        stderr,
        code: null,
        name,
        tier,
        version,
        error: 'relay_error',
      })
    })

    socket.addEventListener('close', () => {
      if (!settled) {
        finish({
          ok: false,
          stdout,
          stderr,
          code: null,
          name,
          tier,
          version,
          error: 'relay_closed',
        })
      }
    })
  })
}
