package com.rootmyandroid

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.VpnService
import android.os.Build
import org.json.JSONArray

/**
 * src/.../BlockedTrafficVpnService.kt — the NON-ROOT firewall tier
 * (owner order 2026-11-28: Firewall and Package Control; non-root tier
 * = VpnService, owner-ruled).
 *
 * Model (the NetGuard "bypass allow" pattern, inverted to a blocklist):
 * the VPN captures ONLY the blocked packages — Builder.addAllowedApplication
 * per blocked package routes exactly those apps' traffic (IPv4 AND IPv6,
 * 0.0.0.0/0 + ::/0) into this app's TUN, where a reader thread drains and
 * discards every packet. Everything else — including this app's own API,
 * backup, heartbeat and relay routes — BYPASSES the VPN untouched: the
 * self-lockout invariant holds in the VPN tier by construction, and the
 * family is skipped even if it somehow reached the list.
 *
 * No NAT, no forwarding, no root: "blocked" apps see no network (their
 * packets are silently dropped, so their connections fail after a short
 * retry — the UI copy says exactly that; it is slower than the root tier's
 * instant REJECT but needs no privileges).
 *
 * State lives in the app-private SharedPreferences ("rooted_audit", same
 * store as AuditModule — no new dependency, F-Droid purity) under
 * "vpn_blocked" as a JSON array string. The service READS the list itself
 * on every start, so a START_STICKY restart after process death re-blocks
 * from persistence without any UI involvement.
 *
 * Android 14+ foreground service (targetSdk 36): type specialUse with the
 * PROPERTY_SPECIAL_USE_FGS_SUBTYPE declared in the manifest, plus a
 * low-importance notification channel. Established = the system VPN
 * consent dialog was granted by the holder (first time only — that dialog
 * is the holder's consent for this whole tier).
 */
class BlockedTrafficVpnService : VpnService() {

  companion object {
    const val PREFS_NAME = "rooted_audit"
    const val KEY_BLOCKED = "vpn_blocked"

    // The Root My Android family is never blockable in ANY tier — mirrors
    // FAMILY_PACKAGES in apps.ts and NEVER_BLOCK_PKGS in rootzd (1:1).
    private val FAMILY = setOf(
      "com.rootmyandroid",
      "com.rootmyandroid.preview",
      "com.rootmyandroid.guardian_angel",
      "com.rootmyandroid.rootz",
    )

    @Volatile var running = false
      private set
    @Volatile var blockedCount = 0
      private set
    @Volatile var droppedPackets = 0L
      private set
    @Volatile var droppedBytes = 0L
      private set
    @Volatile var lastError: String? = null
      private set

    /** The persisted blocked list (JSON array string → packages). */
    fun blockedPackages(ctx: Context): List<String> {
      val raw = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        .getString(KEY_BLOCKED, null) ?: return emptyList()
      return try {
        val arr = JSONArray(raw)
        (0 until arr.length()).map { arr.getString(it) }
      } catch (_: Exception) {
        emptyList()
      }
    }
  }

  private var vpnFd: android.os.ParcelFileDescriptor? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val list = blockedPackages(this).filter { it !in FAMILY }
    blockedCount = list.size
    if (list.isEmpty()) {
      stopSelf()
      return START_NOT_STICKY
    }
    lastError = null
    try {
      val builder = Builder()
        .setSession("Root My Android firewall")
        .setMtu(1500)
        // Both stacks: a v4-only tunnel would leak IPv6.
        .addAddress("10.111.111.1", 32)
        .addRoute("0.0.0.0", 0)
        .addAddress("fd1f:db70:11::1", 128)
        .addRoute("::", 0)
      var added = 0
      for (pkg in list) {
        try {
          builder.addAllowedApplication(pkg)
          added++
        } catch (_: Exception) {
          // Uninstalled since the list was written — nothing to block.
        }
      }
      if (added == 0) {
        lastError = "no blocked package is installed"
        stopSelf()
        return START_NOT_STICKY
      }
      startAsForeground(list.size)
      // Re-arm the runtime slot before establishing. The consent appop
      // persists across reboot, but the platform's prepared-package slot
      // is in-memory state reset by every boot — calling prepare() here
      // is what hands it back to us (framework prepareVpn → prepareInternal
      // for an allowed appop; measured from the decompiled framework/services
      // jars 2026-11-29: without this the post-boot establish dies silently
      // at Vpn.establish's mOwnerUID check). null = consent genuinely missing.
      if (android.net.VpnService.prepare(this) != null) {
        lastError = "VPN permission was not granted"
        stopSelf()
        return START_NOT_STICKY
      }
      val fd = builder.establish() // null = holder denied the VPN dialog
      if (fd == null) {
        lastError = "VPN permission was not granted"
        stopSelf()
        return START_NOT_STICKY
      }
      vpnFd = fd
      running = true
      droppedPackets = 0L
      droppedBytes = 0L
      Thread {
        // The drain loop: every read is one packet on a TUN interface.
        try {
          val input = fd.fileDescriptor?.let { java.io.FileInputStream(it) } ?: return@Thread
          val buf = ByteArray(32768)
          while (running) {
            val n = input.read(buf)
            if (n <= 0) break
            droppedPackets++
            droppedBytes += n
          }
        } catch (_: Exception) {
          // fd closed (stop) or the tunnel died — both end the loop.
        } finally {
          running = false
        }
      }.also { it.isDaemon = true; it.start() }
    } catch (e: Exception) {
      lastError = e.message ?: "VPN establish failed"
      stopSelf()
      return START_NOT_STICKY
    }
    return START_STICKY
  }

  /** Android 14+ typed foreground service (specialUse, manifest-declared). */
  private fun startAsForeground(count: Int) {
    val channelId = "vpn_firewall"
    val nm = getSystemService(NOTIFICATION_SERVICE) as NotificationManager
    if (Build.VERSION.SDK_INT >= 26) {
      nm.createNotificationChannel(
        NotificationChannel(channelId, "Firewall", NotificationManager.IMPORTANCE_LOW),
      )
    }
    val contentIntent = PendingIntent.getActivity(
      this, 0,
      Intent(this, MainActivity::class.java),
      PendingIntent.FLAG_IMMUTABLE,
    )
    val builder =
      if (Build.VERSION.SDK_INT >= 26) {
        Notification.Builder(this, channelId)
      } else {
        Notification.Builder(this).setPriority(Notification.PRIORITY_LOW)
      }
    val notification: Notification =
      builder
        .setContentTitle("Firewall active")
        .setContentText("Blocking network for $count app${if (count == 1) "" else "s"}")
        .setSmallIcon(android.R.drawable.stat_sys_download_done)
        .setContentIntent(contentIntent)
        .setOngoing(true)
        .build()
    if (Build.VERSION.SDK_INT >= 34) {
      startForeground(1, notification, android.content.pm.ServiceInfo.FOREGROUND_SERVICE_TYPE_SPECIAL_USE)
    } else {
      startForeground(1, notification)
    }
  }

  override fun onDestroy() {
    running = false
    try {
      vpnFd?.close()
    } catch (_: Exception) {}
    vpnFd = null
    super.onDestroy()
  }
}
