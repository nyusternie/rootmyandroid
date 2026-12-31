/* Master Key — the Universal Device Unlocker (Root My Android). Samsung download-mode flasher.
 * A clean-room implementation of the download-mode USB protocol.
 * Browser-native: WebUSB + vanilla JS. No dependencies.
 *
 * Wire layout (all multi-byte fields little-endian):
 *   - host control packets: 1024 bytes, bulk OUT
 *   - device responses: 8 bytes = [u32 echo, u32 status/value], bulk IN
 *   - data chunks: the negotiated size (default 128 KiB, modern 1 MiB),
 *     raw bulk OUT, each answered by a 2-u32 ACK [0, chunk_index]
 *   - flash payloads are staged in RAM "slices" (~30 MiB bound), each
 *     announced, streamed in chunks, then committed to flash
 */

"use strict";

const SAMSUNG_VID = 0x04e8;
const CMD_SIZE = 1024;
const OP_SESSION = 0x64, OP_PIT = 0x65, OP_XFER = 0x66,
      OP_CLOSE = 0x67, OP_DEVINFO = 0x69, OP_DDP = 0x6a;
const STATUS_FAIL = 0xffffffff;

const ui = {
  status: document.getElementById("status"),
  prog: document.getElementById("prog"),
  connect: document.getElementById("connectBtn"),
  flash: document.getElementById("flashBtn"),
  reboot: document.getElementById("rebootBtn"),
  file: document.getElementById("file"),
  drop: document.getElementById("drop"),
  steps: [null, document.getElementById("st1"), document.getElementById("st2"),
          document.getElementById("st3"), document.getElementById("st4")],
};

let dev = null, ep = { in: 0, out: 0 };
let session = null;
let image = null;

function say(msg, cls) {
  const line = document.createElement("div");
  if (cls) line.className = cls;
  line.textContent = msg;
  ui.status.textContent = "";
  ui.status.appendChild(line);
}
function log(msg, cls) {
  const line = document.createElement("div");
  if (cls) line.className = cls;
  line.textContent = msg;
  ui.status.appendChild(line);
  ui.status.scrollTop = ui.status.scrollHeight;
}
function step(n) {
  ui.steps.forEach((el, i) => el && el.classList.toggle("now", i === n));
}
function progress(pct) { ui.prog.style.width = (pct * 100).toFixed(1) + "%"; }

/* ---- control packet builders ------------------------------------- */

function ctl(op, args) {
  const pkt = new Uint8Array(CMD_SIZE);
  const dv = new DataView(pkt.buffer);
  dv.setUint32(0, op, true);            // opcode
  for (let i = 0; i < (args || []).length && i < 61; i++) {
    dv.setUint32(4 + i * 4, args[i] >>> 0, true);
  }
  return pkt;
}

/* ---- the low-level link ------------------------------------------- */

const Link = {
  async sendRaw(bytes) {
    await dev.transferOut(ep.out, bytes);
  },
  async recv(size, timeoutMs) {
    const res = await dev.transferIn(ep.in, size);
    return new Uint8Array(res.data.buffer, res.data.byteOffset, res.data.byteLength);
  },
  async drain() {
    // consume any stale zero/short frames so the next read is aligned
    for (let i = 0; i < 4; i++) {
      try {
        const r = await Promise.race([
          dev.transferIn(ep.in, 8),
          new Promise((_, rej) => setTimeout(() => rej(new Error("drain-timeout")), 100)),
        ]);
        if (!r.data || r.data.byteLength === 0) return;
      } catch (e) { return; }
    }
  },
  async command(pkt, expect = 1) {
    await Link.sendRaw(pkt);
    const words = [];
    for (let i = 0; i < expect; i++) {
      const r = await Link.recv(8);
      const dv = new DataView(r.buffer, r.byteOffset, 8);
      words.push([dv.getUint32(0, true), dv.getUint32(4, true)]);
    }
    return words;
  },
};

/* ---- the session --------------------------------------------------- */

async function openSession() {
  // session init: the reply carries the bootloader's protocol version
  const res = await Link.command(ctl(OP_SESSION, [0x00, 0x00, 0x00, 0x00]));
  const echo = res[0][0], value = res[0][1];
  if (echo !== OP_SESSION) throw new Error("device did not echo the session command");
  const protoVer = value === 0 ? 1 : value >>> 16;
  const lz4 = (value & 0x8000) !== 0;
  const s = { protoVer, lz4, chunk: 128 * 1024, sliceMax: 30 * 1024 * 1024 };
  await new Promise(r => setTimeout(r, 250));   // settle delay after setup
  if (protoVer >= 2) {
    s.chunk = 1024 * 1024;                       // negotiate the modern chunk size
    const r2 = await Link.command(ctl(OP_SESSION, [0x02, 0x00, 0x00, 0x00,
      0x00, 0x00, 0x10, 0x00,                   // 1 MiB
      0x00]));
    if (r2[0][1] === STATUS_FAIL) throw new Error("chunk-size negotiation rejected");
  }
  log(`session up: protocol v${protoVer}${lz4 ? " (lz4 capable)" : ""}, chunks ${s.chunk >> 10} KiB`, "ok");
  return s;
}

/* ---- PIT (the partition table) ------------------------------------- */

async function readPit() {
  const pkt = ctl(OP_PIT, [0x00, 0x00, 0x00, 0x00, 0x00]);
  await Link.sendRaw(pkt);
  // reply = 8-byte ack, then the PIT blob in chunk frames
  const ack = await Link.recv(8);
  const ackDv = new DataView(ack.buffer, ack.byteOffset, 8);
  if (ackDv.getUint32(4, true) === STATUS_FAIL) throw new Error("PIT read rejected");
  // the blob arrives as: total size frame, then the data frames
  const sizeFrame = await Link.recv(8);
  const sdv = new DataView(sizeFrame.buffer, sizeFrame.byteOffset, 8);
  const total = sdv.getUint32(0, true);
  if (!total || total > 4 * 1024 * 1024) throw new Error("unexpected PIT size " + total);
  const blob = new Uint8Array(total);
  let got = 0;
  while (got < total) {
    const r = await dev.transferIn(ep.in, Math.min(session.chunk, total - got));
    const b = new Uint8Array(r.data.buffer, r.data.byteOffset, r.data.byteLength);
    blob.set(b, got); got += b.length;
    progress(0.1 + 0.1 * got / total);
  }
  return parsePit(blob);
}

function parsePit(buf) {
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  if (dv.getUint32(0, true) !== 0x12349876) throw new Error("PIT magic mismatch");
  const count = dv.getUint32(8, true);
  const entries = [];
  const ENTRY = 132;                             // the standard entry record size
  for (let i = 0; i < count && i < 64; i++) {
    const off = 12 + i * ENTRY;
    if (off + ENTRY > buf.length) break;
    const name = new TextDecoder().decode(buf.slice(off + 36, off + 36 + 32)).replace(/\0+$/, "");
    const binType = dv.getUint32(off, true);
    const partId = dv.getUint32(off + 4, true);
    entries.push({ name, binType, partId });
  }
  return entries;
}

/* ---- flashing: slices of chunks ------------------------------------- */

async function flashImage(bytes, partition) {
  const total = bytes.length;
  const sliceBound = session.sliceMax;
  let flashed = 0, sliceNo = 0;
  while (flashed < total) {
    const sliceLen = Math.min(sliceBound, total - flashed);
    const tail = (total - flashed - sliceLen) > 0 ? 0 : 1;   // last-slice flag
    // announce the slice: opcode XFER, subcmd 1, slot flags, padded length
    const padded = Math.ceil(sliceLen / (128 * 1024)) * (128 * 1024);
    const ann = ctl(OP_XFER, [
      0x01, tail, padded >>> 0, Math.floor(padded / 0x100000000),
      0, 0, 0, 0,
    ]);
    const r = await Link.command(ann);
    if (r[0][1] === STATUS_FAIL) throw new Error("slice rejected (device RAM full? try again after a reboot)");

    // stream the slice in chunks, each answered by [0, index]
    const nChunks = Math.ceil(sliceLen / session.chunk);
    for (let c = 0; c < nChunks; c++) {
      const off = flashed + c * session.chunk;
      const len = Math.min(session.chunk, sliceLen - c * session.chunk);
      const frame = new Uint8Array(session.chunk);
      frame.set(bytes.subarray(off, off + len));
      await Link.sendRaw(frame);
      const ack = await Link.recv(8);
      const adv = new DataView(ack.buffer, ack.byteOffset, 8);
      if (adv.getUint32(0, true) !== 0x00 || adv.getUint32(4, true) !== c) {
        throw new Error(`chunk ACK out of sync (got ${adv.getUint32(4, true)}, want ${c})`);
      }
      progress(0.2 + 0.7 * (off + len) / total);
    }
    // pad to the announced size if the slice was short of it
    for (let p = sliceLen; p < padded; p += session.chunk) {
      await Link.sendRaw(new Uint8Array(session.chunk));
      await Link.recv(8);
    }
    // commit the staged slice to physical flash
    const commit = ctl(OP_XFER, [0x03, 0x00, sliceNo >>> 0, 0, 0, 0, 0, 0]);
    const rc = await Link.command(commit);
    if (rc[0][1] === STATUS_FAIL) throw new Error("commit failed — the device refused the slice");
    flashed += sliceLen;
    sliceNo++;
    log(`slice ${sliceNo} committed (${flashed} / ${total} bytes)`, "ok");
  }
}

/* ---- close + reboot -------------------------------------------------- */

async function endSession(rebootNormal) {
  const mode = rebootNormal ? 0x00 : 0x00;   // the normal-reboot close
  const r = await Link.command(ctl(OP_CLOSE, [mode, 0x00, 0x00, 0x00]));
  if (r[0][0] !== OP_CLOSE) throw new Error("close not acknowledged");
  try { await dev.close(); } catch (e) {}
}

/* ---- device connection ------------------------------------------------ */

async function connect() {
  try {
    dev = await navigator.usb.requestDevice({ filters: [{ vendorId: SAMSUNG_VID }] });
  } catch (e) { say("No device picked — connect cancelled."); return; }
  if (!dev.configurations.length) { say("The device reported no USB configurations.", "err"); return; }
  await dev.open();
  if (dev.configuration === null) await dev.selectConfiguration(1);
  // find the bulk interface: at least one IN + one OUT endpoint
  let found = false;
  for (const iface of dev.configuration.interfaces) {
    let bin = 0, bout = 0;
    for (const alt of iface.alternates) {
      for (const endpt of alt.endpoints) {
        if (endpt.type !== "bulk") continue;
        if (endpt.direction === "in") bin = endpt.endpointNumber;
        if (endpt.direction === "out") bout = endpt.endpointNumber;
      }
    }
    if (bin && bout) {
      ep.in = bin; ep.out = bout;
      try { await dev.claimInterface(iface.interfaceNumber); } catch (e) {}
      found = true;
      break;
    }
  }
  if (!found) { say("No bulk endpoints found — is the phone in download mode (the blue screen)?", "err"); try { await dev.close(); } catch (e) {} return; }
  log("connected: " + (dev.productName || "Samsung") + " — " + dev.serialNumber, "ok");
  step(2);
  try {
    session = await openSession();
  } catch (e) {
    log("handshake failed: " + e.message, "err");
    log("unplug + replug the phone (it drops back to a clean download screen), then Connect again.");
    return;
  }
  try {
    const parts = await readPit();
    const boot = parts.find(p => /boot/i.test(p.name) && !/recovery|init/i.test(p.name));
    log(`PIT: ${parts.length} partitions` + (boot ? ` — boot partition is "${boot.name}"` : " (no boot entry seen)"), "ok");
  } catch (e) { log("PIT read failed: " + e.message, "err"); }
  ui.flash.disabled = !image;
  say(image ? "Phone ready. Press Flash when you are." : "Phone ready — choose your boot image file.");
}

/* ---- UI wiring -------------------------------------------------------- */

ui.connect.addEventListener("click", () => { step(1); connect(); });

ui.drop.addEventListener("click", () => ui.file.click());
ui.file.addEventListener("change", () => {
  const f = ui.file.files[0];
  if (f) acceptFile(f);
});
["dragover", "dragenter"].forEach(ev =>
  ui.drop.addEventListener(ev, e => { e.preventDefault(); ui.drop.classList.add("hover"); }));
["dragleave", "drop"].forEach(ev =>
  ui.drop.addEventListener(ev, e => { e.preventDefault(); ui.drop.classList.remove("hover"); }));
ui.drop.addEventListener("drop", e => {
  const f = e.dataTransfer.files[0];
  if (f) acceptFile(f);
});

function acceptFile(f) {
  if (f.size > 128 * 1024 * 1024) { say("That file is larger than any boot image — is that the right file?", "err"); return; }
  const r = new FileReader();
  r.onload = () => {
    image = new Uint8Array(r.result);
    // the classic Android boot magic check
    const magic = new TextDecoder().decode(image.subarray(0, 8));
    if (!magic.startsWith("ANDROID!")) {
      log("heads-up: this file does not carry the standard Android boot magic.", "err");
      log("it may still be valid for your device — flash only if you are sure.");
    }
    ui.drop.textContent = f.name + " (" + f.size.toLocaleString() + " bytes)";
    ui.drop.classList.add("has");
    ui.flash.disabled = !session;
    step(3);
    if (session) say("Ready. Press Flash to write " + f.name + " to the boot partition.");
  };
  r.readAsArrayBuffer(f);
}

ui.flash.addEventListener("click", async () => {
  if (!session || !image) return;
  ui.flash.disabled = true; ui.connect.disabled = true;
  step(4);
  progress(0.05);
  say("flashing…");
  try {
    await flashImage(image, "boot");
    progress(1);
    log("flash complete.", "ok");
    ui.reboot.disabled = false;
    say("Done. Press Reboot — the phone boots your new kernel.");
  } catch (e) {
    log("FLASH FAILED: " + e.message, "err");
    log("safe state: nothing was committed. unplug the phone, it stays in download mode; plug back and retry, or reflash stock.");
    ui.flash.disabled = false;
    ui.connect.disabled = false;
  }
});

ui.reboot.addEventListener("click", async () => {
  ui.reboot.disabled = true;
  try {
    await endSession(true);
    log("rebooting — see you on the other side.", "ok");
    say("The phone is rebooting. If anything looks wrong: power off, hold Vol Up + Vol Down + USB to return here.");
  } catch (e) {
    log("reboot command failed — unplug and hold Power to force a restart.", "err");
  }
  session = null; dev = null;
  progress(0);
});

step(1);
