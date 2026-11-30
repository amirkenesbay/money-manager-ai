package ai.moneymanager.web.payment

import ai.moneymanager.domain.model.UserInfo
import ai.moneymanager.domain.text.parsePaymentAmount
import ai.moneymanager.service.payment.CardPayment
import ai.moneymanager.service.payment.MAX_MERCHANT_LENGTH
import ai.moneymanager.service.payment.PaymentHookService
import ai.moneymanager.service.payment.PaymentRecordResult
import ai.moneymanager.web.API_V1_PREFIX
import ai.moneymanager.web.error.API_ERROR_KEY_PREFIX
import ai.moneymanager.web.error.ApiErrorCode
import ai.moneymanager.web.error.ApiException
import ai.moneymanager.web.error.badRequest
import ai.moneymanager.web.input.requireWithinMax
import org.springframework.http.HttpHeaders
import org.springframework.http.HttpStatus
import org.springframework.http.ResponseEntity
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestHeader
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController

const val PAYMENT_HOOK_PATH = "$API_V1_PREFIX/hooks/payment"
private const val PAYMENT_HOOK_SETTINGS_PATH = "$API_V1_PREFIX/me/payment-hook"
private const val BEARER_PREFIX = "Bearer "
private const val PAYMENT_AMOUNT_KEY = "${API_ERROR_KEY_PREFIX}payment_amount"
private const val PAYMENT_NO_GROUP_KEY = "${API_ERROR_KEY_PREFIX}payment_no_group"

data class PaymentHookRequest(val amount: String? = null, val merchant: String? = null, val card: String? = null)

data class PaymentHookResponse(val recorded: Boolean)

data class PaymentHookStatus(val enabled: Boolean)

data class PaymentHookToken(val token: String)

@RestController
class PaymentHookController(
    private val paymentHookService: PaymentHookService,
) {
    @PostMapping(PAYMENT_HOOK_PATH)
    fun receive(
        @RequestHeader(HttpHeaders.AUTHORIZATION, required = false) authorization: String?,
        @RequestBody request: PaymentHookRequest,
    ): ResponseEntity<PaymentHookResponse> {
        val token = authorization?.takeIf { it.startsWith(BEARER_PREFIX) }?.removePrefix(BEARER_PREFIX)?.trim()?.takeIf { it.isNotEmpty() }
            ?: throw ApiException(ApiErrorCode.UNAUTHORIZED)
        val amount = parsePaymentAmount(request.amount) ?: throw badRequest(PAYMENT_AMOUNT_KEY)
        requireWithinMax(amount)
        val payment = CardPayment(amount, request.merchant.cleaned(), request.card.cleaned())
        return when (paymentHookService.record(token, payment)) {
            is PaymentRecordResult.Recorded -> ResponseEntity.status(HttpStatus.CREATED).body(PaymentHookResponse(recorded = true))
            PaymentRecordResult.Repeated -> ResponseEntity.ok(PaymentHookResponse(recorded = false))
            PaymentRecordResult.UnknownToken -> throw ApiException(ApiErrorCode.UNAUTHORIZED)
            PaymentRecordResult.NoGroup -> throw badRequest(PAYMENT_NO_GROUP_KEY)
        }
    }

    @GetMapping(PAYMENT_HOOK_SETTINGS_PATH)
    fun status(user: UserInfo): PaymentHookStatus = PaymentHookStatus(paymentHookService.isEnabled(checkNotNull(user.telegramUserId)))

    @PostMapping(PAYMENT_HOOK_SETTINGS_PATH)
    fun issue(user: UserInfo): PaymentHookToken = PaymentHookToken(paymentHookService.issue(checkNotNull(user.telegramUserId)))

    @DeleteMapping(PAYMENT_HOOK_SETTINGS_PATH)
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun revoke(user: UserInfo) = paymentHookService.revoke(checkNotNull(user.telegramUserId))

    private fun String?.cleaned(): String? = this?.trim()?.take(MAX_MERCHANT_LENGTH)?.takeIf { it.isNotEmpty() }
}
