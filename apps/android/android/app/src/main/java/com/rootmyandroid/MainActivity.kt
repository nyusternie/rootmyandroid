package com.rootmyandroid

import android.content.Intent
import com.facebook.react.ReactActivity
import com.facebook.react.ReactActivityDelegate
import com.facebook.react.defaults.DefaultNewArchitectureEntryPoint.fabricEnabled
import com.facebook.react.defaults.DefaultReactActivityDelegate

class MainActivity : ReactActivity() {

  /**
   * Returns the name of the main component registered from JavaScript. This is used to schedule
   * rendering of the component.
   */
  override fun getMainComponentName(): String = "RootMyAndroid"

  /**
   * Returns the instance of the [ReactActivityDelegate]. We use [DefaultReactActivityDelegate]
   * which allows you to enable New Architecture with a single boolean flags [fabricEnabled]
   */
  override fun createReactActivityDelegate(): ReactActivityDelegate =
      DefaultReactActivityDelegate(this, mainComponentName, fabricEnabled)

  /**
   * File Explorer (owner order 2026-11-29): the SAF tree picker's
   * ACTION_OPEN_DOCUMENT_TREE result routes straight to the SafFilesModule
   * instance (the system picker is the holder's grant — nothing is granted
   * without it).
   */
  override fun onActivityResult(requestCode: Int, resultCode: Int, data: Intent?) {
    super.onActivityResult(requestCode, resultCode, data)
    if (requestCode == SafFilesModule.REQUEST_TREE) {
      SafFilesModule.instance?.onTreeResult(resultCode, data)
    }
    if (requestCode == MasterKeyModule.REQUEST_IMAGE) {
      MasterKeyModule.instance?.onImageResult(resultCode, data)
    }
    if (requestCode == VoiceModule.REQUEST_VOICE) {
      VoiceModule.instance?.onVoiceResult(resultCode, data)
    }
  }
}
