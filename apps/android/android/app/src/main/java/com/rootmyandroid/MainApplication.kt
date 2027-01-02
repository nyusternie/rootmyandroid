package com.rootmyandroid

import android.app.Application
import com.facebook.react.PackageList
import com.facebook.react.ReactApplication
import com.facebook.react.ReactHost
import com.facebook.react.ReactNativeApplicationEntryPoint.loadReactNative
import com.facebook.react.defaults.DefaultReactHost.getDefaultReactHost

class MainApplication : Application(), ReactApplication {

  override val reactHost: ReactHost by lazy {
    getDefaultReactHost(
      context = applicationContext,
      packageList =
        PackageList(this).packages.apply {
          // Packages that cannot be autolinked yet can be added manually here, for example:
          // add(MyReactNativePackage())
          add(AuditPackage())
          add(AppsPackage())
          add(QrScanPackage())
          add(ScanPackage())
          add(RootzInstallerPackage())
          add(UpdatePackage())
          add(VpnFirewallPackage())
          add(SafFilesPackage())
          add(TrackersScannerPackage())
          add(TelemetryPackage())
          add(PrivacyPackage())
          add(RootzdLanePackage())
          add(UsbHostPackage())
          add(WebViewPackage())
          add(MasterKeyPackage())
          add(VoicePackage())
          add(RootzSetupPackage())
        },
    )
  }

  override fun onCreate() {
    super.onCreate()
    loadReactNative(this)
    // GlitchTip crash reporting, posture A: arm the SDK at startup ONLY
    // when the user already consented (TelemetryModule.initIfConsented
    // reads the telemetry_crash pref from the rooted_audit store; with
    // consent OFF — the default on every flavor — or an empty DSN this
    // is a no-op and nothing ever initializes).
    TelemetryModule.initIfConsented(this)
    // Privacy Lockdown automation trigger (owner rulings 2026-12-18):
    // screen-off applies the lock profile, user-present the unlock
    // profile — through rootzd's privacy ops over su. Registered here
    // so the BootCompletedReceiver-started process carries it from
    // boot; a no-op while no profile is stored.
    PrivacyLockdownReceiver.register(this)
  }
}
