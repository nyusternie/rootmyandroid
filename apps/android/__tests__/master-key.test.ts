import {
  CMD_SIZE,
  OP_CLOSE,
  OP_PIT,
  OP_SESSION,
  OP_XFER,
  PROTOCOL_VERSION,
  STATUS_FAIL,
  commitPacket,
  ctl,
  endSession,
  findSamsungDownloadDevice,
  flashImage,
  openSession,
  parsePit,
  parseSessionValue,
  pitPartitionSize,
  readPit,
  sliceAligned,
  type MasterKeyLink,
  type MasterKeySession,
  type PitEntry,
  type UsbBulkDevice,
} from '../master-key';

function u32le(n: number): number[] {
  return [n & 0xff, (n >>> 8) & 0xff, (n >>> 16) & 0xff, (n >>> 24) & 0xff];
}

function bytes(...parts: number[][]): Uint8Array {
  const out: number[] = [];
  for (const p of parts) out.push(...p);
  return Uint8Array.from(out);
}

function ascii(s: string): Uint8Array {
  return Uint8Array.from(Array.from(s, (c) => c.charCodeAt(0)));
}

function word(pkt: Uint8Array, i: number): number {
  return new DataView(pkt.buffer, pkt.byteOffset, pkt.byteLength).getUint32(i * 4, true);
}

/** The reference PIT layout (pit/src/lib.rs): magic@0, count@4,
 *  project_name[8]@8, cpu_bl_id[8]@16, lu_count u16@24, pad 2, entries@28
 *  (132-byte stride): binType@0, deviceType@4, partId@8, startBlock@20,
 *  blockCount@24, partition_name[32]@36, flash_filename[32]@68. */
function pitBlob(
  entries: { name: string; flashFilename?: string; binType?: number; deviceType?: number; partId: number; startBlock?: number; blockCount?: number }[],
  magic = 0x12349876,
): Uint8Array {
  const ENTRY = 132;
  const buf = new Uint8Array(28 + entries.length * ENTRY);
  const dv = new DataView(buf.buffer);
  dv.setUint32(0, magic, true);
  dv.setUint32(4, entries.length, true);
  buf.set(ascii('COM_TAR2'), 8);
  entries.forEach((e, i) => {
    const off = 28 + i * ENTRY;
    dv.setUint32(off, e.binType ?? 0, true);
    dv.setUint32(off + 4, e.deviceType ?? 2, true);
    dv.setUint32(off + 8, e.partId, true);
    dv.setUint32(off + 20, e.startBlock ?? 0, true);
    dv.setUint32(off + 24, e.blockCount ?? 0, true);
    buf.set(ascii(e.name).subarray(0, 32), off + 36);
    if (e.flashFilename) buf.set(ascii(e.flashFilename).subarray(0, 32), off + 68);
  });
  return buf;
}

function fakeLink(responses: (Uint8Array | null)[]) {
  const sent: Uint8Array[] = [];
  const link: MasterKeyLink = {
    sendRaw: async (b) => {
      sent.push(b);
    },
    recv: async () => {
      const r = responses.shift();
      if (!r) throw new Error('no response queued');
      return r;
    },
    drain: async () => {},
    command: async (pkt, expect = 1) => {
      await link.sendRaw(pkt);
      const words: [number, number][] = [];
      for (let i = 0; i < expect; i++) {
        const r = await link.recv(8);
        const dv = new DataView(r.buffer, r.byteOffset, 8);
        words.push([dv.getUint32(0, true), dv.getUint32(4, true)]);
      }
      return words;
    },
  };
  return { link, sent };
}

const BOOT: PitEntry = {
  name: 'boot',
  flashFilename: 'boot.img',
  binType: 0,
  deviceType: 2,
  partId: 7,
  startBlock: 100,
  blockCount: 131072,
};

describe('master-key protocol', () => {
  it('ctl builds a 1024-byte packet with op + little-endian args', () => {
    const pkt = ctl(OP_SESSION, [1, 0x11223344]);
    expect(pkt.length).toBe(CMD_SIZE);
    const dv = new DataView(pkt.buffer);
    expect(dv.getUint32(0, true)).toBe(OP_SESSION);
    expect(dv.getUint32(4, true)).toBe(1);
    expect(dv.getUint32(8, true)).toBe(0x11223344);
  });

  it('parseSessionValue reads proto version + lz4 flag', () => {
    expect(parseSessionValue(0)).toEqual({ protoVer: 1, lz4: false });
    expect(parseSessionValue((2 << 16) | 0x8000)).toEqual({ protoVer: 2, lz4: true });
    expect(parseSessionValue(3 << 16)).toEqual({ protoVer: 3, lz4: false });
  });

  it('parsePit reads the reference layout: count@4, entries@28 (132-byte stride)', () => {
    const buf = pitBlob([{ name: 'boot', flashFilename: 'boot.img', binType: 0, deviceType: 2, partId: 7, startBlock: 100, blockCount: 131072 }]);
    expect(parsePit(buf)).toEqual([BOOT]);
  });

  it('parsePit rejects a bad magic', () => {
    expect(() => parsePit(new Uint8Array(28))).toThrow('PIT magic mismatch');
  });

  it('pitPartitionSize: MMC 512B, UFS 4096B, other storage → null', () => {
    expect(pitPartitionSize({ deviceType: 2, blockCount: 131072 })).toBe(131072 * 512);
    expect(pitPartitionSize({ deviceType: 8, blockCount: 131072 })).toBe(131072 * 4096);
    expect(pitPartitionSize({ deviceType: 1, blockCount: 10 })).toBeNull();
  });

  it('sliceAligned rounds up to the 128 KiB boundary', () => {
    expect(sliceAligned(0)).toBe(0);
    expect(sliceAligned(1)).toBe(0x20000);
    expect(sliceAligned(0x20000)).toBe(0x20000);
    expect(sliceAligned(0x20001)).toBe(0x40000);
    expect(sliceAligned(30 * 1024 * 1024)).toBe(30 * 1024 * 1024);
  });

  it('commitPacket: Unified (magic 0) for proto>=3 or AP; LegacyModem (magic 1) otherwise', () => {
    const uni = commitPacket(3, BOOT, 1234, true);
    expect(word(uni, 0)).toBe(OP_XFER);
    expect(word(uni, 1)).toBe(0x03);
    expect(word(uni, 2)).toBe(0x00);
    expect(word(uni, 3)).toBe(1234);
    expect(word(uni, 4)).toBe(0);
    expect(word(uni, 5)).toBe(2);
    expect(word(uni, 6)).toBe(7);
    expect(word(uni, 7)).toBe(1);
    // AP stays Unified even on legacy protocol
    expect(word(commitPacket(1, BOOT, 10, false), 2)).toBe(0x00);
    // CP + legacy protocol → LegacyModem
    const cp = { ...BOOT, binType: 1 };
    const leg = commitPacket(2, cp, 10, false);
    expect(word(leg, 2)).toBe(0x01);
    expect(word(leg, 3)).toBe(10);
    expect(word(leg, 4)).toBe(1);
    expect(word(leg, 5)).toBe(2);
    expect(word(leg, 6)).toBe(0);
    expect(word(leg, 7)).toBe(0);
    expect(word(leg, 8)).toBe(7);
  });

  it('openSession: ODIN/LOKE handshake, Begin(proto 5), PacketSize(5) on v2+', async () => {
    const sessionReply = bytes(u32le(OP_SESSION), u32le((2 << 16)));
    const negReply = bytes(u32le(OP_SESSION), u32le(0));
    const { link, sent } = fakeLink([ascii('LOKE'), sessionReply, negReply]);
    const session = await openSession(link);
    expect(session.protoVer).toBe(2);
    expect(session.chunk).toBe(1024 * 1024);
    expect(sent.length).toBe(3);
    // 0: the handshake string "ODIN"
    expect(Array.from(sent[0])).toEqual(Array.from(ascii('ODIN')));
    // 1: Begin — opcode 0x64, subcmd 0, protocol version 5
    expect(word(sent[1], 0)).toBe(OP_SESSION);
    expect(word(sent[1], 1)).toBe(0x00);
    expect(word(sent[1], 2)).toBe(PROTOCOL_VERSION);
    // 2: PacketSize — subcmd 5, 1 MiB
    expect(word(sent[2], 0)).toBe(OP_SESSION);
    expect(word(sent[2], 1)).toBe(0x05);
    expect(word(sent[2], 2)).toBe(1024 * 1024);
  }, 15000);

  it('openSession: a stale FAIL before LOKE is tolerated; a bad handshake is rejected', async () => {
    const { link } = fakeLink([ascii('FAILunknown command'), ascii('LOKE'), bytes(u32le(OP_SESSION), u32le(0))]);
    const s = await openSession(link);
    expect(s.protoVer).toBe(1);
    const bad = fakeLink([ascii('FAILunknown command')]);
    await expect(openSession(bad.link)).rejects.toThrow('handshake failed');
  }, 15000);

  it('openSession rejects a session command that is not echoed', async () => {
    const { link } = fakeLink([ascii('LOKE'), bytes(u32le(0x99), u32le(0))]);
    await expect(openSession(link)).rejects.toThrow('echo');
  }, 15000);

  it('readPit: Dump(1) → size; per-slice reads (2); End(3)', async () => {
    const pit = pitBlob([{ name: 'boot', partId: 7 }]);
    const { link, sent } = fakeLink([
      bytes(u32le(OP_PIT), u32le(pit.length)), // Dump → size
      pit, // the slice read (one chunk)
      null, // the optional trailing empty packet read (times out)
      bytes(u32le(OP_PIT), u32le(0)), // End ack
    ]);
    const session: MasterKeySession = { protoVer: 1, lz4: false, chunk: 128 * 1024, sliceMax: 30 * 1024 * 1024 };
    const parts = await readPit(link, session);
    expect(parts.map((p) => p.name)).toEqual(['boot']);
    // sent[0] = Dump (subcmd 1); sent[1] = slice 0 (subcmd 2); sent[2] = End (subcmd 3)
    expect(word(sent[0], 0)).toBe(OP_PIT);
    expect(word(sent[0], 1)).toBe(0x01);
    expect(word(sent[1], 0)).toBe(OP_PIT);
    expect(word(sent[1], 1)).toBe(0x02);
    expect(word(sent[1], 2)).toBe(0);
    expect(word(sent[2], 0)).toBe(OP_PIT);
    expect(word(sent[2], 1)).toBe(0x03);
  });

  it('flashImage: TotalBytes, Transmit Flash + Slice(2, aligned), chunks, Unified commit', async () => {
    const chunk = 128 * 1024;
    const session: MasterKeySession = { protoVer: 1, lz4: false, chunk, sliceMax: chunk };
    const total = 200000;
    // total-bytes ack, flash init ack, slice announce ack, chunk acks (2),
    // commit ack (slice 2)
    const replies = [
      bytes(u32le(OP_SESSION), u32le(0)), // TotalBytes ack
      bytes(u32le(OP_XFER), u32le(0)), // slice 1: Transmit Flash ack
      bytes(u32le(OP_XFER), u32le(0)), // slice 1: Transmit Slice ack
      bytes(u32le(0), u32le(0)), // slice 1: chunk 0 ACK
      bytes(u32le(OP_XFER), u32le(0)), // slice 1: commit ack
      bytes(u32le(OP_XFER), u32le(0)), // slice 2: Transmit Flash ack
      bytes(u32le(OP_XFER), u32le(0)), // slice 2: Transmit Slice ack
      bytes(u32le(0), u32le(0)), // slice 2: chunk 0 ACK
      bytes(u32le(OP_XFER), u32le(0)), // slice 2: commit ack
    ];
    const { link, sent } = fakeLink(replies);
    const reads: Array<[number, number]> = [];
    await flashImage(link, session, total, BOOT, async (off, len) => {
      reads.push([off, len]);
      return new Uint8Array(len);
    });
    expect(reads).toEqual([
      [0, chunk],
      [chunk, total - chunk],
    ]);
    // 1 TotalBytes + 2 slices × (Flash + Slice + 1 chunk + commit) = 9 sends
    expect(sent.length).toBe(9);
    // TotalBytes: Session subcmd 2, u64 low word = total
    expect(word(sent[0], 0)).toBe(OP_SESSION);
    expect(word(sent[0], 1)).toBe(0x02);
    expect(word(sent[0], 2)).toBe(total);
    expect(word(sent[0], 3)).toBe(0);
    // slice 1: Transmit Flash (subcmd 0) then Transmit Slice (subcmd 2, aligned)
    expect(word(sent[1], 0)).toBe(OP_XFER);
    expect(word(sent[1], 1)).toBe(0x00);
    expect(word(sent[2], 0)).toBe(OP_XFER);
    expect(word(sent[2], 1)).toBe(0x02);
    expect(word(sent[2], 2)).toBe(chunk); // sliceLen = chunk → aligned = chunk
    // commit: Transmit End (subcmd 3) + Unified commit fields
    const commit = sent[4];
    expect(word(commit, 0)).toBe(OP_XFER);
    expect(word(commit, 1)).toBe(0x03);
    expect(word(commit, 2)).toBe(0x00);
    expect(word(commit, 3)).toBe(chunk); // slice_size
    expect(word(commit, 4)).toBe(BOOT.binType);
    expect(word(commit, 5)).toBe(BOOT.deviceType);
    expect(word(commit, 6)).toBe(BOOT.partId);
    expect(word(commit, 7)).toBe(0); // is_end_of_file (not the last slice)
    // slice 2 commit carries is_end_of_file = 1
    const commit2 = sent[8];
    expect(word(commit2, 3)).toBe(total - chunk);
    expect(word(commit2, 7)).toBe(1);
  });

  it('flashImage throws on a rejected slice', async () => {
    const session: MasterKeySession = { protoVer: 1, lz4: false, chunk: 1024, sliceMax: 2048 };
    const { link } = fakeLink([
      bytes(u32le(OP_SESSION), u32le(0)),
      bytes(u32le(OP_XFER), u32le(0)),
      bytes(u32le(OP_XFER), u32le(STATUS_FAIL)),
    ]);
    await expect(
      flashImage(link, session, 100, BOOT, async () => new Uint8Array(100)),
    ).rejects.toThrow('slice rejected');
  });

  it('endSession sends Close(0) and, with reboot, RebootDevice(1)', async () => {
    const { link, sent } = fakeLink([bytes(u32le(OP_CLOSE), u32le(0))]);
    await endSession(link);
    expect(word(sent[0], 0)).toBe(OP_CLOSE);
    expect(word(sent[0], 1)).toBe(0x00);
    expect(sent.length).toBe(1);
    const withReboot = fakeLink([bytes(u32le(OP_CLOSE), u32le(0)), new Uint8Array(8)]);
    await endSession(withReboot.link, 'normal');
    expect(word(withReboot.sent[0], 1)).toBe(0x00);
    expect(word(withReboot.sent[1], 0)).toBe(OP_CLOSE);
    expect(word(withReboot.sent[1], 1)).toBe(0x01);
  });

  it('findSamsungDownloadDevice picks the Samsung bulk pair only', () => {
    const samsung: UsbBulkDevice = {
      id: 7,
      vid: 0x04e8,
      pid: 0x685d,
      name: 'SAMSUNG',
      interfaces: [
        { id: 0, class: 0xff, subclass: 0x42, protocol: 0x01, endpoints: [{ address: 1, dir: 'in', maxPacketSize: 512 }] },
        {
          id: 1,
          class: 0xff,
          subclass: 0x42,
          protocol: 0x03,
          endpoints: [
            { address: 2, dir: 'out', maxPacketSize: 512 },
            { address: 3, dir: 'in', maxPacketSize: 512 },
          ],
        },
      ],
    };
    expect(findSamsungDownloadDevice([samsung])).toEqual({
      device: samsung,
      ifaceId: 1,
      inEp: 3,
      outEp: 2,
    });
    expect(findSamsungDownloadDevice([{ ...samsung, vid: 0x1234 }])).toBeNull();
  });
});
