// apps/android/android/app/src/main/java/com/rootmyandroid/RootzSetupModule.kt
package com.rootmyandroid

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.IntentFilter
import android.os.Build
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod
import com.facebook.react.modules.core.DeviceEventManagerModule

/**
 * The Agent Harness screen's thin bridge to the Rootz app's llama-server
 * setup (owner order 2027-01-01: the Rootz app owns the wireless-ADB
 * stack + the setup; the main app is a client — gauges + triggers only).
 *
 *   startSetup()     -> broadcast com.rootmyandroid.rootz.SETUP_LLAMA
 *   requestStatus()  -> broadcast com.rootmyandroid.rootz.SETUP_STATUS
 *   event "rootzSetupProgress" { phase, pct, detail, wireless }
 *                    <- broadcast com.rootmyandroid.rootz.SETUP_PROGRESS
 */
class RootzSetupModule(reactApplicationContext: ReactApplicationContext) :
  ReactContextBaseJavaModule(reactApplicationContext) {

  private val receiver = object : BroadcastReceiver() {
    override fun onReceive(context: Context?, intent: Intent?) {
      if (intent == null) return
      emit(
        intent.getStringExtra("phase") ?: "idle",
        intent.getIntExtra("pct", 0),
        intent.getStringExtra("detail") ?: "",
        intent.getStringExtra("wireless") ?: "",
      )
    }
  }

  init {
    try {
      val filter = IntentFilter("com.rootmyandroid.rootz.SETUP_PROGRESS")
      if (Build.VERSION.SDK_INT >= 33) {
        reactApplicationContext.registerReceiver(receiver, filter, Context.RECEIVER_EXPORTED)
      } else {
        reactApplicationContext.registerReceiver(receiver, filter)
      }
    } catch (_: Exception) {
    }
  }

  override fun getName(): String = "RootzSetupModule"

  private fun emit(phase: String, pct: Int, detail: String, wireless: String) {
    try {
      val map = Arguments.createMap().apply {
        putString("phase", phase)
        putInt("pct", pct)
        putString("detail", detail)
        putString("wireless", wireless)
      }
      reactApplicationContext
        .getJSModule(DeviceEventManagerModule.RCTDeviceEventEmitter::class.java)
        .emit("rootzSetupProgress", map)
    } catch (_: Exception) {
    }
  }

  @ReactMethod
  fun startSetup(promise: Promise) {
    send("com.rootmyandroid.rootz.SETUP_LLAMA", promise)
  }

  @ReactMethod
  fun requestStatus(promise: Promise) {
    send("com.rootmyandroid.rootz.SETUP_STATUS", promise)
  }

  private fun send(action: String, promise: Promise) {
    try {
      val i = Intent(action).setPackage("com.rootmyandroid.rootz")
      reactApplicationContext.sendBroadcast(i)
      promise.resolve(true)
    } catch (e: Exception) {
      promise.reject("ROOTZ_SETUP", e.message, e)
    }
  }
}
