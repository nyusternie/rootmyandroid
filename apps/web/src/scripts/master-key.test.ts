// @vitest-environment happy-dom
// src/scripts/master-key.test.ts — boundary tests for the /master-key
// page: the WebUSB Samsung download-mode flow (connect → session → PIT →
// flash → reboot). The WebUSB device is faked at the navigator.usb
// boundary (a real USB stack cannot run under happy-dom); the protocol
// helpers stay REAL (src/lib/master-key.ts).
import { afterEach, describe, expect, it, vi } from 'vitest'

const PAGE = `
<div id="no-webusb" hidden>no webusb</div>
<div id="st1"></div><div id="st2"></div><div id="st3"></div><div id="st4"></div>
<button id="connect-btn" type="button"></button>
<div id="drop">drop</div>
<input type="file" id="file" />
<button id="flash-btn" disabled type="button"></button>
<button id="reboot-btn" disabled type="button"></button>
<div id="prog"></div>
<div id="status">Waiting for a connection…</div>
`

function node(id: string): HTMLElement {
  const el = document.getElementById(id)
  if (!el) throw new Error(`missing ${id}`)
  return el
}

function frame(a: number, b: number): DataView {
  const buf = new ArrayBuffer(8)
  const dv = new DataView(buf)
  dv.setUint32(0, a, true)
  dv.setUint32(4, b, true)
  return dv
}

function pitBlob(entries: { name: string; binType: number; partId: number }[]): Uint8Array {
  const ENTRY = 132
  const buf = new Uint8Array(12 + entries.length * ENTRY)
  const dv = new DataView(buf.buffer)
  dv.setUint32(0, 0x12349876, true)
  dv.setUint32(8, entries.length, true)
  entries.forEach((e, i) => {
    const off = 12 + i * ENTRY
    dv.setUint32(off, e.binType, true)
    dv.setUint32(off + 4, e.partId, true)
    buf.set(new TextEncoder().encode(e.name).subarray(0, 32), off + 36)
  })
  return buf
}

interface FakeDevice {
  device: Record<string, unknown>
  responses: (DataView | null)[]
  outs: Uint8Array[]
  open: ReturnType<typeof vi.fn>
  close: ReturnType<typeof vi.fn>
  transferIn: ReturnType<typeof vi.fn>
  transferOut: ReturnType<typeof vi.fn>
}

function fakeDevice(): FakeDevice {
  const responses: (DataView | null)[] = []
  const outs: Uint8Array[] = []
  const open = vi.fn(async () => {})
  const close = vi.fn(async () => {})
  const transferIn = vi.fn(async () => {
    const next = responses.shift()
    return { status: 'ok', data: next ?? undefined }
  })
  const transferOut = vi.fn(async (_ep: number, data: BufferSource) => {
    outs.push(new Uint8Array(data as ArrayBuffer))
    return { status: 'ok', bytesWritten: 0 }
  })
  const device = {
    productName: 'SM-S901B',
    serialNumber: 'R5CT1234',
    configurations: [{}],
    configuration: {
      interfaces: [
        {
          interfaceNumber: 0,
          alternates: [
            {
              endpoints: [
                { type: 'bulk', direction: 'in', endpointNumber: 1 },
                { type: 'bulk', direction: 'out', endpointNumber: 2 },
              ],
            },
          ],
        },
      ],
    },
    open,
    close,
    selectConfiguration: vi.fn(async () => {}),
    claimInterface: vi.fn(async () => {}),
    transferIn,
    transferOut,
  }
  return { device, responses, outs, open, close, transferIn, transferOut }
}

const requestDevice = vi.fn()

async function freshMount(usb: unknown = { requestDevice }): Promise<void> {
  vi.resetModules()
  document.body.innerHTML = PAGE
  window.rmaEvent = vi.fn() as unknown as typeof window.rmaEvent
  if (usb === null) {
    Object.defineProperty(navigator, 'usb', { value: undefined, configurable: true })
  } else {
    Object.defineProperty(navigator, 'usb', { value: usb, configurable: true })
  }
  await import('./master-key')
}

afterEach(() => {
  vi.unstubAllGlobals()
  delete (window as { rmaEvent?: unknown }).rmaEvent
})

/** Drive the happy-path connect: session v1 reply + a 1-entry PIT. */
async function runConnect(fake: FakeDevice): Promise<void> {
  requestDevice.mockResolvedValue(fake.device)
  fake.responses.push(frame(0x64, 0)) // OP_SESSION echo, v1
  const blob = pitBlob([{ name: 'boot', binType: 1, partId: 2 }])
  fake.responses.push(frame(0x65, 0)) // PIT ack
  fake.responses.push(frame(blob.length, 0)) // PIT size frame
  fake.responses.push(new DataView(blob.buffer)) // the blob
  node('connect-btn').click()
  await vi.waitFor(
    () => {
      expect(node('status').textContent).toContain('Phone ready')
    },
    { timeout: 2000 }
  )
}

function acceptFile(content: Uint8Array, name = 'boot.img'): void {
  const file = new File([content as unknown as BlobPart], name, { type: 'application/octet-stream' })
  Object.defineProperty(node('file'), 'files', { value: [file], configurable: true })
  node('file').dispatchEvent(new Event('change'))
}

describe('master-key page — boot', () => {
  it('no WebUSB: shows the no-webusb notice, disables connect, emits the unsupported beacon', async () => {
    await freshMount(null)
    expect(node('no-webusb').hidden).toBe(false)
    expect((node('connect-btn') as HTMLButtonElement).disabled).toBe(true)
    const events = (window.rmaEvent as unknown as ReturnType<typeof vi.fn>).mock.calls
    expect(events).toContainEqual(['master_key_unsupported', 'no_webusb'])
  })

  it('with WebUSB: the notice stays hidden and connect is enabled', async () => {
    await freshMount()
    expect(node('no-webusb').hidden).toBe(true)
    expect((node('connect-btn') as HTMLButtonElement).disabled).toBe(false)
  })
})

describe('master-key page — connect flow', () => {
  it('requestDevice asks for the Samsung VID; the session + PIT read lands in the status log', async () => {
    const fake = fakeDevice()
    await freshMount()
    await runConnect(fake)
    expect(requestDevice).toHaveBeenCalledWith({ filters: [{ vendorId: 0x04e8 }] })
    expect(fake.open).toHaveBeenCalled()
    // the wire: a 1024-byte session packet then a 1024-byte PIT packet
    expect(fake.outs.length).toBe(2)
    expect(fake.outs[0].length).toBe(1024)
    expect(new DataView(fake.outs[0].buffer).getUint32(0, true)).toBe(0x64)
    expect(new DataView(fake.outs[1].buffer).getUint32(0, true)).toBe(0x65)
    expect(fake.transferIn).toHaveBeenCalledTimes(4)
    expect(node('status').textContent).toContain('Phone ready — choose your boot image file.')
    const events = (window.rmaEvent as unknown as ReturnType<typeof vi.fn>).mock.calls
    expect(events).toContainEqual(['master_key_connect'])
    expect(events).toContainEqual(['master_key_connected'])
  })

  it('cancelled picker: says so and stays idle', async () => {
    await freshMount()
    requestDevice.mockRejectedValue(new Error('cancelled'))
    node('connect-btn').click()
    await vi.waitFor(() => {
      expect(node('status').textContent).toContain('No device picked')
    })
  })

  it('handshake failure: reports it and the retry hint', async () => {
    const fake = fakeDevice()
    await freshMount()
    requestDevice.mockResolvedValue(fake.device)
    fake.responses.push(frame(0x00, 0)) // wrong echo
    node('connect-btn').click()
    await vi.waitFor(() => {
      expect(node('status').textContent).toContain('handshake failed')
    })
    expect(node('status').textContent).toContain('unplug + replug')
  })

  it('no bulk endpoints: reports the download-mode hint', async () => {
    const fake = fakeDevice()
    ;(fake.device as { configuration: unknown }).configuration = {
      interfaces: [
        {
          interfaceNumber: 0,
          alternates: [{ endpoints: [{ type: 'interrupt', direction: 'in', endpointNumber: 1 }] }],
        },
      ],
    }
    await freshMount()
    requestDevice.mockResolvedValue(fake.device)
    node('connect-btn').click()
    await vi.waitFor(() => {
      expect(node('status').textContent).toContain('No bulk endpoints found')
    })
  })
})

describe('master-key page — flash flow', () => {
  it('accepts an ANDROID! image, flashes it, and arms reboot', async () => {
    const fake = fakeDevice()
    await freshMount()
    await runConnect(fake)
    const content = new TextEncoder().encode('ANDROID!00000000')
    acceptFile(content)
    await vi.waitFor(() => {
      expect(node('drop').textContent).toContain('boot.img')
    })
    expect((node('flash-btn') as HTMLButtonElement).disabled).toBe(false)
    // announce ack + chunk ack + pad ack + commit ack
    fake.responses.push(frame(0, 0))
    fake.responses.push(frame(0, 0))
    fake.responses.push(frame(0, 0))
    fake.responses.push(frame(0, 0))
    node('flash-btn').click()
    await vi.waitFor(
      () => {
        expect(node('status').textContent).toContain('Done. Press Reboot')
      },
      { timeout: 2000 }
    )
    expect((node('reboot-btn') as HTMLButtonElement).disabled).toBe(false)
    const events = (window.rmaEvent as unknown as ReturnType<typeof vi.fn>).mock.calls
    expect(events).toContainEqual(['master_key_flash'])
    expect(events).toContainEqual(['master_key_flash_complete'])
  })

  it('a non-ANDROID! file is still accepted (the magic check is a heads-up only)', async () => {
    const fake = fakeDevice()
    await freshMount()
    await runConnect(fake)
    acceptFile(new TextEncoder().encode('NOTABOOT'))
    await vi.waitFor(() => {
      expect(node('drop').textContent).toContain('boot.img')
    })
    expect((node('flash-btn') as HTMLButtonElement).disabled).toBe(false)
  })

  it('a file over 128 MiB is refused with the size warning', async () => {
    await freshMount()
    const huge = { size: 200 * 1024 * 1024, name: 'huge.img' }
    Object.defineProperty(node('file'), 'files', { value: [huge], configurable: true })
    node('file').dispatchEvent(new Event('change'))
    await vi.waitFor(() => {
      expect(node('status').textContent).toContain('larger than any boot image')
    })
  })

  it('a flash error reports the safe state and re-arms the buttons', async () => {
    const fake = fakeDevice()
    await freshMount()
    await runConnect(fake)
    acceptFile(new TextEncoder().encode('ANDROID!00000000'))
    await vi.waitFor(() => {
      expect(node('drop').textContent).toContain('boot.img')
    })
    fake.responses.push(frame(0xffffffff, 0xffffffff)) // slice rejected
    node('flash-btn').click()
    await vi.waitFor(() => {
      expect(node('status').textContent).toContain('FLASH FAILED')
    })
    expect(node('status').textContent).toContain('safe state')
    expect((node('flash-btn') as HTMLButtonElement).disabled).toBe(false)
    const events = (window.rmaEvent as unknown as ReturnType<typeof vi.fn>).mock.calls
    expect(events).toContainEqual(['master_key_flash_failed'])
  })
})

describe('master-key page — reboot', () => {
  it('sends the close command and logs the reboot', async () => {
    const fake = fakeDevice()
    await freshMount()
    await runConnect(fake)
    acceptFile(new TextEncoder().encode('ANDROID!00000000'))
    await vi.waitFor(() => {
      expect(node('drop').textContent).toContain('boot.img')
    })
    fake.responses.push(frame(0, 0))
    fake.responses.push(frame(0, 0))
    fake.responses.push(frame(0, 0))
    fake.responses.push(frame(0, 0))
    node('flash-btn').click()
    await vi.waitFor(
      () => {
        expect(node('status').textContent).toContain('Done. Press Reboot')
      },
      { timeout: 2000 }
    )
    fake.responses.push(frame(0x67, 0)) // OP_CLOSE echo
    node('reboot-btn').click()
    await vi.waitFor(() => {
      expect(node('status').textContent).toContain('The phone is rebooting')
    })
    expect(fake.close).toHaveBeenCalled()
    const events = (window.rmaEvent as unknown as ReturnType<typeof vi.fn>).mock.calls
    expect(events).toContainEqual(['master_key_reboot'])
  })
})
