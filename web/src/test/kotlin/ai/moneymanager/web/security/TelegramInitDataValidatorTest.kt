package ai.moneymanager.web.security

import ai.moneymanager.web.testJsonMapper
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test

class TelegramInitDataValidatorTest {
    private val validator = TelegramInitDataValidator(TEST_BOT_TOKEN, testJsonMapper())

    @Test
    fun `returns principal for correctly signed initData`() {
        val principal = requireNotNull(validator.validate(TestInitData.valid())) {
            "expected correctly signed initData to be accepted"
        }

        assertThat(principal.userId).isEqualTo(42L)
        assertThat(principal.firstName).isEqualTo("Amir")
        assertThat(principal.languageCode).isEqualTo("ru")
        assertThat(principal.lastName).isNull()
    }

    @Test
    fun `reads the telegram premium flag`() {
        fun principalWith(userJson: String) = validator.validate(
            TestInitData.signed(mapOf("auth_date" to TestInitData.currentTimestamp(), "user" to userJson))
        )

        assertThat(principalWith("""{"id":42,"is_premium":true}""")?.isPremium).isTrue()
        assertThat(principalWith("""{"id":42}""")?.isPremium).isFalse()
    }

    @Test
    fun `returns null when hash is tampered`() {
        val tampered = TestInitData.tamperHash(TestInitData.valid())

        assertThat(validator.validate(tampered)).isNull()
    }

    @Test
    fun `returns null when hash is missing`() {
        assertThat(validator.validate("auth_date=${TestInitData.currentTimestamp()}&user=%7B%7D")).isNull()
    }

    @Test
    fun `returns null when auth_date is too old`() {
        val stale = TestInitData.valid(authDate = TestInitData.secondsAgo(100_000))

        assertThat(validator.validate(stale)).isNull()
    }

    @Test
    fun `includes signature field when computing hash`() {
        val initData = TestInitData.signed(
            params = mapOf(
                "auth_date" to TestInitData.currentTimestamp(),
                "signature" to "ed25519-signature-not-checked",
                "user" to """{"id":42,"first_name":"Amir"}""",
            ),
        )

        assertThat(validator.validate(initData)).isNotNull
    }

    @Test
    fun `returns null when signature field is not covered by hash`() {
        val initData = TestInitData.signed(
            params = mapOf(
                "auth_date" to TestInitData.currentTimestamp(),
                "user" to """{"id":42,"first_name":"Amir"}""",
            ),
            extraUnsignedParams = mapOf("signature" to "ed25519-signature-not-checked"),
        )

        assertThat(validator.validate(initData)).isNull()
    }

    @Test
    fun `returns null when user is malformed JSON`() {
        val initData = TestInitData.signed(
            params = mapOf(
                "auth_date" to TestInitData.currentTimestamp(),
                "user" to "{not-json",
            ),
        )

        assertThat(validator.validate(initData)).isNull()
    }
}
