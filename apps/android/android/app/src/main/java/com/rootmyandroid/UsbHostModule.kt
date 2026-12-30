// apps/android/android/app/src/main/java/com/rootmyandroid/UsbHostModule.kt
package com.rootmyandroid

// The two-device rooting engine, native half. This phone becomes a USB
// HOST driving a second phone's full rooting journey: the ADB transport
// (the target in OS mode) and the fastboot transport (the target in
// bootloader mode). The JS half (apps/android/usb-host.ts) owns the
// protocol layers — the yume-chan ADB stack for OS mode, our own
// fastboot framing for bootloader mode. This module exposes ONLY the
// USB primitives + the ADB RSA key store; it decides nothing.
//
// USB host facts this implements (platform-documented, verified class):
//   - android.hardware.usb.UsbManager in HOST mode is unprivileged: every
//     device access needs one runtime grant (the system's own USB
//     permission dialog, requested via ACTION_USB_PERMISSION). No root,
//     no special app privileges — any modern phone can host.
//   - ADB interface: class 0xFF / subclass 0x42 / protocol 0x01.
//     fastboot interface: class 0xFF / subclass 0x42 / protocol 0x03.
//     One protocol byte apart on the SAME physical device; the target
//     re-enumerates with a new PID across the mode flip (OS -> bootloader),
//     so every claim is per-mode and re-permitted.
//   - bulkTransfer(2) is the synchronous primitive; a negative return =
//     error or timeout (the timeout is ours to set, never infinite).
//
// ADB RSA key store: java.security KeyPairGenerator, RSA 2048 / e=65537,
// PKCS#8 bytes — the format the ADB protocol and the yume-chan stack
// expect. The private key persists in this app's private store and NEVER
// leaves the device. The protocol's signing math is pure JS in the
// yume-chan layer; only the keypair generation needs a real crypto
// provider, so it lives here.

import android.annotation.SuppressLint
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.hardware.usb.UsbConstants
import android.hardware.usb.UsbDevice
import android.hardware.usb.UsbEndpoint
import android.hardware.usb.UsbInterface
import android.hardware.usb.UsbManager
import android.util.Base64
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.bridge.WritableArray
import com.facebook.react.modules.core.DeviceEventManagerModule
import java.security.KeyPairGenerator
import java.security.spec.RSAKeyGenParameterSpec
import java.util.concurrent.ConcurrentHashMap
import java.util.concurrent.Executors
import org.json.JSONArray
import org.json.JSONObject

class UsbHostModule(private val ctx: ReactApplicationContext) :
  ReactContextBaseJavaModule(ctx) {

  companion object {
    const val NAME = "UsbHostModule"
    private const val ACTION_USB_PERMISSION = "com.rootmyandroid.USB_PERMISSION"
    // 0xFF/0x42/0x01 = ADB, 0xFF/0x42/0x03 = fastboot (the AOSP-defined
    // interface classes; one protocol byte apart).
    private const val IFACE_CLASS = 0xFF
    private const val IFACE_SUBCLASS = 0x42
    private const val PROTO_ADB = 0x01
    private const val PROTO_FASTBOOT = 0x03
  }

  private val manager: UsbManager
    get() = ctx.getSystemService(Context.USB_SERVICE) as UsbManager

  // One open connection per device id — the JS layer opens at most one
  // transport at a time (one device, one session, one command).
  private val connections = ConcurrentHashMap<Int, Pair<UsbInterface, android.hardware.usb.UsbDeviceConnection>>()

  /** THE BRIDGE-THREAD LAW (2026-12-29, the auth-deadlock fix): the USB
   *  bulk transfers are BLOCKING syscalls (bulkTransfer parks up to
   *  timeoutMs). They used to run directly on RN's single NativeModules
   *  thread — so an outstanding 10s bulkIn parked the WHOLE bridge queue,
   *  and the queued adbSignToken (and the signature's bulkOut) could
   *  never run ahead of it: the target waited for a signature that was
   *  queued behind a read that was waiting for the signature. Paid for
   *  live twice on the Pixel 3 (token sent, then silence, then the
   *  transport died mid-auth). Every blocking USB op now runs on this
   *  dedicated single thread — USB access stays serialized (one transfer
   *  at a time, as the connection requires) while the bridge thread
   *  returns immediately and every non-USB bridge call (the RSA keygen,
   *  the signature, listDevices, permission queries) runs unblocked.
   *  Promise resolve/reject from this thread is safe in RN. */
  private val usbExecutor = Executors.newSingleThreadExecutor()

  override fun getName(): String = NAME

  // ---------- device enumeration ----------

  /** The live USB host state, via the PUBLIC sticky broadcast contract
   *  (2026-12-29). The phone-to-phone link's host role is negotiated PER
   *  PLUG (two dual-role phones both preferring the device role: some
   *  plugs land host + full auth, others produce zero link events) — the
   *  connect UI needs the one fact the user cannot see: is THIS phone
   *  currently hosting?
   *
   *  PATH HISTORY: UsbPort/UsbPortStatus/getPorts are neither on the
   *  public compile classpath (unresolved in the fdroid flavor compile,
   *  CI run 52469894072) NOR reflectable at runtime (greylisted hidden
   *  API — the reflective read returned null on the live Pixel 5, CI run
   *  52470550245's build). THE STICKY USB_STATE BROADCAST is the public,
   *  permission-free contract: UsbDeviceManager fires
   *  android.hardware.usb.action.USB_STATE on every role transition and
   *  registerReceiver(null, filter) returns the last one; the extras
   *  carry connected/host_connected/source_power/sink_power (stable
   *  framework key strings, live-verified in the P5's own logcat). Any
   *  miss resolves null and the JS renders 'unknown' — nothing breaks. */
  @ReactMethod
  fun getPortStatus(promise: Promise) {
    try {
      val filter = IntentFilter("android.hardware.usb.action.USB_STATE")
      val intent = ctx.registerReceiver(null, filter)
      if (intent == null) { promise.resolve(null); return }
      val o = JSONObject()
        .put("connected", intent.getBooleanExtra("connected", false))
        .put("hostConnected", intent.getBooleanExtra("host_connected", false))
        .put(
          "powerRole",
          if (intent.getBooleanExtra("source_power", false)) "source"
          else if (intent.getBooleanExtra("sink_power", false)) "sink"
          else "none"
        )
      promise.resolve(o.toString())
    } catch (e: Exception) {
      promise.resolve(null)
    }
  }

  // ---------- root capability + the USB role force (2026-12-29) ----------

  /** Dedicated single thread for su execs — never shares the USB executor
   *  (a blocking su wait must not queue USB transfers, and a blocking USB
   *  read must not delay the role write). */
  private val rootExecutor = Executors.newSingleThreadExecutor()

  /**
   * Run one shell command as root via `su -c`. Resolves true when the
   * command exits 0. The FIRST su exec from the app fires the KernelSU
   * manager prompt for com.rootmyandroid (allow once, the grant persists);
   * on non-rooted phones the exec fails fast (resolves false). The probe
   * must not change state (`su -c true`); the force/revert writes use the
   * QCOM USB-PD port_type vehicle (root-writable sysfs — handoff
   * 2026-12-29-app-force-host §2-3).
   */
  @ReactMethod
  fun runAsRoot(cmd: String, promise: Promise) {
    rootExecutor.execute {
      try {
        val p = Runtime.getRuntime().exec(arrayOf("su", "-c", cmd))
        val ok = p.waitFor() == 0
        promise.resolve(ok)
      } catch (e: Exception) {
        promise.resolve(false)
      }
    }
  }

  /**
   * List every attached USB device with its interface map. The JS layer
   * matches interfaces by class/subclass/protocol; this returns the raw
   * inventory so the matching logic (and its tests) live in JS.
   */

  @ReactMethod
  fun listDevices(promise: Promise) {
    try {
      val arr: WritableArray = Arguments.createArray()
      for (device in manager.deviceList.values) {
        val o = JSONObject()
        o.put("id", device.deviceId)
        o.put("vid", device.vendorId)
        o.put("pid", device.productId)
        val name = try { device.productName ?: "" } catch (_: SecurityException) { "" }
        o.put("name", name)
        val ifaces = JSONArray()
        for (i in 0 until device.interfaceCount) {
          val iface = device.getInterface(i)
          val eps = JSONArray()
          for (j in 0 until iface.endpointCount) {
            val ep = iface.getEndpoint(j)
            eps.put(
              JSONObject()
                .put("address", ep.address)
                .put("dir", if (ep.direction == UsbConstants.USB_DIR_IN) "in" else "out")
                .put("maxPacketSize", ep.maxPacketSize)
            )
          }
          ifaces.put(
            JSONObject()
              .put("id", i)
              .put("class", iface.interfaceClass)
              .put("subclass", iface.interfaceSubclass)
              .put("protocol", iface.interfaceProtocol)
              .put("endpoints", eps)
          )
        }
        o.put("interfaces", ifaces)
        arr.pushString(o.toString())
      }
      promise.resolve(arr)
    } catch (e: Exception) {
      promise.reject("LIST_FAILED", e.message ?: e.javaClass.simpleName)
    }
  }

  @ReactMethod
  fun hasPermission(deviceId: Int, promise: Promise) {
    val d = manager.deviceList.values.firstOrNull { it.deviceId == deviceId }
    if (d == null) { promise.resolve(false); return }
    promise.resolve(manager.hasPermission(d))
  }

  /**
   * Request the runtime USB permission. The system dialog is the user's
   * consent surface; the promise resolves true only on grant. The
   * PendingIntent is MUTABLE (required since API 31 so the system can
   * attach the result extras) and IMMUTABLE is rejected at request time.
   */
  @SuppressLint("UnspecifiedImmutableFlag", "WrongConstant")
  @ReactMethod
  fun requestPermission(deviceId: Int, promise: Promise) {
    val d = manager.deviceList.values.firstOrNull { it.deviceId == deviceId }
    if (d == null) { promise.reject("NO_DEVICE", "device $deviceId is not attached"); return }
    if (manager.hasPermission(d)) { promise.resolve(true); return }
    val flags = PendingIntent.FLAG_MUTABLE or PendingIntent.FLAG_UPDATE_CURRENT
    val intent = PendingIntent.getBroadcast(ctx, deviceId, Intent(ACTION_USB_PERMISSION).setPackage(ctx.packageName), flags)
    val receiver = object : BroadcastReceiver() {
      override fun onReceive(context: Context?, intent: Intent?) {
        if (intent?.action != ACTION_USB_PERMISSION) return
        ctx.unregisterReceiver(this)
        val granted = intent.getBooleanExtra(UsbManager.EXTRA_PERMISSION_GRANTED, false)
        promise.resolve(granted)
      }
    }
    if (android.os.Build.VERSION.SDK_INT >= 33) {
      ctx.registerReceiver(receiver, IntentFilter(ACTION_USB_PERMISSION), Context.RECEIVER_NOT_EXPORTED)
    } else {
      ctx.registerReceiver(receiver, IntentFilter(ACTION_USB_PERMISSION))
    }
    manager.requestPermission(d, intent)
  }

  // ---------- transport primitives ----------

  /**
   * Claim the target interface on the target device. force=true: in host
   * mode nothing else holds these interfaces (the target's own OS owns
   * the device side), and a stale claim from a previous session must
   * not wedge the new one.
   */
  @ReactMethod
  fun claimInterface(deviceId: Int, ifaceId: Int, promise: Promise) {
    try {
      val d = manager.deviceList.values.firstOrNull { it.deviceId == deviceId }
        ?: throw IllegalStateException("device $deviceId detached")
      if (!manager.hasPermission(d)) throw SecurityException("USB permission not granted")
      val iface = d.getInterface(ifaceId)
      val conn = manager.openDevice(d) ?: throw IllegalStateException("openDevice failed")
      if (!conn.claimInterface(iface, true)) {
        conn.close()
        throw IllegalStateException("claimInterface failed")
      }
      connections[deviceId] = Pair(iface, conn)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("CLAIM_FAILED", e.message ?: e.javaClass.simpleName)
    }
  }

  /**
   * One bulk transfer IN. Returns raw bytes (the JS layer frames the
   * protocol packets itself); null on timeout/error so the JS transport
   * can surface the difference (a timeout on an idle pipe is normal
   * during disconnect detection; an error is not).
   */
  @ReactMethod
  fun bulkIn(deviceId: Int, endpointAddress: Int, length: Int, timeoutMs: Int, promise: Promise) {
    val entry = connections[deviceId]
    if (entry == null) { promise.reject("NOT_CLAIMED", "claim first"); return }
    usbExecutor.execute {
      try {
        val ep = findEndpoint(entry.first, endpointAddress)
          ?: throw IllegalStateException("endpoint $endpointAddress not in claimed interface")
        val buf = ByteArray(length)
        val n = entry.second.bulkTransfer(ep, buf, length, timeoutMs)
        if (n < 0) { promise.resolve(null); return@execute }
        val out = if (n == length) buf else buf.copyOf(n)
        promise.resolve(Base64.encodeToString(out, Base64.NO_WRAP))
      } catch (e: Exception) {
        promise.reject("BULK_IN_FAILED", e.message ?: e.javaClass.simpleName)
      }
    }
  }

  /** One bulk transfer OUT. Resolves the byte count written. */
  @ReactMethod
  fun bulkOut(deviceId: Int, endpointAddress: Int, dataB64: String, timeoutMs: Int, promise: Promise) {
    val entry = connections[deviceId]
    if (entry == null) { promise.reject("NOT_CLAIMED", "claim first"); return }
    usbExecutor.execute {
      try {
        val ep = findEndpoint(entry.first, endpointAddress)
          ?: throw IllegalStateException("endpoint $endpointAddress not in claimed interface")
        val data = Base64.decode(dataB64, Base64.NO_WRAP)
        val n = entry.second.bulkTransfer(ep, data, data.size, timeoutMs)
        if (n < 0) { promise.reject("BULK_OUT_FAILED", "bulkTransfer error $n"); return@execute }
        promise.resolve(n)
      } catch (e: Exception) {
        promise.reject("BULK_OUT_FAILED", e.message ?: e.javaClass.simpleName)
      }
    }
  }

  /** Release the interface + close the connection for a device. Idempotent. */
  @ReactMethod
  fun release(deviceId: Int, promise: Promise) {
    val entry = connections.remove(deviceId)
    if (entry != null) {
      try { entry.second.releaseInterface(entry.first) } catch (_: Exception) {}
      try { entry.second.close() } catch (_: Exception) {}
    }
    promise.resolve(true)
  }

  private fun findEndpoint(iface: UsbInterface, address: Int): UsbEndpoint? {
    for (i in 0 until iface.endpointCount) {
      if (iface.getEndpoint(i).address == address) return iface.getEndpoint(i)
    }
    return null
  }

  // ---------- ADB RSA key store ----------

  /**
   * Generate (once) and return this app's ADB RSA private key, PKCS#8.
   * RSA 2048, public exponent 65537 — the ADB protocol constants. The
   * key persists in the app's private store; it is the identity the
   * TARGET phone's USB-debugging prompt shows, so it must be stable
   * across sessions (re-keying = the target re-prompts).
   */
  @ReactMethod
  fun adbGenerateKey(promise: Promise) {
    try {
      val prefs = ctx.getSharedPreferences("adb_usb_keys", Context.MODE_PRIVATE)
      val existing = prefs.getString("adb_pkcs8", null)
      if (existing != null) { promise.resolve(existing); return }
      val gen = KeyPairGenerator.getInstance("RSA")
      gen.initialize(RSAKeyGenParameterSpec(2048, RSAKeyGenParameterSpec.F4))
      val pair = gen.generateKeyPair()
      val b64 = Base64.encodeToString(pair.private.encoded, Base64.NO_WRAP)
      prefs.edit().putString("adb_pkcs8", b64).apply()
      promise.resolve(b64)
    } catch (e: Exception) {
      promise.reject("KEYGEN_FAILED", e.message ?: e.javaClass.simpleName)
    }
  }

  /** All stored keys (the credential-store contract needs iteration). */
  @ReactMethod
  fun adbIterateKeys(promise: Promise) {
    val prefs = ctx.getSharedPreferences("adb_usb_keys", Context.MODE_PRIVATE)
    val arr: WritableArray = Arguments.createArray()
    prefs.getString("adb_pkcs8", null)?.let { arr.pushString(it) }
    promise.resolve(arr)
  }

  /**
   * The ADB auth signature — the raw RSA private operation in
   * java.security (AdbCrypto, milliseconds). REPLACES the library's
   * pure-JS BigInt modexp on this path: on Hermes that exceeded the
   * 10s USB read timeout and the connection died mid-auth (2026-12-29,
   * paid for live on the Pixel 3 — the target's adbd logged the token
   * sent, then 10.4s of silence, then the transport shutdown; no RSA
   * prompt was ever shown).
   */
  @ReactMethod
  fun adbSignToken(tokenB64: String, promise: Promise) {
    try {
      val prefs = ctx.getSharedPreferences("adb_usb_keys", Context.MODE_PRIVATE)
      val pkcs8B64 = prefs.getString("adb_pkcs8", null)
      if (pkcs8B64 == null) {
        promise.reject("NO_KEY", "no stored ADB key - call adbGenerateKey first")
        return
      }
      val token = Base64.decode(tokenB64, Base64.NO_WRAP)
      val signature = AdbCrypto.signToken(Base64.decode(pkcs8B64, Base64.NO_WRAP), token)
      promise.resolve(Base64.encodeToString(signature, Base64.NO_WRAP))
    } catch (e: Exception) {
      promise.reject("SIGN_FAILED", e.message ?: e.javaClass.simpleName)
    }
  }

  // ---------- hot-plug events ----------

  private var plugReceiver: BroadcastReceiver? = null

  /** Subscribe to attach/detach broadcasts (the JS session state rides them). */
  @SuppressLint("UnspecifiedImmutableFlag")
  @ReactMethod
  fun startWatching(promise: Promise) {
    if (plugReceiver != null) { promise.resolve(true); return }
    val receiver = object : BroadcastReceiver() {
      override fun onReceive(context: Context?, intent: Intent?) {
        val device: UsbDevice? = intent?.getParcelableExtra(UsbManager.EXTRA_DEVICE)
        val emit = { name: String, dev: UsbDevice? ->
          val payload = Arguments.createMap()
          if (dev != null) {
            payload.putInt("id", dev.deviceId)
            payload.putInt("vid", dev.vendorId)
            payload.putInt("pid", dev.productId)
          }
          ctx.getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java).emit(name, payload)
        }
        when (intent?.action) {
          UsbManager.ACTION_USB_DEVICE_ATTACHED -> emit("usbHostAttached", device)
          UsbManager.ACTION_USB_DEVICE_DETACHED -> {
            device?.deviceId?.let { connections.remove(it) }
            emit("usbHostDetached", device)
          }
        }
      }
    }
    val filter = IntentFilter().apply {
      addAction(UsbManager.ACTION_USB_DEVICE_ATTACHED)
      addAction(UsbManager.ACTION_USB_DEVICE_DETACHED)
    }
    if (android.os.Build.VERSION.SDK_INT >= 33) {
      ctx.registerReceiver(receiver, filter, Context.RECEIVER_NOT_EXPORTED)
    } else {
      ctx.registerReceiver(receiver, filter)
    }
    plugReceiver = receiver
    promise.resolve(true)
  }

  override fun onCatalystInstanceDestroy() {
    plugReceiver?.let { try { ctx.unregisterReceiver(it) } catch (_: Exception) {} }
    plugReceiver = null
    for (entry in connections.values) {
      try { entry.second.releaseInterface(entry.first) } catch (_: Exception) {}
      try { entry.second.close() } catch (_: Exception) {}
    }
    connections.clear()
    super.onCatalystInstanceDestroy()
  }
}
