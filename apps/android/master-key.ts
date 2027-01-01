/**
 * apps/android/master-key.ts — Master Key, the Universal Device Unlocker:
 * the native-mobile Samsung download-mode flasher (owner order 2027-01-01:
 * "I DO NOT WANT A LINK TO MASTER KEY / I WANT YOU TO BUILD THE NATIVE
 * MOBILE VERSION OF WHAT WE DEPLOYED ON THE WEB"). The protocol is the
 * web tool's own wire contract (apps/web/src/lib/master-key.ts +
 * apps/web/src/scripts/master-key.ts, the clean-room protocol study —
 * zero third-party code): 1024-byte control packets (bulk OUT), 8-byte
 * [u32 echo, u32 status/value] responses (bulk IN), raw data chunks each
 * answered by a 2-u32 ACK, flash payloads staged in RAM slices.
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

export interface PitEntry {
  name: string;
  binType: number;
  partId: number;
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

/** Parse the PIT blob (magic 0x12349876; count at 8; 132-byte entries at 12). */
export function parsePit(buf: Uint8Array): PitEntry[] {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  if (dv.getUint32(0, true) !== 0x12349876) throw new Error('PIT magic mismatch');
  const count = dv.getUint32(8, true);
  const entries: PitEntry[] = [];
  const ENTRY = 132;
  for (let i = 0; i < count && i < 64; i++) {
    const off = 12 + i * ENTRY;
    if (off + ENTRY > buf.length) break;
    let name = '';
    for (let k = 0; k < 32; k++) {
      const ch = buf[off + 36 + k];
      if (!ch) break;
      name += String.fromCharCode(ch);
    }
    const binType = dv.getUint32(off, true);
    const partId = dv.getUint32(off + 4, true);
    entries.push({ name, binType, partId });
  }
  return entries;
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

/** Session init: the reply carries the bootloader's protocol version. */
export async function openSession(link: MasterKeyLink): Promise<MasterKeySession> {
  const res = await link.command(ctl(OP_SESSION, [0x00, 0x00, 0x00, 0x00]));
  const echo = res[0][0];
  const value = res[0][1];
  if (echo !== OP_SESSION) throw new Error('device did not echo the session command');
  const { protoVer, lz4 } = parseSessionValue(value);
  const s: MasterKeySession = { protoVer, lz4, chunk: 128 * 1024, sliceMax: 30 * 1024 * 1024 };
  await new Promise<void>((r) => setTimeout(() => r(), 250)); // settle delay after setup
  if (protoVer >= 2) {
    s.chunk = 1024 * 1024; // negotiate the modern chunk size
    const r2 = await link.command(
      ctl(OP_SESSION, [0x02, 0x00, 0x00, 0x00, 0x00, 0x00, 0x10, 0x00, 0x00]),
    );
    if (r2[0][1] === STATUS_FAIL) throw new Error('chunk-size negotiation rejected');
  }
  return s;
}

/** PIT (the partition table): 8-byte ack, a total-size frame, then the
 *  blob in chunk frames. */
export async function readPit(
  link: MasterKeyLink,
  session: MasterKeySession,
  onProgress?: (pct: number) => void,
): Promise<PitEntry[]> {
  await link.sendRaw(ctl(OP_PIT, [0x00, 0x00, 0x00, 0x00, 0x00]));
  const ack = await link.recv(8);
  const ackDv = new DataView(ack.buffer, ack.byteOffset, 8);
  if (ackDv.getUint32(4, true) === STATUS_FAIL) throw new Error('PIT read rejected');
  const sizeFrame = await link.recv(8);
  const sdv = new DataView(sizeFrame.buffer, sizeFrame.byteOffset, 8);
  const total = sdv.getUint32(0, true);
  if (!total || total > 4 * 1024 * 1024) throw new Error('unexpected PIT size ' + total);
  const blob = new Uint8Array(total);
  let got = 0;
  while (got < total) {
    const b = await link.recv(Math.min(session.chunk, total - got));
    blob.set(b, got);
    got += b.length;
    if (onProgress) onProgress(got / total);
  }
  return parsePit(blob);
}

/** Flashing: slices of chunks. readChunk(offset, length) returns the
 *  image bytes for one protocol chunk (short read = end of image). */
export async function flashImage(
  link: MasterKeyLink,
  session: MasterKeySession,
  total: number,
  readChunk: (offset: number, length: number) => Promise<Uint8Array>,
  onProgress?: (pct: number) => void,
): Promise<void> {
  const sliceBound = session.sliceMax;
  let flashed = 0;
  let sliceNo = 0;
  while (flashed < total) {
    const sliceLen = Math.min(sliceBound, total - flashed);
    const tail = total - flashed - sliceLen > 0 ? 0 : 1; // last-slice flag
    // announce the slice: opcode XFER, subcmd 1, slot flags, padded length
    const padded = Math.ceil(sliceLen / (128 * 1024)) * (128 * 1024);
    const ann = ctl(OP_XFER, [
      0x01,
      tail,
      padded >>> 0,
      Math.floor(padded / 0x100000000),
      0,
      0,
      0,
      0,
    ]);
    const r = await link.command(ann);
    if (r[0][1] === STATUS_FAIL) {
      throw new Error('slice rejected (device RAM full? try again after a reboot)');
    }

    // stream the slice in chunks, each answered by [0, index]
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
    // pad to the announced size if the slice was short of it
    for (let p = sliceLen; p < padded; p += session.chunk) {
      await link.sendRaw(new Uint8Array(session.chunk));
      await link.recv(8);
    }
    // commit the staged slice to physical flash
    const commit = ctl(OP_XFER, [0x03, 0x00, sliceNo >>> 0, 0, 0, 0, 0, 0]);
    const rc = await link.command(commit);
    if (rc[0][1] === STATUS_FAIL) throw new Error('commit failed — the device refused the slice');
    flashed += sliceLen;
    sliceNo++;
  }
}

/** Close the session (the reboot step). */
export async function endSession(link: MasterKeyLink): Promise<void> {
  const r = await link.command(ctl(OP_CLOSE, [0x00, 0x00, 0x00, 0x00]));
  if (r[0][0] !== OP_CLOSE) throw new Error('close not acknowledged');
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
