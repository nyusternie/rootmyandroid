// src/lib/master-key.test.ts — pure protocol-helper tests for Master Key
// (the /master-key page core): the 1024-byte control packets, the session
// reply decode, the PIT parser (the reference layout), the partition-size
// helper, the slice alignment and the SliceCommit packet builder.
import { describe, expect, it } from 'vitest'
import {
  CMD_SIZE,
  OP_PIT,
  OP_SESSION,
  OP_XFER,
  STATUS_FAIL,
  commitPacket,
  ctl,
  parsePit,
  parseSessionValue,
  pitPartitionSize,
  sliceAligned,
} from './master-key'

function word(pkt: Uint8Array, i: number): number {
  return new DataView(pkt.buffer, pkt.byteOffset, pkt.byteLength).getUint32(i * 4, true)
}

/** The reference PIT layout (pit/src/lib.rs): magic@0, count@4,
 *  project_name[8]@8, cpu_bl_id[8]@16, lu_count u16@24, pad 2, entries@28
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
  }[],
  magic = 0x12349876
): Uint8Array {
  const ENTRY = 132
  const buf = new Uint8Array(28 + entries.length * ENTRY)
  const dv = new DataView(buf.buffer)
  dv.setUint32(0, magic, true)
  dv.setUint32(4, entries.length, true)
  buf.set(new TextEncoder().encode('COM_TAR2'), 8)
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

describe('ctl — the 1024-byte control packet builder', () => {
  it('writes the opcode at word 0 and the args as little-endian u32 words', () => {
    const pkt = ctl(OP_SESSION, [1, 0x12345678])
    expect(pkt.length).toBe(CMD_SIZE)
    const dv = new DataView(pkt.buffer)
    expect(dv.getUint32(0, true)).toBe(OP_SESSION)
    expect(dv.getUint32(4, true)).toBe(1)
    expect(dv.getUint32(8, true)).toBe(0x12345678)
  })

  it('caps the args at 61 words (4 + 61*4 = 248 < 1024)', () => {
    const args = Array.from({ length: 70 }, (_, i) => i + 1)
    const pkt = ctl(OP_PIT, args)
    expect(pkt.length).toBe(CMD_SIZE)
    const dv = new DataView(pkt.buffer)
    expect(dv.getUint32(4 + 60 * 4, true)).toBe(61)
    // word 62 is past the cap — untouched zero.
    expect(dv.getUint32(4 + 61 * 4, true)).toBe(0)
  })

  it('no args = an opcode-only packet', () => {
    const pkt = ctl(OP_SESSION)
    const dv = new DataView(pkt.buffer)
    expect(dv.getUint32(0, true)).toBe(OP_SESSION)
    expect(dv.getUint32(4, true)).toBe(0)
  })

  it('STATUS_FAIL is the u32 all-ones sentinel', () => {
    expect(STATUS_FAIL).toBe(0xffffffff)
  })
})

describe('parseSessionValue — the session-init reply decode', () => {
  it('value 0 = protocol v1, no lz4', () => {
    expect(parseSessionValue(0)).toEqual({ protoVer: 1, lz4: false })
  })

  it('the high 16 bits carry the protocol version', () => {
    expect(parseSessionValue(0x00020000)).toEqual({ protoVer: 2, lz4: false })
    expect(parseSessionValue(0x00030000)).toEqual({ protoVer: 3, lz4: false })
  })

  it('bit 0x8000 = the LZ4-slice capability flag', () => {
    expect(parseSessionValue(0x00028000)).toEqual({ protoVer: 2, lz4: true })
    // 0x8000 alone: the high word is 0 (the original 1:1 decode: value 0
    // is the only v1 sentinel; anything else reads bits 16+).
    expect(parseSessionValue(0x00008000)).toEqual({ protoVer: 0, lz4: true })
  })
})

describe('parsePit — the partition table parser (the reference layout)', () => {
  it('parses entries: count@4, entries@28, 132-byte stride, name@+36, flashFilename@+68', () => {
    const entries = parsePit(
      pitBlob([
        { name: 'boot', flashFilename: 'boot.img', binType: 0, deviceType: 2, partId: 7, startBlock: 100, blockCount: 131072 },
        { name: 'recovery', flashFilename: 'recovery.img', binType: 1, deviceType: 8, partId: 9, startBlock: 200, blockCount: 64 },
      ])
    )
    expect(entries).toEqual([
      { name: 'boot', flashFilename: 'boot.img', binType: 0, deviceType: 2, partId: 7, startBlock: 100, blockCount: 131072 },
      { name: 'recovery', flashFilename: 'recovery.img', binType: 1, deviceType: 8, partId: 9, startBlock: 200, blockCount: 64 },
    ])
  })

  it('rejects a wrong magic', () => {
    expect(() => parsePit(pitBlob([], 0xdeadbeef))).toThrow('PIT magic mismatch')
  })

  it('rejects a truncated header', () => {
    expect(() => parsePit(new Uint8Array(8))).toThrow('PIT header truncated')
  })

  it('empty table = no entries', () => {
    expect(parsePit(pitBlob([]))).toEqual([])
  })

  it('caps at 64 entries and stops at the buffer end', () => {
    const many = Array.from({ length: 70 }, (_, i) => ({
      name: `p${i}`,
      binType: i,
      partId: i,
    }))
    const parsed = parsePit(pitBlob(many))
    expect(parsed.length).toBe(64)
    expect(parsed[63].name).toBe('p63')
  })
})

describe('pitPartitionSize — the PIT geometry size check', () => {
  it('MMC = 512B sectors, UFS = 4096B sectors, other storage → null', () => {
    expect(pitPartitionSize({ deviceType: 2, blockCount: 131072 })).toBe(131072 * 512)
    expect(pitPartitionSize({ deviceType: 8, blockCount: 131072 })).toBe(131072 * 4096)
    expect(pitPartitionSize({ deviceType: 1, blockCount: 10 })).toBeNull()
  })
})

describe('sliceAligned — the 128 KiB slice announce rounding', () => {
  it('rounds up to the 128 KiB boundary', () => {
    expect(sliceAligned(0)).toBe(0)
    expect(sliceAligned(1)).toBe(0x20000)
    expect(sliceAligned(0x20000)).toBe(0x20000)
    expect(sliceAligned(0x20001)).toBe(0x40000)
    expect(sliceAligned(30 * 1024 * 1024)).toBe(30 * 1024 * 1024)
  })
})

describe('commitPacket — the Transmit End SliceCommit builder', () => {
  const boot = { binType: 0, deviceType: 2, partId: 7 }

  it('Unified (magic 0): subcmd 3, 0, slice_size, binType, deviceType, partId, eof', () => {
    const pkt = commitPacket(3, boot, 1234, true)
    expect(word(pkt, 0)).toBe(OP_XFER)
    expect(word(pkt, 1)).toBe(0x03)
    expect(word(pkt, 2)).toBe(0x00)
    expect(word(pkt, 3)).toBe(1234)
    expect(word(pkt, 4)).toBe(0)
    expect(word(pkt, 5)).toBe(2)
    expect(word(pkt, 6)).toBe(7)
    expect(word(pkt, 7)).toBe(1)
  })

  it('AP stays Unified even on legacy protocol; CP + legacy → LegacyModem (magic 1)', () => {
    expect(word(commitPacket(1, boot, 10, false), 2)).toBe(0x00)
    const cp = { binType: 1, deviceType: 2, partId: 7 }
    const leg = commitPacket(2, cp, 10, false)
    expect(word(leg, 2)).toBe(0x01)
    expect(word(leg, 3)).toBe(10)
    expect(word(leg, 4)).toBe(1)
    expect(word(leg, 5)).toBe(2)
    expect(word(leg, 6)).toBe(0)
    expect(word(leg, 7)).toBe(0)
    expect(word(leg, 8)).toBe(7)
  })
})
