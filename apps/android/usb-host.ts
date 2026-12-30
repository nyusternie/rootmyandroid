/**
 * apps/android/usb-host.ts — the two-device rooting engine, JS half.
 *
 * This phone becomes a USB HOST driving a second phone:
 *   - OS mode: the ADB transport, reusing the same yume-chan protocol
 *     stack the web scanner runs (@yume-chan/adb 2.6.4 — the identical
 *     versions, so the protocol layer cannot drift between surfaces).
 *     Only the transport is new: the native UsbHostModule bridges
 *     Android's USB Host API instead of WebUSB.
 *   - Bootloader mode: the fastboot transport — the AOSP ASCII protocol
 *     (commands on the OUT endpoint, 4-byte response tags on IN), hand
 *     rolled the same way the browser fastboot surface specs it.
 *
 * READ-ONLY IN THIS SLICE (Phase A): the ADB shell reads + the fastboot
 * getvar pre-flight. There is NO write command here — no unlock, no
 * download, no flash, no reboot. The write surface ships as its own
 * gated phase (per-action consent + the Rootz tier gate) in a later
 * release; until then this file physically cannot send a write.
 *
 * USB/protocol facts implemented here (verified, see the admin-lane
 * design docs): ADB interface = class 0xFF / subclass 0x42 / protocol
 * 0x01; fastboot interface = 0xFF/0x42/0x03; the mode flip re-enumerates
 * the target with a new PID, so the app re-requests USB permission
 * after a bootloader reboot; ADB's 24-byte packet header then payload;
 * the zero-length packet rule when a write is a multiple of the
 * endpoint packet size; fastboot frames are ASCII (≤64 bytes classic)
 * and a sequence completes on OKAY or FAIL.
 */

/* eslint-disable no-bitwise -- this file IS wire math: the base64 codec,
   the ADB packet magic/checksum, and the USB address/mask logic all live
   on bit operations by protocol definition. */

import { Adb, AdbAuthType, AdbCommand, AdbDaemonTransport, AdbPacketHeader, AdbPacketSerializeStream, AdbPublicKeyAuthenticator, toLocalUint8Array } from '@yume-chan/adb';
import type { AdbAuthenticator, AdbCredentialStore, AdbDaemonConnection, AdbDaemonDevice, AdbPacketData, AdbPrivateKey } from '@yume-chan/adb';
import { Consumable, DuplexStreamFactory, MaybeConsumable, ReadableStream, pipeFrom } from '@yume-chan/stream-extra';
import { EmptyUint8Array, Uint8ArrayExactReadable } from '@yume-chan/struct';
import { DeviceEventEmitter, NativeModules } from 'react-native';

// ---------- the native bridge (typed; absent native = unavailable) -------

type UsbInterfaceInfo = {
  id: number;
  class: number;
  subclass: number;
  protocol: number;
  endpoints: { address: number; dir: 'in' | 'out'; maxPacketSize: number }[];
};

export type UsbDeviceInfo = {
  id: number;
  vid: number;
  pid: number;
  name: string;
  interfaces: UsbInterfaceInfo[];
};

export type UsbHostModuleShape = {
  listDevices(): Promise<string[]>;
  getPortStatus?(): Promise<string | null>;
  runAsRoot?(cmd: string): Promise<boolean>;
  hasPermission(deviceId: number): Promise<boolean>;
  requestPermission(deviceId: number): Promise<boolean>;
  claimInterface(deviceId: number, ifaceId: number): Promise<boolean>;
  bulkIn(deviceId: number, endpointAddress: number, length: number, timeoutMs: number): Promise<string | null>;
  bulkOut(deviceId: number, endpointAddress: number, dataB64: string, timeoutMs: number): Promise<number>;
  release(deviceId: number): Promise<boolean>;
  adbGenerateKey(): Promise<string>;
  adbIterateKeys(): Promise<string[]>;
  adbSignToken(tokenB64: string): Promise<string>;
  startWatching(): Promise<boolean>;
};

/** LAZY native lookup — never a module-load capture. The bridge reads
 *  NativeModules at every call so a late-registered module (or a test
 *  mock installed after import) is always seen. */
export function UsbHostModule(): UsbHostModuleShape | undefined {
  return NativeModules.UsbHostModule as UsbHostModuleShape | undefined;
}

// ---------- self-contained base64 (no btoa/Buffer assumptions) ----------

export function base64Encode(bytes: Uint8Array): string {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  let out = '';
  for (let i = 0; i < bytes.length; i += 3) {
    const b0 = bytes[i];
    const b1 = i + 1 < bytes.length ? bytes[i + 1] : 0;
    const b2 = i + 2 < bytes.length ? bytes[i + 2] : 0;
    out += alphabet[b0 >> 2];
    out += alphabet[((b0 & 3) << 4) | (b1 >> 4)];
    out += i + 1 < bytes.length ? alphabet[((b1 & 15) << 2) | (b2 >> 6)] : '=';
    out += i + 2 < bytes.length ? alphabet[b2 & 63] : '=';
  }
  return out;
}

export function base64Decode(text: string): Uint8Array {
  const alphabet = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
  const clean = text.replace(/[^A-Za-z0-9+/]/g, '');
  const bytes = new Uint8Array(Math.floor((clean.length * 3) / 4));
  let n = 0;
  // One quantum per pass; a 2-char tail yields 1 byte, a 3-char tail 2 —
  // the loop must RUN on those tails, so the gate is "2+ chars left".
  for (let i = 0; i + 1 < clean.length; i += 4) {
    const c0 = alphabet.indexOf(clean[i]);
    const c1 = alphabet.indexOf(clean[i + 1]);
    if (c0 < 0 || c1 < 0) break;
    if (n < bytes.length) bytes[n++] = (c0 << 2) | (c1 >> 4);
    const c2 = i + 2 < clean.length ? alphabet.indexOf(clean[i + 2]) : -1;
    const c3 = i + 3 < clean.length ? alphabet.indexOf(clean[i + 3]) : -1;
    if (c2 >= 0 && n < bytes.length) bytes[n++] = (c1 << 4) | (c2 >> 2);
    if (c2 >= 0 && c3 >= 0 && n < bytes.length) bytes[n++] = (c2 << 6) | c3;
  }
  return n === bytes.length ? bytes : bytes.subarray(0, n);
}

// ---------- ASCII codec (RN ships no TextEncoder/TextDecoder globals;
// fastboot frames and getprop output are ASCII by protocol) ----------

function asciiEncode(text: string): Uint8Array {
  const bytes = new Uint8Array(text.length);
  for (let i = 0; i < text.length; i++) bytes[i] = text.charCodeAt(i) & 0xff;
  return bytes;
}

function asciiDecode(bytes: Uint8Array): string {
  let out = '';
  for (let i = 0; i < bytes.length; i++) out += String.fromCharCode(bytes[i]);
  return out;
}

// ---------- device discovery ----------------------------------------------

/** Wire-level connect diagnostics (2026-12-29): the connect path was a
 *  black box — every failure cost two-phone logcat archaeology. Every
 *  stage + packet boundary now lands in logcat ([usb] via ReactNativeJS):
 *  the next failed attempt names its own dying step. */
function packetName(bytes: Uint8Array): string {
  let s = '';
  for (const c of bytes.subarray(0, 4)) s += String.fromCharCode(c);
  return s.replace(/[^\x20-\x7e]/g, '?');
}
function usbTrace(stage: string, ...detail: unknown[]): void {
  console.log('[usb]', stage, ...detail);
}

export const ADB_INTERFACE = { class: 0xff, subclass: 0x42, protocol: 0x01 } as const;
export const FASTBOOT_INTERFACE = { class: 0xff, subclass: 0x42, protocol: 0x03 } as const;

/** A claimed transport target: the device plus one matched interface's
 *  endpoints. The interface classes are how we tell OS mode from
 *  bootloader mode on the SAME wire — the fastboot device re-enumerates
 *  after `adb reboot bootloader` and needs its own permission grant. */
export type UsbTarget = {
  device: UsbDeviceInfo;
  iface: UsbInterfaceInfo;
  inEndpoint: number;
  outEndpoint: number;
  inMaxPacketSize: number;
  outMaxPacketSize: number;
};

function matches(info: UsbInterfaceInfo, want: { class: number; subclass: number; protocol: number }): boolean {
  return info.class === want.class && info.subclass === want.subclass && info.protocol === want.protocol;
}

async function listUsbDevices(): Promise<UsbDeviceInfo[]> {
  const raw = await UsbHostModule()?.listDevices();
  if (!raw) return [];
  return raw.map((s) => JSON.parse(s) as UsbDeviceInfo);
}

/** The live USB host state, read from the PUBLIC sticky USB_STATE
 *  broadcast via the native bridge (the UsbPort/getPorts route is neither
 *  on the public compile classpath nor reflectable at runtime — greylisted
 *  hidden API, verified on the live Pixel 5). `hostConnected` = this phone
 *  is currently HOSTING a USB device — the one fact the phone-to-phone
 *  connect flow needs (the host role is negotiated per plug and lands
 *  host only on some plugs). */
export type PortStatus = {
  connected: boolean;
  hostConnected: boolean;
  powerRole: 'source' | 'sink' | 'none';
} | null;

export async function readPortStatus(): Promise<PortStatus> {
  const raw = await UsbHostModule()?.getPortStatus?.();
  if (!raw) return null;
  try {
    return JSON.parse(raw) as NonNullable<PortStatus>;
  } catch {
    return null;
  }
}

/** The UI verdict for the current port state: 'host' = this phone is
 *  hosting (ready to Connect), 'device' = the plug landed the wrong role
 *  (replug), 'nolink' = no cable OR the negotiation deadlocked
 *  (indistinguishable here — the honest copy covers both), 'unknown' = the
 *  read unavailable (the line stays hidden). */
export function describePortRole(status: PortStatus): 'host' | 'device' | 'nolink' | 'unknown' {
  if (!status) return 'unknown';
  if (!status.connected) return 'nolink';
  return status.hostConnected ? 'host' : 'device';
}

// ---------- the root-driven host-role force (2026-12-29, handoff §2-3) ----
// The stock QCOM USB-PD policy engine implements the role force: the
// port_type sysfs file is root-writable and forcing `source` tears down
// the live CC connection and re-negotiates with the attached partner
// (the QCOM port_type_set semantics). `dual` restores the factory DRP
// default — the screen-scoped revert (owner ruling: the force lives ONLY
// while the Root Device screen is open; never a global default change).
export const TYPEC_PORT_TYPE_PATH = '/sys/class/typec/port0/port_type';
export const FORCE_HOST_CMD = `echo source > ${TYPEC_PORT_TYPE_PATH}`;
export const REVERT_PORT_CMD = `echo dual > ${TYPEC_PORT_TYPE_PATH}`;

/** Probe root via `su -c true` — no state change. The first su exec fires
 *  the KernelSU manager prompt (allow once, the grant persists); non-rooted
 *  phones fail fast (false). */
export async function probeRoot(): Promise<boolean> {
  const mod = UsbHostModule();
  if (typeof mod?.runAsRoot !== 'function') return false;
  try {
    return (await mod.runAsRoot('true')) === true;
  } catch {
    return false;
  }
}

/** Force the host role on the LIVE USB-C connection (root required). The
 *  link tears down and re-negotiates by design (any live ADB session to
 *  the target dies with it). */
export async function forceHostRole(): Promise<boolean> {
  const mod = UsbHostModule();
  if (typeof mod?.runAsRoot !== 'function') return false;
  try {
    return (await mod.runAsRoot(FORCE_HOST_CMD)) === true;
  } catch {
    return false;
  }
}

/** Restore the port's factory DRP default (screen-scoped revert, best-
 *  effort — a failed write breaks nothing; reboot resets to DRP anyway). */
export async function revertPortRole(): Promise<boolean> {
  const mod = UsbHostModule();
  if (typeof mod?.runAsRoot !== 'function') return false;
  try {
    return (await mod.runAsRoot(REVERT_PORT_CMD)) === true;
  } catch {
    return false;
  }
}

/** Wait for the sticky USB_STATE broadcast (via readPortStatus, the same
 *  mechanism the role line polls) to settle on 'host' after a force write.
 *  Resolves true on host, false on timeout. */
export async function waitForHostRole(timeoutMs = 6_000, intervalMs = 300): Promise<boolean> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (describePortRole(await readPortStatus()) === 'host') return true;
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
  return false;
}

/** Find the first attached device exposing the requested interface class. */
export async function findUsbTarget(kind: typeof ADB_INTERFACE | typeof FASTBOOT_INTERFACE): Promise<UsbTarget | null> {
  const devices = await listUsbDevices();
  for (const device of devices) {
    const iface = device.interfaces.find((i) => matches(i, kind));
    if (!iface) continue;
    const inEp = iface.endpoints.find((e) => e.dir === 'in');
    const outEp = iface.endpoints.find((e) => e.dir === 'out');
    if (!inEp || !outEp) continue;
    return {
      device,
      iface,
      inEndpoint: inEp.address,
      outEndpoint: outEp.address,
      inMaxPacketSize: inEp.maxPacketSize,
      outMaxPacketSize: outEp.maxPacketSize,
    };
  }
  return null;
}

/** Ensure the permission is granted; false = the user denied the dialog. */
export async function ensurePermission(target: UsbTarget): Promise<boolean> {
  if (await UsbHostModule()?.hasPermission(target.device.id)) return true;
  return (await UsbHostModule()?.requestPermission(target.device.id)) === true;
}

// ---------- the ADB transport (mirrors the yume-chan WebUSB adapter) ------

/** The ADB transport adapter over the native bridge. Packet framing lives
 *  in the library (AdbPacketSerializeStream on write; header parse on
 *  read) — exactly the web adapter's split, byte for byte. */
class RnUsbAdbConnection {
  /** Monotonic claim epoch: the release MUST be bound to the session that
   *  claimed, never the raw device id — the same phone re-attaches with
   *  the SAME id, and a prior session's delayed cleanup RELEASED the
   *  new session's claim from under it (live 2026-12-29 receipts:
   *  session 1 detached, session 2 claimed at 02:37:12, session 1's
   *  dispose fired its release at 02:37:53 → every later bulk died
   *  'claim first' and the identity panel went dead to its buttons). */
  private static claimEpoch = 0;
  private readonly epoch: number;
  private readonly duplex: DuplexStreamFactory<AdbPacketData, Uint8Array | Consumable<Uint8Array>>;
  private readonly readable_: ReadableStream<AdbPacketData>;
  private readonly writable_: ReturnType<RnUsbAdbConnection['buildWritable']>;
  /** Set by the hot-plug detach broadcast — THE ONLY legitimate EOF for
   *  the read loop. A bulkIn timeout means "no data yet", never "gone":
   *  the auth exchange legitimately idles for minutes while the user
   *  reads the RSA prompt, and the pre-fix code closed the stream on the
   *  first 10s timeout (the mid-auth death, 2026-12-29). */
  private detached = false;
  /** One-shot: distinguishes 'claimed but no packet ever crossed' (the
   *  read loop is polling into silence) from a mid-exchange death — the
   *  two failure classes need different fixes. */
  private waitLogged = false;

  constructor(private readonly deviceId: number, private readonly inEndpoint: number, private readonly outEndpoint: number, private readonly outMaxPacketSize: number) {
    this.epoch = ++RnUsbAdbConnection.claimEpoch;
    this.duplex = new DuplexStreamFactory({
      close: async () => {
        // Bound to THIS session: a newer claim on the same device id must
        // survive an older session's cleanup (the epoch guard).
        if (this.epoch === RnUsbAdbConnection.claimEpoch) {
          await UsbHostModule()?.release(this.deviceId);
        }
      },
      dispose: () => {
        detachSubscription?.remove();
        detachSubscription = null;
      },
    });
    const duplex = this.duplex;
    let detachSubscription: { remove(): void } | null = DeviceEventEmitter.addListener('usbHostDetached', (e: { id?: number }) => {
      if (e?.id === this.deviceId) {
        this.detached = true;
        duplex.dispose().catch(() => {});
      }
    });
    this.readable_ = duplex.wrapReadable(
      new ReadableStream(
        {
          pull: async (controller) => {
            const packet = await this.readPacket();
            if (packet) controller.enqueue(packet);
            else controller.close();
          },
        },
        { highWaterMark: 0 }
      )
    );
    this.writable_ = this.buildWritable();
  }

  get readable(): ReadableStream<AdbPacketData> {
    return this.readable_;
  }

  get writable() {
    return this.writable_;
  }

  private buildWritable() {
    const zeroMask = this.outMaxPacketSize - 1;
    return pipeFrom(
      this.duplex.createWritable(
        new MaybeConsumable.WritableStream({
          write: async (chunk: Uint8Array) => {
            const bytes = toLocalUint8Array(chunk);
            usbTrace('out', packetName(bytes), bytes.length);
            await UsbHostModule()?.bulkOut(this.deviceId, this.outEndpoint, base64Encode(bytes), 10_000);
            // USB: a not-full packet signals end-of-transfer. A write whose
            // length is a multiple of the endpoint packet size needs an
            // empty packet so the OS forwards it immediately.
            if (zeroMask > 0 && (bytes.length & zeroMask) === 0) {
              await UsbHostModule()?.bulkOut(this.deviceId, this.outEndpoint, base64Encode(EmptyUint8Array), 10_000);
            }
          },
        })
      ),
      new AdbPacketSerializeStream()
    );
  }

  /** One ADB packet: the 24-byte header, then the payload if any.
   *  A null bulkIn = a poll timeout = "no data yet" — re-issue while
   *  attached; only the detach flag (set by the hot-plug broadcast)
   *  ends the stream. The 250ms poll cadence also keeps the native USB
   *  executor free often enough that a queued write (e.g. the auth
   *  signature) lands within one poll slot of the next tick — the
   *  bridge-deadlock fix's other half. */
  private async readPacket(): Promise<AdbPacketData | null> {
    const usb = UsbHostModule();
    if (!usb || this.detached) return null;
    for (;;) {
      const headerB64 = await usb.bulkIn(this.deviceId, this.inEndpoint, 64, 250);
      if (headerB64 === null || headerB64 === undefined) {
        if (!this.waitLogged) {
          this.waitLogged = true;
          usbTrace('read waiting (250ms polls, no packet yet)');
        }
        if (this.detached) return null;
        continue;
      }
      const headerBytes = base64Decode(headerB64);
      if (headerBytes.byteLength !== 24) continue;
      const header = AdbPacketHeader.deserialize(new Uint8ArrayExactReadable(headerBytes)) as unknown as {
        command: number;
        payloadLength: number;
        magic: number;
      };
      if (header.magic !== (header.command ^ 0xffffffff)) continue;
      if (header.payloadLength !== 0) {
        const payloadB64 = await usb.bulkIn(this.deviceId, this.inEndpoint, header.payloadLength, 250);
        if (payloadB64 === null || payloadB64 === undefined) {
          if (this.detached) return null;
          continue;
        }
        usbTrace('in', packetName(headerBytes), header.payloadLength);
        return { ...header, payload: base64Decode(payloadB64) } as unknown as AdbPacketData;
      }
      usbTrace('in', packetName(headerBytes), 0);
      return { ...header, payload: EmptyUint8Array } as unknown as AdbPacketData;
    }
  }
}

/** AdbDaemonDevice implementation for the RN transport. The library's
 *  AdbDaemonTransport.authenticate consumes {serial, name, connect()}. */
export class RnUsbAdbDevice implements AdbDaemonDevice {
  constructor(private readonly target: UsbTarget) {}

  get serial(): string {
    return this.target.device.name || `usb:${this.target.device.id}`;
  }

  get name(): string | undefined {
    return this.target.device.name || undefined;
  }

  async connect(): Promise<AdbDaemonConnection> {
    usbTrace('claim', this.target.device.id, 'iface', this.target.iface.id);
    await UsbHostModule()?.claimInterface(this.target.device.id, this.target.iface.id);
    usbTrace('claimed');
    const connection = new RnUsbAdbConnection(this.target.device.id, this.target.inEndpoint, this.target.outEndpoint, this.target.outMaxPacketSize);
    return { readable: connection.readable, writable: connection.writable };
  }
}

// ---------- the ADB credential store (native RSA key) ---------------------

class NativeCredentialStore implements AdbCredentialStore {
  async *iterateKeys(): AsyncIterable<AdbPrivateKey> {
    const keys = (await UsbHostModule()?.adbIterateKeys()) ?? [];
    for (const key of keys) {
      yield { buffer: base64Decode(key) };
    }
  }

  async generateKey(): Promise<AdbPrivateKey> {
    const key = await UsbHostModule()?.adbGenerateKey();
    if (!key) throw new Error('ADB key generation unavailable');
    return { buffer: base64Decode(key) };
  }
}

/**
 * The library's AdbSignatureAuthenticator with ONE surgical change: the
 * 2048-bit RSA modexp runs in java.security (AdbCrypto via adbSignToken,
 * milliseconds) instead of the library's pure-JS BigInt rsaSign — which
 * on Hermes exceeded the 10s USB read timeout and killed the auth
 * exchange before the signature ever computed (2026-12-29, paid for live:
 * the Pixel 3's adbd logged token-sent, 10.4s of silence, transport
 * shutdown — no prompt, "Connection closed unexpectedly" on our side).
 * The protocol shape is mirrored exactly: one AUTH SIGNATURE per stored
 * key, return on any non-TOKEN packet.
 */
export const NativeSignatureAuthenticator: AdbAuthenticator = async function* (
  credentialStore: AdbCredentialStore,
  getNextRequest: () => Promise<AdbPacketData>,
): AsyncIterable<AdbPacketData> {
  // One signature attempt per stored key — the library's cadence; the key
  // bytes stay in the native store (adbSignToken reads them).
  for await (const key of credentialStore.iterateKeys()) {
    void key;
    const packet = await getNextRequest();
    if (packet.arg0 !== AdbAuthType.Token) {
      usbTrace('auth', 'non-token packet', packet.arg0);
      return;
    }
    const mod = UsbHostModule();
    if (!mod?.adbSignToken) {
      throw new Error('the native ADB signature bridge (adbSignToken) is unavailable in this build');
    }
    usbTrace('auth', 'token received', packet.payload.length, 'signing (native)');
    const signature = base64Decode(await mod.adbSignToken(base64Encode(packet.payload)));
    usbTrace('auth', 'signature ready', signature.length);
    yield { command: AdbCommand.Auth, arg0: AdbAuthType.Signature, arg1: 0, payload: signature } as AdbPacketData;
  }
};

/** Connect + authenticate to the target in OS mode. The target shows its
 *  RSA "Allow USB debugging" prompt while this runs — the UI explains it
 *  before calling. Resolves the live Adb instance. */
export async function connectAdb(target: UsbTarget): Promise<Adb> {
  const device = new RnUsbAdbDevice(target);
  try {
    const connection = await device.connect();
    // Pre-warm the RSA key OUTSIDE the auth window: the 1-3s Kotlin keygen
    // used to fire inside the exchange (AdbPublicKeyAuthenticator generates
    // when the store is empty), stacking on the signature time against the
    // 10s USB read timeout. Paid for live on the Pixel 3 (2026-12-29).
    usbTrace('prewarm keygen');
    await UsbHostModule()?.adbGenerateKey();
    usbTrace('authenticate start');
    const transport = await AdbDaemonTransport.authenticate({
      serial: device.serial,
      connection,
      credentialStore: new NativeCredentialStore(),
      // The native-signing signature authenticator (see below) + the
      // library's public-key authenticator unchanged (its DER parse is
      // BigInt-cheap; only the modexp was the Hermes killer).
      authenticators: [NativeSignatureAuthenticator, AdbPublicKeyAuthenticator],
    });
    usbTrace('authenticated');
    return new Adb(transport);
  } catch (e) {
    usbTrace('connect failed:', String((e as { message?: string })?.message ?? e));
    throw e;
  }
}

/** One shell command's text output (read-only reads only ride this). */
export async function adbShellText(adb: Adb, command: string): Promise<string> {
  return adb.subprocess.noneProtocol.spawnWaitText(command);
}

// ---------- the identity read (read-only, the web scanner's read set) -----

export type TargetIdentity = {
  model: string;
  device: string;
  manufacturer: string;
  androidVersion: string;
  buildId: string;
  fingerprint: string;
};

/** Parse the `[key]: [value]` getprop dump. Pure so tests cover it. */
export function parseGetprop(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of text.split('\n')) {
    const m = /^\[([^\]]+)\]: \[(.*)\]$/.exec(line.trim());
    if (m) out[m[1]] = m[2];
  }
  return out;
}

export async function readTargetIdentity(adb: Adb): Promise<TargetIdentity> {
  const props = parseGetprop(await adbShellText(adb, 'getprop'));
  const pick = (k: string) => props[k] || 'unknown';
  return {
    model: pick('ro.product.model'),
    device: pick('ro.product.device'),
    manufacturer: pick('ro.product.manufacturer'),
    androidVersion: pick('ro.build.version.release'),
    buildId: pick('ro.build.display.id'),
    fingerprint: pick('ro.build.fingerprint'),
  };
}

// ---------- the fastboot transport (read-only Phase A: getvar only) ------

export type FastbootVars = {
  product?: string;
  unlocked?: string;
  maxDownloadSize?: string;
  bootloaderVersion?: string;
  secure?: string;
  serialno?: string;
  error?: string;
};

/** The fastboot ASCII protocol over the same native bridge. Phase A ships
 *  ONLY `getvar` — the pre-flight identity read. The write commands
 *  (download/flash/flashing unlock) are a later gated phase and are
 *  deliberately absent from this class. */
export class FastbootClient {
  constructor(
    private readonly target: UsbTarget,
    private readonly readTimeoutMs = 10_000
  ) {}

  private async send(text: string): Promise<void> {
    await UsbHostModule()?.bulkOut(this.target.device.id, this.target.outEndpoint, base64Encode(asciiEncode(text)), 10_000);
  }

  /** Read response frames until OKAY/FAIL. INFO lines accumulate into the
   *  returned list; the OKAY frame's OWN payload is captured too — Pixel
   * bootloaders answer getvar with the value riding the OKAY frame itself
   * (fastboot_okay(value), the live 2026-12-29 receipts: six getvars, six
   * bare-OKAY answers, every panel field 'unknown' while the values sat in
   * the discarded payload). A FAIL yields { error } — the caller decides
   * whether that is fatal (getvar on an unknown var FAILs by protocol). */
  private async readUntilDone(timeoutMs?: number): Promise<{ ok: boolean; infos: string[]; okay?: string; error?: string }> {
    const deadline = Date.now() + (timeoutMs ?? this.readTimeoutMs);
    const infos: string[] = [];
    for (;;) {
      if (Date.now() > deadline) return { ok: false, infos, error: 'timeout' };
      const b64 = await UsbHostModule()?.bulkIn(this.target.device.id, this.target.inEndpoint, this.target.inMaxPacketSize, 5_000);
      if (b64 === null || b64 === undefined) continue;
      const bytes = base64Decode(b64);
      if (bytes.byteLength < 4) continue;
      const tag = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
      const payload = asciiDecode(bytes.subarray(4));
      if (tag === 'INFO') {
        infos.push(payload);
      } else if (tag === 'OKAY') {
        return { ok: true, infos, okay: payload.trim() };
      } else if (tag === 'FAIL') {
        return { ok: false, infos, error: payload.trim() || 'fastboot FAIL' };
      }
      // DATA and others are write-path tags; Phase A never receives them.
    }
  }

  /** One getvar: getvar:<name> → the INFO payload "name: value" (or
   *  FAIL for unknown vars — returned as undefined). Pixel bootloaders
   *  also answer with the value riding the OKAY frame's own payload —
   *  both shapes are read. */
  async getvar(name: string): Promise<string | undefined> {
    usbTrace('fb', 'getvar', name);
    await this.send(`getvar:${name}`);
    const result = await this.readUntilDone();
    usbTrace('fb', 'getvar', name, '→', result.ok ? 'OKAY' : `FAIL(${result.error})`, JSON.stringify({ infos: result.infos, okay: result.okay }));
    for (const line of result.infos) {
      const m = /^\s*([A-Za-z0-9_.-]+):\s*(.*)$/.exec(line);
      if (m && m[1] === name) return m[2];
    }
    if (result.ok) {
      // The OKAY-payload shape (Pixel bootloaders): either the bare value
      // or a 'name: value' line riding the OKAY frame.
      const okay = result.okay ?? '';
      const named = /^\s*([A-Za-z0-9_.-]+):\s*(.*)$/.exec(okay);
      if (named && named[1] === name) return named[2];
      if (okay) return okay.replace(/\s+/g, ' ').trim() || undefined;
      // A value split across INFO frames: join + collapse the frame
      // boundaries into one readable string (the frames each end with
      // their own spacing).
      return result.infos.join(' ').replace(/\s+/g, ' ').trim() || undefined;
    }
    return undefined;
  }

  /** The pre-flight identity suite. Every var is a pure read; missing
   *  vars stay undefined and render "unknown" — never a guessed value. */
  async preflight(): Promise<FastbootVars> {
    const out: FastbootVars = {};
    const vars: [keyof FastbootVars, string][] = [
      ['product', 'product'],
      ['unlocked', 'unlocked'],
      ['maxDownloadSize', 'max-download-size'],
      ['bootloaderVersion', 'version-bootloader'],
      ['secure', 'secure'],
      ['serialno', 'serialno'],
    ];
    for (const [key, name] of vars) {
      const value = await this.getvar(name);
      if (value !== undefined) (out as Record<string, unknown>)[key] = value;
    }
    return out;
  }
}

/** Connect to the target in bootloader mode: find the fastboot interface,
 *  ensure its (fresh) USB permission, claim it. The caller re-runs this
 *  after `adb reboot bootloader` — the device re-enumerates. */
export async function connectFastboot(): Promise<FastbootClient | null> {
  const target = await findUsbTarget(FASTBOOT_INTERFACE);
  if (!target) { usbTrace('fb', 'no fastboot-interface device found'); return null; }
  if (!(await ensurePermission(target))) { usbTrace('fb', 'permission denied'); return null; }
  usbTrace('fb', 'claim', target.device.id);
  await UsbHostModule()?.claimInterface(target.device.id, target.iface.id);
  usbTrace('fb', 'claimed — connected');
  return new FastbootClient(target);
}

/** Subscribe to the hot-plug events; returns an unsubscribe. */
export function watchUsbEvents(onEvent: (kind: 'attached' | 'detached') => void): () => void {
  const sub = DeviceEventEmitter.addListener('usbHostAttached', () => onEvent('attached'));
  const sub2 = DeviceEventEmitter.addListener('usbHostDetached', () => onEvent('detached'));
  // eslint-disable-next-line no-void -- fire-and-forget subscribe
  void UsbHostModule()?.startWatching();
  return () => {
    sub.remove();
    sub2.remove();
  };
}

/** Feature guard: the native module exists on this build. */
export function usbHostAvailable(): boolean {
  return typeof UsbHostModule()?.listDevices === 'function';
}
