/**
 * Pure-logic tests for usb-host.ts (the two-device rooting engine, JS
 * half): the base64 wire codec, the getprop parser, the USB interface
 * discovery (ADB 0xFF/0x42/0x01 vs fastboot 0xFF/0x42/0x03), the
 * fastboot getvar framing (INFO/OKAY/FAIL), and the preflight suite —
 * all against a fully mocked UsbHostModule native bridge. No USB
 * hardware; the native side is exercised by the on-device review.
 */

/* eslint-disable no-bitwise -- the frame builders assert on the exact
   protocol byte values; the bit ops are the assertions. */
import { NativeModules } from 'react-native';

import { AdbAuthType, AdbCommand } from '@yume-chan/adb';
import type { AdbCredentialStore, AdbPacketData, AdbPrivateKey } from '@yume-chan/adb';

import {
  ADB_INTERFACE,
  FASTBOOT_INTERFACE,
  FastbootClient,
  NativeSignatureAuthenticator,
  base64Decode,
  base64Encode,
  connectFastboot,
  FORCE_HOST_CMD,
  REVERT_PORT_CMD,
  TYPEC_PORT_TYPE_PATH,
  describePortRole,
  ensurePermission,
  findUsbTarget,
  forceHostRole,
  parseGetprop,
  probeRoot,
  revertPortRole,
  usbHostAvailable,
  waitForHostRole,
  type FastbootVars,
  type PortStatus,
  type UsbDeviceInfo,
} from '../usb-host';

// The native bridge mock — one device shape per test.
type BulkScript = { out?: string[]; in?: (string | null)[] };

function makeDevice(id: number, protocol: number): UsbDeviceInfo {
  return {
    id,
    vid: 0x18d1,
    pid: 0x4ee7,
    name: 'Pixel 5',
    interfaces: [
      {
        id: 0,
        class: 0xff,
        subclass: 0x42,
        protocol,
        endpoints: [
          { address: 0x81, dir: 'in', maxPacketSize: 64 },
          { address: 0x01, dir: 'out', maxPacketSize: 64 },
        ],
      },
    ],
  };
}

function installNative(
  devices: UsbDeviceInfo[],
  script: BulkScript = {},
  opts: {
    permission?: boolean;
    root?: (cmd: string) => boolean | Promise<boolean>;
    portStatus?: () => string | null;
  } = {}
) {
  const sent: string[] = [];
  const rootCalls: string[] = [];
  let inIndex = 0;
  NativeModules.UsbHostModule = {
    listDevices: async () => devices.map((d) => JSON.stringify(d)),
    getPortStatus: async () => (opts.portStatus ? opts.portStatus() : null),
    runAsRoot: async (cmd: string) => {
      rootCalls.push(cmd);
      return opts.root ? await opts.root(cmd) : false;
    },
    hasPermission: async () => opts.permission ?? true,
    requestPermission: async () => opts.permission ?? true,
    claimInterface: async () => true,
    bulkIn: async () => (script.in ? script.in[inIndex++] ?? null : null),
    bulkOut: async (_id: number, _ep: number, data: string) => {
      sent.push(data);
      return 0;
    },
    release: async () => true,
    adbGenerateKey: async () => 'AAECAw==',
    adbIterateKeys: async () => ['AAECAw=='],
    adbSignToken: async (tokenB64: string) => tokenB64,
    startWatching: async () => true,
  } as never;
  return { sent, rootCalls };
}

beforeEach(() => {
  installNative([]);
});

describe('base64 wire codec', () => {
  it('round-trips arbitrary bytes', () => {
    for (const len of [0, 1, 2, 3, 4, 63, 64, 65, 100]) {
      const bytes = new Uint8Array(len).map((_, i) => (i * 37 + 11) & 0xff);
      expect(base64Decode(base64Encode(bytes))).toEqual(bytes);
    }
  });

  it('matches the known-standard encoding vector', () => {
    // The classic RFC 4648 test vectors; if these drift, the native bridge
    // (which uses Android's Base64.NO_WRAP) no longer agrees with the JS
    // codec on the same bytes.
    expect(base64Encode(new Uint8Array([102, 111, 111]))).toBe('Zm9v');
    expect(base64Encode(new Uint8Array([102, 111, 111, 98, 97, 114]))).toBe('Zm9vYmFy');
    expect(Array.from(base64Decode('Zm9vYmFy'))).toEqual([102, 111, 111, 98, 97, 114]);
  });
});

describe('parseGetprop', () => {
  it('parses the [key]: [value] dump shape', () => {
    const props = parseGetprop("[ro.product.model]: [Pixel 5]\n[ro.product.device]: [redfin]\n");
    expect(props['ro.product.model']).toBe('Pixel 5');
    expect(props['ro.product.device']).toBe('redfin');
  });

  it('skips non-prop lines and keeps empty values', () => {
    const props = parseGetprop('## start\n[ro.boot.verifiedbootstate]: [orange]\n[]: [x]\nnoise\n');
    expect(props['ro.boot.verifiedbootstate']).toBe('orange');
    expect(Object.keys(props)).toHaveLength(1);
  });
});

describe('USB target discovery', () => {
  it('finds the ADB interface and its endpoints', async () => {
    installNative([makeDevice(7, 0x01)]);
    const target = await findUsbTarget(ADB_INTERFACE);
    expect(target).not.toBeNull();
    expect(target?.device.id).toBe(7);
    expect(target?.inEndpoint).toBe(0x81);
    expect(target?.outEndpoint).toBe(0x01);
    expect(target?.inMaxPacketSize).toBe(64);
  });

  it('does not mistake a fastboot interface for ADB', async () => {
    installNative([makeDevice(9, 0x03)]);
    expect(await findUsbTarget(ADB_INTERFACE)).toBeNull();
  });

  it('reports the module unavailable when the native side is missing', () => {
    (NativeModules as Record<string, unknown>).UsbHostModule = undefined;
    expect(usbHostAvailable()).toBe(false);
  });

  it('surfaces a denied permission dialog', async () => {
    installNative([makeDevice(7, 0x01)], {}, { permission: false });
    const target = await findUsbTarget(ADB_INTERFACE);
    expect(target).not.toBeNull();
    expect(await ensurePermission(target!)).toBe(false);
  });
});

describe('fastboot getvar framing', () => {
  it('parses INFO name/value lines and terminates on OKAY', async () => {
    const { sent } = installNative([makeDevice(9, 0x03)], {
      in: [b64Frame('INFOproduct: redfin'), b64Frame('OKAY')],
    });
    const client = await connectFastboot();
    expect(client).not.toBeNull();
    await expect(client!.getvar('product')).resolves.toBe('redfin');
    // One command frame on the wire: "getvar:product"
    expect(sent).toHaveLength(1);
    expect(decodeAscii(sent[0])).toBe('getvar:product');
  });

  it('returns undefined for a FAIL (unknown var)', async () => {
    installNative([makeDevice(9, 0x03)], {
      in: [b64Frame('FAILUnknown variable')],
    });
    const client = await connectFastboot();
    await expect(client!.getvar('nosuchvar')).resolves.toBeUndefined();
  });

  it('accumulates multi-frame INFO payloads', async () => {
    installNative([makeDevice(9, 0x03)], {
      in: [b64Frame('INFO(Recovery) is '), b64Frame('INFOyes'), b64Frame('OKAY')],
    });
    const client = await connectFastboot();
    const value = await client!.getvar('unlocked');
    // The joined frames carry "unlocked: yes" per the bootloader's
    // multi-line style; the suite must never guess a value the wire
    // did not send.
    expect(value).toBe('(Recovery) is yes');
  });

  it('THE PIXEL SHAPE: reads the value riding the OKAY frame itself (bare payload)', async () => {
    // Pixel bootloaders answer getvar with fastboot_okay(value) — the
    // value rides the OKAY frame's own payload (live 2026-12-29: six
    // getvars, six bare-OKAY answers, every panel field 'unknown'
    // because the old parser discarded the payload).
    installNative([makeDevice(9, 0x03)], {
      in: [b64Frame('OKAYblueline')],
    });
    const client = await connectFastboot();
    await expect(client!.getvar('product')).resolves.toBe('blueline');
  });

  it('THE PIXEL SHAPE (named): reads a "name: value" line riding the OKAY frame', async () => {
    installNative([makeDevice(9, 0x03)], {
      in: [b64Frame('OKAYproduct: blueline')],
    });
    const client = await connectFastboot();
    await expect(client!.getvar('product')).resolves.toBe('blueline');
  });
});

describe('the preflight suite', () => {
  it('reads every var as a pure read and keeps missing ones out', async () => {
    installNative([makeDevice(9, 0x03)], {
      in: [
        b64Frame('INFOproduct: redfin'),
        b64Frame('OKAY'),
        b64Frame('INFOunlocked: yes'),
        b64Frame('OKAY'),
        // A FAIL terminates the sequence — the real bootloader sends no
        // OKAY after FAIL; the mock must match the protocol, not the
        // habit of pairing every frame.
        b64Frame('FAILUnknown variable'),
        b64Frame('FAILUnknown variable'),
        b64Frame('INFOsecure: yes'),
        b64Frame('OKAY'),
        b64Frame('INFOserialno: 0C151FDD400648'),
        b64Frame('OKAY'),
      ],
    });
    const client = await connectFastboot();
    const vars: FastbootVars = await client!.preflight();
    expect(vars.product).toBe('redfin');
    expect(vars.unlocked).toBe('yes');
    expect(vars.secure).toBe('yes');
    expect(vars.serialno).toBe('0C151FDD400648');
    // The bootloader's FAIL for max-download-size/version-bootloader on
    // this unit means unknown — the fields stay absent, never guessed.
    expect(vars.maxDownloadSize).toBeUndefined();
    expect(vars.bootloaderVersion).toBeUndefined();
  });

  it('times out cleanly when the bootloader stops answering', async () => {
    // Every read returns null (device gone) — the client must terminate
    // through the deadline, not hang. The read timeout is injectable on
    // the client, so the suite proves the path in 100 ms, not the
    // 10-second production deadline.
    installNative([makeDevice(9, 0x03)], { in: [] });
    const target = await findUsbTarget(FASTBOOT_INTERFACE);
    const client = new FastbootClient(target!, 100);
    await expect(client.getvar('product')).resolves.toBeUndefined();
  });
});

describe('the native-signing ADB authenticator (the Hermes 10s-stall fix)', () => {
  const tokenPacket: AdbPacketData = {
    command: AdbCommand.Auth,
    arg0: AdbAuthType.Token,
    arg1: 0,
    payload: new Uint8Array(20).map((_, i) => i + 1),
  } as AdbPacketData;

  const oneKeyStore = (): AdbCredentialStore => ({
    async *iterateKeys(): AsyncIterable<AdbPrivateKey> {
      yield { buffer: new Uint8Array(8) };
    },
    async generateKey(): Promise<AdbPrivateKey> {
      return { buffer: new Uint8Array(8) };
    },
  });

  it('yields AUTH SIGNATURE carrying the native signature bytes, command-for-command with the library flow', async () => {
    installNative([]);
    const sent: string[] = [];
    NativeModules.UsbHostModule.adbSignToken = async (tokenB64: string) => {
      sent.push(tokenB64);
      return base64Encode(new Uint8Array(256).fill(0xab));
    };
    const gen = NativeSignatureAuthenticator(oneKeyStore(), async () => tokenPacket);
    const out: AdbPacketData[] = [];
    for await (const packet of gen) out.push(packet);

    // Exactly one signature for the one stored key, and the native side
    // received the 20-byte token over the base64 wire.
    expect(out).toHaveLength(1);
    expect(sent).toHaveLength(1);
    expect(sent[0]).toBe(base64Encode(tokenPacket.payload));
    expect(out[0].command).toBe(AdbCommand.Auth);
    expect(out[0].arg0).toBe(AdbAuthType.Signature);
    expect(out[0].payload).toEqual(new Uint8Array(256).fill(0xab));
  });

  it('returns without yielding on any non-TOKEN packet (the library contract)', async () => {
    installNative([]);
    const gen = NativeSignatureAuthenticator(oneKeyStore(), async () => ({
      ...tokenPacket,
      arg0: AdbAuthType.Signature,
    } as AdbPacketData));
    const out: AdbPacketData[] = [];
    for await (const packet of gen) out.push(packet);
    expect(out).toHaveLength(0);
  });

  it('throws when the native bridge lacks adbSignToken (the unavailable-build guard)', async () => {
    installNative([]);
    delete (NativeModules.UsbHostModule as Record<string, unknown>).adbSignToken;
    const gen = NativeSignatureAuthenticator(oneKeyStore(), async () => tokenPacket);
    await expect(async () => {
      for await (const _packet of gen) void _packet;
    }).rejects.toThrow('adbSignToken');
  });
});


/** Encode one fastboot frame (tag + payload) as the bridge's base64. */
function b64Frame(tagAndPayload: string): string {
  const bytes = new Uint8Array(tagAndPayload.length);
  for (let i = 0; i < tagAndPayload.length; i++) bytes[i] = tagAndPayload.charCodeAt(i) & 0xff;
  return base64Encode(bytes);
}

function decodeAscii(b64: string): string {
  const bytes = base64Decode(b64);
  let out = '';
  for (let i = 0; i < bytes.length; i++) out += String.fromCharCode(bytes[i]);
  return out;
}

// ---------- the USB-C role verdict (the 2026-12-29 per-plug coin toss) ----
// The phone-to-phone host role is negotiated PER PLUG (two dual-role
// phones both preferring the device role: measured live, one plug = full
// auth, others = zero link events). The idle panel reads the live port
// status and names the state; this pins the verdict mapping.

describe('describePortRole (the per-plug host-role verdict)', () => {
  it('null status (read unavailable) => unknown — the role line stays hidden', () => {
    expect(describePortRole(null)).toBe('unknown');
  });

  it('port present but not connected => nolink (covers both no-cable and the deadlocked negotiation)', () => {
    const s: PortStatus = { connected: false, hostConnected: false, powerRole: 'none' };
    expect(describePortRole(s)).toBe('nolink');
  });

  it('connected but not hosting => device (the replug guidance state — e.g. this phone cabled to a laptop)', () => {
    const s: PortStatus = { connected: true, hostConnected: false, powerRole: 'sink' };
    expect(describePortRole(s)).toBe('device');
  });

  it('connected and hosting => host (ready to Connect)', () => {
    const s: PortStatus = { connected: true, hostConnected: true, powerRole: 'source' };
    expect(describePortRole(s)).toBe('host');
  });
});

// ---------- the root-driven host-role force (2026-12-29 handoff) ----------
// The stock QCOM USB-PD policy engine implements the force via the
// root-writable port_type sysfs file; the JS half probes root with a
// state-free `su -c true`, writes `source` on the one-tap force, restores
// `dual` on screen exit (best-effort), and waits on the sticky USB_STATE
// read for the flip to HOST.

describe('the force-host helpers (root probe + the port_type writes)', () => {
  it('probes root with a state-free `su -c true`', async () => {
    const { rootCalls } = installNative([], {}, { root: () => true });
    await expect(probeRoot()).resolves.toBe(true);
    expect(rootCalls).toEqual(['true']);
  });

  it('probe denied / missing native module => false', async () => {
    installNative([], {}, { root: () => false });
    await expect(probeRoot()).resolves.toBe(false);
    NativeModules.UsbHostModule = {} as never;
    await expect(probeRoot()).resolves.toBe(false);
  });

  it('force writes `echo source` to the typec port_type file', async () => {
    const { rootCalls } = installNative([], {}, { root: () => true });
    await expect(forceHostRole()).resolves.toBe(true);
    expect(TYPEC_PORT_TYPE_PATH).toBe('/sys/class/typec/port0/port_type');
    expect(FORCE_HOST_CMD).toBe('echo source > /sys/class/typec/port0/port_type');
    expect(rootCalls).toEqual([FORCE_HOST_CMD]);
  });

  it('revert writes `echo dual` (the screen-scoped factory default)', async () => {
    const { rootCalls } = installNative([], {}, { root: () => true });
    await expect(revertPortRole()).resolves.toBe(true);
    expect(REVERT_PORT_CMD).toBe('echo dual > /sys/class/typec/port0/port_type');
    expect(rootCalls).toEqual([REVERT_PORT_CMD]);
  });

  it('a failed write resolves false (never throws)', async () => {
    installNative([], {}, { root: () => false });
    await expect(forceHostRole()).resolves.toBe(false);
    await expect(revertPortRole()).resolves.toBe(false);
  });

  it('waitForHostRole resolves true once the USB_STATE read flips to host', async () => {
    let n = 0;
    const statuses = [
      JSON.stringify({ connected: true, hostConnected: false, powerRole: 'sink' }),
      JSON.stringify({ connected: true, hostConnected: true, powerRole: 'source' }),
    ];
    installNative([], {}, { portStatus: () => statuses[Math.min(n++, statuses.length - 1)] });
    await expect(waitForHostRole(1000, 5)).resolves.toBe(true);
  });

  it('waitForHostRole resolves false on timeout (stays CLIENT)', async () => {
    installNative(
      [],
      {},
      { portStatus: () => JSON.stringify({ connected: true, hostConnected: false, powerRole: 'sink' }) }
    );
    await expect(waitForHostRole(60, 10)).resolves.toBe(false);
  });
});
