// src/lib/master-key.ts — Master Key protocol helpers (pure, unit-tested).
// Master Key — the Universal Device Unlocker: our clean-room Samsung
// download-mode flasher (Samsung is the only enabled manufacturer today).
//
// Wire facts grounded in a public third-party implementation used as a
// read-only protocol reference (not vendored; the name is not recorded
// here per the inspiration-source hygiene law; the code here is ours) —
// 2027-01-01 wire fix (F1–F6):
//   - handshake: send "ODIN" (4 ASCII bytes) → the device answers "LOKE"
//     (a stale "FAILunknown command" may precede it)
//   - host control packets: 1024 bytes, bulk OUT
//   - device responses: 8 bytes = [u32 echo, u32 status/value], bulk IN
//   - Session Begin:      [0x64][subcmd 0][protocol_version 5]
//   - Session PacketSize: [0x64][subcmd 5][size u32]   (proto v2+ = 1 MiB)
//   - Session TotalBytes: [0x64][subcmd 2][total_bytes u64]
//   - PIT Dump:           [0x65][subcmd 1] → response value = PIT size;
//     then per-slice [0x65][subcmd 2][slice index] reads 500-byte chunks;
//     then PIT End [0x65][subcmd 3][size]
//   - Transmit Flash:     [0x66][subcmd 0]
//   - Transmit Slice:     [0x66][subcmd 2][slice_byte_count u32, 128 KiB aligned]
//   - Transmit End:       [0x66][subcmd 3][SliceCommit]
//       Unified (magic 0): slice_size, binary_type, device_type,
//         partition_id, is_end_of_file
//       LegacyModem (magic 1, proto < 3 && CP): slice_size, binary_type,
//         device_type, is_end_of_file, reserved 0, partition_id
//   - CloseConnection:    [0x67][subcmd 0 Close | 1 RebootDevice | 2 RebootDownload]
//   - PIT layout: magic 0x12349876@0, entry_count@4, project_name[8]@8,
//     cpu_bl_id[8]@16, lu_count u16@24, pad@26, entries@28 (132-byte
//     stride): binary_type@0, device_type@4, partition_id@8,
//     attributes@12, update_attributes@16, start_block@20, block_count@24,
//     file_offset@28, file_size@32, partition_name[32]@36,
//     flash_filename[32]@68, fota_filename[32]@100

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
/** The protocol version our Begin announces (reference: Begin{protocol_version: 5}). */
export const PROTOCOL_VERSION = 0x05
/** The raw-slice announce alignment (128 KiB). */
export const SLICE_ALIGN = 0x20000
/** The PIT slice read size (500 bytes per slice request). */
export const PIT_SLICE_CHUNK = 500

export interface PitEntry {
  name: string
  flashFilename: string
  binType: number
  deviceType: number
  partId: number
  startBlock: number
  blockCount: number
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

/** Parse the PIT blob (the reference pit/src/lib.rs layout): magic
 *  0x12349876@0, entry_count@4, project_name[8]@8, cpu_bl_id[8]@16,
 *  lu_count u16@24, pad 2, entries@28 (132-byte stride): binary_type@0,
 *  device_type@4, partition_id@8, attributes@12, update_attributes@16,
 *  start_block@20, block_count@24, file_offset@28, file_size@32,
 *  partition_name[32]@36, flash_filename[32]@68, fota_filename[32]@100. */
export function parsePit(buf: Uint8Array): PitEntry[] {
  if (buf.length < 28) throw new Error('PIT header truncated')
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength)
  if (dv.getUint32(0, true) !== 0x12349876) throw new Error('PIT magic mismatch')
  const count = dv.getUint32(4, true)
  const entries: PitEntry[] = []
  const ENTRY = 132
  const str = (off: number, len: number): string => {
    let s = ''
    for (let k = 0; k < len; k++) {
      const ch = buf[off + k]
      if (!ch) break
      s += String.fromCharCode(ch)
    }
    return s
  }
  for (let i = 0; i < count && i < 64; i++) {
    const off = 28 + i * ENTRY
    if (off + ENTRY > buf.length) break
    entries.push({
      name: str(off + 36, 32),
      flashFilename: str(off + 68, 32),
      binType: dv.getUint32(off, true),
      deviceType: dv.getUint32(off + 4, true),
      partId: dv.getUint32(off + 8, true),
      startBlock: dv.getUint32(off + 20, true),
      blockCount: dv.getUint32(off + 24, true),
    })
  }
  return entries
}

/** The partition's byte size off the PIT geometry (MMC 512B / UFS 4096B
 *  sectors; null for storage types without a fixed sector size). */
export function pitPartitionSize(
  entry: Pick<PitEntry, 'deviceType' | 'blockCount'>
): number | null {
  if (entry.deviceType === 2) return entry.blockCount * 512
  if (entry.deviceType === 8) return entry.blockCount * 4096
  return null
}

/** The raw slice announce count: rounded up to the 128 KiB boundary
 *  (reference start_slice_transmission). */
export function sliceAligned(len: number): number {
  return Math.ceil(len / SLICE_ALIGN) * SLICE_ALIGN
}

/** The Transmit End commit packet (subcmd 3 + SliceCommit): Unified
 *  (magic 0) when proto >= 3 or the entry is AP (binary_type 0);
 *  LegacyModem (magic 1) otherwise. */
export function commitPacket(
  protoVer: number,
  entry: Pick<PitEntry, 'binType' | 'deviceType' | 'partId'>,
  sliceSize: number,
  isEndOfFile: boolean
): Uint8Array<ArrayBuffer> {
  const eof = isEndOfFile ? 1 : 0
  if (protoVer >= 3 || entry.binType === 0) {
    return ctl(OP_XFER, [
      0x03,
      0x00,
      sliceSize >>> 0,
      entry.binType >>> 0,
      entry.deviceType >>> 0,
      entry.partId >>> 0,
      eof,
    ])
  }
  return ctl(OP_XFER, [
    0x03,
    0x01,
    sliceSize >>> 0,
    entry.binType >>> 0,
    entry.deviceType >>> 0,
    eof,
    0,
    entry.partId >>> 0,
  ])
}
