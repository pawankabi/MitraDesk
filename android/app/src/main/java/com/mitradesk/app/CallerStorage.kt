package com.mitradesk.app

import android.content.Context
import org.json.JSONArray
import org.json.JSONObject

data class CallerEntry(
    val phoneKey: String,
    val phone: String,
    val type: String,
    val name: String,
    val shopName: String,
    val company: String,
    val location: String,
    val address: String,
    val retailerId: String,
    val label: String
)

object CallerStorage {
    private const val PREFS_NAME = "mitradesk_caller_prefs"
    private const val KEY_DIRECTORY = "caller_directory_json"
    private const val KEY_PENDING_CALLS = "pending_calls_json"
    private const val KEY_APP_URL = "live_app_url"

    fun normalizeLast10(raw: String): String {
        val digits = raw.filter { it.isDigit() }
        return if (digits.length >= 10) digits.takeLast(10) else digits
    }

    fun getAppUrl(context: Context): String {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val saved = prefs.getString(KEY_APP_URL, null)
        return if (!saved.isNullOrBlank()) saved else BuildConfig.DEFAULT_APP_URL
    }

    fun saveAppUrl(context: Context, url: String) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        prefs.edit().putString(KEY_APP_URL, url.trim()).apply()
    }

    fun saveDirectoryJson(context: Context, jsonArrayString: String) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        prefs.edit().putString(KEY_DIRECTORY, jsonArrayString).apply()
    }

    fun findMatch(context: Context, rawPhone: String): CallerEntry? {
        val key = normalizeLast10(rawPhone)
        if (key.length < 10) return null

        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_DIRECTORY, "[]") ?: "[]"

        return try {
            val arr = JSONArray(raw)
            for (i in 0 until arr.length()) {
                val obj = arr.getJSONObject(i)
                val entryKey = normalizeLast10(obj.optString("phoneKey", obj.optString("phone", "")))
                if (entryKey == key) {
                    return CallerEntry(
                        phoneKey = entryKey,
                        phone = obj.optString("phone", key),
                        type = obj.optString("type", "retailer"),
                        name = obj.optString("name", ""),
                        shopName = obj.optString("shopName", ""),
                        company = obj.optString("company", ""),
                        location = obj.optString("location", ""),
                        address = obj.optString("address", ""),
                        retailerId = obj.optString("retailerId", ""),
                        label = obj.optString("label", "")
                    )
                }
            }
            null
        } catch (_: Exception) {
            null
        }
    }

    fun queueCallEvent(context: Context, phone: String, direction: String) {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_PENDING_CALLS, "[]") ?: "[]"
        try {
            val arr = JSONArray(raw)
            val obj = JSONObject()
            obj.put("phoneNumber", normalizeLast10(phone))
            obj.put("direction", direction)
            obj.put("timestampMs", System.currentTimeMillis())
            arr.put(obj)
            prefs.edit().putString(KEY_PENDING_CALLS, arr.toString()).apply()
        } catch (_: Exception) {
            // ignore storage errors
        }
    }

    fun consumePendingCallsJson(context: Context): String {
        val prefs = context.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_PENDING_CALLS, "[]") ?: "[]"
        prefs.edit().putString(KEY_PENDING_CALLS, "[]").apply()
        return raw
    }
}
