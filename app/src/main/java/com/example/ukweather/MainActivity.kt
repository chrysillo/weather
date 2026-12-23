package com.example.ukweather

import android.Manifest
import android.app.Activity
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.view.WindowInsets
import android.widget.FrameLayout
import android.webkit.GeolocationPermissions
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebChromeClient
import android.webkit.WebView
import android.webkit.WebViewClient
import android.window.OnBackInvokedDispatcher
import androidx.webkit.WebViewAssetLoader

class MainActivity : Activity() {
    private lateinit var web: WebView
    /** False once the renderer is gone and the WebView destroyed, until recreate() builds a new one. */
    private var webAlive = true
    private var pendingGeo: Pair<String, GeolocationPermissions.Callback>? = null

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        web = WebView(this)
        val background = getColor(R.color.page_background)
        web.setBackgroundColor(background)
        web.settings.javaScriptEnabled = true
        web.settings.domStorageEnabled = true
        web.settings.setGeolocationEnabled(true)
        // Everything is served by the asset loader below; no file:// or content:// access.
        web.settings.allowFileAccess = false
        web.settings.allowContentAccess = false
        if (BuildConfig.DEBUG) WebView.setWebContentsDebuggingEnabled(true)
        // Serve bundled assets from a https origin so ES modules load.
        val assets = WebViewAssetLoader.Builder()
            .addPathHandler("/assets/", WebViewAssetLoader.AssetsPathHandler(this))
            .build()
        web.webViewClient = object : WebViewClient() {
            override fun shouldInterceptRequest(view: WebView, request: WebResourceRequest): WebResourceResponse? =
                assets.shouldInterceptRequest(request.url)

            // Stay on the app's own pages; anything else opens in the browser.
            override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
                if (request.url.host == WebViewAssetLoader.DEFAULT_DOMAIN) return false
                runCatching { startActivity(Intent(Intent.ACTION_VIEW, request.url)) }
                return true
            }

            // The renderer was killed (usually for memory) or crashed. The WebView can't be reused, so rebuild the
            // screen rather than let the app crash; the page reloads from its saved forecast.
            override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
                (view.parent as? FrameLayout)?.removeView(view)
                view.destroy()
                webAlive = false
                recreate()
                return true
            }
        }
        web.webChromeClient = object : WebChromeClient() {
            override fun onGeolocationPermissionsShowPrompt(origin: String, callback: GeolocationPermissions.Callback) {
                if (checkSelfPermission(Manifest.permission.ACCESS_COARSE_LOCATION) == PackageManager.PERMISSION_GRANTED) {
                    callback.invoke(origin, true, false)
                } else {
                    pendingGeo = origin to callback
                    requestPermissions(arrayOf(Manifest.permission.ACCESS_COARSE_LOCATION), REQ_LOCATION)
                }
            }
        }
        window.decorView.setBackgroundColor(background)
        val root = FrameLayout(this)
        root.addView(web)
        root.setOnApplyWindowInsetsListener { v, insets ->
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
                val b = insets.getInsets(WindowInsets.Type.systemBars())
                v.setPadding(b.left, b.top, b.right, b.bottom)
            } else {
                @Suppress("DEPRECATION")
                v.setPadding(insets.systemWindowInsetLeft, insets.systemWindowInsetTop, insets.systemWindowInsetRight, insets.systemWindowInsetBottom)
            }
            insets
        }
        setContentView(root)
        // Android 16 no longer calls onBackPressed(); earlier versions still do.
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU) {
            onBackInvokedDispatcher.registerOnBackInvokedCallback(OnBackInvokedDispatcher.PRIORITY_DEFAULT) { goBack() }
        }
        val page = "https://${WebViewAssetLoader.DEFAULT_DOMAIN}/assets/index.html"
        web.loadUrl(if (BuildConfig.MOCK_DATA) "$page?mock" else page)
    }

    @Deprecated("Deprecated in Java")
    override fun onBackPressed() = goBack()

    /** Back closes a panel open in the page (closeTop in main.js), and leaves the app when there is none. */
    private fun goBack() {
        if (!webAlive) return leave()
        web.evaluateJavascript("window.closeTop?.()") { closed -> if (closed != "true") leave() }
    }

    @Suppress("DEPRECATION")
    private fun leave() = super.onBackPressed()

    override fun onPause() {
        if (webAlive) web.onPause()
        super.onPause()
    }

    override fun onResume() {
        super.onResume()
        if (webAlive) web.onResume()
    }

    override fun onDestroy() {
        if (webAlive) web.destroy()
        super.onDestroy()
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<out String>, grantResults: IntArray) {
        if (requestCode != REQ_LOCATION) return
        val granted = grantResults.firstOrNull() == PackageManager.PERMISSION_GRANTED
        pendingGeo?.let { (origin, cb) -> cb.invoke(origin, granted, false) }
        pendingGeo = null
    }

    private companion object { const val REQ_LOCATION = 1 }
}
