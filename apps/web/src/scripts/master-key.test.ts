// @vitest-environment happy-dom
// src/scripts/master-key.test.ts — boundary tests for the /master-key
// page: the WebUSB Samsung download-mode flow (handshake → session → PIT
// → flash → reboot). The WebUSB device is faked at the navigator.usb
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

function ascii(s: string): Uint8Array {
  return Uint8Array.from(Array.from(s, (c) => c.charCodeAt(0)))
}

function word(pkt: Uint8Array, i: number): number {
  return new DataView(pkt.buffer, pkt.byteOffset, pkt.byteLength).getUint32(i * 4, true)
}

/** The reference PIT layout: magic@0, count@4, project@8, entries@28
 *  (132-byte stride): binType@0, deviceType@4, partId@8, startBlock@20,
 *  blockCount@24, partition_name[32]@36, flash_filename[32]@68. */
function pitBlob(
  entries: {
    name: string
    flashFilename?: string
    binType?: number
    deviceType?: number
    partId: number
    startBlock?: number
    blockCount?: number
  }[]
): Uint8Array {
  const ENTRY = 132
  const buf = new Uint8Array(28 + entries.length * ENTRY)
  const dv = new DataView(buf.buffer)
  dv.setUint32(0, 0x12349876, true)
  dv.setUint32(4, entries.length, true)
  buf.set(ascii('COM_TAR2'), 8)
  entries.forEach((e, i) => {
    const off = 28 + i * ENTRY
    dv.setUint32(off, e.binType ?? 0, true)
    dv.setUint32(off + 4, e.deviceType ?? 2, true)
    dv.setUint32(off + 8, e.partId, true)
    dv.setUint32(off + 20, e.startBlock ?? 0, true)
    dv.setUint32(off + 24, e.blockCount ?? 0, true)
    buf.set(new TextEncoder().encode(e.name).subarray(0, 32), off + 36)
    if (e.flashFilename) buf.set(new TextEncoder().encode(e.flashFilename).subarray(0, 32), off + 68)
  })
  return buf
}

type FakeResponse = DataView | Uint8Array | null

interface FakeDevice {
  device: Record<string, unknown>
  responses: FakeResponse[]
  outs: Uint8Array[]
  open: ReturnType<typeof vi.fn>
  close: ReturnType<typeof vi.fn>
  transferIn: ReturnType<typeof vi.fn>
  transferOut: ReturnType<typeof vi.fn>
}

function fakeDevice(): FakeDevice {
  const responses: FakeResponse[] = []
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

/** Drive the happy-path connect: ODIN/LOKE handshake + session v1 reply
 *  + a 1-entry PIT (Dump → size, the slice read, the trailing empty
 *  packet, the End ack). */
async function runConnect(fake: FakeDevice): Promise<void> {
  requestDevice.mockResolvedValue(fake.device)
  fake.responses.push(ascii('LOKE')) // the handshake reply
  fake.responses.push(frame(0x64, 0)) // OP_SESSION echo, v1
  const blob = pitBlob([
    { name: 'boot', flashFilename: 'boot.img', binType: 0, deviceType: 2, partId: 7, blockCount: 131072 },
  ])
  fake.responses.push(frame(0x65, blob.length)) // PIT Dump → size
  fake.responses.push(blob) // the slice read
  fake.responses.push(null) // the optional trailing empty packet
  fake.responses.push(frame(0x65, 0)) // PIT End ack
  node('connect-btn').click()
  await vi.waitFor(
    () => {
      expect(node('status').textContent).toContain('Phone ready')
    },
    { timeout: 8000 }
  )
}

function acceptFile(content: Uint8Array, name = 'boot.img'): void {
  const file = new File([content as unknown as BlobPart], name, { type: 'application/octet-stream' })
  Object.defineProperty(node('file'), 'files', { value: [file], configurable: true })
  node('file').dispatchEvent(new Event('change'))
}

/** The 5 flash replies for a 1-chunk image (session v1, chunk 128 KiB):
 *  TotalBytes ack, Transmit Flash ack, Transmit Slice ack, chunk ACK,
 *  commit ack. */
function pushFlashReplies(fake: FakeDevice): void {
  fake.responses.push(frame(0x64, 0)) // TotalBytes ack
  fake.responses.push(frame(0x66, 0)) // Transmit Flash ack
  fake.responses.push(frame(0x66, 0)) // Transmit Slice ack
  fake.responses.push(frame(0, 0)) // chunk ACK
  fake.responses.push(frame(0x66, 0)) // commit ack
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
  it('requestDevice asks for the Samsung VID; the ODIN handshake + session + PIT read lands in the status log', async () => {
    const fake = fakeDevice()
    await freshMount()
    await runConnect(fake)
    expect(requestDevice).toHaveBeenCalledWith({ filters: [{ vendorId: 0x04e8 }] })
    expect(fake.open).toHaveBeenCalled()
    // the wire: "ODIN", the 1024-byte Begin packet, the PIT Dump packet,
    // the slice request, the PIT End packet
    expect(fake.outs.length).toBe(5)
    expect(Array.from(fake.outs[0])).toEqual(Array.from(ascii('ODIN')))
    expect(fake.outs[1].length).toBe(1024)
    expect(word(fake.outs[1], 0)).toBe(0x64)
    expect(word(fake.outs[1], 1)).toBe(0x00) // Begin
    expect(word(fake.outs[1], 2)).toBe(0x05) // protocol_version 5
    expect(word(fake.outs[2], 0)).toBe(0x65)
    expect(word(fake.outs[2], 1)).toBe(0x01) // PIT Dump
    expect(word(fake.outs[3], 0)).toBe(0x65)
    expect(word(fake.outs[3], 1)).toBe(0x02) // PIT Slice 0
    expect(word(fake.outs[4], 0)).toBe(0x65)
    expect(word(fake.outs[4], 1)).toBe(0x03) // PIT End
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
    fake.responses.push(frame(0x00, 0)) // not LOKE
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
  it('accepts an ANDROID! image, flashes it (TotalBytes + Flash + Slice(2) + chunks + Unified commit), and arms reboot', async () => {
    const fake = fakeDevice()
    await freshMount()
    await runConnect(fake)
    const content = new TextEncoder().encode('ANDROID!00000000')
    acceptFile(content)
    await vi.waitFor(() => {
      expect(node('drop').textContent).toContain('boot.img')
    })
    expect((node('flash-btn') as HTMLButtonElement).disabled).toBe(false)
    pushFlashReplies(fake)
    const before = fake.outs.length
    node('flash-btn').click()
    await vi.waitFor(
      () => {
        expect(node('status').textContent).toContain('Done. Press Reboot')
      },
      { timeout: 8000 }
    )
    expect((node('reboot-btn') as HTMLButtonElement).disabled).toBe(false)
    // TotalBytes, Transmit Flash, Transmit Slice, chunk frame, commit
    const flashOuts = fake.outs.slice(before)
    expect(flashOuts.length).toBe(5)
    expect(word(flashOuts[0], 0)).toBe(0x64)
    expect(word(flashOuts[0], 1)).toBe(0x02) // TotalBytes
    expect(word(flashOuts[0], 2)).toBe(content.length)
    expect(word(flashOuts[1], 0)).toBe(0x66)
    expect(word(flashOuts[1], 1)).toBe(0x00) // Transmit Flash
    expect(word(flashOuts[2], 0)).toBe(0x66)
    expect(word(flashOuts[2], 1)).toBe(0x02) // Transmit Slice
    expect(word(flashOuts[2], 2)).toBe(0x20000) // 128 KiB aligned announce
    // the commit: subcmd 3, Unified magic 0, slice_size, binType 0,
    // deviceType 2 (MMC), partId 7, is_end_of_file 1
    const commit = flashOuts[4]
    expect(word(commit, 0)).toBe(0x66)
    expect(word(commit, 1)).toBe(0x03)
    expect(word(commit, 2)).toBe(0x00)
    expect(word(commit, 3)).toBe(content.length)
    expect(word(commit, 4)).toBe(0)
    expect(word(commit, 5)).toBe(2)
    expect(word(commit, 6)).toBe(7)
    expect(word(commit, 7)).toBe(1)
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

  it('a file larger than the boot partition is refused (the PIT size check)', async () => {
    const fake = fakeDevice()
    await freshMount()
    await runConnect(fake)
    // boot partition: blockCount 131072 × MMC 512B = 67,108,864 bytes
    const tooBig = { size: 80 * 1024 * 1024, name: 'big.img' }
    Object.defineProperty(node('file'), 'files', { value: [tooBig], configurable: true })
    node('file').dispatchEvent(new Event('change'))
    await vi.waitFor(() => {
      expect(node('status').textContent).toContain('larger than the boot partition')
    })
    expect((node('flash-btn') as HTMLButtonElement).disabled).toBe(true)
  })

  it('a flash error reports the safe state and re-arms the buttons', async () => {
    const fake = fakeDevice()
    await freshMount()
    await runConnect(fake)
    acceptFile(new TextEncoder().encode('ANDROID!00000000'))
    await vi.waitFor(() => {
      expect(node('drop').textContent).toContain('boot.img')
    })
    // TotalBytes ack, Transmit Flash ack, then the slice announce is rejected
    fake.responses.push(frame(0x64, 0))
    fake.responses.push(frame(0x66, 0))
    fake.responses.push(frame(0xffffffff, 0xffffffff))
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
  it('sends Close(0) then RebootDevice(1) and logs the reboot', async () => {
    const fake = fakeDevice()
    await freshMount()
    await runConnect(fake)
    acceptFile(new TextEncoder().encode('ANDROID!00000000'))
    await vi.waitFor(() => {
      expect(node('drop').textContent).toContain('boot.img')
    })
    pushFlashReplies(fake)
    node('flash-btn').click()
    await vi.waitFor(
      () => {
        expect(node('status').textContent).toContain('Done. Press Reboot')
      },
      { timeout: 8000 }
    )
    fake.responses.push(frame(0x67, 0)) // Close echo
    const before = fake.outs.length
    node('reboot-btn').click()
    await vi.waitFor(() => {
      expect(node('status').textContent).toContain('The phone is rebooting')
    })
    const outs = fake.outs.slice(before)
    expect(word(outs[0], 0)).toBe(0x67)
    expect(word(outs[0], 1)).toBe(0x00) // Close
    expect(word(outs[1], 0)).toBe(0x67)
    expect(word(outs[1], 1)).toBe(0x01) // RebootDevice
    expect(fake.close).toHaveBeenCalled()
    const events = (window.rmaEvent as unknown as ReturnType<typeof vi.fn>).mock.calls
    expect(events).toContainEqual(['master_key_reboot'])
  })
})
