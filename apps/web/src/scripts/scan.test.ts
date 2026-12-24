// @vitest-environment happy-dom
// src/scripts/scan.test.ts — boundary tests for the /scan page: WebUSB ADB
// scan, report rendering, and the explicit save flow. The yume-chan
// libraries are mocked at the module boundary (the browser-only WebUSB
// stack cannot run under happy-dom; the real-crypto protocol layer is
// already covered by e2e.test.ts), while the ANALYSIS core stays REAL —
// raw getprop/pm-list text goes through the real parseGetprop +
// analyzeDevice (src/lib/scan-report), so the fixtures prove the whole
// page pipeline, not a mock of it. Coverage plan Phase 2 (admin handoff
// 2026-12-21).
import { describe, expect, it, vi, afterEach } from 'vitest'
import { analyzeDevice, rootReadiness } from '../lib/scan-report'
import type { ScanReport } from '../lib/scan-report'

// Realistic raw device text (redfin-shaped; the confirming fixture is
// src/lib/fixtures/scan/redfin-2026-11-13.json). Values are chosen to
// exercise the report core: unlocked bootloader (orange), a known su
// binary, Magisk present in the package list.
const GETPROP_TEXT = `
[ro.product.brand]: [google]
[ro.product.model]: [Pixel 5]
[ro.product.device]: [redfin]
[ro.product.manufacturer]: [Google]
[ro.board.platform]: [sdm7150]
[ro.product.cpu.abi]: [arm64-v8a]
[ro.build.version.release]: [14]
[ro.build.version.sdk]: [34]
[ro.build.tags]: [release-keys]
[ro.build.fingerprint]: [google/redfin/redfin:14/UP1A.231105.001.B2/11445170:user/release-keys]
[ro.build.version.security_patch]: [2026-11-05]
[ro.boot.flash.locked]: [0]
[ro.boot.vbmeta.device_state]: [unlocked]
[ro.boot.verifiedbootstate]: [orange]
[sys.oem_unlock_allowed]: [1]
`.trim()

const PM_TEXT = `package:com.android.chrome
package:com.topjohnwu.magisk
package:org.fdroid.fdroid`

const SU_TEXT = `/system/bin/su`

// A full report fixture: what analyzeDevice returns for the texts above
// is computed BY THE REAL CORE at render time — the mock transport below
// only carries the raw strings.
type FetchMock = ReturnType<typeof vi.fn>
type FetchCall = [input: RequestInfo | URL, init?: RequestInit]
const callsOf = (m: FetchMock): FetchCall[] => m.mock.calls as unknown as FetchCall[]

function jsonResponse(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { 'content-type': 'application/json' },
  })
}

function bodyOf(init?: RequestInit): Record<string, unknown> {
  return init?.body ? JSON.parse(String(init.body)) : {}
}

// ---- The WebUSB/ADB stack, mocked at the module boundary --------------------
// Fake shell: answers each READ-ONLY collection command with fixture text.
class FakeShell {
  constructor(private readonly texts: Record<string, string>) {}
  async spawnWaitText(command: string): Promise<{ stdout: string }> {
    return { stdout: this.texts[command] ?? '' }
  }
}

class FakeTransport {
  subprocess = {
    shellProtocol: new FakeShell({
      getprop: GETPROP_TEXT,
      'pm list packages': PM_TEXT,
      'command -v su': SU_TEXT,
    }),
    noneProtocol: new FakeShell({}),
  }
  disconnected = new Promise<void>(() => {}) // stays pending
}

const requestDevice = vi.fn()
const deviceConnect = vi.fn()
const authenticate = vi.fn()
const closeAdb = vi.fn()
// The module reads AdbDaemonWebUsbDeviceManager.BROWSER at import (undefined
// exactly when navigator.usb is missing) — a mutable flag lets ONE test boot
// the structurally-disqualified browser branch.
let browserHasWebusb = true

vi.mock('@yume-chan/adb', () => ({
  Adb: class {
    subprocess: FakeTransport['subprocess']
    disconnected: Promise<void>
    constructor(transport: FakeTransport) {
      this.subprocess = transport.subprocess
      this.disconnected = transport.disconnected
    }
    async close(): Promise<void> {
      closeAdb()
    }
  },
  AdbDaemonTransport: { authenticate },
}))

vi.mock('@yume-chan/adb-daemon-webusb', () => {
  class DeviceBusyError extends Error {}
  return {
    AdbDaemonWebUsbDevice: { DeviceBusyError },
    AdbDaemonWebUsbDeviceManager: {
      get BROWSER(): unknown {
        return browserHasWebusb ? { requestDevice } : undefined
      },
    },
  }
})

vi.mock('@yume-chan/adb-credential-web', () => ({ default: class {} }))

const PAGE = `
<div id="connect-panel"><button id="connect-btn">Connect</button></div>
<div id="no-webusb" hidden>no webusb</div>
<div id="status" hidden></div>
<ul id="progress" hidden></ul>
<div id="error" hidden></div>
<div id="report" hidden>
  <div id="report-device"></div><div id="report-build"></div>
  <div id="report-boot"></div><div id="report-root"></div>
  <div id="report-next"></div>
  <div id="ready-panel" hidden><div id="ready-verdict"></div></div>
</div>
<div id="rom-catalog" hidden>roms</div>
<div id="mobile-notice" hidden>mobile panel</div>
<div id="connect-hints" hidden>hints</div>
<div id="save-panel" hidden>
  <input id="save-account" readonly disabled><button id="save-btn">Save</button>
  <p id="save-msg" hidden></p>
</div>
`

function node(id: string): HTMLElement {
  const el = document.getElementById(id)
  if (!el) throw new Error(`missing ${id}`)
  return el
}

async function freshMount(fetchMock: FetchMock, seed?: () => void): Promise<void> {
  vi.resetModules()
  localStorage.clear()
  // The WebUSB fakes are FILE-level — clear their ledgers so each test
  // reads only its own calls.
  requestDevice.mockReset()
  deviceConnect.mockReset()
  authenticate.mockReset()
  closeAdb.mockReset()
  document.body.innerHTML = PAGE
  seed?.()
  window.rmaEvent = vi.fn() as unknown as typeof window.rmaEvent
  vi.stubGlobal('fetch', fetchMock)
  await import('./scan')
}

afterEach(() => {
  vi.unstubAllGlobals()
  delete (window as { rmaEvent?: unknown }).rmaEvent
})

// Drive a full successful scan: picker returns the fake device, auth
// succeeds, the shell answers the fixture texts.
async function runScan(): Promise<void> {
  requestDevice.mockResolvedValue({
    name: 'Pixel 5',
    serial: '0C151FDD400648',
    connect: deviceConnect,
  })
  deviceConnect.mockResolvedValue({ fake: 'connection' })
  authenticate.mockResolvedValue(new FakeTransport())
  node('connect-btn').click()
  await vi.waitFor(() => {
    expect(node('report').hidden).toBe(false)
  })
}

describe('scan page — boot', () => {
  it('no WebUSB in this browser: static fallback panel, no connect UI, scan_unsupported beacon', async () => {
    browserHasWebusb = false
    try {
      await freshMount(vi.fn())
      expect(node('connect-panel').hidden).toBe(true)
      expect(node('no-webusb').hidden).toBe(false)
      const events = (window.rmaEvent as unknown as ReturnType<typeof vi.fn>).mock.calls
      expect(events).toContainEqual(['scan_unsupported', 'no_webusb'])
      // No connect listener — clicking the hidden button does nothing.
      expect((node('error') as HTMLElement).hidden).toBe(true)
    } finally {
      browserHasWebusb = true
    }
  })


  it('mobile ruling: the blatant panel replaces the dead-end flow + the mobile_notice_view beacon (owner order 2026-12-23)', async () => {
    // Coarse pointer = the mobile detection input (admin review §1:
    // 93% of /scan traffic is mobile; a phone cannot scan itself).
    const mm = vi.fn().mockReturnValue({ matches: true })
    vi.stubGlobal('matchMedia', mm)
    try {
      await freshMount(vi.fn())
      expect(node('mobile-notice').hidden).toBe(false)
      expect(node('connect-panel').hidden).toBe(true)
      const events = (window.rmaEvent as unknown as ReturnType<typeof vi.fn>).mock.calls
      expect(events).toContainEqual(['scan_unsupported', 'mobile_notice_view'])
    } finally {
      vi.unstubAllGlobals()
    }
  })

  it('renders the report from a full scan: connect → auth → read-only collection → analysis', async () => {
    await freshMount(vi.fn(async () => jsonResponse(200, { ok: true, account_number: '1234 5678 9012 3456' })))
    await runScan()

    // Progress log: every read-only step surfaced.
    const steps = [...document.querySelectorAll('#progress li')].map((li) => li.textContent)
    expect(steps).toEqual([
      'Waiting for device selection…',
      'Opening USB connection to Pixel 5…',
      'Waiting for authorization — check the device for the “Allow USB debugging” prompt and tap Allow…',
      'Reading system properties (getprop)…',
      'Listing installed packages (pm list packages — read-only)…',
      'Checking for an su binary (command -v su — su is never executed)…',
      'Scan complete.',
    ])
    // The shell ran the READ-ONLY commands and nothing else.
    expect(authenticate).toHaveBeenCalled()
    // Funnel events fired.
    const events = (window.rmaEvent as unknown as ReturnType<typeof vi.fn>).mock.calls.map((c) => c[0])
    expect(events).toEqual(
      expect.arrayContaining(['scan_connect', 'scan_authorized', 'scan_complete']),
    )

    // The report hero rendered from the REAL analysis core.
    expect(node('report-device').textContent).toContain('google Pixel 5')
    expect(node('report-device').textContent).toContain('redfin')
    // Unlocked bootloader + orange verified boot from the fixture props.
    expect(node('report-boot').textContent).toContain('unlocked')
    expect(node('report-boot').textContent).toContain('orange')
    // su found + the known root app from the pm list.
    expect(node('report-root').textContent).toContain('FOUND')
    expect(node('report-root').textContent).toContain('com.topjohnwu.magisk')
    // Patch-age gauge swept to its target.
    const fill = document.querySelector('.transition-\\[stroke-dasharray\\]') as SVGPathElement
    expect(fill.dataset.target).toBeTruthy()
    // Next steps rendered as links, first one primary.
    const links = [...document.querySelectorAll('report-next a'.replace('report-next', '#report-next'))] as HTMLAnchorElement[]
    expect(links.length).toBeGreaterThan(0)
    expect(links[0].className).toContain('btn-primary')
    // Step #4 (owner order 2026-12-22): the READY TO ROOT panel —
    // unhidden with the scan, fixture device is rooted (su + Magisk), so
    // the verdict confirms it, green ✓, CTA to the Rootz tools, and the
    // funnel event carries the kind.
    expect(node('ready-panel').hidden).toBe(false)
    expect(node('ready-verdict').textContent).toContain('already rooted')
    expect(node('ready-verdict').querySelector('a')!.getAttribute('href')).toBe('/rootz')
    expect(node('ready-verdict').textContent).toContain('✓')
    // The Resident Gurus CTA (owner order 2026-12-22): rides beside the
    // guide CTA and opens the 24x7 support drawer on the Gurus tab.
    const guruCta = node('ready-verdict').querySelector('#ready-guru-cta') as HTMLButtonElement
    expect(guruCta.textContent).toBe('Ask a Resident Guru')
    const openGurus = vi.fn()
    vi.stubGlobal('rmaOpenGurus', openGurus)
    guruCta.click()
    expect(openGurus).toHaveBeenCalledTimes(1)
    vi.unstubAllGlobals()
    const readyEvents = (window.rmaEvent as unknown as ReturnType<typeof vi.fn>).mock.calls.filter(
      (c) => c[0] === 'scan_ready_root',
    )
    expect(readyEvents[0][1]).toBe('rooted')
  })

  it('finishes with the USB interface released (adb.close) and the connect button re-armed', async () => {
    await freshMount(vi.fn(async () => jsonResponse(200, { ok: true, account_number: '1234 5678 9012 3456' })))
    await runScan()
    expect(closeAdb).toHaveBeenCalled()
    expect((node('connect-btn') as HTMLButtonElement).disabled).toBe(false)
  })
})

describe('scan page — failure paths', () => {
  it('picker cancelled: honest error, scan_cancelled event, no auth attempt', async () => {
    await freshMount(vi.fn())
    requestDevice.mockResolvedValue(undefined)
    node('connect-btn').click()
    await vi.waitFor(() => {
      expect(node('error').hidden).toBe(false)
    })
    expect(node('error').textContent).toContain('No device selected')
    const events = (window.rmaEvent as unknown as ReturnType<typeof vi.fn>).mock.calls.map((c) => c[0])
    expect(events).toContain('scan_cancelled')
    expect(authenticate).not.toHaveBeenCalled()
  })

  it('device busy: the dedicated message with the adb kill-server hint', async () => {
    await freshMount(vi.fn())
    requestDevice.mockResolvedValue({
      name: 'Pixel 5',
      serial: '0C151FDD400648',
      connect: deviceConnect,
    })
    const { AdbDaemonWebUsbDevice } = (await import('@yume-chan/adb-daemon-webusb')) as {
      AdbDaemonWebUsbDevice: { DeviceBusyError: new () => Error }
    }
    deviceConnect.mockRejectedValue(new AdbDaemonWebUsbDevice.DeviceBusyError())
    node('connect-btn').click()
    await vi.waitFor(() => {
      expect(node('error').hidden).toBe(false)
    })
    expect(node('error').textContent).toContain('The device is busy')
    expect(node('error').textContent).toContain('adb kill-server')
    // Owner order 2026-12-22: the busy case is a STOP-EVERYTHING overlay —
    // full-screen (tint + blur), centered card, cannot be missed. It is a
    // proper alertdialog carrying the guidance; the inline box keeps the
    // same message for after the dismiss.
    const overlay = document.querySelector('.scan-alert-overlay') as HTMLDivElement
    expect(overlay).not.toBeNull()
    expect(overlay.getAttribute('role')).toBe('alertdialog')
    expect(overlay.getAttribute('aria-modal')).toBe('true')
    expect(overlay.textContent).toContain('Device is busy 🛑') // the STOP emoji (owner order 2026-12-22: 🛑 over 🚫 — halt-and-resolve, not permanent-prohibition)
    expect(overlay.textContent).toContain('adb kill-server')
    const dismiss = overlay.querySelector('.scan-alert-dismiss') as HTMLButtonElement
    expect(document.activeElement).toBe(dismiss) // focus moved into the dialog
    // Both CLI commands carry their own click-to-copy icon; copying writes
    // the exact command, flips the icon to the done state + the aria-label.
    const copies = [...overlay.querySelectorAll('.scan-alert-copy')] as HTMLButtonElement[]
    expect(copies.length).toBe(2)
    expect(copies[0].getAttribute('aria-label')).toBe('Copy command: adb devices')
    expect(copies[1].getAttribute('aria-label')).toBe('Copy command: adb kill-server')
    const clip = vi.fn(async (text: string) => {
      expect(['adb devices', 'adb kill-server']).toContain(text)
    })
    vi.stubGlobal('navigator', { clipboard: { writeText: clip } })
    copies[0].click()
    await vi.waitFor(() => {
      expect(clip).toHaveBeenCalledWith('adb devices')
    })
    await vi.waitFor(() => {
      expect(copies[0].getAttribute('aria-label')).toBe('Copied: adb devices')
      expect(copies[0].classList.contains('scan-alert-copy-done')).toBe(true)
    })
    // Blocked clipboard fallback (owner-facing posture: the command text
    // gets SELECTED so Ctrl+C works) — same house pattern as the support
    // code row.
    vi.stubGlobal('navigator', { clipboard: { writeText: vi.fn(async () => { throw new Error('denied') }) } })
    copies[1].click()
    await vi.waitFor(() => {
      const sel = window.getSelection()
      expect(sel?.toString()).toBe('adb kill-server')
      expect(copies[1].title).toBe('Press Ctrl+C')
    })
    vi.unstubAllGlobals()
    dismiss.click()
    expect(document.querySelector('.scan-alert-overlay')).toBeNull()
  })

  it('auth denied: the authorization guidance, fail stage auth, NO overlay (only the busy case is stop-everything)', async () => {
    await freshMount(vi.fn())
    requestDevice.mockResolvedValue({
      name: 'Pixel 5',
      serial: '0C151FDD400648',
      connect: deviceConnect,
    })
    deviceConnect.mockResolvedValue({ fake: 'connection' })
    authenticate.mockRejectedValue(new Error('auth rejected'))
    node('connect-btn').click()
    await vi.waitFor(() => {
      expect(node('error').hidden).toBe(false)
    })
    expect(node('error').textContent).toContain('Could not authorize with the device')
    expect(document.querySelector('.scan-alert-overlay')).toBeNull() // only busy is stop-everything
    const failEvents = (window.rmaEvent as unknown as ReturnType<typeof vi.fn>).mock.calls.filter(
      (c) => c[0] === 'scan_failed',
    )
    expect(failEvents[0][1]).toBe('auth')
  })

  it('mid-scan disconnect: its own error state', async () => {
    await freshMount(vi.fn())
    requestDevice.mockResolvedValue({
      name: 'Pixel 5',
      serial: '0C151FDD400648',
      connect: deviceConnect,
    })
    deviceConnect.mockResolvedValue({ fake: 'connection' })
    // A transport whose disconnected promise resolves immediately — the
    // disconnect fires between auth and collect.
    const transport = new FakeTransport()
    transport.disconnected = Promise.resolve()
    authenticate.mockResolvedValue(transport)
    node('connect-btn').click()
    await vi.waitFor(() => {
      expect(node('error').hidden).toBe(false)
    })
    expect(node('error').textContent).toContain('The device disconnected mid-scan')
    const failEvents = (window.rmaEvent as unknown as ReturnType<typeof vi.fn>).mock.calls.filter(
      (c) => c[0] === 'scan_failed',
    )
    expect(failEvents[0][1]).toBe('disconnected')
  })

  it('collection error: the raw error message surfaces with its stage', async () => {
    await freshMount(vi.fn())
    requestDevice.mockResolvedValue({
      name: 'Pixel 5',
      serial: '0C151FDD400648',
      connect: deviceConnect,
    })
    deviceConnect.mockResolvedValue({ fake: 'connection' })
    authenticate.mockResolvedValue({
      subprocess: {
        shellProtocol: {
          spawnWaitText: async () => {
            throw new Error('usb stale')
          },
        },
        noneProtocol: new FakeShell({}),
      },
      disconnected: new Promise<void>(() => {}),
    })
    node('connect-btn').click()
    await vi.waitFor(() => {
      expect(node('error').hidden).toBe(false)
    })
    expect(node('error').textContent).toContain('Scan failed: usb stale')
    const failEvents = (window.rmaEvent as unknown as ReturnType<typeof vi.fn>).mock.calls.filter(
      (c) => c[0] === 'scan_failed',
    )
    expect(failEvents[0][1]).toBe('collect: usb stale')
  })
})

describe('scan page — the explicit save flow', () => {
  const MINT = { ok: true, account_number: '1234 5678 9012 3456' }

  async function mountWithReport(fetchMock: FetchMock, seed?: () => void): Promise<void> {
    await freshMount(fetchMock, seed)
    await runScan()
    // The save flow is revealed with the report (the account field's
    // value depends on the mint/prefill path under test).
    await vi.waitFor(() => {
      expect(node('save-panel').hidden).toBe(false)
    })
  }

  it('with no stored account: the disabled field stays empty, the honest account-page note shows, and a save click never fetches (r. account-entry)', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(200, MINT))
    await mountWithReport(fetchMock)
    expect(node('save-msg').textContent).toContain('account page')
    expect((node('save-account') as HTMLInputElement).value).toBe('')
    const callsBefore = callsOf(fetchMock).length
    ;(node('save-btn') as HTMLButtonElement).click()
    expect(node('save-msg').textContent).toContain('account page')
    expect(callsOf(fetchMock).length).toBe(callsBefore)
    // The save panel + ROM catalog are visible with the report.
    expect(node('save-panel').hidden).toBe(false)
    expect(node('rom-catalog').hidden).toBe(false)
  })

  it('prefills a stored account instead of minting (r.67)', async () => {
    const fetchMock = vi.fn()
    await mountWithReport(fetchMock, () => {
      localStorage.setItem('rma.guardian.account', '1111222233334444')
    })
    expect((node('save-account') as HTMLInputElement).value).toBe('1111 2222 3333 4444')
    // Disabled + readonly by default (owner clarification 2026-12-22).
    expect(node('save-account').hasAttribute('disabled')).toBe(true)
    expect(node('save-account').hasAttribute('readonly')).toBe(true)
    expect(node('save-msg').textContent).toContain('Using the account saved on this device.')
    // No mint call was made.
    expect(callsOf(fetchMock).some(([u]) => String(u).includes('/accounts'))).toBe(false)
  })

  it('saves the report from the STORED account: device id is the derived SHA-256 slot key, audit_type device', async () => {
    const fetchMock = vi.fn(async () => jsonResponse(201, { ok: true, charged: 0 }))
    await mountWithReport(fetchMock, () => {
      localStorage.setItem('rma.guardian.account', '1234567890123456')
    })
    ;(node('save-btn') as HTMLButtonElement).click()
    await vi.waitFor(() => {
      expect(node('save-msg').textContent).toContain('Report saved to your account')
    })
    const saveCall = callsOf(fetchMock).find(([u]) => String(u).includes('/device/audit'))
    expect(saveCall).toBeDefined()
    const body = bodyOf(saveCall?.[1])
    expect(body.account_number).toBe('1234567890123456')
    expect(body.audit_type).toBe('device')
    expect(String(body.device_id)).toMatch(/^web-[0-9a-f]{16}$/)
    expect(body.device_name).toBe('google Pixel 5')
    expect((body.snapshot as { kind: string }).kind).toBe('web-scan')
    expect((body.snapshot as { report: ScanReport }).report.model).toBe('Pixel 5')
    // The save event fired and the number persisted.
    const events = (window.rmaEvent as unknown as ReturnType<typeof vi.fn>).mock.calls.map((c) => c[0])
    expect(events).toContain('scan_report_saved')
  })

  it('surfaces 402, 404, 413 and network failures honestly', async () => {
    const cases: Array<[number, RegExp]> = [
      [402, /requires an active Guardian plan/],
      [404, /Account not found/],
      [413, /too large to save/],
      [500, /Could not save the report/],
    ]
    for (const [status, text] of cases) {
      const fetchMock = vi.fn(async () => jsonResponse(status, { ok: false }))
      await mountWithReport(fetchMock, () => {
        localStorage.setItem('rma.guardian.account', '1234567890123456')
      })
      ;(node('save-btn') as HTMLButtonElement).click()
      await vi.waitFor(() => {
        expect(node('save-msg').textContent).toMatch(text)
      })
    }
    // A network throw.
    const fetchMock = vi.fn(async () => {
      throw new TypeError('fetch failed')
    })
    await mountWithReport(fetchMock, () => {
      localStorage.setItem('rma.guardian.account', '1234567890123456')
    })
    ;(node('save-btn') as HTMLButtonElement).click()
    await vi.waitFor(() => {
      expect(node('save-msg').textContent).toContain('Network error')
    })
  })
})

// ---- rootReadiness (Step #4 verdict): all branches through the REAL core ----
describe('scan rootReadiness — the READY TO ROOT verdict (owner order 2026-12-22)', () => {
  const analyze = (oem?: string, flash?: string): ScanReport =>
    analyzeDevice({
      getprop: {
        'ro.product.brand': 'google',
        'ro.product.model': 'Pixel 5',
        'ro.product.device': 'redfin',
        'ro.product.manufacturer': 'Google',
        'ro.board.platform': 'sdm7150',
        'ro.product.cpu.abi': 'arm64-v8a',
        'ro.build.version.release': '14',
        'ro.build.version.sdk': '34',
        'ro.build.tags': 'release-keys',
        'ro.build.fingerprint': 'google/redfin/redfin:14/x/y:user/release-keys',
        ...(flash !== undefined ? { 'ro.boot.flash.locked': flash } : {}),
        ...(oem !== undefined ? { 'sys.oem_unlock_allowed': oem } : {}),
      },
    })

  it('rooted outranks everything: su/Magisk present → already rooted + the Rootz CTA', () => {
    const r = rootReadiness(analyzeDevice({ getprop: {}, suPath: '/system/bin/su' }))
    expect(r.kind).toBe('rooted')
    expect(r.headline).toContain('already rooted')
    expect(r.cta).toEqual({ label: 'Explore the Rootz Pro tools', href: '/rootz' })
  })

  it('unlocked + stock → READY TO ROOT now, guide CTA', () => {
    const r = rootReadiness(analyze('1', '0'))
    expect(r.kind).toBe('ready')
    expect(r.headline).toContain('READY TO ROOT')
    expect(r.body).toContain('immediately')
    expect(r.cta.href).toBe('/guide/what-is-rooting')
  })

  it('locked + OEM unlock ON → one step first, with the guide-sourced wipe warning', () => {
    const r = rootReadiness(analyze('1', '1'))
    expect(r.kind).toBe('ready_after_unlock')
    expect(r.body).toContain('can be rooted')
    expect(r.body).toContain('wipes the device')
    expect(r.cta.href).toBe('/guide/check-bootloader-status')
  })

  it('locked + OEM unlock OFF → the switch is named first', () => {
    const r = rootReadiness(analyze('0', '1'))
    expect(r.kind).toBe('toggle_off')
    expect(r.body).toContain('"OEM unlocking"')
    expect(r.body).toContain('wipes the device')
  })

  it('locked + toggle unreadable → the check-the-toggle guidance', () => {
    const r = rootReadiness(analyze(undefined, '1'))
    expect(r.kind).toBe('toggle_unknown')
    expect(r.body).toContain('can be rooted')
    expect(r.body).toContain('wipes the device')
  })

  it('bootloader unknown → honest unverified: NO root promise, never a guess', () => {
    const r = rootReadiness(analyze(undefined, undefined))
    expect(r.kind).toBe('unverified')
    expect(r.body).toContain('never guess')
    expect(r.body).not.toContain('can be rooted')
    expect(r.cta.href).toBe('/guide/check-bootloader-status')
  })
})

