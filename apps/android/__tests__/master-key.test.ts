import {
  CMD_SIZE,
  OP_CLOSE,
  OP_PIT,
  OP_SESSION,
  OP_XFER,
  STATUS_FAIL,
  ctl,
  endSession,
  findSamsungDownloadDevice,
  flashImage,
  openSession,
  parsePit,
  parseSessionValue,
  readPit,
  type MasterKeyLink,
  type MasterKeySession,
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

function fakeLink(responses: Uint8Array[]) {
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

  it('parsePit reads the magic, count and 132-byte entries', () => {
    const buf = new Uint8Array(12 + 132);
    const dv = new DataView(buf.buffer);
    dv.setUint32(0, 0x12349876, true);
    dv.setUint32(8, 1, true);
    dv.setUint32(12, 0, true); // binType
    dv.setUint32(16, 2, true); // partId
    const name = 'boot';
    for (let i = 0; i < name.length; i++) buf[12 + 36 + i] = name.charCodeAt(i);
    expect(parsePit(buf)).toEqual([{ name: 'boot', binType: 0, partId: 2 }]);
  });

  it('parsePit rejects a bad magic', () => {
    expect(() => parsePit(new Uint8Array(16))).toThrow('PIT magic mismatch');
  });

  it('openSession negotiates the modern chunk size on protocol v2', async () => {
    const sessionReply = bytes(u32le(OP_SESSION), u32le((2 << 16)));
    const negReply = bytes(u32le(OP_SESSION), u32le(0));
    const { link, sent } = fakeLink([sessionReply, negReply]);
    const session = await openSession(link);
    expect(session.protoVer).toBe(2);
    expect(session.chunk).toBe(1024 * 1024);
    expect(sent.length).toBe(2);
  });

  it('openSession rejects a session command that is not echoed', async () => {
    const { link } = fakeLink([bytes(u32le(0x99), u32le(0))]);
    await expect(openSession(link)).rejects.toThrow('echo');
  });

  it('readPit reads the ack, size frame and blob', async () => {
    const pit = new Uint8Array(12 + 132);
    const dv = new DataView(pit.buffer);
    dv.setUint32(0, 0x12349876, true);
    dv.setUint32(8, 0, true);
    const { link } = fakeLink([
      bytes(u32le(OP_PIT), u32le(0)),
      bytes(u32le(pit.length), u32le(0)),
      pit,
    ]);
    const session: MasterKeySession = { protoVer: 1, lz4: false, chunk: 128 * 1024, sliceMax: 30 * 1024 * 1024 };
    const parts = await readPit(link, session);
    expect(parts).toEqual([]);
  });

  it('flashImage announces, streams chunks with ACKs, commits and pads', async () => {
    const chunk = 128 * 1024;
    const session: MasterKeySession = { protoVer: 1, lz4: false, chunk, sliceMax: chunk };
    const total = 200000;
    // slice 1: announce + 1 chunk + commit; slice 2: announce + 1 chunk +
    // 1 pad frame + commit (padded to 128 KiB)
    const replies = [
      bytes(u32le(OP_XFER), u32le(0)),
      bytes(u32le(0), u32le(0)),
      bytes(u32le(OP_XFER), u32le(0)),
      bytes(u32le(OP_XFER), u32le(0)),
      bytes(u32le(0), u32le(0)),
      bytes(u32le(0), u32le(0)),
      bytes(u32le(OP_XFER), u32le(0)),
    ];
    const { link, sent } = fakeLink(replies);
    const reads: Array<[number, number]> = [];
    await flashImage(link, session, total, async (off, len) => {
      reads.push([off, len]);
      return new Uint8Array(len);
    });
    expect(reads).toEqual([
      [0, chunk],
      [chunk, total - chunk],
    ]);
    // 2 announces + 2 data frames + 1 pad frame + 2 commits = 7 sends
    expect(sent.length).toBe(7);
  });

  it('flashImage throws on a rejected slice', async () => {
    const session: MasterKeySession = { protoVer: 1, lz4: false, chunk: 1024, sliceMax: 2048 };
    const { link } = fakeLink([bytes(u32le(OP_XFER), u32le(STATUS_FAIL))]);
    await expect(
      flashImage(link, session, 100, async () => new Uint8Array(100)),
    ).rejects.toThrow('slice rejected');
  });

  it('endSession sends OP_CLOSE and checks the echo', async () => {
    const { link, sent } = fakeLink([bytes(u32le(OP_CLOSE), u32le(0))]);
    await endSession(link);
    expect(new DataView(sent[0].buffer).getUint32(0, true)).toBe(OP_CLOSE);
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
