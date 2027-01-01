// apps/android/android/app/src/main/java/com/rootmyandroid/VoiceModule.kt
package com.rootmyandroid

// The Concierge voice-input bridge (owner order 2027-01-01: "long-press
// the Concierge should open a voice input BOTTOM SHEET"). The system
// speech recognizer (RecognizerIntent.ACTION_RECOGNIZE_SPEECH) owns the
// microphone + the recognition UI-less capture: this module only starts
// it and hands the first transcript back — no audio ever touches our
// code or leaves the device through us. The result lands in
// MainActivity.onActivityResult → VoiceModule.instance?.onVoiceResult.

import android.app.Activity
import android.content.Intent
import android.speech.RecognizerIntent
import com.facebook.react.bridge.Promise
import com.facebook.react.bridge.ReactApplicationContext
import com.facebook.react.bridge.ReactContextBaseJavaModule
import com.facebook.react.bridge.ReactMethod

class VoiceModule(private val ctx: ReactApplicationContext) :
  ReactContextBaseJavaModule(ctx) {

  companion object {
    const val NAME = "VoiceModule"
    const val REQUEST_VOICE = 47202
    @Volatile
    var instance: VoiceModule? = null
  }

  init {
    instance = this
  }

  override fun getName(): String = NAME

  private var pending: Promise? = null

  /** Open the system speech recognizer; resolves the first transcript or
   *  null when the user cancelled / nothing was recognised. */
  @ReactMethod
  fun listen(prompt: String, promise: Promise) {
    val activity = ctx.currentActivity
    if (activity == null) {
      promise.reject("NO_ACTIVITY", "no activity")
      return
    }
    if (pending != null) {
      promise.reject("VOICE_BUSY", "a voice session is already open")
      return
    }
    val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
    intent.putExtra(RecognizerIntent.EXTRA_LANGUAGE_MODEL, RecognizerIntent.LANGUAGE_MODEL_FREE_FORM)
    intent.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 1)
    if (prompt.isNotEmpty()) intent.putExtra(RecognizerIntent.EXTRA_PROMPT, prompt)
    pending = promise
    try {
      activity.startActivityForResult(intent, REQUEST_VOICE)
    } catch (e: Exception) {
      pending = null
      promise.reject("VOICE_UNAVAILABLE", e.message ?: "speech recognition unavailable")
    }
  }

  /** Called by MainActivity.onActivityResult with the recognizer result. */
  fun onVoiceResult(resultCode: Int, data: Intent?) {
    val promise = pending
    pending = null
    if (promise == null) return
    if (resultCode != Activity.RESULT_OK || data == null) {
      promise.resolve(null)
      return
    }
    val results = data.getStringArrayListExtra(RecognizerIntent.EXTRA_RESULTS)
    promise.resolve(results?.firstOrNull())
  }

  /** Is a speech recognizer installed on this device? */
  @ReactMethod
  fun isAvailable(promise: Promise) {
    try {
      val intent = Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH)
      val resolved = ctx.packageManager.resolveActivity(intent, 0)
      promise.resolve(resolved != null)
    } catch (e: Exception) {
      promise.resolve(false)
    }
  }
}
