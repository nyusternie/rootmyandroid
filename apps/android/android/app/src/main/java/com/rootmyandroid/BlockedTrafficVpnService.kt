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

    /** The persisted any-scope list (JSON array string → packages).
     * The KEY_BLOCKED key ("vpn_blocked") IS the any scope — pre-network
     * data needs no migration. */
    fun blockedPackages(ctx: Context): List<String> = scopeList(ctx, "any")

    /** Scope keys: any (the original key — no migration needed), wifi,
     * cell (owner-approved v1 design 2026-12-09). */
    private val SCOPE_KEYS = mapOf(
      "any" to KEY_BLOCKED,
      "wifi" to "vpn_blocked_wifi",
      "cell" to "vpn_blocked_cell",
    )

    /** The prefs key for a scope (unknown scopes fall back to any —
     * the module validates the scope before ever calling this). */
    fun scopeKey(scope: String): String = SCOPE_KEYS[scope] ?: KEY_BLOCKED

    fun scopeList(ctx: Context, scope: String): List<String> {
      val key = SCOPE_KEYS[scope] ?: return emptyList()
      val raw = ctx.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        .getString(key, null) ?: return emptyList()
      return try {
        val arr = JSONArray(raw)
        (0 until arr.length()).map { arr.getString(it) }
      } catch (_: Exception) {
        emptyList()
      }
    }

    /** The active-network verdict: 'wifi' | 'cell' | 'none' (ethernet
     * and other transports count as none — only any-scope rules apply
     * there; mirrors effectiveBlocked()/vpnEffectiveFor in apps.ts 1:1). */
    fun activeNetwork(ctx: Context): String {
      val cm = ctx.getSystemService(Context.CONNECTIVITY_SERVICE)
        as? android.net.ConnectivityManager ?: return "none"
      val caps = cm.getNetworkCapabilities(cm.activeNetwork) ?: return "none"
      return when {
        caps.hasTransport(android.net.NetworkCapabilities.TRANSPORT_WIFI) -> "wifi"
        caps.hasTransport(android.net.NetworkCapabilities.TRANSPORT_CELLULAR) -> "cell"
        else -> "none"
      }
    }

    /** The EFFECTIVE blocked set for the active network: any ∪ the
     * active scope's list, family filtered. The service captures exactly
     * this set; the module serves it to the UI as `effective`. */
    fun effectiveBlocked(ctx: Context): List<String> {
      val active = activeNetwork(ctx)
      val merged = mutableListOf<String>()
      for (p in scopeList(ctx, "any")) {
        if (p !in FAMILY && !merged.contains(p)) merged.add(p)
      }
      val scoped = if (active == "wifi" || active == "cell") scopeList(ctx, active) else emptyList()
      for (p in scoped) {
        if (p !in FAMILY && !merged.contains(p)) merged.add(p)
      }
      return merged
    }
  }

  private var vpnFd: android.os.ParcelFileDescriptor? = null

  /** What the CURRENT tunnel captures (compared on network change). */
  private var captured: List<String> = emptyList()

  /** The default-network listener: on every active-network change,
   * recompute the effective set and RE-ESTABLISH if it differs (the
   * per-network VPN tier, owner-approved v1 design 2026-12-09 — scoped
   * rules must follow the phone across Wi-Fi↔cellular handover). The
   * re-establish re-runs the same consent-re-armed path as service
   * start (the 2026-11-29 forensic lesson). */
  private val networkCallback = object : android.net.ConnectivityManager.NetworkCallback() {
    override fun onAvailable(network: android.net.Network) {
      maybeReestablish()
    }

    override fun onLost(network: android.net.Network) {
      maybeReestablish()
    }
  }

  /** Any rule at all, on any scope? An EMPTY effective set with a
   * non-empty scope list (e.g. a wifi-only rule while on cellular) is
   * NOT a stop condition: the service must stay alive (foreground, idle,
   * tunnel down) so the network callback can raise the tunnel on
   * handover. Only an empty EVERYTHING stops the service. */
  private fun anyRuleAtAll(): Boolean {
    for (scope in listOf("any", "wifi", "cell")) {
      if (scopeList(this, scope).any { it !in FAMILY }) return true
    }
    return false
  }

  private fun maybeReestablish() {
    if (!anyRuleAtAll()) {
      stopSelf()
      return
    }
    val list = effectiveBlocked(this)
    if (list.sorted() == captured.sorted()) return
    captured = list
    if (list.isEmpty()) {
      // Rules exist but none apply to the active network — idle armed:
      // tunnel down, service up, waiting for the handover.
      tunnelDown()
      startAsForeground(0)
      return
    }
    establish(list)
  }

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    val cm = getSystemService(Context.CONNECTIVITY_SERVICE) as android.net.ConnectivityManager
    try {
      cm.registerNetworkCallback(
        android.net.NetworkRequest.Builder()
          .addCapability(android.net.NetworkCapabilities.NET_CAPABILITY_INTERNET)
          .build(),
        networkCallback,
      )
    } catch (_: Exception) {
      // No CONNECTIVITY_SERVICE or the like — the callback is best-effort;
      // rules still apply per the state at service start.
    }
    if (!anyRuleAtAll()) {
      stopSelf()
      return START_NOT_STICKY
    }
    val list = effectiveBlocked(this)
    captured = list
    if (list.isEmpty()) {
      // Armed idle (scoped rules exist but none match the active
      // network) — foreground alive, no tunnel until the handover.
      startAsForeground(0)
      return START_STICKY
    }
    lastError = null
    establish(list)
    return START_STICKY
  }

  /** Tear the tunnel down (idle-armed state): the drain loop ends on fd
   * close. The service stays alive — the callback raises the tunnel on
   * the next handover. */
  private fun tunnelDown() {
    running = false
    try {
      vpnFd?.close()
    } catch (_: Exception) {}
    vpnFd = null
    blockedCount = 0
  }

  /** Build the tunnel for THIS list (never empty — callers pre-check:
   * empty-effective is the idle-armed path, not a stop). Split from
   * onStartCommand so the network callback can re-establish without
   * re-registering; the consent + prepare() re-arm semantics are
   * identical to service start. */
  private fun establish(list: List<String>): Int {
    blockedCount = list.size
    if (list.isEmpty()) {
      tunnelDown()
      startAsForeground(0)
      return START_STICKY
    }
    // Close the previous tunnel first (if any): the drain loop ends on
    // fd close, then we re-open with the new capture set.
    running = false
    try {
      vpnFd?.close()
    } catch (_: Exception) {}
    vpnFd = null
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
        .setContentText(
          if (count == 0)
            "Armed — waiting for its network"
          else
            "Blocking network for $count app${if (count == 1) "" else "s"}"
        )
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
      val cm =
        getSystemService(Context.CONNECTIVITY_SERVICE) as android.net.ConnectivityManager
      cm.unregisterNetworkCallback(networkCallback)
    } catch (_: Exception) {}
    try {
      vpnFd?.close()
    } catch (_: Exception) {}
    vpnFd = null
    super.onDestroy()
  }
}
