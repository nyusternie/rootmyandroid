/**
 * apps/android/master-key.ts — Master Key, the Universal Device Unlocker:
 * the native-mobile Samsung download-mode flasher (owner order 2027-01-01:
 * "I DO NOT WANT A LINK TO MASTER KEY / I WANT YOU TO BUILD THE NATIVE
 * MOBILE VERSION OF WHAT WE DEPLOYED ON THE WEB"). The wire is the same
 * contract as the web twin (apps/web/src/lib/master-key.ts +
 * apps/web/src/scripts/master-key.ts) — both twins are fixed together.
 *
 * Wire facts grounded in a public third-party implementation used as a
 * read-only protocol reference (not vendored; the name is not recorded
 * here per the inspiration-source hygiene law; the code here is ours) —
 * 2027-01-01 wire fix (F1–F6):
 *   - handshake: send "ODIN" (4 ASCII bytes) → the device answers "LOKE"
 *     (a stale "FAILunknown command" may precede it)
 *   - host control packets: 1024 bytes, bulk OUT
 *   - device responses: 8 bytes = [u32 echo, u32 status/value], bulk IN
 *   - Session Begin:      [0x64][subcmd 0][protocol_version 5]
 *   - Session PacketSize: [0x64][subcmd 5][size u32]   (proto v2+ = 1 MiB)
 *   - Session TotalBytes: [0x64][subcmd 2][total_bytes u64]
 *   - PIT Dump:           [0x65][subcmd 1] → response value = PIT size;
 *     then per-slice [0x65][subcmd 2][slice index] reads 500-byte chunks;
 *     then PIT End [0x65][subcmd 3][size]
 *   - Transmit Flash:     [0x66][subcmd 0]
 *   - Transmit Slice:     [0x66][subcmd 2][slice_byte_count u32, 128 KiB aligned]
 *   - Transmit End:       [0x66][subcmd 3][SliceCommit]
 *       Unified (magic 0): slice_size, binary_type, device_type,
 *         partition_id, is_end_of_file
 *       LegacyModem (magic 1, proto < 3 && CP): slice_size, binary_type,
 *         device_type, is_end_of_file, reserved 0, partition_id
 *   - CloseConnection:    [0x67][subcmd 0 Close | 1 RebootDevice | 2 RebootDownload]
 *   - PIT layout: magic 0x12349876@0, entry_count@4, project_name[8]@8,
 *     cpu_bl_id[8]@16, lu_count u16@24, pad@26, entries@28 (132-byte
 *     stride): binary_type@0, device_type@4, partition_id@8,
 *     attributes@12, update_attributes@16, start_block@20, block_count@24,
 *     file_offset@28, file_size@32, partition_name[32]@36,
 *     flash_filename[32]@68, fota_filename[32]@100
 *
 * This module owns the protocol + the flow; the USB bulk transfers ride
 * the existing UsbHostModule (bulkIn/bulkOut/claimInterface) and the
 * picked image's bytes come from MasterKeyModule.readImageChunk.
 *
 * @format
 */

import { NativeModules } from 'react-native';
import { base64Decode, base64Encode, UsbHostModule } from './usb-host';

/** Samsung's USB vendor id — the download-mode device class. */
export const SAMSUNG_VID = 0x04e8;
/** Control packets are a fixed 1024 bytes. */
export const CMD_SIZE = 1024;
export const OP_SESSION = 0x64;
export const OP_PIT = 0x65;
export const OP_XFER = 0x66;
export const OP_CLOSE = 0x67;
export const OP_DEVINFO = 0x69;
export const OP_DDP = 0x6a;
export const STATUS_FAIL = 0xffffffff;
/** The protocol version our Begin announces (reference: Begin{protocol_version: 5}). */
export const PROTOCOL_VERSION = 0x05;
/** The raw-slice announce alignment (128 KiB). */
export const SLICE_ALIGN = 0x20000;
/** The PIT slice read size (500 bytes per slice request). */
export const PIT_SLICE_CHUNK = 500;

export interface PitEntry {
  name: string;
  flashFilename: string;
  binType: number;
  deviceType: number;
  partId: number;
  startBlock: number;
  blockCount: number;
}

/** Build one 1024-byte control packet: opcode word + up to 61 u32 args. */
export function ctl(op: number, args: number[] = []): Uint8Array {
  const pkt = new Uint8Array(CMD_SIZE);
  const dv = new DataView(pkt.buffer);
  dv.setUint32(0, op, true);
  for (let i = 0; i < args.length && i < 61; i++) {
    dv.setUint32(4 + i * 4, args[i] >>> 0, true);
  }
  return pkt;
}

/** Decode the session-init reply value: protocol version + the LZ4 flag. */
export function parseSessionValue(value: number): { protoVer: number; lz4: boolean } {
  const protoVer = value === 0 ? 1 : value >>> 16;
  const lz4 = (value & 0x8000) !== 0;
  return { protoVer, lz4 };
}

/** Parse the PIT blob (the reference pit/src/lib.rs layout): magic
 *  0x12349876@0, entry_count@4, project_name[8]@8, cpu_bl_id[8]@16,
 *  lu_count u16@24, pad 2, entries@28 (132-byte stride): binary_type@0,
 *  device_type@4, partition_id@8, attributes@12, update_attributes@16,
 *  start_block@20, block_count@24, file_offset@28, file_size@32,
 *  partition_name[32]@36, flash_filename[32]@68, fota_filename[32]@100. */
export function parsePit(buf: Uint8Array): PitEntry[] {
  if (buf.length < 28) throw new Error('PIT header truncated');
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  if (dv.getUint32(0, true) !== 0x12349876) throw new Error('PIT magic mismatch');
  const count = dv.getUint32(4, true);
  const entries: PitEntry[] = [];
  const ENTRY = 132;
  const str = (off: number, len: number): string => {
    let s = '';
    for (let k = 0; k < len; k++) {
      const ch = buf[off + k];
      if (!ch) break;
      s += String.fromCharCode(ch);
    }
    return s;
  };
  for (let i = 0; i < count && i < 64; i++) {
    const off = 28 + i * ENTRY;
    if (off + ENTRY > buf.length) break;
    entries.push({
      name: str(off + 36, 32),
      flashFilename: str(off + 68, 32),
      binType: dv.getUint32(off, true),
      deviceType: dv.getUint32(off + 4, true),
      partId: dv.getUint32(off + 8, true),
      startBlock: dv.getUint32(off + 20, true),
      blockCount: dv.getUint32(off + 24, true),
    });
  }
  return entries;
}

/** The partition's byte size off the PIT geometry (MMC 512B / UFS 4096B
 *  sectors; null for storage types without a fixed sector size). */
export function pitPartitionSize(
  entry: Pick<PitEntry, 'deviceType' | 'blockCount'>,
): number | null {
  if (entry.deviceType === 2) return entry.blockCount * 512;
  if (entry.deviceType === 8) return entry.blockCount * 4096;
  return null;
}

/** The raw slice announce count: rounded up to the 128 KiB boundary
 *  (reference start_slice_transmission). */
export function sliceAligned(len: number): number {
  return Math.ceil(len / SLICE_ALIGN) * SLICE_ALIGN;
}

/** The Transmit End commit packet (subcmd 3 + SliceCommit): Unified
 *  (magic 0) when proto >= 3 or the entry is AP (binary_type 0);
 *  LegacyModem (magic 1) otherwise. */
export function commitPacket(
  protoVer: number,
  entry: Pick<PitEntry, 'binType' | 'deviceType' | 'partId'>,
  sliceSize: number,
  isEndOfFile: boolean,
): Uint8Array {
  const eof = isEndOfFile ? 1 : 0;
  if (protoVer >= 3 || entry.binType === 0) {
    return ctl(OP_XFER, [
      0x03,
      0x00,
      sliceSize >>> 0,
      entry.binType >>> 0,
      entry.deviceType >>> 0,
      entry.partId >>> 0,
      eof,
    ]);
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
  ]);
}

/** The low-level link the flow talks through (the USB bulk pair on the
 *  phone; a fake in the tests). */
export interface MasterKeyLink {
  sendRaw(bytes: Uint8Array): Promise<void>;
  recv(size: number): Promise<Uint8Array>;
  drain(): Promise<void>;
  command(pkt: Uint8Array, expect?: number): Promise<[number, number][]>;
}

export interface MasterKeySession {
  protoVer: number;
  lz4: boolean;
  chunk: number;
  sliceMax: number;
}

/** The ODIN/LOKE string handshake (reference begin_session): send "ODIN"
 *  (4 ASCII bytes) and expect "LOKE" — a stale "FAILunknown command" may
 *  precede it (separate read or the same read). */
async function handshake(link: MasterKeyLink): Promise<void> {
  await link.sendRaw(Uint8Array.from([0x4f, 0x44, 0x49, 0x4e])); // "ODIN"
  const read = async (): Promise<string> => {
    try {
      const r = await link.recv(1024);
      let s = '';
      for (let i = 0; i < r.length; i++) s += String.fromCharCode(r[i]);
      return s;
    } catch {
      return '';
    }
  };
  let resp = await read();
  if (resp.startsWith('FAIL') && !resp.endsWith('LOKE')) resp = await read();
  if (!resp.endsWith('LOKE')) {
    throw new Error('handshake failed (expected LOKE, got ' + (resp || 'nothing') + ')');
  }
}

/** Session init: the handshake, Begin{protocol_version 5}, then on v2+
 *  the PacketSize negotiation (subcmd 5, 1 MiB). */
export async function openSession(link: MasterKeyLink): Promise<MasterKeySession> {
  await handshake(link);
  const res = await link.command(ctl(OP_SESSION, [0x00, PROTOCOL_VERSION]));
  const echo = res[0][0];
  const value = res[0][1];
  if (echo !== OP_SESSION) throw new Error('device did not echo the session command');
  const { protoVer, lz4 } = parseSessionValue(value);
  const s: MasterKeySession = { protoVer, lz4: false, chunk: 128 * 1024, sliceMax: 30 * 1024 * 1024 };
  await new Promise<void>((r) => setTimeout(() => r(), 3000)); // settle delay after setup (reference 3 s)
  if (protoVer >= 2) {
    s.lz4 = lz4;
    s.chunk = 1024 * 1024; // PacketSize (subcmd 5) — the modern chunk size
    const r2 = await link.command(ctl(OP_SESSION, [0x05, s.chunk]));
    if (r2[0][0] !== OP_SESSION || r2[0][1] !== 0) throw new Error('chunk-size negotiation rejected');
  }
  return s;
}

/** PIT (the partition table): Dump (subcmd 1) → response value = size;
 *  then per-slice reads (subcmd 2, index) of 500-byte chunks; a trailing
 *  empty-packet drain; then End (subcmd 3, size). */
export async function readPit(
  link: MasterKeyLink,
  session: MasterKeySession,
  onProgress?: (pct: number) => void,
): Promise<PitEntry[]> {
  const dump = await link.command(ctl(OP_PIT, [0x01]));
  if (dump[0][0] !== OP_PIT) throw new Error('PIT dump not echoed');
  if (dump[0][1] === STATUS_FAIL) throw new Error('PIT read rejected');
  const total = dump[0][1];
  if (!total || total > 4 * 1024 * 1024) throw new Error('unexpected PIT size ' + total);
  const blob = new Uint8Array(total);
  let got = 0;
  let slice = 0;
  while (got < total) {
    await link.sendRaw(ctl(OP_PIT, [0x02, slice]));
    const want = Math.min(PIT_SLICE_CHUNK, total - got);
    let have = 0;
    while (have < want) {
      const b = await link.recv(want - have);
      if (!b.length) throw new Error('empty PIT slice');
      blob.set(b, got + have);
      have += b.length;
    }
    got += want;
    slice++;
    if (onProgress) onProgress(got / total);
  }
  try {
    await link.recv(1); // trailing empty packet on some older devices — best-effort
  } catch {
    /* optional */
  }
  const endRes = await link.command(ctl(OP_PIT, [0x03, 0x00]));
  if (endRes[0][1] === STATUS_FAIL) throw new Error('PIT end rejected');
  return parsePit(blob);
}

/** Flash the image: Session TotalBytes, then slices of chunks —
 *  Transmit Flash (subcmd 0), Transmit Slice (subcmd 2, 128 KiB aligned
 *  count), the raw chunk stream (each ACKed [0, index]), then the
 *  Transmit End commit (subcmd 3, SliceCommit with the PIT entry's
 *  binary_type / device_type / partition_id and is_end_of_file). */
export async function flashImage(
  link: MasterKeyLink,
  session: MasterKeySession,
  total: number,
  entry: PitEntry,
  readChunk: (offset: number, length: number) => Promise<Uint8Array>,
  onProgress?: (pct: number) => void,
): Promise<void> {
  // Session TotalBytes (subcmd 2, u64) — the session's expected byte count
  const tb = await link.command(
    ctl(OP_SESSION, [0x02, total >>> 0, Math.floor(total / 0x100000000)]),
  );
  if (tb[0][0] !== OP_SESSION || tb[0][1] !== 0) throw new Error('total-bytes announce rejected');

  const sliceBound = session.sliceMax;
  let flashed = 0;
  while (flashed < total) {
    const sliceLen = Math.min(sliceBound, total - flashed);
    const isLast = total - flashed - sliceLen === 0;
    // Transmit Flash (subcmd 0), then the slice announce (subcmd 2, 128 KiB aligned count)
    const f = await link.command(ctl(OP_XFER, [0x00]));
    if (f[0][0] !== OP_XFER || f[0][1] === STATUS_FAIL) throw new Error('transmit init rejected');
    const ann = await link.command(ctl(OP_XFER, [0x02, sliceAligned(sliceLen)]));
    if (ann[0][0] !== OP_XFER || ann[0][1] === STATUS_FAIL) {
      throw new Error('slice rejected');
    }

    // stream the slice in chunks (each padded to the packet size), ACKed [0, index]
    const nChunks = Math.ceil(sliceLen / session.chunk);
    for (let c = 0; c < nChunks; c++) {
      const off = flashed + c * session.chunk;
      const len = Math.min(session.chunk, sliceLen - c * session.chunk);
      const data = await readChunk(off, len);
      const frame = new Uint8Array(session.chunk);
      frame.set(data.subarray(0, Math.min(len, data.length)));
      await link.sendRaw(frame);
      const ack = await link.recv(8);
      const adv = new DataView(ack.buffer, ack.byteOffset, 8);
      if (adv.getUint32(0, true) !== 0x00 || adv.getUint32(4, true) !== c) {
        throw new Error(`chunk ACK out of sync (got ${adv.getUint32(4, true)}, want ${c})`);
      }
      if (onProgress) onProgress((off + len) / total);
    }
    // commit the staged slice: Transmit End (subcmd 3) + SliceCommit
    const commit = commitPacket(session.protoVer, entry, sliceLen, isLast);
    const rc = await link.command(commit);
    if (rc[0][0] !== OP_XFER || rc[0][1] === STATUS_FAIL) {
      throw new Error('commit failed — the device refused the slice');
    }
    flashed += sliceLen;
  }
}

export type RebootMode = 'none' | 'normal' | 'download';

/** Close the session (subcmd 0) and optionally reboot (subcmd 1 = normal,
 *  2 = download — the reference finish()). */
export async function endSession(link: MasterKeyLink, reboot: RebootMode = 'none'): Promise<void> {
  const r = await link.command(ctl(OP_CLOSE, [0x00]));
  if (r[0][0] !== OP_CLOSE) throw new Error('close not acknowledged');
  if (reboot === 'none') return;
  await link.sendRaw(ctl(OP_CLOSE, [reboot === 'normal' ? 0x01 : 0x02]));
  try {
    await link.recv(64);
  } catch {
    /* the device is rebooting — the read is best-effort */
  }
}

/* ---- the USB host plumbing ----------------------------------------- */

export interface UsbBulkEndpoint {
  address: number;
  dir: 'in' | 'out';
  maxPacketSize: number;
}

export interface UsbBulkInterface {
  id: number;
  class: number;
  subclass: number;
  protocol: number;
  endpoints: UsbBulkEndpoint[];
}

export interface UsbBulkDevice {
  id: number;
  vid: number;
  pid: number;
  name: string;
  interfaces: UsbBulkInterface[];
}

export interface SamsungDownloadTarget {
  device: UsbBulkDevice;
  ifaceId: number;
  inEp: number;
  outEp: number;
}

/** Pick the Samsung download-mode device: vendor id 0x04e8 with an
 *  interface that carries both a bulk IN and a bulk OUT endpoint (the
 *  web tool's own discovery rule). */
export function findSamsungDownloadDevice(
  devices: UsbBulkDevice[],
): SamsungDownloadTarget | null {
  for (const device of devices) {
    if (device.vid !== SAMSUNG_VID) continue;
    for (const iface of device.interfaces || []) {
      let inEp = 0;
      let outEp = 0;
      for (const ep of iface.endpoints || []) {
        if (ep.dir === 'in' && !inEp) inEp = ep.address;
        if (ep.dir === 'out' && !outEp) outEp = ep.address;
      }
      if (inEp && outEp) {
        return { device, ifaceId: iface.id, inEp, outEp };
      }
    }
  }
  return null;
}

/** Enumerate the attached USB devices (UsbHostModule's JSON list). */
export async function listUsbBulkDevices(): Promise<UsbBulkDevice[]> {
  const raw = await UsbHostModule()?.listDevices();
  if (!raw) return [];
  return raw.map((s) => JSON.parse(s) as UsbBulkDevice);
}

/** The live link over UsbHostModule's bulk primitives (base64 across the
 *  bridge — the module's own wire). */
export function createUsbMasterKeyLink(
  deviceId: number,
  inEp: number,
  outEp: number,
  timeoutMs = 10_000,
): MasterKeyLink {
  const mod = UsbHostModule();
  const sendRaw = async (bytes: Uint8Array): Promise<void> => {
    if (!mod) throw new Error('UsbHostModule unavailable');
    const n = await mod.bulkOut(deviceId, outEp, base64Encode(bytes), timeoutMs);
    if (typeof n !== 'number') throw new Error('bulk out failed');
  };
  const recv = async (size: number): Promise<Uint8Array> => {
    if (!mod) throw new Error('UsbHostModule unavailable');
    const b64 = await mod.bulkIn(deviceId, inEp, size, timeoutMs);
    if (!b64) throw new Error('empty response');
    return base64Decode(b64);
  };
  const drain = async (): Promise<void> => {
    if (!mod) return;
    for (let i = 0; i < 4; i++) {
      try {
        const r = await mod.bulkIn(deviceId, inEp, 8, 100);
        if (!r) return;
      } catch {
        return;
      }
    }
  };
  const command = async (pkt: Uint8Array, expect = 1): Promise<[number, number][]> => {
    await sendRaw(pkt);
    const words: [number, number][] = [];
    for (let i = 0; i < expect; i++) {
      const r = await recv(8);
      const dv = new DataView(r.buffer, r.byteOffset, 8);
      words.push([dv.getUint32(0, true), dv.getUint32(4, true)]);
    }
    return words;
  };
  return { sendRaw, recv, drain, command };
}

/** The native MasterKeyModule (the image picker + chunk reader). */
export interface MasterKeyModuleShape {
  pickImage(): Promise<{ name: string; size: number } | null>;
  readImageChunk(offset: number, length: number): Promise<string>;
  clearImage(): Promise<boolean>;
}

export function MasterKeyModule(): MasterKeyModuleShape | undefined {
  return NativeModules.MasterKeyModule as MasterKeyModuleShape | undefined;
}
