package ai.moneymanager.service.nlp

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.junit.jupiter.params.ParameterizedTest
import org.junit.jupiter.params.provider.CsvSource

class VoiceAmountTest {
    @ParameterizedTest
    @CsvSource(delimiter = '|', value = ["487600|487600", "250.50|250.50", "1 500 000|1500000", "12,5|12.5", "Сумма: 3000|3000"])
    fun `reads the amount from the model reply`(reply: String, expected: String) {
        assertThat(parseSpokenAmount(reply)).isEqualByComparingTo(expected)
    }

    @Test
    fun `reads nothing when the model heard no amount`() {
        assertThat(parseSpokenAmount("NONE")).isNull()
    }
}
