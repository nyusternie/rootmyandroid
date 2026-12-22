// src/scripts/terminal.ts — /terminal page logic (framework-free).
// Connects to a Rootz device through the relay and runs an E2E-encrypted
// shell session (src/lib/e2e.ts; canonical spec:
// apps/rootzd/docs/e2e-protocol.md). The relay bridges frames opaquely.
//
// SECURE SYNC (owner orders 2026-12-22): the account number is NO LONGER a
// connect credential. This browser enrolls its Ed25519 public key ONCE
// (src/lib/relay-client.ts — the number's last life as a sync credential)
// and every connect is key-mode: the client_auth handshake + the ON-DEVICE
// APPROVAL CEREMONY — the device holder approves THIS browser on the phone
// before the bridge opens. Device identity is still proven inside the E2E
// handshake (device-id binding + transcript signature).
//
// The device is picked from the account's paired devices
// (POST /v1/relay/devices/list — owner order 2026-11-24); a ?device=<64hex>
// link (the Rootz pairing QR) is offered as an extra option.

import { listRelayDevices } from '../lib/api.js'
import {
  clientHello,
  hex,
  openInner,
  parseFrame,
  processWelcome,
  sealInner,
  type ClientSession,
} from '../lib/e2e.js'
import { dialKeyMode, type DialError } from '../lib/relay-client.js'
const LS_ACCOUNT = 'rma.terminal.account'
// ACCOUNT-ENTRY IS /account-ONLY (owner ruling 2026-12-22 + the
// same-day clarifications): the field is DISABLED+READONLY and
// PRE-POPULATED — typed entry is impossible; every flow reads the
// store /account writes, with this page's legacy key as a fallback
// for visitors who connected before the ruling.
const ACCOUNT_STORE = 'rma.guardian.account'
const LS_DEVICE = 'rma.terminal.device'

// API formatAccountNumber parity: digits grouped in 4s ("1234 5678 …").
// The relay entry normalizes both sides to raw digits before comparing
// (verified live 2026-11-10), so spaced or raw input connects — we keep
// the canonical spaced form for display and localStorage.
function formatAccountNumber(input: string): string {
  return input.replace(/[^0-9]/g, '').replace(/(.{4})(?=.)/g, '$1 ')
}

function el<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id)
  if (!found) throw new Error(`missing #${id}`)
  return found as T
}

document.addEventListener('DOMContentLoaded', () => {
  const accountInput = el<HTMLInputElement>('account-number')
  const deviceSelect = el<HTMLSelectElement>('device-select')
  const loadDevicesBtn = el<HTMLButtonElement>('load-devices-btn')
  const connectBtn = el<HTMLButtonElement>('connect-btn')
  const disconnectBtn = el<HTMLButtonElement>('disconnect-btn')
  const statusEl = el<HTMLParagraphElement>('conn-status')
  const logEl = el<HTMLDivElement>('terminal-log')
  const clearBtn = el<HTMLButtonElement>('clear-btn')
  const commandForm = el<HTMLFormElement>('command-form')
  const commandInput = el<HTMLInputElement>('command-input')
  const sendBtn = el<HTMLButtonElement>('send-btn')
  const infoId = el<HTMLElement>('devinfo-id')
  const infoName = el<HTMLElement>('devinfo-name')
  const infoTier = el<HTMLElement>('devinfo-tier')
  const infoVersion = el<HTMLElement>('devinfo-version')

  let ws: WebSocket | null = null
  let session: ClientSession | null = null
  // Last account whose device list loaded cleanly (drives the auto-load).
  let loadedAccount = ''
  // Account whose request is in flight (prevents duplicate auto-loads).
  let loadingAccount = ''
  let pendingStdin: Uint8Array[] = []
  // Streaming UTF-8 decode: a multibyte sequence may split across chunks.
  let outDecoder = new TextDecoder()
  let errDecoder = new TextDecoder()

  const storedAccount =
    localStorage.getItem(ACCOUNT_STORE) ?? localStorage.getItem(LS_ACCOUNT) ?? ''
  const storedDevice = localStorage.getItem(LS_DEVICE) ?? ''
  accountInput.value = formatAccountNumber(storedAccount)

  // QR handoff (owner order 2026-11-24): the Rootz app's pairing QR opens
  // this page with ?device=<64-hex>. A device that is not in the account's
  // list yet (just paired, list not refreshed) is offered as an option.
  const deviceFromUrl = new URLSearchParams(location.search).get('device')
  const linkedDevice =
    deviceFromUrl && /^[0-9a-f]{64}$/i.test(deviceFromUrl.trim())
      ? deviceFromUrl.trim().toLowerCase()
      : ''

  function deviceOption(id: string, label: string): HTMLOptionElement {
    const option = document.createElement('option')
    option.value = id
    option.textContent = label
    return option
  }

  function shortId(id: string): string {
    return `${id.slice(0, 8)}…`
  }

  /** Fill the picker: the account's devices first, then the ?device= link
   *  when the list does not include it. Selection order: the linked device,
   *  the last device used on this browser, else the first row. */
  function setDeviceOptions(devices: Array<{ device_id?: string; device_name?: string }>): void {
    deviceSelect.innerHTML = ''
    const seen = new Set<string>()
    for (const device of devices) {
      const id = String(device.device_id ?? '').toLowerCase()
      if (!/^[0-9a-f]{64}$/.test(id) || seen.has(id)) continue
      seen.add(id)
      const name = device.device_name || 'Rootz device'
      deviceSelect.appendChild(deviceOption(id, `${name} — ${shortId(id)}`))
    }
    if (linkedDevice && !seen.has(linkedDevice)) {
      deviceSelect.appendChild(deviceOption(linkedDevice, `Device from your link — ${shortId(linkedDevice)}`))
      seen.add(linkedDevice)
    }
    if (!deviceSelect.options.length) {
      deviceSelect.appendChild(deviceOption('', 'No devices paired to this account yet'))
      return
    }
    const preferred = [linkedDevice, storedDevice].find((id) => id && seen.has(id))
    deviceSelect.value = preferred ?? deviceSelect.options[0].value
  }

  function storedDigits(): string {
    return (
      localStorage.getItem(ACCOUNT_STORE) ?? localStorage.getItem(LS_ACCOUNT) ?? ''
    ).replace(/[^0-9]/g, '')
  }

  async function loadDevices(): Promise<void> {
    const account = storedDigits()
    if (account.length !== 16) {
      setStatus(
        'Create an account (or look yours up) on the account page — rootmyandroid.com/account — then return here.',
        'warn',
      )
      return
    }
    loadDevicesBtn.disabled = true
    loadingAccount = account
    setStatus('Loading devices…', 'muted')
    try {
      const res = await listRelayDevices(account)
      const devices = res.ok ? (res.data?.devices ?? []) : []
      if (res.ok) {
        setDeviceOptions(devices)
        loadedAccount = account
        setStatus(
          devices.length === 1
            ? 'Device found — press Connect.'
            : devices.length
              ? `Loaded ${devices.length} devices — pick one and press Connect.`
              : 'No devices paired to this account yet — pair one in the Rootz app.',
          devices.length ? 'ok' : 'warn',
        )
      } else if (res.status === 404) {
        // A failed lookup must not keep the account cached: correcting the
        // number has to reload (found on /guardian 2026-11-25).
        loadedAccount = ''
        setStatus('Account not found — check the 16-digit number.', 'warn')
      } else if (res.status === 429) {
        loadedAccount = ''
        setStatus('Too many device-list requests — wait a minute, then retry.', 'warn')
      } else {
        loadedAccount = ''
        setStatus('Could not load devices. Retry in a moment.', 'warn')
      }
    } catch {
      loadedAccount = ''
      setStatus('Network error. Is the API reachable?', 'warn')
    } finally {
      loadingAccount = ''
      loadDevicesBtn.disabled = false
    }
  }

  function setStatus(text: string, tone: 'ok' | 'warn' | 'muted'): void {
    statusEl.textContent = text
    statusEl.className =
      tone === 'ok'
        ? 'text-[1.15rem] text-ok'
        : tone === 'warn'
          ? 'text-[1.15rem] text-warn'
          : 'text-[1.15rem] text-body'
  }

  function appendLog(text: string, cls?: string): void {
    const span = document.createElement('span')
    if (cls) span.className = cls
    span.textContent = text
    logEl.appendChild(span)
    logEl.scrollTop = logEl.scrollHeight
  }

  function appendMarker(text: string): void {
    appendLog(`\n${text}\n`, 'text-accent')
  }

  function setConnectedUi(connected: boolean): void {
    connectBtn.disabled = connected
    disconnectBtn.disabled = !connected
    commandInput.disabled = !connected
    sendBtn.disabled = !connected
  }

  function resetSession(): void {
    session = null
    pendingStdin = []
    outDecoder = new TextDecoder()
    errDecoder = new TextDecoder()
  }

  function teardown(message: string): void {
    resetSession()
    const sock = ws
    ws = null
    if (sock && sock.readyState <= WebSocket.OPEN) {
      try {
        sock.close()
      } catch {
        /* already closing */
      }
    }
    setConnectedUi(false)
    setStatus(message, 'warn')
  }

  function handshakeAndSend(bytes?: Uint8Array): void {
    if (!ws || ws.readyState !== WebSocket.OPEN) return
    if (bytes) pendingStdin.push(bytes)
    const hello = clientHello()
    session = hello.session
    ws.send(hello.frame)
  }

  // Owner order 2026-11-25: the device list loads itself the moment the
  // account number is complete — no button press between typing and picking.
  // The button stays as a manual refresh (a device paired after this page
  // loaded would not appear otherwise). The 450 ms debounce keeps a typed
  // number to one request (limits: 20/IP/hour, 30/account/hour).
  loadDevicesBtn.addEventListener('click', () => {
    void loadDevices()
  })

  // Pre-fill from the stored account: one list request on page load, so a
  // returning user lands on a ready picker (limit: 20/IP/hour, 30/account).
  // Without a stored account the picker still shows a ?device= link option.
  if (storedAccount.replace(/[^0-9]/g, '').length === 16) {
    void loadDevices()
  } else {
    setDeviceOptions([])
  }

  connectBtn.addEventListener('click', () => {
    const account = formatAccountNumber(storedDigits())
    const device = deviceSelect.value.trim().toLowerCase()
    if (account.replace(/[^0-9]/g, '').length !== 16) {
      setStatus(
        'Create an account (or look yours up) on the account page — rootmyandroid.com/account — then return here.',
        'warn',
      )
      return
    }
    if (!/^[0-9a-f]{64}$/.test(device)) {
      setStatus('Pick a device from the list (or load your account first).', 'warn')
      return
    }
    localStorage.setItem(LS_DEVICE, device)

    setConnectedUi(true)
    window.rmaEvent?.('terminal_connect')

    // Key-mode connect (secure sync): enroll/reuse this browser's keypair,
    // fetch the single-use challenge, then client_auth → the device holder
    // approves on the phone → client_authed → the E2E session rides on.
    void dialKeyMode({
      device,
      account,
      storage: {
        get: (key) => localStorage.getItem(key),
        set: (key, value) => localStorage.setItem(key, value),
      },
      onStage: (stage, detail) => {
        if (stage === 'enrolling') {
          setStatus(
            detail
              ? `Registering this browser… (${detail} was signed out — 10-client cap.)`
              : 'Registering this browser for secure sync…',
            'muted',
          )
        } else if (stage === 'challenge') {
          setStatus('Requesting a connect challenge…', 'muted')
        } else if (stage === 'connecting') {
          setStatus('Connecting through the relay…', 'muted')
        } else if (stage === 'awaiting_approval') {
          setStatus('Waiting for approval on the device — check the phone (up to 60 s)…', 'muted')
        }
      },
    }).then((dial) => {
      if (!dial.ok) {
        setConnectedUi(false)
        setStatus(dialErrorText(dial.error), 'warn')
        return
      }
      window.rmaEvent?.('terminal_ceremony', { detail: 'approved' })
      const sock = dial.socket
      ws = sock

      // The dialer already consumed client_authed; the socket is open and
      // bridged — the E2E session starts exactly as before.
      handshakeAndSend()

      sock.addEventListener('message', (event) => {
      if (typeof event.data !== 'string' || ws !== sock) return
      const frame = parseFrame(event.data)
      switch (frame.kind) {
        case 'welcome': {
          if (!session) return
          try {
            processWelcome(session, frame, device)
          } catch (e) {
            window.rmaEvent?.('terminal_error', { error: 'handshake' })
            teardown(`Handshake failed: ${e instanceof Error ? e.message : String(e)}`)
            return
          }
          window.rmaEvent?.('terminal_e2e')
          setStatus('Connected — E2E encrypted ✓', 'ok')
          infoId.textContent = device
          const queued = pendingStdin
          pendingStdin = []
          for (const bytes of queued) ws?.send(sealInner(session, { kind: 'stdin', d: bytes }))
          return
        }
        case 'enc': {
          if (!session) return
          if (hex(frame.sid) !== hex(session.sid)) return // broadcast for another client (relay semantics)
          const inner = openInner(session, frame)
          if (!inner) {
            window.rmaEvent?.('terminal_error', { error: 'decrypt' })
            teardown('Encrypted frame failed authentication — session aborted.')
            return
          }
          switch (inner.kind) {
            case 'stdout':
              appendLog(outDecoder.decode(inner.d, { stream: true }), 'text-ok')
              return
            case 'stderr':
              appendLog(errDecoder.decode(inner.d, { stream: true }), 'text-warn')
              return
            case 'session_info':
              infoName.textContent = inner.name ?? 'unknown'
              infoTier.textContent = inner.tier
              infoVersion.textContent = `v${inner.version}`
              return
            case 'approval_required':
              // A gated line is held on the device awaiting the device
              // holder's on-phone decision — the remote client can never
              // decide; it renders the waiting state (v26.12.1).
              appendMarker(
                `⏳ approval required (id ${inner.id}, risk ${inner.risk}) — the device holder decides on the phone (${inner.ttlSecs}s)`,
              )
              appendLog(`${inner.command}\n— waiting for the device holder…\n`, 'text-warn')
              return
            case 'exit':
              appendMarker(`— shell exited (code ${inner.code ?? 'unknown'}) —`)
              setStatus('Connected — session ended; the next command starts a fresh session.', 'ok')
              resetSession()
              return
            default:
              return
          }
        }
        case 'error': {
          const msg =
            frame.error === 'session_limit'
              ? 'The device is busy (too many sessions) — close another terminal and retry.'
              : `Device error: ${frame.error || 'unknown'}`
          appendMarker(`— ${msg} —`)
          return
        }
        default:
          return
      }
    })

    sock.addEventListener('close', (event) => {
      if (ws !== sock) return
      resetSession()
      ws = null
      setConnectedUi(false)
      const known: Record<number, string> = {
        4401: 'Relay rejected the connection — click Connect to redial.',
        4403: 'This device pairing was revoked.',
        4404: 'Device is offline — start rootzd on the device, then retry.',
        4408: 'The approval window closed — click Connect to redial.',
        4409: 'Device is busy (too many clients) — retry shortly.',
        4429: 'Rate limited by the relay — retry shortly.',
        4000: 'Relay cycled the connection — click Connect to redial.',
        1012: 'Relay is restarting — click Connect to redial.',
      }
      setStatus(known[event.code] ?? `Disconnected (code ${event.code}).`, 'warn')
    })

    sock.addEventListener('error', () => {
      // The paired close event carries the details.
    })
    })
  })

  // The honest ceremony-error copy (the dialer's typed outcomes — the
  // device holder decides, the browser never talks around them).
  function dialErrorText(error: DialError): string {
    switch (error) {
      case 'already_enrolled':
        return 'This browser\u2019s key is already registered — click Connect to retry.'
      case 'revoked':
        return 'This browser\u2019s key was revoked — clear this site\u2019s stored data to register a fresh client.'
      case 'plan_required':
        return 'The relay needs an active Rootz plan — see rootmyandroid.com/pricing, then retry.'
      case 'not_found':
        return 'Account not found — check the 16-digit number on the account page.'
      case 'rate_limited':
        return 'Too many requests — wait a minute, then retry.'
      case 'network':
        return 'Network error — is the API reachable? Retry in a moment.'
      case 'challenge_failed':
        return 'The relay rejected this browser\u2019s handshake — click Connect to retry.'
      case 'denied':
        return 'The device holder denied this browser — ask them, then retry (60 s cooldown).'
      case 'revoked_client':
        return 'This browser\u2019s access was revoked on your account — clear this site\u2019s stored data to register a fresh client.'
      case 'timeout':
        return 'No one approved this browser on the device (60 s) — unlock the phone and retry.'
      case 'offline':
        return 'Device is offline — start rootzd on the device, then retry.'
      case 'busy':
        return 'Device is busy (too many clients) — retry shortly.'
      case 'closed':
        return 'Relay refused the connection — click Connect to redial.'
    }
  }

  disconnectBtn.addEventListener('click', () => {
    if (ws && ws.readyState === WebSocket.OPEN && session?.key) {
      try {
        ws.send(sealInner(session, { kind: 'close' }))
      } catch {
        /* socket already going away */
      }
    }
    teardown('Disconnected.')
  })

  commandForm.addEventListener('submit', (event) => {
    event.preventDefault()
    const cmd = commandInput.value
    if (!cmd) return
    commandInput.value = ''
    appendMarker(`$ ${cmd}`)
    window.rmaEvent?.('terminal_command')
    const bytes = new TextEncoder().encode(`${cmd}\n`)
    if (session?.key) {
      if (ws && ws.readyState === WebSocket.OPEN) ws.send(sealInner(session, { kind: 'stdin', d: bytes }))
    } else {
      // Fresh session needed (first command, or the previous shell exited).
      handshakeAndSend(bytes)
    }
  })

  clearBtn.addEventListener('click', () => {
    logEl.textContent = ''
  })

  window.addEventListener('beforeunload', () => {
    if (ws && ws.readyState <= WebSocket.OPEN) ws.close()
  })
})
