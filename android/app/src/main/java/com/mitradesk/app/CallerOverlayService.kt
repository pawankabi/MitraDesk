package com.mitradesk.app

import android.annotation.SuppressLint
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.Service
import android.content.Context
import android.content.Intent
import android.graphics.Color
import android.graphics.PixelFormat
import android.graphics.drawable.GradientDrawable
import android.net.Uri
import android.os.Build
import android.os.Handler
import android.os.IBinder
import android.os.Looper
import android.provider.Settings
import android.view.Gravity
import android.view.LayoutInflater
import android.view.MotionEvent
import android.view.View
import android.view.WindowManager
import android.widget.Button
import android.widget.LinearLayout
import android.widget.TextView
import androidx.core.app.NotificationCompat

class CallerOverlayService : Service() {

    private var windowManager: WindowManager? = null
    private var overlayView: View? = null
    private val autoHideHandler = Handler(Looper.getMainLooper())
    private val autoHideRunnable = Runnable { stopSelf() }

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        startForegroundSafe()

        if (!Settings.canDrawOverlays(this)) {
            stopSelf()
            return START_NOT_STICKY
        }

        val phone = intent?.getStringExtra(EXTRA_PHONE) ?: ""
        val name = intent?.getStringExtra(EXTRA_NAME) ?: ""
        val shopName = intent?.getStringExtra(EXTRA_SHOP) ?: ""
        val company = intent?.getStringExtra(EXTRA_COMPANY) ?: ""
        val location = intent?.getStringExtra(EXTRA_LOCATION) ?: ""
        val address = intent?.getStringExtra(EXTRA_ADDRESS) ?: ""
        val retailerId = intent?.getStringExtra(EXTRA_RETAILER_ID) ?: ""
        val label = intent?.getStringExtra(EXTRA_LABEL) ?: ""
        val type = intent?.getStringExtra(EXTRA_TYPE) ?: "retailer"

        showOverlay(phone, name, shopName, company, location, address, retailerId, label, type)

        // Automatically dismiss after 35 seconds if the user doesn't close it earlier
        autoHideHandler.removeCallbacks(autoHideRunnable)
        autoHideHandler.postDelayed(autoHideRunnable, 35_000L)

        return START_NOT_STICKY
    }

    private fun startForegroundSafe() {
        val channelId = "mitradesk_caller_id_channel"
        val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            val channel = NotificationChannel(
                channelId,
                getString(R.string.channel_caller_id),
                NotificationManager.IMPORTANCE_LOW
            )
            manager.createNotificationChannel(channel)
        }
        val notification: Notification = NotificationCompat.Builder(this, channelId)
            .setSmallIcon(R.drawable.ic_mitradesk_logo)
            .setContentTitle("MitraDesk Caller ID")
            .setContentText("Saved retailer call detected")
            .setPriority(NotificationCompat.PRIORITY_LOW)
            .build()

        startForeground(101, notification)
    }

    @SuppressLint("ClickableViewAccessibility", "InflateParams")
    private fun showOverlay(
        phone: String,
        name: String,
        shopName: String,
        company: String,
        location: String,
        address: String,
        retailerId: String,
        label: String,
        type: String
    ) {
        removeOverlay()

        windowManager = getSystemService(Context.WINDOW_SERVICE) as WindowManager
        val inflater = LayoutInflater.from(this)
        val view = inflater.inflate(R.layout.overlay_caller_id, null)

        val headerView = view.findViewById<LinearLayout>(R.id.overlay_header)
        val txtBadge = view.findViewById<TextView>(R.id.txt_badge)
        val txtShop = view.findViewById<TextView>(R.id.txt_shop_name)
        val txtName = view.findViewById<TextView>(R.id.txt_retailer_name)
        val txtPhoneMeta = view.findViewById<TextView>(R.id.txt_phone_meta)
        val txtLocationAddress = view.findViewById<TextView>(R.id.txt_location_address)
        val btnClose = view.findViewById<TextView>(R.id.btn_close)
        val btnWhatsApp = view.findViewById<Button>(R.id.btn_whatsapp)
        val btnOpenApp = view.findViewById<Button>(R.id.btn_open_app)

        // Brand color cue: Amber for Spice Money, Blue for Fino Bank, Emerald for Lead
        val compLower = company.lowercase()
        val headerColor = when {
            type == "lead" -> Color.parseColor("#047857")
            compLower.contains("spice") -> Color.parseColor("#D97706")
            compLower.contains("fino") -> Color.parseColor("#1D4ED8")
            else -> Color.parseColor("#1E293B")
        }
        val radiusPx = (18 * resources.displayMetrics.density)
        headerView.background = GradientDrawable().apply {
            setColor(headerColor)
            cornerRadii = floatArrayOf(radiusPx, radiusPx, radiusPx, radiusPx, 0f, 0f, 0f, 0f)
        }

        val badgeParts = mutableListOf<String>()
        if (company.isNotBlank()) badgeParts.add(company)
        if (retailerId.isNotBlank()) badgeParts.add("ID: $retailerId")
        if (label.isNotBlank()) badgeParts.add(label)
        txtBadge.text = if (badgeParts.isNotEmpty()) badgeParts.joinToString(" · ") else "MitraDesk Caller ID"

        txtShop.text = if (shopName.isNotBlank()) shopName else name
        txtName.text = name
        txtPhoneMeta.text = "+91 ${CallerStorage.normalizeLast10(phone)}"

        val locParts = mutableListOf<String>()
        if (location.isNotBlank()) locParts.add(location)
        if (address.isNotBlank()) locParts.add(address)
        txtLocationAddress.text = locParts.joinToString(" · ")
        txtLocationAddress.visibility = if (locParts.isEmpty()) View.GONE else View.VISIBLE

        btnClose.setOnClickListener {
            stopSelf()
        }

        btnWhatsApp.setOnClickListener {
            try {
                val last10 = CallerStorage.normalizeLast10(phone)
                val waIntent = Intent(Intent.ACTION_VIEW, Uri.parse("https://wa.me/91$last10"))
                waIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
                startActivity(waIntent)
            } catch (_: Exception) {
                // ignore if WhatsApp/browser unavailable
            }
            stopSelf()
        }

        btnOpenApp.setOnClickListener {
            val openIntent = Intent(this, MainActivity::class.java).apply {
                addFlags(Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_SINGLE_TOP)
                putExtra(MainActivity.EXTRA_CALLER_PHONE, CallerStorage.normalizeLast10(phone))
            }
            startActivity(openIntent)
            stopSelf()
        }

        val layoutType = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
            WindowManager.LayoutParams.TYPE_APPLICATION_OVERLAY
        } else {
            @Suppress("DEPRECATION")
            WindowManager.LayoutParams.TYPE_PHONE
        }

        val params = WindowManager.LayoutParams(
            WindowManager.LayoutParams.MATCH_PARENT,
            WindowManager.LayoutParams.WRAP_CONTENT,
            layoutType,
            WindowManager.LayoutParams.FLAG_NOT_FOCUSABLE or
                WindowManager.LayoutParams.FLAG_SHOW_WHEN_LOCKED or
                WindowManager.LayoutParams.FLAG_LAYOUT_IN_SCREEN,
            PixelFormat.TRANSLUCENT
        ).apply {
            gravity = Gravity.TOP or Gravity.CENTER_HORIZONTAL
            y = (110 * resources.displayMetrics.density).toInt()
        }

        // Allow dragging the Truecaller-style popup vertically up/down
        var initialY = 0
        var initialTouchY = 0f
        headerView.setOnTouchListener { _, event ->
            when (event.action) {
                MotionEvent.ACTION_DOWN -> {
                    initialY = params.y
                    initialTouchY = event.rawY
                    true
                }
                MotionEvent.ACTION_MOVE -> {
                    params.y = (initialY + (event.rawY - initialTouchY)).toInt().coerceAtLeast(40)
                    try {
                        windowManager?.updateViewLayout(view, params)
                    } catch (_: Exception) {
                    }
                    true
                }
                else -> false
            }
        }

        overlayView = view
        windowManager?.addView(view, params)
    }

    private fun removeOverlay() {
        overlayView?.let {
            try {
                windowManager?.removeView(it)
            } catch (_: Exception) {
                // already detached
            }
        }
        overlayView = null
    }

    override fun onDestroy() {
        autoHideHandler.removeCallbacks(autoHideRunnable)
        removeOverlay()
        super.onDestroy()
    }

    companion object {
        const val EXTRA_PHONE = "extra_phone"
        const val EXTRA_NAME = "extra_name"
        const val EXTRA_SHOP = "extra_shop"
        const val EXTRA_COMPANY = "extra_company"
        const val EXTRA_LOCATION = "extra_location"
        const val EXTRA_ADDRESS = "extra_address"
        const val EXTRA_RETAILER_ID = "extra_retailer_id"
        const val EXTRA_LABEL = "extra_label"
        const val EXTRA_TYPE = "extra_type"

        fun show(context: Context, entry: CallerEntry) {
            val intent = Intent(context, CallerOverlayService::class.java).apply {
                putExtra(EXTRA_PHONE, entry.phone)
                putExtra(EXTRA_NAME, entry.name)
                putExtra(EXTRA_SHOP, entry.shopName)
                putExtra(EXTRA_COMPANY, entry.company)
                putExtra(EXTRA_LOCATION, entry.location)
                putExtra(EXTRA_ADDRESS, entry.address)
                putExtra(EXTRA_RETAILER_ID, entry.retailerId)
                putExtra(EXTRA_LABEL, entry.label)
                putExtra(EXTRA_TYPE, entry.type)
            }
            if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
                context.startForegroundService(intent)
            } else {
                context.startService(intent)
            }
        }
    }
}
