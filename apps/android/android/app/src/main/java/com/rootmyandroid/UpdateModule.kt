// apps/android/android/app/src/main/java/com/rootmyandroid/UpdateModule.kt
package com.rootmyandroid

import android.content.Intent
import android.content.pm.PackageInfo
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.provider.Settings
import androidx.core.content.FileProvider
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import java.io.File
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL
import java.security.MessageDigest

/**
 * In-app update lane (owner order 2026-12-20 late, consent-first): the app
 * NEVER silently updates itself. The JS side (App.tsx) checks the latest
 * GitHub release and shows a bottom sheet; only on the user's explicit
 * "Upgrade Now" does this module download the release APK, verify it
 * (package name, pinned UPLOAD signer, strictly-newer versionCode), and
 * hand it to the system package installer for the user's confirmation —
 * the RootzInstallerModule flow pointed at ourselves. F-Droid's Inclusion
 * Policy (verified live 2026-12-20) names exactly this opt-in consent form
 * as the compliant pattern for update downloads.
 *
 * The signer pin is our UPLOAD certificate — the same key pinned as
 * AllowedAPKSigningKeys in the F-Droid recipe and printed in every release
 * note. A downloaded APK signed by anything else is refused outright.
 */
class UpdateModule(reactContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactContext) {

  override fun getName(): String = "UpdateModule"

  private val context get() = reactApplicationContext

  /** This build's version identity + the OS's install source + whether
   * the "Install unknown apps" grant is held (Play-installed builds are
   * suppressed JS-side: Play's own policy requires it to own updates). */
  @ReactMethod
  fun getAppVersion(promise: Promise) {
    val result = Arguments.createMap()
    try {
      val info = context.packageManager.getPackageInfo(context.packageName, 0)
      result.putString("versionName", info.versionName)
      result.putDouble("versionCode", versionCodeOf(info).toDouble())
    } catch (e: PackageManager.NameNotFoundException) {
      promise.reject("UPDATE_NO_SELF", "Package identity unavailable.", e)
      return
    }
    val source = if (Build.VERSION.SDK_INT >= 30) {
      runCatching {
        // SDK-37-verified getters (javap on the runner's android.jar,
        // 2026-12-20): getInitiatingPackageName()/getInstallingPackageName()
        // — the API-30 class exposes the *PackageName forms, not the
        // short names guessed the first time around.
        val i = context.packageManager.getInstallSourceInfo(context.packageName)
        i.initiatingPackageName ?: i.installingPackageName
      }.getOrNull()
    } else {
      // API 24-29 fallback (the 2026-12-30 funnel ruling: Play-installed
      // builds keep the plain-text direction — the install-source gate
      // must read the Play installer on Android 7-10 too, not only on
      // API 30+; minSdk is 24). getInstallerPackageName is deprecated on
      // newer APIs but is the documented source below API 30.
      @Suppress("DEPRECATION")
      runCatching {
        context.packageManager.getInstallerPackageName(context.packageName)
      }.getOrNull()
    }
    result.putString("installerSource", source)
    result.putBoolean(
      "canInstall",
      Build.VERSION.SDK_INT < Build.VERSION_CODES.O ||
        context.packageManager.canRequestPackageInstalls(),
    )
    promise.resolve(result)
  }

  /** Download the release APK (user consented via the sheet), verify it,
   * and open the system installer. The OS's own sheet is the final say —
   * no silent install path exists here. */
  @ReactMethod
  fun downloadUpdate(url: String, promise: Promise) {
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O &&
      !context.packageManager.canRequestPackageInstalls()
    ) {
      runCatching {
        context.startActivity(
          Intent(
            Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES,
            Uri.parse("package:${context.packageName}"),
          ).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK),
        )
      }
      promise.reject(
        "INSTALL_PERMISSION",
        "Allow “Install unknown apps” for Root My Android, then tap Upgrade Now again.",
      )
      return
    }

    Thread {
      try {
        val dir = File(context.cacheDir, "updates").apply { mkdirs() }
        val apk = File(dir, "rma-update.apk")
        download(url, apk)
        val downloadedVersion = verifyApk(apk)
        val current = versionCodeOf(context.packageManager.getPackageInfo(context.packageName, 0))
        if (downloadedVersion <= current) {
          throw IllegalStateException(
            "The downloaded build is not newer than the installed one.",
          )
        }
        val uri = FileProvider.getUriForFile(
          context,
          "${context.packageName}.fileprovider",
          apk,
        )
        context.startActivity(
          Intent(Intent.ACTION_VIEW).apply {
            setDataAndType(uri, "application/vnd.android.package-archive")
            addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_ACTIVITY_NEW_TASK)
          },
        )
        promise.resolve("Installer opened. Confirm the install on the phone.")
      } catch (e: Exception) {
        promise.reject("UPDATE_ERROR", e.message, e)
      }
    }.start()
  }

  private fun download(url: String, dest: File) {
    val conn = (URL(url).openConnection() as HttpURLConnection).apply {
      connectTimeout = 15_000
      readTimeout = 120_000
      instanceFollowRedirects = true
      setRequestProperty("User-Agent", "RootMyAndroid-Android")
    }
    try {
      val code = conn.responseCode
      if (code !in 200..299) throw IOException("Download failed (HTTP $code).")
      conn.inputStream.use { input ->
        dest.outputStream().use { output -> input.copyTo(output) }
      }
    } finally {
      conn.disconnect()
    }
  }

  /** Verify package + pinned UPLOAD signer; return the APK's versionCode. */
  private fun verifyApk(apk: File): Long {
    val pm = context.packageManager
    val info = archiveInfo(pm, apk.absolutePath)
      ?: throw IllegalStateException("The downloaded file is not a valid APK.")
    if (info.packageName != context.packageName) {
      throw IllegalStateException("The downloaded APK is not Root My Android.")
    }
    val signer = if (Build.VERSION.SDK_INT >= 28) {
      val signing = info.signingInfo ?: throw IllegalStateException("The APK has no signer.")
      signing.apkContentsSigners.firstOrNull()
        ?: throw IllegalStateException("The APK has no signer.")
    } else {
      legacySigner(info) ?: throw IllegalStateException("The APK has no signer.")
    }
    val digest = MessageDigest.getInstance("SHA-256").digest(signer.toByteArray())
    val hex = digest.joinToString("") { "%02x".format(it) }
    if (hex != UPLOAD_SIGNER_SHA256) {
      throw IllegalStateException("Update signer mismatch — refusing to install.")
    }
    return versionCodeOf(info)
  }

  @Suppress("DEPRECATION")
  private fun versionCodeOf(info: PackageInfo): Long =
    if (Build.VERSION.SDK_INT >= 28) info.longVersionCode else info.versionCode.toLong()

  @Suppress("DEPRECATION")
  private fun legacySigner(info: PackageInfo): android.content.pm.Signature? =
    info.signatures?.firstOrNull()

  @Suppress("DEPRECATION")
  private fun archiveInfo(pm: PackageManager, path: String): PackageInfo? =
    if (Build.VERSION.SDK_INT >= 28) {
      pm.getPackageArchiveInfo(path, PackageManager.GET_SIGNING_CERTIFICATES)
    } else {
      pm.getPackageArchiveInfo(path, PackageManager.GET_SIGNATURES)
    }

  companion object {
    /** Our upload key — pinned as AllowedAPKSigningKeys in the F-Droid
     * recipe; identical across appstore + fdroid flavors. */
    private const val UPLOAD_SIGNER_SHA256 =
      "1c59c4331c9c8f1fc0e41578ef47ac404396ba7596f5a4c8e94528d4886bceca"
  }
}
