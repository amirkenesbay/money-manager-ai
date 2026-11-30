package ai.moneymanager.web.input

import ai.moneymanager.web.error.API_ERROR_KEY_PREFIX
import ai.moneymanager.web.error.badRequest
import java.math.BigDecimal
import java.time.LocalDate

const val MAX_DESCRIPTION_LENGTH = 200
val MAX_AMOUNT: BigDecimal = BigDecimal("1000000000000")

private const val INVALID_AMOUNT_KEY = "${API_ERROR_KEY_PREFIX}invalid_amount"
private const val AMOUNT_TOO_LARGE_KEY = "${API_ERROR_KEY_PREFIX}amount_too_large"
private const val NEGATIVE_BALANCE_KEY = "${API_ERROR_KEY_PREFIX}negative_balance"
private const val FUTURE_DATE_KEY = "${API_ERROR_KEY_PREFIX}future_date"
private const val DESCRIPTION_TOO_LONG_KEY = "${API_ERROR_KEY_PREFIX}description_too_long"

fun requirePositive(amount: BigDecimal) {
    if (amount.signum() <= 0) throw badRequest(INVALID_AMOUNT_KEY)
    requireWithinMax(amount)
}

fun requireWithinMax(amount: BigDecimal) {
    if (amount.abs() > MAX_AMOUNT) throw badRequest(AMOUNT_TOO_LARGE_KEY)
}

fun requireNotNegativeBalance(amount: BigDecimal) {
    if (amount.signum() < 0) throw badRequest(NEGATIVE_BALANCE_KEY)
    requireWithinMax(amount)
}

fun requireNotFuture(date: LocalDate, today: LocalDate) {
    if (date.isAfter(today)) throw badRequest(FUTURE_DATE_KEY)
}

fun normalizeNote(raw: String?): String? {
    val note = raw?.trim()?.takeIf { it.isNotEmpty() } ?: return null
    if (note.length > MAX_DESCRIPTION_LENGTH) throw badRequest(DESCRIPTION_TOO_LONG_KEY, MAX_DESCRIPTION_LENGTH)
    return note
}
