// src/lib/master-key.ts — Master Key protocol helpers (pure, unit-tested).
// Master Key — the Universal Device Unlocker: our clean-room Samsung
// download-mode flasher (Samsung is the only enabled manufacturer today;
// the wire facts are our own protocol study — admin repo
// docs/DOCKSIDE-SPEC-2026-12-31.md — and zero third-party code).
//
// Wire layout (all multi-byte fields little-endian):
//   - host control packets: 1024 bytes, bulk OUT
//   - device responses: 8 bytes = [u32 echo, u32 status/value], bulk IN
//   - data chunks: the negotiated size (default 128 KiB, modern 1 MiB),
//     raw bulk OUT, each answered by a 2-u32 ACK [0, chunk_index]
//   - flash payloads are staged in RAM "slices" (~30 MiB bound), each
//     announced, streamed in chunks, then committed to flash

/** Samsung's USB vendor id — the download-mode device class. */
export const SAMSUNG_VID = 0x04e8
/** Control packets are a fixed 1024 bytes. */
export const CMD_SIZE = 1024
export const OP_SESSION = 0x64
export const OP_PIT = 0x65
export const OP_XFER = 0x66
export const OP_CLOSE = 0x67
export const OP_DEVINFO = 0x69
export const OP_DDP = 0x6a
export const STATUS_FAIL = 0xffffffff

export interface PitEntry {
  name: string
  binType: number
  partId: number
}

/** Build one 1024-byte control packet: opcode word + up to 61 u32 args. */
export function ctl(op: number, args: number[] = []): Uint8Array<ArrayBuffer> {
  const pkt = new Uint8Array(CMD_SIZE)
  const dv = new DataView(pkt.buffer)
  dv.setUint32(0, op, true)
  for (let i = 0; i < args.length && i < 61; i++) {
    dv.setUint32(4 + i * 4, args[i] >>> 0, true)
  }
  return pkt
}

/** Decode the session-init reply value: protocol version + the LZ4 flag. */
export function parseSessionValue(value: number): { protoVer: number; lz4: boolean } {
  const protoVer = value === 0 ? 1 : value >>> 16
  const lz4 = (value & 0x8000) !== 0
  return { protoVer, lz4 }
}

/** Parse the PIT blob (magic 0x12349876; count at 8; 132-byte entries at 12). */
export function parsePit(buf: Uint8Array): PitEntry[] {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength)
  if (dv.getUint32(0, true) !== 0x12349876) throw new Error('PIT magic mismatch')
  const count = dv.getUint32(8, true)
  const entries: PitEntry[] = []
  const ENTRY = 132
  for (let i = 0; i < count && i < 64; i++) {
    const off = 12 + i * ENTRY
    if (off + ENTRY > buf.length) break
    const name = new TextDecoder().decode(buf.slice(off + 36, off + 36 + 32)).replace(/\0+$/, '')
    const binType = dv.getUint32(off, true)
    const partId = dv.getUint32(off + 4, true)
    entries.push({ name, binType, partId })
  }
  return entries
}
