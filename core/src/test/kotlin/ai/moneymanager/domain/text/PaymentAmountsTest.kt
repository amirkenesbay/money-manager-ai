package ai.moneymanager.domain.text

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.junit.jupiter.params.ParameterizedTest
import org.junit.jupiter.params.provider.CsvSource
import java.math.BigDecimal

class PaymentAmountsTest {
    @ParameterizedTest
    @CsvSource(
        delimiter = '|',
        value = [
            "3 500,00 ₸|3500.00",
            "₸3,500.00|3500.00",
            "1 250 000|1250000",
            "12,5 €|12.5",
            "$1,000|1000",
            "−3 500 ₸|3500",
            "3500|3500",
        ],
    )
    fun `reads the amounts iPhone sends in any locale`(text: String, expected: String) {
        assertThat(parsePaymentAmount(text)).isEqualByComparingTo(BigDecimal(expected))
    }

    @ParameterizedTest
    @CsvSource(value = ["''", "₸", "0,00", "abc"])
    fun `refuses text without a positive amount`(text: String) {
        assertThat(parsePaymentAmount(text)).isNull()
    }

    @Test
    fun `refuses an amount text too long to be a real payment`() {
        assertThat(parsePaymentAmount("9".repeat(1_000_000))).isNull()
    }
}
