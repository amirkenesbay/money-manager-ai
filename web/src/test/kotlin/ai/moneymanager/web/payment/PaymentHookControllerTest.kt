package ai.moneymanager.web.payment

import ai.moneymanager.repository.entity.FinanceOperationEntity
import ai.moneymanager.service.UserInfoService
import ai.moneymanager.service.payment.CardPayment
import ai.moneymanager.service.payment.PaymentHookService
import ai.moneymanager.service.payment.PaymentRecordResult
import ai.moneymanager.testing.TEST_USER_ID
import ai.moneymanager.testing.testUser
import ai.moneymanager.web.ApiWebLayerSetup
import ai.moneymanager.web.json
import ai.moneymanager.web.security.TestInitData
import ai.moneymanager.web.withTelegramAuth
import org.junit.jupiter.api.Test
import org.mockito.Mockito.mock
import org.mockito.Mockito.verify
import org.mockito.Mockito.verifyNoInteractions
import org.mockito.Mockito.`when`
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest
import org.springframework.http.HttpHeaders
import org.springframework.test.context.bean.override.mockito.MockitoBean
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.status
import java.math.BigDecimal

private const val TOKEN = "secret-token"
private const val PAYMENT = """{"amount":"3 500,00 ₸","merchant":" Magnum ","card":"Halyk Gold"}"""

@WebMvcTest(controllers = [PaymentHookController::class])
@ApiWebLayerSetup
class PaymentHookControllerTest {
    @Autowired
    private lateinit var mockMvc: MockMvc

    @MockitoBean
    private lateinit var paymentHookService: PaymentHookService

    @MockitoBean
    private lateinit var userInfoService: UserInfoService

    @Test
    fun `records a payment sent by the iPhone shortcut without Telegram auth`() {
        val payment = CardPayment(BigDecimal("3500.00"), "Magnum", "Halyk Gold")
        `when`(paymentHookService.record(TOKEN, payment)).thenReturn(PaymentRecordResult.Recorded(mock(FinanceOperationEntity::class.java)))

        mockMvc.perform(post(PAYMENT_HOOK_PATH).header(HttpHeaders.AUTHORIZATION, "Bearer $TOKEN").json(PAYMENT))
            .andExpect(status().isCreated)
            .andExpect(jsonPath("$.recorded").value(true))
    }

    @Test
    fun `answers a repeated payment without recording it again`() {
        `when`(paymentHookService.record(TOKEN, CardPayment(BigDecimal("3500.00"), "Magnum", "Halyk Gold"))).thenReturn(PaymentRecordResult.Repeated)

        mockMvc.perform(post(PAYMENT_HOOK_PATH).header(HttpHeaders.AUTHORIZATION, "Bearer $TOKEN").json(PAYMENT))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.recorded").value(false))
    }

    @Test
    fun `refuses a missing or unknown key and an amount it cannot read`() {
        mockMvc.perform(post(PAYMENT_HOOK_PATH).json(PAYMENT)).andExpect(status().isUnauthorized)
        `when`(paymentHookService.record("wrong", CardPayment(BigDecimal("3500.00"), "Magnum", "Halyk Gold"))).thenReturn(PaymentRecordResult.UnknownToken)
        mockMvc.perform(post(PAYMENT_HOOK_PATH).header(HttpHeaders.AUTHORIZATION, "Bearer wrong").json(PAYMENT)).andExpect(status().isUnauthorized)
        mockMvc.perform(post(PAYMENT_HOOK_PATH).header(HttpHeaders.AUTHORIZATION, "Bearer $TOKEN").json("""{"amount":"₸"}"""))
            .andExpect(status().isBadRequest)
            .andExpect(jsonPath("$.message").value("Не нашли сумму оплаты."))
        mockMvc.perform(post(PAYMENT_HOOK_PATH).header(HttpHeaders.AUTHORIZATION, "Bearer $TOKEN").json("""{"amount":"9999999999999"}"""))
            .andExpect(status().isBadRequest)
            .andExpect(jsonPath("$.message").value("Слишком большая сумма: не больше триллиона."))
    }

    @Test
    fun `issues a key only to a Telegram user`() {
        `when`(userInfoService.getOrCreate(TestInitData.profile())).thenReturn(testUser())
        `when`(paymentHookService.issue(TEST_USER_ID)).thenReturn(TOKEN)

        mockMvc.perform(post("/api/v1/me/payment-hook")).andExpect(status().isUnauthorized)
        verifyNoInteractions(paymentHookService)
        mockMvc.perform(post("/api/v1/me/payment-hook").withTelegramAuth())
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.token").value(TOKEN))
        verify(paymentHookService).issue(TEST_USER_ID)
    }
}
