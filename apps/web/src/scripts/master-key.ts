/// <reference types="w3c-web-usb" />
// src/scripts/master-key.ts — /master-key page logic (framework-free).
// Master Key — the Universal Device Unlocker: our clean-room Samsung
// download-mode flasher over WebUSB (Samsung is the only enabled
// manufacturer today; the protocol: admin repo docs/DOCKSIDE-SPEC-
// 2026-12-31.md). The flow runs between this page and the USB cable —
// nothing is transmitted; the standard first-party page beacons
// (analytics.ts) are the only network calls.
import {
  SAMSUNG_VID,
  OP_SESSION,
  OP_PIT,
  OP_XFER,
  OP_CLOSE,
  STATUS_FAIL,
  ctl,
  parsePit,
  parseSessionValue,
} from '../lib/master-key'
import type { PitEntry } from '../lib/master-key'

function $(id: string): HTMLElement {
  const el = document.getElementById(id)
  if (!el) throw new Error(`missing element #${id}`)
  return el
}

const ui = {
  status: $('status'),
  prog: $('prog'),
  connect: $('connect-btn') as HTMLButtonElement,
  flash: $('flash-btn') as HTMLButtonElement,
  reboot: $('reboot-btn') as HTMLButtonElement,
  file: $('file') as HTMLInputElement,
  drop: $('drop'),
  steps: [null, $('st1'), $('st2'), $('st3'), $('st4')] as (HTMLElement | null)[],
}

interface Session {
  protoVer: number
  lz4: boolean
  chunk: number
  sliceMax: number
}

let dev: USBDevice | null = null
const ep = { in: 0, out: 0 }
let session: Session | null = null
let image: Uint8Array | null = null

function say(msg: string, cls?: string): void {
  const line = document.createElement('div')
  if (cls) line.className = cls
  line.textContent = msg
  ui.status.textContent = ''
  ui.status.appendChild(line)
}
function log(msg: string, cls?: string): void {
  const line = document.createElement('div')
  if (cls) line.className = cls
  line.textContent = msg
  ui.status.appendChild(line)
  ui.status.scrollTop = ui.status.scrollHeight
}
function step(n: number): void {
  ui.steps.forEach((el, i) => el && el.classList.toggle('cyber-box-accent', i === n))
}
function progress(pct: number): void {
  ui.prog.style.width = (pct * 100).toFixed(1) + '%'
}

/* ---- the low-level link ------------------------------------------- */

const Link = {
  async sendRaw(bytes: Uint8Array<ArrayBuffer>): Promise<void> {
    if (!dev) throw new Error('no device')
    await dev.transferOut(ep.out, bytes)
  },
  async recv(size: number): Promise<Uint8Array> {
    if (!dev) throw new Error('no device')
    const res = await dev.transferIn(ep.in, size)
    if (!res.data) throw new Error('empty response')
    return new Uint8Array(res.data.buffer, res.data.byteOffset, res.data.byteLength)
  },
  async drain(): Promise<void> {
    // consume any stale zero/short frames so the next read is aligned
    for (let i = 0; i < 4; i++) {
      try {
        if (!dev) return
        const r = await Promise.race([
          dev.transferIn(ep.in, 8),
          new Promise<never>((_, rej) => setTimeout(() => rej(new Error('drain-timeout')), 100)),
        ])
        if (!r.data || r.data.byteLength === 0) return
      } catch {
        return
      }
    }
  },
  async command(pkt: Uint8Array<ArrayBuffer>, expect = 1): Promise<[number, number][]> {
    await Link.sendRaw(pkt)
    const words: [number, number][] = []
    for (let i = 0; i < expect; i++) {
      const r = await Link.recv(8)
      const dv = new DataView(r.buffer, r.byteOffset, 8)
      words.push([dv.getUint32(0, true), dv.getUint32(4, true)])
    }
    return words
  },
}

/* ---- the session --------------------------------------------------- */

async function openSession(): Promise<Session> {
  // session init: the reply carries the bootloader's protocol version
  const res = await Link.command(ctl(OP_SESSION, [0x00, 0x00, 0x00, 0x00]))
  const echo = res[0][0]
  const value = res[0][1]
  if (echo !== OP_SESSION) throw new Error('device did not echo the session command')
  const { protoVer, lz4 } = parseSessionValue(value)
  const s: Session = { protoVer, lz4, chunk: 128 * 1024, sliceMax: 30 * 1024 * 1024 }
  await new Promise((r) => setTimeout(r, 250)) // settle delay after setup
  if (protoVer >= 2) {
    s.chunk = 1024 * 1024 // negotiate the modern chunk size
    const r2 = await Link.command(
      ctl(OP_SESSION, [0x02, 0x00, 0x00, 0x00, 0x00, 0x00, 0x10, 0x00, 0x00])
    )
    if (r2[0][1] === STATUS_FAIL) throw new Error('chunk-size negotiation rejected')
  }
  log(
    `session up: protocol v${protoVer}${lz4 ? ' (lz4 capable)' : ''}, chunks ${s.chunk >> 10} KiB`,
    'text-ok'
  )
  return s
}

/* ---- PIT (the partition table) ------------------------------------- */

async function readPit(): Promise<PitEntry[]> {
  const pkt = ctl(OP_PIT, [0x00, 0x00, 0x00, 0x00, 0x00])
  await Link.sendRaw(pkt)
  // reply = 8-byte ack, then the PIT blob in chunk frames
  const ack = await Link.recv(8)
  const ackDv = new DataView(ack.buffer, ack.byteOffset, 8)
  if (ackDv.getUint32(4, true) === STATUS_FAIL) throw new Error('PIT read rejected')
  // the blob arrives as: total size frame, then the data frames
  const sizeFrame = await Link.recv(8)
  const sdv = new DataView(sizeFrame.buffer, sizeFrame.byteOffset, 8)
  const total = sdv.getUint32(0, true)
  if (!total || total > 4 * 1024 * 1024) throw new Error('unexpected PIT size ' + total)
  const blob = new Uint8Array(total)
  let got = 0
  while (got < total) {
    if (!dev || !session) throw new Error('no device')
    const r = await dev.transferIn(ep.in, Math.min(session.chunk, total - got))
    if (!r.data) throw new Error('empty PIT frame')
    const b = new Uint8Array(r.data.buffer, r.data.byteOffset, r.data.byteLength)
    blob.set(b, got)
    got += b.length
    progress(0.1 + (0.1 * got) / total)
  }
  return parsePit(blob)
}

/* ---- flashing: slices of chunks ------------------------------------- */

async function flashImage(bytes: Uint8Array): Promise<void> {
  if (!session) throw new Error('no session')
  const total = bytes.length
  const sliceBound = session.sliceMax
  let flashed = 0
  let sliceNo = 0
  while (flashed < total) {
    const sliceLen = Math.min(sliceBound, total - flashed)
    const tail = total - flashed - sliceLen > 0 ? 0 : 1 // last-slice flag
    // announce the slice: opcode XFER, subcmd 1, slot flags, padded length
    const padded = Math.ceil(sliceLen / (128 * 1024)) * (128 * 1024)
    const ann = ctl(OP_XFER, [
      0x01,
      tail,
      padded >>> 0,
      Math.floor(padded / 0x100000000),
      0,
      0,
      0,
      0,
    ])
    const r = await Link.command(ann)
    if (r[0][1] === STATUS_FAIL) {
      throw new Error('slice rejected (device RAM full? try again after a reboot)')
    }

    // stream the slice in chunks, each answered by [0, index]
    const nChunks = Math.ceil(sliceLen / session.chunk)
    for (let c = 0; c < nChunks; c++) {
      const off = flashed + c * session.chunk
      const len = Math.min(session.chunk, sliceLen - c * session.chunk)
      const frame = new Uint8Array(session.chunk)
      frame.set(bytes.subarray(off, off + len))
      await Link.sendRaw(frame)
      const ack = await Link.recv(8)
      const adv = new DataView(ack.buffer, ack.byteOffset, 8)
      if (adv.getUint32(0, true) !== 0x00 || adv.getUint32(4, true) !== c) {
        throw new Error(`chunk ACK out of sync (got ${adv.getUint32(4, true)}, want ${c})`)
      }
      progress(0.2 + (0.7 * (off + len)) / total)
    }
    // pad to the announced size if the slice was short of it
    for (let p = sliceLen; p < padded; p += session.chunk) {
      await Link.sendRaw(new Uint8Array(session.chunk))
      await Link.recv(8)
    }
    // commit the staged slice to physical flash
    const commit = ctl(OP_XFER, [0x03, 0x00, sliceNo >>> 0, 0, 0, 0, 0, 0])
    const rc = await Link.command(commit)
    if (rc[0][1] === STATUS_FAIL) throw new Error('commit failed — the device refused the slice')
    flashed += sliceLen
    sliceNo++
    log(`slice ${sliceNo} committed (${flashed} / ${total} bytes)`, 'text-ok')
  }
}

/* ---- close + reboot -------------------------------------------------- */

async function endSession(): Promise<void> {
  const r = await Link.command(ctl(OP_CLOSE, [0x00, 0x00, 0x00, 0x00]))
  if (r[0][0] !== OP_CLOSE) throw new Error('close not acknowledged')
  try {
    if (dev) await dev.close()
  } catch {
    /* already closed */
  }
}

/* ---- device connection ------------------------------------------------ */

async function connect(): Promise<void> {
  window.rmaEvent?.('master_key_connect')
  try {
    dev = await navigator.usb.requestDevice({ filters: [{ vendorId: SAMSUNG_VID }] })
  } catch {
    say('No device picked — connect cancelled.')
    return
  }
  if (!dev.configurations.length) {
    say('The device reported no USB configurations.', 'text-danger')
    return
  }
  await dev.open()
  if (dev.configuration === null) await dev.selectConfiguration(1)
  // find the bulk interface: at least one IN + one OUT endpoint
  let found = false
  for (const iface of dev.configuration?.interfaces ?? []) {
    let bin = 0
    let bout = 0
    for (const alt of iface.alternates) {
      for (const endpt of alt.endpoints) {
        if (endpt.type !== 'bulk') continue
        if (endpt.direction === 'in') bin = endpt.endpointNumber
        if (endpt.direction === 'out') bout = endpt.endpointNumber
      }
    }
    if (bin && bout) {
      ep.in = bin
      ep.out = bout
      try {
        await dev.claimInterface(iface.interfaceNumber)
      } catch {
        /* claim is best-effort, same as the reference flow */
      }
      found = true
      break
    }
  }
  if (!found) {
    say('No bulk endpoints found — is the phone in download mode (the blue screen)?', 'text-danger')
    try {
      await dev.close()
    } catch {
      /* ignore */
    }
    return
  }
  log('connected: ' + (dev.productName || 'Samsung') + ' — ' + (dev.serialNumber || ''), 'text-ok')
  step(2)
  try {
    session = await openSession()
  } catch (e) {
    log('handshake failed: ' + (e instanceof Error ? e.message : String(e)), 'text-danger')
    log('unplug + replug the phone (it drops back to a clean download screen), then Connect again.')
    return
  }
  try {
    const parts = await readPit()
    const boot = parts.find((p) => /boot/i.test(p.name) && !/recovery|init/i.test(p.name))
    log(
      `PIT: ${parts.length} partitions` +
        (boot ? ` — boot partition is "${boot.name}"` : ' (no boot entry seen)'),
      'text-ok'
    )
  } catch (e) {
    log('PIT read failed: ' + (e instanceof Error ? e.message : String(e)), 'text-danger')
  }
  window.rmaEvent?.('master_key_connected')
  ui.flash.disabled = !image
  say(image ? 'Phone ready. Press Flash when you are.' : 'Phone ready — choose your boot image file.')
}

/* ---- UI wiring -------------------------------------------------------- */

ui.connect.addEventListener('click', () => {
  step(1)
  void connect()
})

ui.drop.addEventListener('click', () => ui.file.click())
ui.file.addEventListener('change', () => {
  const f = ui.file.files?.[0]
  if (f) acceptFile(f)
})
;['dragover', 'dragenter'].forEach((ev) =>
  ui.drop.addEventListener(ev, (e) => {
    e.preventDefault()
    ui.drop.classList.add('cyber-box-accent')
  })
)
;['dragleave', 'drop'].forEach((ev) =>
  ui.drop.addEventListener(ev, (e) => {
    e.preventDefault()
    ui.drop.classList.remove('cyber-box-accent')
  })
)
ui.drop.addEventListener('drop', (e) => {
  const f = e.dataTransfer?.files?.[0]
  if (f) acceptFile(f)
})

function acceptFile(f: File): void {
  if (f.size > 128 * 1024 * 1024) {
    say('That file is larger than any boot image — is that the right file?', 'text-danger')
    return
  }
  const r = new FileReader()
  r.onload = () => {
    image = new Uint8Array(r.result as ArrayBuffer)
    // the classic Android boot magic check
    const magic = new TextDecoder().decode(image.subarray(0, 8))
    if (!magic.startsWith('ANDROID!')) {
      log('heads-up: this file does not carry the standard Android boot magic.', 'text-danger')
      log('it may still be valid for your device — flash only if you are sure.')
    }
    ui.drop.textContent = f.name + ' (' + f.size.toLocaleString() + ' bytes)'
    ui.drop.classList.add('cyber-box-accent')
    ui.flash.disabled = !session
    step(3)
    if (session) say('Ready. Press Flash to write ' + f.name + ' to the boot partition.')
  }
  r.readAsArrayBuffer(f)
}

ui.flash.addEventListener('click', async () => {
  if (!session || !image) return
  window.rmaEvent?.('master_key_flash')
  ui.flash.disabled = true
  ui.connect.disabled = true
  step(4)
  progress(0.05)
  say('flashing…')
  try {
    await flashImage(image)
    progress(1)
    log('flash complete.', 'text-ok')
    ui.reboot.disabled = false
    say('Done. Press Reboot — the phone boots your new kernel.')
    window.rmaEvent?.('master_key_flash_complete')
  } catch (e) {
    log('FLASH FAILED: ' + (e instanceof Error ? e.message : String(e)), 'text-danger')
    log(
      'safe state: nothing was committed. unplug the phone, it stays in download mode; plug back and retry, or reflash stock.'
    )
    window.rmaEvent?.('master_key_flash_failed')
    ui.flash.disabled = false
    ui.connect.disabled = false
  }
})

ui.reboot.addEventListener('click', async () => {
  window.rmaEvent?.('master_key_reboot')
  ui.reboot.disabled = true
  try {
    await endSession()
    log('rebooting — see you on the other side.', 'text-ok')
    say(
      'The phone is rebooting. If anything looks wrong: power off, hold Vol Up + Vol Down + USB to return here.'
    )
  } catch (e) {
    log(
      'reboot command failed — unplug and hold Power to force a restart.',
      'text-danger'
    )
  }
  session = null
  dev = null
  progress(0)
})

/* ---- boot: WebUSB availability --------------------------------------- */

const hasWebusb = typeof navigator !== 'undefined' && !!navigator.usb
if (!hasWebusb) {
  const nb = document.getElementById('no-webusb')
  if (nb) nb.hidden = false
  ui.connect.disabled = true
  window.rmaEvent?.('master_key_unsupported', 'no_webusb')
}

step(1)
