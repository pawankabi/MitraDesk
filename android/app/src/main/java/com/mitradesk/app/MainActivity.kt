package com.mitradesk.app

import android.annotation.SuppressLint
import android.app.role.RoleManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.os.Message
import android.provider.Settings
import android.webkit.JavascriptInterface
import android.webkit.WebChromeClient
import android.webkit.WebResourceRequest
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import androidx.activity.OnBackPressedCallback
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView

    private val callRoleLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) {
        // After Caller ID role prompt completes, ensure Overlay permission is also granted
        if (!Settings.canDrawOverlays(this)) {
            openOverlaySettings()
        }
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)

        webView = WebView(this)
        setContentView(webView)

        val settings: WebSettings = webView.settings
        settings.javaScriptEnabled = true
        settings.domStorageEnabled = true
        settings.databaseEnabled = true
        settings.cacheMode = WebSettings.LOAD_DEFAULT
        settings.setSupportMultipleWindows(true)
        settings.javaScriptCanOpenWindowsAutomatically = true

        webView.addJavascriptInterface(MitraDeskJsBridge(this), "MitraDeskAndroid")

        webView.webViewClient = object : WebViewClient() {
            override fun shouldOverrideUrlLoading(
                view: WebView?,
                request: WebResourceRequest?
            ): Boolean {
                val url = request?.url?.toString() ?: return false
                if (url.startsWith("tel:") || url.startsWith("sms:") || url.startsWith("smsto:")) {
                    openExternal(url)
                    return true
                }
                if (url.startsWith("https://wa.me/") || url.contains("github.com/")) {
                    openExternal(url)
                    return true
                }
                return false
            }
        }

        webView.webChromeClient = object : WebChromeClient() {
            override fun onCreateWindow(
                view: WebView?,
                isDialog: Boolean,
                isUserGesture: Boolean,
                resultMsg: Message?
            ): Boolean {
                val href = view?.handler?.obtainMessage()
                view?.requestFocusNodeHref(href)
                val targetUrl = href?.data?.getString("url")
                if (!targetUrl.isNullOrBlank()) {
                    openExternal(targetUrl)
                }
                return false
            }
        }

        onBackPressedDispatcher.addCallback(this, object : OnBackPressedCallback(true) {
            override fun handleOnBackPressed() {
                if (webView.canGoBack()) {
                    webView.goBack()
                } else {
                    isEnabled = false
                    onBackPressedDispatcher.onBackPressed()
                }
            }
        })

        loadInitialUrl(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        loadInitialUrl(intent)
    }

    private fun loadInitialUrl(intent: Intent?) {
        val baseUrl = CallerStorage.getAppUrl(this)
        val callerPhone = intent?.getStringExtra(EXTRA_CALLER_PHONE)
        val target = if (!callerPhone.isNullOrBlank()) {
            val sep = if (baseUrl.contains("?")) "&" else "?"
            "$baseUrl${sep}caller=${Uri.encode(callerPhone)}"
        } else {
            baseUrl
        }
        webView.loadUrl(target)
    }

    private fun openExternal(url: String) {
        try {
            val intent = Intent(Intent.ACTION_VIEW, Uri.parse(url))
            startActivity(intent)
        } catch (_: Exception) {
            // ignore missing handler app
        }
    }

    private fun openOverlaySettings() {
        val intent = Intent(
            Settings.ACTION_MANAGE_OVERLAY_PERMISSION,
            Uri.parse("package:$packageName")
        )
        startActivity(intent)
    }

    fun requestAllCallerPermissions() {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val roleManager = getSystemService(Context.ROLE_SERVICE) as RoleManager
            if (roleManager.isRoleAvailable(RoleManager.ROLE_CALL_SCREENING) &&
                !roleManager.isRoleHeld(RoleManager.ROLE_CALL_SCREENING)
            ) {
                callRoleLauncher.launch(roleManager.createRequestRoleIntent(RoleManager.ROLE_CALL_SCREENING))
                return
            }
        }
        if (!Settings.canDrawOverlays(this)) {
            openOverlaySettings()
        }
    }

    fun hasAllCallerPermissions(): Boolean {
        val overlayOk = Settings.canDrawOverlays(this)
        val roleOk = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.Q) {
            val roleManager = getSystemService(Context.ROLE_SERVICE) as RoleManager
            roleManager.isRoleHeld(RoleManager.ROLE_CALL_SCREENING)
        } else {
            true
        }
        return overlayOk && roleOk
    }

    inner class MitraDeskJsBridge(private val context: Context) {

        @JavascriptInterface
        fun syncDirectory(entriesJson: String) {
            CallerStorage.saveDirectoryJson(context, entriesJson)
        }

        @JavascriptInterface
        fun consumePendingCalls(): String {
            return CallerStorage.consumePendingCallsJson(context)
        }

        @JavascriptInterface
        fun requestCallerPermissions() {
            runOnUiThread { requestAllCallerPermissions() }
        }

        @JavascriptInterface
        fun hasCallerPermissions(): String {
            return hasAllCallerPermissions().toString()
        }

        @JavascriptInterface
        fun openExternalUrl(url: String) {
            runOnUiThread { openExternal(url) }
        }

        @JavascriptInterface
        fun triggerTestPopup() {
            runOnUiThread {
                if (!Settings.canDrawOverlays(context)) {
                    openOverlaySettings()
                    return@runOnUiThread
                }
                val sample = CallerEntry(
                    phoneKey = "9835112233",
                    phone = "9835112233",
                    type = "retailer",
                    name = "राजेश कुमार महतो",
                    shopName = "माँ दुर्गा ऑनलाइन सेंटर",
                    company = "Spice Money",
                    location = "सरायकेला बाज़ार",
                    address = "मेन रोड, बस स्टैंड के सामने",
                    retailerId = "SDL88421",
                    label = "स्टाफ / Staff"
                )
                CallerOverlayService.show(context, sample)
            }
        }
    }

    companion object {
        const val EXTRA_CALLER_PHONE = "extra_caller_phone"
    }
}
