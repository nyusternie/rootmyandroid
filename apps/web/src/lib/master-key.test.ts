// src/lib/master-key.test.ts — pure protocol-helper tests for Master Key
// (the /master-key page core): the 1024-byte control packets, the session
// reply decode, and the PIT parser.
import { describe, expect, it } from 'vitest'
import {
  CMD_SIZE,
  OP_PIT,
  OP_SESSION,
  STATUS_FAIL,
  ctl,
  parsePit,
  parseSessionValue,
} from './master-key'

function pitBlob(
  entries: { name: string; binType: number; partId: number }[],
  magic = 0x12349876
): Uint8Array {
  const ENTRY = 132
  const buf = new Uint8Array(12 + entries.length * ENTRY)
  const dv = new DataView(buf.buffer)
  dv.setUint32(0, magic, true)
  dv.setUint32(8, entries.length, true)
  entries.forEach((e, i) => {
    const off = 12 + i * ENTRY
    dv.setUint32(off, e.binType, true)
    dv.setUint32(off + 4, e.partId, true)
    const name = new TextEncoder().encode(e.name)
    buf.set(name.subarray(0, 32), off + 36)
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

describe('parsePit — the partition table parser', () => {
  it('parses entries: name (null-trimmed), binType, partId', () => {
    const entries = parsePit(
      pitBlob([
        { name: 'boot', binType: 1, partId: 2 },
        { name: 'recovery', binType: 3, partId: 4 },
      ])
    )
    expect(entries).toEqual([
      { name: 'boot', binType: 1, partId: 2 },
      { name: 'recovery', binType: 3, partId: 4 },
    ])
  })

  it('rejects a wrong magic', () => {
    expect(() => parsePit(pitBlob([], 0xdeadbeef))).toThrow('PIT magic mismatch')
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
