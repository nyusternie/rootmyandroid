package com.rootmyandroid

import android.content.ComponentName
import android.content.Intent
import android.content.pm.ApplicationInfo
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.pm.PackageInfoCompat
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.File

/**
 * App Manager native surface (owner orders + rulings 2026-11-28): the
 * inventory lives in the MAIN app. listApps() reads the installed-package
 * inventory from PackageManager (read-only; QUERY_ALL_PACKAGES is already
 * declared for the backup audit), getAppDetail() reads one package's
 * declared permissions. Actions ride SYSTEM intents: openAppInfo() opens
 * the OS's App Info page, uninstallApp() opens the OS's OWN uninstall
 * confirmation dialog — this app never runs `pm uninstall` itself (that
 * verb is DESTRUCTIVE in the CommandGuard; the system dialog is the
 * holder's confirmation, and for updated system apps it performs the
 * "uninstall updates" revert the OS itself explains).
 *
 * Root-tier sizes come from the rootzd `apps` subcommand — a dedicated
 * purpose-built operation (owner ruling 2026-11-28): no raw shell line
 * ever leaves this module, and the only free text embedded in a rootzd
 * invocation is a package name validated against
 * [A-Za-z0-9._] before it is used. `su -c` is the transport; Magisk's
 * own per-app superuser prompt is the user's grant. rootzd stays
 * root-only. Output is parsed by the fixture-tested pure functions in
 * apps.ts; stderr is drained so the child never blocks on a full pipe.
 */
class AppsModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "AppsModule"

  /**
   * Full installed-package inventory: identity, flags, versions,
   * timestamps, APK size, installer source. Read-only; runs on its own
   * thread (several hundred PackageManager queries) so the native
   * modules queue is never blocked.
   */
  @ReactMethod
  fun listApps(promise: Promise) {
    Thread {
      try {
        val pm = reactApplicationContext.packageManager
        val own = reactApplicationContext.packageName
        val apps = pm.getInstalledApplications(PackageManager.GET_META_DATA)
        val out = Arguments.createArray()
        for (info in apps) {
          val label = try {
            pm.getApplicationLabel(info).toString()
          } catch (e: Exception) {
            info.packageName
          }
          val map = Arguments.createMap()
          map.putString("package", info.packageName)
          map.putString("label", label)
          map.putBoolean("own_app", info.packageName == own)
          map.putBoolean("system_app", (info.flags and ApplicationInfo.FLAG_SYSTEM) != 0)
          map.putBoolean("updated_system_app", (info.flags and ApplicationInfo.FLAG_UPDATED_SYSTEM_APP) != 0)
          map.putBoolean("enabled", info.enabled)
          val apkSize = try {
            File(info.publicSourceDir).length()
          } catch (e: Exception) {
            -1L
          }
          map.putDouble("apk_size_bytes", if (apkSize >= 0) apkSize.toDouble() else -1.0)
          try {
            val pi = pm.getPackageInfo(info.packageName, 0)
            map.putString("version_name", pi.versionName ?: "")
            map.putDouble("version_code", PackageInfoCompat.getLongVersionCode(pi).toDouble())
            map.putDouble("first_install_ms", pi.firstInstallTime.toDouble())
            map.putDouble("last_update_ms", pi.lastUpdateTime.toDouble())
          } catch (e: Exception) {
            map.putString("version_name", "")
            map.putDouble("version_code", -1.0)
            map.putDouble("first_install_ms", -1.0)
            map.putDouble("last_update_ms", -1.0)
          }
          val installer = try {
            if (Build.VERSION.SDK_INT >= 30) {
              pm.getInstallSourceInfo(info.packageName).installingPackageName
            } else {
              @Suppress("DEPRECATION")
              pm.getInstallerPackageName(info.packageName)
            }
          } catch (e: Exception) {
            null
          }
          map.putString("installer", installer ?: "")
          out.pushMap(map)
        }
        promise.resolve(out)
      } catch (e: Exception) {
        promise.reject("APPS_ERROR", e.message, e)
      }
    }.start()
  }

  /**
   * One package's detail: version fields, target SDK, and the
   * MANIFEST-declared permission list. Declared is not granted — an
   * ordinary app cannot read another app's grant state, and the UI says
   * "declared" so it never implies more.
   */
  @ReactMethod
  fun getAppDetail(pkg: String, promise: Promise) {
    Thread {
      try {
        val pm = reactApplicationContext.packageManager
        val pi = pm.getPackageInfo(pkg, PackageManager.GET_PERMISSIONS)
        val map = Arguments.createMap()
        map.putString("package", pi.packageName)
        map.putString("version_name", pi.versionName ?: "")
        map.putDouble("version_code", PackageInfoCompat.getLongVersionCode(pi).toDouble())
        map.putDouble("target_sdk", pi.applicationInfo?.targetSdkVersion?.toDouble() ?: -1.0)
        val perms = Arguments.createArray()
        pi.requestedPermissions?.forEach { p -> perms.pushString(p) }
        map.putArray("declared_permissions", perms)
        promise.resolve(map)
      } catch (e: Exception) {
        promise.reject("APPS_ERROR", e.message, e)
      }
    }.start()
  }

  /** Opens the system's App Info page for the package. */
  @ReactMethod
  fun openAppInfo(pkg: String, promise: Promise) {
    try {
      val intent = Intent(Settings.ACTION_APPLICATION_DETAILS_SETTINGS, Uri.parse("package:$pkg"))
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      reactApplicationContext.startActivity(intent)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.resolve(false)
    }
  }

  /**
   * Opens the SYSTEM uninstall dialog for the package. The user confirms
   * (or cancels) in the OS's own dialog — this app never removes a
   * package itself (repo rule 6: never wipe third-party app data).
   */
  @ReactMethod
  fun uninstallApp(pkg: String, promise: Promise) {
    try {
      val intent = Intent(Intent.ACTION_UNINSTALL_PACKAGE, Uri.parse("package:$pkg"))
      intent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
      reactApplicationContext.startActivity(intent)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.resolve(false)
    }
  }

  /** `rootzd apps --json` — per-package data sizes (bytes). */
  @ReactMethod
  fun rootzdApps(promise: Promise) {
    suRootzd("apps --json", promise)
  }

  /** `rootzd apps --pkg <p> --json` — one package's data/cache sizes. */
  @ReactMethod
  fun rootzdAppDetail(pkg: String, promise: Promise) {
    if (!pkg.matches(Regex("^[A-Za-z0-9_]+(\\.[A-Za-z0-9_]+)*$"))) {
      promise.reject("APPS_ERROR", "invalid package name")
      return
    }
    suRootzd("apps --pkg $pkg --json", promise)
  }

  /**
   * The currently resolved default launcher (HOME category) — the
   * Package Control boundary never disables it (the 2026-10-19
   * launcher incident rule). Read-only PackageManager query, no root.
   * Resolves null when no home activity resolves (extraordinary).
   */
  @ReactMethod
  fun defaultLauncher(promise: Promise) {
    try {
      val home = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_HOME)
      val resolved = reactApplicationContext.packageManager.resolveActivity(home, 0)
      promise.resolve(resolved?.resolvePackageName ?: resolved?.activityInfo?.packageName)
    } catch (e: Exception) {
      promise.resolve(null)
    }
  }

  /** `rootzd firewall list --json` — the blocked-package list. */
  @ReactMethod
  fun rootzdFirewallList(promise: Promise) {
    suRootzd("firewall list --json", promise)
  }

  /** `rootzd firewall block <p> [--network any|wifi|cell]` — dedicated op
   * (iptables DANGEROUS in the guard; rootzd is the boundary-checked
   * single writer). The network scope (owner-approved v1 design
   * 2026-12-09) is WHITELISTED here — it is never free text into a su
   * command: 'any' (default, every network), 'wifi' (wlan+ rules only),
   * 'cell' (rmnet+ rules only). Anything else is a contract deviation. */
  @ReactMethod
  fun rootzdFirewallBlock(pkg: String, network: String, promise: Promise) {
    if (!pkg.matches(Regex("^[A-Za-z0-9_]+(\\.[A-Za-z0-9_]+)*$"))) {
      promise.reject("APPS_ERROR", "invalid package name")
      return
    }
    if (network != "any" && network != "wifi" && network != "cell") {
      promise.reject("APPS_ERROR", "invalid network scope")
      return
    }
    suRootzd("firewall block $pkg --network $network", promise)
  }

  /** `rootzd firewall allow <p>` — remove the block. */
  @ReactMethod
  fun rootzdFirewallAllow(pkg: String, promise: Promise) {
    if (!pkg.matches(Regex("^[A-Za-z0-9_]+(\\.[A-Za-z0-9_]+)*$"))) {
      promise.reject("APPS_ERROR", "invalid package name")
      return
    }
    suRootzd("firewall allow $pkg", promise)
  }

  /** `rootzd pkg disable <p>` — holder's tap, pm disable-user via the
   * dedicated op (never a raw line; rootzd refuses family/launcher/
   * core system). */
  @ReactMethod
  fun rootzdPkgDisable(pkg: String, promise: Promise) {
    if (!pkg.matches(Regex("^[A-Za-z0-9_]+(\\.[A-Za-z0-9_]+)*$"))) {
      promise.reject("APPS_ERROR", "invalid package name")
      return
    }
    suRootzd("pkg disable $pkg", promise)
  }

  /** `rootzd pkg enable <p>` — the recovery path, never refused. */
  @ReactMethod
  fun rootzdPkgEnable(pkg: String, promise: Promise) {
    if (!pkg.matches(Regex("^[A-Za-z0-9_]+(\\.[A-Za-z0-9_]+)*$"))) {
      promise.reject("APPS_ERROR", "invalid package name")
      return
    }
    suRootzd("pkg enable $pkg", promise)
  }

  /** `rootzd pkg stop <p>` — `am force-stop` via the dedicated operation
   * (the raw verb is DANGEROUS in the guard; this is the holder's local
   * writer, owner approval 2026-11-29). rootzd refuses the family, the
   * core system trio and the current launcher. */
  @ReactMethod
  fun rootzdPkgStop(pkg: String, promise: Promise) {
    if (!pkg.matches(Regex("^[A-Za-z0-9_]+(\\.[A-Za-z0-9_]+)*$"))) {
      promise.reject("APPS_ERROR", "invalid package name")
      return
    }
    suRootzd("pkg stop $pkg", promise)
  }

  /** Component listing for the components manager (owner rulings
   * 2026-12-04) — the app's OWN PackageManager reads, no shell, no
   * root: every activity/service/receiver/provider of one package,
   * each with its PackageManager enabled setting (0=DEFAULT, 1=ENABLED,
   * 2=DISABLED, 3=DISABLED_USER, 4=DISABLED_UNTIL_USED). Measured on
   * redfin 2026-12-04: listing is unrestricted; only TOGGLING is
   * root-only (the shell tier gets a hard SecurityException). JSON
   * shape: __tests__/fixtures/components/list-rootmyandroid-20261204.json. */
  @ReactMethod
  fun compsList(pkg: String, promise: Promise) {
    if (!pkg.matches(Regex("^[A-Za-z0-9_]+(\\.[A-Za-z0-9_]+)*$"))) {
      promise.reject("APPS_ERROR", "invalid package name")
      return
    }
    Thread {
      try {
        val pm = reactApplicationContext.packageManager
        // MATCH_DISABLED_COMPONENTS is load-bearing (measured live on
        // redfin 2026-12-04): after `pm disable`, the four GET_* flags
        // alone EXCLUDE the disabled component from the listing — the
        // re-enable row would vanish with it. With the flag, disabled
        // components list with state 2 and the recovery path stays in
        // the UI.
        val info = pm.getPackageInfo(
          pkg,
          PackageManager.GET_ACTIVITIES or
            PackageManager.GET_SERVICES or
            PackageManager.GET_RECEIVERS or
            PackageManager.GET_PROVIDERS or
            PackageManager.MATCH_DISABLED_COMPONENTS
        )
        fun row(name: String): com.facebook.react.bridge.WritableMap {
          val r = Arguments.createMap()
          r.putString("name", name)
          r.putInt("state", pm.getComponentEnabledSetting(ComponentName(pkg, name)))
          return r
        }
        // Array<out …>: PackageManager hands back Java arrays typed as
        // ActivityInfo[]/ServiceInfo[]/ProviderInfo[] — the covariant
        // projection is what lets one helper take all four kinds.
        fun arr(rows: Array<out android.content.pm.ComponentInfo>?): com.facebook.react.bridge.WritableArray {
          val a = Arguments.createArray()
          rows?.forEach { a.pushMap(row(it.name)) }
          return a
        }
        val out = Arguments.createMap()
        out.putString("pkg", pkg)
        out.putArray("activities", arr(info.activities))
        out.putArray("services", arr(info.services))
        out.putArray("receivers", arr(info.receivers))
        out.putArray("providers", arr(info.providers))
        promise.resolve(out)
      } catch (e: Exception) {
        promise.reject("APPS_ERROR", e.message ?: "component listing failed")
      }
    }.start()
  }

  /** `rootzd comp disable <p> <c>` — the components manager's toggle:
   * pm disable via the dedicated op (never a raw line; the raw verb is
   * DANGEROUS in the guard). rootzd refuses family/framework/telephony
   * (1:1 with COMPONENT_NEVER_DISABLE in apps.ts); SystemUI and the
   * launcher pass through — the app UI's consequence warning is the
   * holder's gate. Measured on redfin 2026-12-04: root-only. */
  @ReactMethod
  fun rootzdCompDisable(pkg: String, comp: String, promise: Promise) {
    if (!pkg.matches(Regex("^[A-Za-z0-9_]+(\\.[A-Za-z0-9_]+)*$"))) {
      promise.reject("APPS_ERROR", "invalid package name")
      return
    }
    if (!comp.matches(Regex("^[._A-Za-z0-9][._A-Za-z0-9$]*$")) || comp.length > 200) {
      promise.reject("APPS_ERROR", "invalid component name")
      return
    }
    suRootzd("comp disable $pkg $comp", promise)
  }

  /** `rootzd comp enable <p> <c>` — the recovery path, never refused
   * (pkg.rs parity). */
  @ReactMethod
  fun rootzdCompEnable(pkg: String, comp: String, promise: Promise) {
    if (!pkg.matches(Regex("^[A-Za-z0-9_]+(\\.[A-Za-z0-9_]+)*$"))) {
      promise.reject("APPS_ERROR", "invalid package name")
      return
    }
    if (!comp.matches(Regex("^[._A-Za-z0-9][._A-Za-z0-9$]*$")) || comp.length > 200) {
      promise.reject("APPS_ERROR", "invalid component name")
      return
    }
    suRootzd("comp enable $pkg $comp", promise)
  }

  /** `rootzd cleanup list --json` — per-package reclaimable cache bytes
   * (cache + code_cache; the Disk Cleanup analysis). */
  @ReactMethod
  fun rootzdCleanupList(promise: Promise) {
    suRootzd("cleanup list --json", promise)
  }

  /** `rootzd cleanup clear <p>` — the dedicated cache-side writer: it can
   * only ever delete the CONTENTS of the target's `cache` and
   * `code_cache` directories (never `pm clear`, never data). */
  @ReactMethod
  fun rootzdCleanupClear(pkg: String, promise: Promise) {
    if (!pkg.matches(Regex("^[A-Za-z0-9_]+(\\.[A-Za-z0-9_]+)*$"))) {
      promise.reject("APPS_ERROR", "invalid package name")
      return
    }
    suRootzd("cleanup clear $pkg", promise)
  }

  /** `rootzd corpses --json` — CorpseFinder (owner order 2026-11-29):
   * leftover directories of UNINSTALLED apps, read-only listing with
   * sizes. v1 has no delete op at all (rule 6: never wipe third-party
   * app data; deletion needs its own owner-scoped op + audit line). */
  @ReactMethod
  fun rootzdCorpses(promise: Promise) {
    suRootzd("corpses --json", promise)
  }

  /** File Explorer (owner order 2026-11-29): `rootzd fs list <path>
   * --json` — directory listing with full file facts. READ-ONLY lane,
   * local UI only, never the relay. The path charset gate below is the
   * shell-injection defense: the string is interpolated into `su -c`,
   * so every metacharacter (quotes, dollar, backtick, semicolon, pipes,
   * redirects, parens, braces, newlines) is rejected before the su
   * call — paths arrive from our own listings, but the gate is the
   * structural guarantee. Spaces are legal (the command quotes them). */
  @ReactMethod
  fun rootzdFsList(path: String, promise: Promise) {
    val safe = safeFsPath(path)
    if (safe == null) {
      promise.reject("APPS_ERROR", "invalid path")
      return
    }
    suRootzd("fs list \"$safe\" --json", promise)
  }

  /** File Explorer: `rootzd fs read <path> --json` — capped text
   * preview bytes (256 KiB), base64. Symlinks and directories are
   * refused by rootzd itself; same charset gate as the listing. */
  @ReactMethod
  fun rootzdFsRead(path: String, promise: Promise) {
    val safe = safeFsPath(path)
    if (safe == null) {
      promise.reject("APPS_ERROR", "invalid path")
      return
    }
    suRootzd("fs read \"$safe\" --json", promise)
  }

  /** fs-path gate: absolute, reasonable length, no shell metacharacters
   * (the su command interpolates it inside double quotes — anything that
   * could close the quote or expand is rejected outright). */
  private fun safeFsPath(path: String): String? {
    if (!path.startsWith("/")) return null
    if (path.length > 1024) return null
    val forbidden =
      charArrayOf(
        '"',
        '\'',
        '`',
        '$',
        ';',
        '\\',
        '&',
        '|',
        '<',
        '>',
        '(',
        ')',
        '{',
        '}',
        '\n',
        '\r',
        '\u0000',
      )
    if (path.any { forbidden.contains(it) }) return null
    return path
  }

  /**
   * Run `su -c "rootzd <args>"` and resolve with rootzd's stdout. A 10 s
   * watchdog stops a never-answered superuser prompt from hanging the
   * promise forever: the process is destroyed, the streams close, and
   * the reject explains. Both streams are drained so the child can never
   * block on a full pipe.
   */
  private fun suRootzd(args: String, promise: Promise) {
    // Canonical module path, NOT a bare name: `su -c "rootzd …"` fails
    // with "rootzd: not found" even after the grant — the root shell's
    // PATH does not include /data/adb (measured on redfin 2026-11-28:
    // the same bare-name call through su 10269 fails; the full path runs).
    // /data/adb/modules/rootzd/rootzd is the Magisk module layout this
    // app's own docs (AGENTS.md) and CI module zip ship — stable across
    // module updates.
    Thread {
      var process: Process? = null
      try {
        process =
          Runtime.getRuntime()
            .exec(arrayOf("su", "-c", "/data/adb/modules/rootzd/rootzd $args"))
        val timedOut = booleanArrayOf(false)
        val held = process
        val watchdog = Thread {
          try {
            Thread.sleep(10_000)
          } catch (_: InterruptedException) {
            return@Thread
          }
          if (held.isAlive) {
            timedOut[0] = true
            held.destroy()
          }
        }.also { it.isDaemon = true; it.start() }
        val stdout = held.inputStream.bufferedReader().readText()
        held.errorStream.bufferedReader().readText() // drain stderr
        held.waitFor()
        watchdog.interrupt()
        if (timedOut[0]) {
          promise.reject("ROOTZD_TIMEOUT", "root did not answer within 10 s (grant or deny the superuser prompt)")
        } else if (held.exitValue() == 0) {
          promise.resolve(stdout)
        } else {
          promise.reject(
            "ROOTZD_ERROR",
            "rootzd is not available (is root enabled and the rootzd module installed?)",
          )
        }
      } catch (e: Exception) {
        promise.reject("ROOTZD_ERROR", e.message, e)
      }
    }.start()
  }
}
