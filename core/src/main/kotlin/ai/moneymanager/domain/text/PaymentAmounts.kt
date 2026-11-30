package ai.moneymanager.domain.text

import java.math.BigDecimal

private val NON_NUMBER = Regex("[^0-9.,]")
private val DECIMAL_TAIL = Regex("[.,](\\d{1,2})$")
private const val ZERO = "0"
private const val MAX_PAYMENT_TEXT_LENGTH = 32

fun parsePaymentAmount(text: String?): BigDecimal? {
    val cleaned = text?.takeIf { it.length <= MAX_PAYMENT_TEXT_LENGTH }?.replace(NON_NUMBER, "")?.takeIf { cleaned -> cleaned.any(Char::isDigit) } ?: return null
    val tail = DECIMAL_TAIL.find(cleaned)
    val whole = (tail?.let { cleaned.substring(0, it.range.first) } ?: cleaned).filter(Char::isDigit)
    val number = if (tail == null) whole else "${whole.ifEmpty { ZERO }}.${tail.groupValues[1]}"
    return number.toBigDecimalOrNull()?.takeIf { it.signum() > 0 }
}
