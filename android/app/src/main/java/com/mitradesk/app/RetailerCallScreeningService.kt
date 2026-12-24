package com.mitradesk.app

import android.os.Build
import android.telecom.Call
import android.telecom.CallScreeningService
import androidx.annotation.RequiresApi

/**
 * Official Android 10+ CallScreeningService.
 * Only displays the floating Caller ID card when the incoming number
 * matches a saved MitraDesk retailer or lead (primary or any alternate number).
 */
@RequiresApi(Build.VERSION_CODES.Q)
class RetailerCallScreeningService : CallScreeningService() {

    override fun onScreenCall(callDetails: Call.Details) {
        val rawNumber = callDetails.handle?.schemeSpecificPart ?: ""
        val isIncoming = callDetails.callDirection == Call.Details.DIRECTION_INCOMING

        if (isIncoming && rawNumber.isNotBlank()) {
            val match = CallerStorage.findMatch(this, rawNumber)
            if (match != null) {
                CallerStorage.queueCallEvent(this, rawNumber, "incoming")
                CallerOverlayService.show(this, match)
            }
        }

        // Never block, reject, or silence any call — only identify saved retailers
        val response = CallResponse.Builder()
            .setDisallowCall(false)
            .setRejectCall(false)
            .setSkipCallLog(false)
            .setSkipNotification(false)
            .build()
        respondToCall(callDetails, response)
    }
}
