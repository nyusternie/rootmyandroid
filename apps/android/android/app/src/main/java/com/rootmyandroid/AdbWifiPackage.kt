// apps/android/android/app/src/main/java/com/rootmyandroid/AdbWifiPackage.kt
package com.rootmyandroid

import com.facebook.react.ReactPackage
import com.facebook.react.bridge.NativeModule
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.uimanager.ViewManager

/** Wireless-ADB + llama-server setup bridge (2027-01-01): the pairing /
 *  shell / sync-push module and the in-app llama-server installer. */
class AdbWifiPackage : ReactPackage {
  override fun createNativeModules(reactContext: ReactApplicationContext): List<NativeModule> =
    listOf(AdbWifiModule(reactContext), LlamaSetupModule(reactContext))

  override fun createViewManagers(reactContext: ReactApplicationContext): List<ViewManager<*, *>> =
    emptyList()
}
