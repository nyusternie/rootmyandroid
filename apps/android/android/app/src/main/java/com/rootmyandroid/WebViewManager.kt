package com.rootmyandroid

import android.webkit.WebView
import android.webkit.WebViewClient
import com.facebook.react.uimanager.SimpleViewManager
import com.facebook.react.uimanager.ThemedReactContext
import com.facebook.react.uimanager.annotations.ReactProp

/**
 * The DISCOVER tab's in-app browser WebView (owner order 2027-01-01:
 * "DISCOVER will also have a 'web browser' (modal) to view (external)
 * links"). JS name `RMAWebView` — the WebBrowserModal component hosts it
 * inside a React Native <Modal>.
 */
class WebViewManager : SimpleViewManager<WebView>() {
  override fun getName() = "RMAWebView"

  override fun createViewInstance(reactContext: ThemedReactContext): WebView {
    val view = WebView(reactContext)
    view.settings.javaScriptEnabled = true
    view.settings.domStorageEnabled = true
    view.webViewClient = WebViewClient()
    return view
  }

  @ReactProp(name = "url")
  fun setUrl(view: WebView, url: String?) {
    if (!url.isNullOrEmpty() && view.url != url) view.loadUrl(url)
  }
}
