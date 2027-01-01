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
  PROTOCOL_VERSION,
  PIT_SLICE_CHUNK,
  ctl,
  commitPacket,
  parsePit,
  parseSessionValue,
  pitPartitionSize,
  sliceAligned,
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
let bootEntry: PitEntry | null = null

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

const ASCII = (s: string): Uint8Array<ArrayBuffer> =>
  Uint8Array.from(Array.from(s, (c) => c.charCodeAt(0)))

/** The ODIN/LOKE string handshake (reference begin_session): send "ODIN"
 *  (4 ASCII bytes) and expect "LOKE" — a stale "FAILunknown command" may
 *  precede it (separate read or the same read). */
async function handshake(): Promise<void> {
  await Link.sendRaw(ASCII('ODIN'))
  const read = async (): Promise<string> => {
    try {
      const r = await Link.recv(1024)
      let s = ''
      for (let i = 0; i < r.length; i++) s += String.fromCharCode(r[i])
      return s
    } catch {
      return ''
    }
  }
  let resp = await read()
  if (resp.startsWith('FAIL') && !resp.endsWith('LOKE')) resp = await read()
  if (!resp.endsWith('LOKE')) {
    throw new Error('handshake failed (expected LOKE, got ' + (resp || 'nothing') + ')')
  }
}

async function openSession(): Promise<Session> {
  await handshake()
  // session init: Begin{protocol_version: 5} — the reply carries the bootloader's protocol version
  const res = await Link.command(ctl(OP_SESSION, [0x00, PROTOCOL_VERSION]))
  const echo = res[0][0]
  const value = res[0][1]
  if (echo !== OP_SESSION) throw new Error('device did not echo the session command')
  const { protoVer, lz4 } = parseSessionValue(value)
  const s: Session = { protoVer, lz4: false, chunk: 128 * 1024, sliceMax: 30 * 1024 * 1024 }
  await new Promise((r) => setTimeout(r, 3000)) // settle delay after setup (reference 3 s)
  if (protoVer >= 2) {
    s.lz4 = lz4
    s.chunk = 1024 * 1024 // PacketSize (subcmd 5) — the modern chunk size
    const r2 = await Link.command(ctl(OP_SESSION, [0x05, s.chunk]))
    if (r2[0][0] !== OP_SESSION || r2[0][1] !== 0) throw new Error('chunk-size negotiation rejected')
  }
  log(
    `session up: protocol v${protoVer}${s.lz4 ? ' (lz4 capable)' : ''}, chunks ${s.chunk >> 10} KiB`,
    'text-ok'
  )
  return s
}

/* ---- PIT (the partition table) ------------------------------------- */

async function readPit(): Promise<PitEntry[]> {
  // PIT Dump (subcmd 1) → response value = the PIT size
  const dump = await Link.command(ctl(OP_PIT, [0x01]))
  if (dump[0][0] !== OP_PIT) throw new Error('PIT dump not echoed')
  if (dump[0][1] === STATUS_FAIL) throw new Error('PIT read rejected')
  const total = dump[0][1]
  if (!total || total > 4 * 1024 * 1024) throw new Error('unexpected PIT size ' + total)
  const blob = new Uint8Array(total)
  let got = 0
  let slice = 0
  while (got < total) {
    // per-slice request (subcmd 2, slice index) → read min(500, remaining) bytes
    await Link.sendRaw(ctl(OP_PIT, [0x02, slice]))
    const want = Math.min(PIT_SLICE_CHUNK, total - got)
    let have = 0
    while (have < want) {
      const b = await Link.recv(want - have)
      if (!b.length) throw new Error('empty PIT slice')
      blob.set(b, got + have)
      have += b.length
    }
    got += want
    slice++
    progress(0.1 + (0.1 * got) / total)
  }
  // some older devices send a trailing empty packet — consume it best-effort
  try {
    await Link.recv(1)
  } catch {
    /* optional */
  }
  // PIT End (subcmd 3, size)
  const endRes = await Link.command(ctl(OP_PIT, [0x03, 0x00]))
  if (endRes[0][1] === STATUS_FAIL) throw new Error('PIT end rejected')
  return parsePit(blob)
}

/* ---- flashing: slices of chunks ------------------------------------- */

async function flashImage(bytes: Uint8Array): Promise<void> {
  if (!session) throw new Error('no session')
  if (!bootEntry) throw new Error('no boot partition entry in the PIT — reconnect and retry')
  const entry = bootEntry
  const total = bytes.length
  // Session TotalBytes (subcmd 2, u64) — the session's expected byte count
  const tb = await Link.command(
    ctl(OP_SESSION, [0x02, total >>> 0, Math.floor(total / 0x100000000)])
  )
  if (tb[0][0] !== OP_SESSION || tb[0][1] !== 0) throw new Error('total-bytes announce rejected')
  const sliceBound = session.sliceMax
  let flashed = 0
  while (flashed < total) {
    const sliceLen = Math.min(sliceBound, total - flashed)
    const isLast = total - flashed - sliceLen === 0
    // Transmit Flash (subcmd 0), then the slice announce (subcmd 2, 128 KiB aligned count)
    const f = await Link.command(ctl(OP_XFER, [0x00]))
    if (f[0][0] !== OP_XFER || f[0][1] === STATUS_FAIL) throw new Error('transmit init rejected')
    const ann = await Link.command(ctl(OP_XFER, [0x02, sliceAligned(sliceLen)]))
    if (ann[0][0] !== OP_XFER || ann[0][1] === STATUS_FAIL) {
      throw new Error('slice rejected')
    }
    // stream the slice in chunks (each padded to the packet size), ACKed [0, index]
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
    // commit the staged slice: Transmit End (subcmd 3) + SliceCommit
    const commit = commitPacket(session.protoVer, entry, sliceLen, isLast)
    const rc = await Link.command(commit)
    if (rc[0][0] !== OP_XFER || rc[0][1] === STATUS_FAIL) {
      throw new Error('commit failed — the device refused the slice')
    }
    flashed += sliceLen
    log(`slice committed (${flashed} / ${total} bytes)`, 'text-ok')
  }
}

/* ---- close + reboot -------------------------------------------------- */

async function endSession(): Promise<void> {
  // CloseConnection: Close (subcmd 0), then RebootDevice (subcmd 1) — the
  // reference finish(RebootMode::Normal): close, then reboot.
  const r = await Link.command(ctl(OP_CLOSE, [0x00]))
  if (r[0][0] !== OP_CLOSE) throw new Error('close not acknowledged')
  await Link.sendRaw(ctl(OP_CLOSE, [0x01]))
  try {
    await Link.recv(64)
  } catch {
    /* the device is rebooting — the read is best-effort */
  }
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
    const boot = parts.find((p) => /boot/i.test(p.name) && !/recovery|init/i.test(p.name)) ?? null
    bootEntry = boot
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
  // the size-vs-PIT-partition check (reference FlashError::PartitionTooSmall):
  // a boot image larger than the partition's own byte size can never fit
  if (bootEntry) {
    const partSize = pitPartitionSize(bootEntry)
    if (partSize !== null && partSize > 0 && f.size > partSize) {
      say(
        `That file (${f.size.toLocaleString()} bytes) is larger than the boot partition (${partSize.toLocaleString()} bytes) — it cannot fit. Not flashing it.`,
        'text-danger'
      )
      return
    }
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
  bootEntry = null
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
