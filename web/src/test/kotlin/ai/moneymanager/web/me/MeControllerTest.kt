package ai.moneymanager.web.me

import ai.moneymanager.domain.model.AppTheme
import org.mockito.Mockito.verifyNoInteractions
import org.mockito.Mockito.verify
import ai.moneymanager.metrics.MessageType
import ai.moneymanager.metrics.MessageMetrics
import ai.moneymanager.domain.model.AppHint
import ai.moneymanager.domain.model.Currency
import ai.moneymanager.domain.model.DigestKind
import ai.moneymanager.domain.model.PREMIUM_SUBSCRIBE_LINK
import ai.moneymanager.domain.model.SubscriptionTier
import ai.moneymanager.domain.model.UserAccess
import ai.moneymanager.domain.model.UserInfo
import ai.moneymanager.service.OnboardingService
import ai.moneymanager.service.SubscriptionLimitsService
import ai.moneymanager.service.UserInfoService
import ai.moneymanager.web.ApiWebLayerSetup
import ai.moneymanager.testing.ENGLISH
import ai.moneymanager.testing.TEST_FIRST_NAME
import ai.moneymanager.testing.TEST_LANGUAGE_CODE
import ai.moneymanager.testing.TEST_USER_ID
import ai.moneymanager.web.security.TestInitData
import ai.moneymanager.testing.testUser
import ai.moneymanager.web.withTelegramAuth
import org.bson.types.ObjectId
import org.hamcrest.Matchers.contains
import org.hamcrest.Matchers.nullValue
import org.junit.jupiter.api.Test
import org.mockito.Mockito.`when`
import org.mockito.Mockito.mockingDetails
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest
import org.springframework.context.annotation.Import
import org.springframework.http.MediaType
import org.springframework.test.context.bean.override.mockito.MockitoBean
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.ResultActions
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.status
import java.math.BigDecimal
import java.time.LocalDateTime
import java.time.ZoneId

private const val ME_PATH = "/api/v1/me"
private const val UNSUPPORTED_LANGUAGE = "de"
private const val DEVICE_TIMEZONE = "Asia/Almaty"
private const val HINTS_PATH = "$ME_PATH/hints"
private const val OPENED_PATH = "$ME_PATH/opened"
private const val DIGESTS_PATH = "$ME_PATH/digests"
private const val ONBOARDING_PATH = "$ME_PATH/onboarding"
private const val USD = "USD"
private const val OPENING_BALANCE = "150000.50"

@WebMvcTest(controllers = [MeController::class])
@ApiWebLayerSetup
@Import(MeResponseFactory::class, SubscriptionLimitsService::class)
class MeControllerTest {
    @Autowired
    private lateinit var mockMvc: MockMvc

    @Autowired
    private lateinit var limits: SubscriptionLimitsService

    @MockitoBean
    private lateinit var userInfoService: UserInfoService

    @MockitoBean
    private lateinit var onboardingService: OnboardingService

    @MockitoBean
    private lateinit var messageMetrics: MessageMetrics

    @Test
    fun `counts an app opening that came from a reminder`() {
        givenCurrentUser(testUser())

        mockMvc.perform(post(OPENED_PATH).withTelegramAuth().contentType(MediaType.APPLICATION_JSON).content("""{"source":"spending_reminder"}"""))
            .andExpect(status().isNoContent)

        verify(messageMetrics).opened(MessageType.SPENDING_REMINDER)
    }

    @Test
    fun `ignores an unknown opening source`() {
        givenCurrentUser(testUser())

        mockMvc.perform(post(OPENED_PATH).withTelegramAuth().contentType(MediaType.APPLICATION_JSON).content("""{"source":"anything"}"""))
            .andExpect(status().isNoContent)

        verifyNoInteractions(messageMetrics)
    }

    @Test
    fun `returns profile, active group and free limits from the limits service`() {
        val groupId = ObjectId()
        givenCurrentUser(testUser(activeGroupId = groupId))

        mockMvc.perform(get(ME_PATH).withTelegramAuth())
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.userId").value(TEST_USER_ID))
            .andExpect(jsonPath("$.firstName").value(TEST_FIRST_NAME))
            .andExpect(jsonPath("$.language").value(TEST_LANGUAGE_CODE))
            .andExpect(jsonPath("$.activeGroupId").value(groupId.toHexString()))
            .andExpect(jsonPath("$.subscription.tier").value("FREE"))
            .andExpect(jsonPath("$.subscription.expiresAt").value(nullValue()))
            .andExpect(jsonPath("$.subscription.subscribeUrl").value(PREMIUM_SUBSCRIBE_LINK))
            .andExpectPaidAiCap()
    }

    @Test
    fun `reports active paid subscription with expiry and unlimited quotas as null`() {
        val expiresAt = LocalDateTime.now().plusDays(10).withNano(0)
        givenCurrentUser(testUser().copy(subscriptionTier = SubscriptionTier.PAID, subscriptionExpiresAt = expiresAt))

        mockMvc.perform(get(ME_PATH).withTelegramAuth())
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.subscription.tier").value("PAID"))
            .andExpect(jsonPath("$.subscription.expiresAt").value(expiresAt.atZone(ZoneId.systemDefault()).toInstant().toString()))
            .andExpectPaidAiCap()
    }

    @Test
    fun `treats expired paid subscription as free`() {
        val expired = testUser().copy(subscriptionTier = SubscriptionTier.PAID, subscriptionExpiresAt = LocalDateTime.now().minusDays(1))
        givenCurrentUser(expired)

        mockMvc.perform(get(ME_PATH).withTelegramAuth())
            .andExpect(jsonPath("$.subscription.tier").value("FREE"))
            .andExpect(jsonPath("$.subscription.expiresAt").value(nullValue()))
            .andExpectPaidAiCap()
    }

    @Test
    fun `returns no active group for a user who has not finished onboarding in the bot`() {
        givenCurrentUser(testUser(activeGroupId = null))

        mockMvc.perform(get(ME_PATH).withTelegramAuth())
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.activeGroupId").value(nullValue()))
    }

    @Test
    fun `changes language through the same onboarding step as the bot`() {
        givenCurrentUser(testUser())
        `when`(onboardingService.selectLanguage(TEST_USER_ID, ENGLISH)).thenReturn(testUser(language = ENGLISH))

        mockMvc.perform(patchLanguage(ENGLISH))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.language").value(ENGLISH))
    }

    @Test
    fun `rejects unsupported language without touching the user`() {
        givenCurrentUser(testUser())

        mockMvc.perform(patchLanguage(UNSUPPORTED_LANGUAGE))
            .andExpect(status().isBadRequest)
            .andExpect(jsonPath("$.code").value("BAD_REQUEST"))
            .andExpect(jsonPath("$.details.supported", contains("en", "kk", "ru")))

        assertOnboardingUntouched()
    }

    @Test
    fun `rejects language change without a language`() {
        givenCurrentUser(testUser())

        mockMvc.perform(patch(ME_PATH).withTelegramAuth().contentType(MediaType.APPLICATION_JSON).content("{}"))
            .andExpect(status().isBadRequest)
            .andExpect(jsonPath("$.code").value("BAD_REQUEST"))

        assertOnboardingUntouched()
    }

    @Test
    fun `remembers the time zone of the device`() {
        givenCurrentUser(testUser())
        `when`(userInfoService.updateTimezone(TEST_USER_ID, DEVICE_TIMEZONE)).thenReturn(testUser().copy(timezone = DEVICE_TIMEZONE))

        mockMvc.perform(patch(ME_PATH).withTelegramAuth().contentType(MediaType.APPLICATION_JSON).content("""{"timezone":"$DEVICE_TIMEZONE"}"""))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.timezone").value(DEVICE_TIMEZONE))
    }

    @Test
    fun `keeps a time zone picked by hand`() {
        givenCurrentUser(testUser())
        `when`(userInfoService.updateTimezone(TEST_USER_ID, DEVICE_TIMEZONE, false)).thenReturn(testUser().copy(timezone = DEVICE_TIMEZONE, timezoneAuto = false))

        mockMvc.perform(patch(ME_PATH).withTelegramAuth().contentType(MediaType.APPLICATION_JSON).content("""{"timezone":"$DEVICE_TIMEZONE","timezoneAuto":false}"""))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.timezoneAuto").value(false))
    }

    @Test
    fun `remembers the chosen theme`() {
        givenCurrentUser(testUser())
        `when`(userInfoService.setTheme(TEST_USER_ID, AppTheme.DARK)).thenReturn(testUser().copy(theme = AppTheme.DARK))

        mockMvc.perform(patch(ME_PATH).withTelegramAuth().contentType(MediaType.APPLICATION_JSON).content("""{"theme":"DARK"}"""))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.theme").value("DARK"))
    }

    @Test
    fun `rejects an unknown time zone`() {
        givenCurrentUser(testUser())

        mockMvc.perform(patch(ME_PATH).withTelegramAuth().contentType(MediaType.APPLICATION_JSON).content("""{"timezone":"Mars/Olympus"}"""))
            .andExpect(status().isBadRequest)
            .andExpect(jsonPath("$.message").value("Этот часовой пояс не поддерживается."))
    }

    @Test
    fun `describes premium with its daily AI cap and no free comparison`() {
        givenCurrentUser(testUser())

        mockMvc.perform(get(ME_PATH).withTelegramAuth())
            .andExpectPaidAiCap()
            .andExpect(jsonPath("$.subscription.limits").doesNotExist())
            .andExpect(jsonPath("$.subscription.freeLimits").doesNotExist())
            .andExpect(jsonPath("$.subscription.paidLimits").doesNotExist())
            .andExpect(jsonPath("$.subscription.prices").doesNotExist())
    }

    @Test
    fun `gives a whitelisted user premium without an end date`() {
        givenCurrentUser(testUser().copy(access = UserAccess.WHITELISTED))

        mockMvc.perform(get(ME_PATH).withTelegramAuth())
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.subscription.tier").value("PAID"))
            .andExpect(jsonPath("$.subscription.expiresAt").value(nullValue()))
            .andExpectPaidAiCap()
    }

    @Test
    fun `refuses a blocked user with a readable reason`() {
        givenCurrentUser(testUser().copy(access = UserAccess.BLOCKED))

        mockMvc.perform(get(ME_PATH).withTelegramAuth())
            .andExpect(status().isForbidden)
            .andExpect(jsonPath("$.code").value("USER_BLOCKED"))
            .andExpect(jsonPath("$.message").value("Аккаунт заблокирован."))
    }

    @Test
    fun `remembers a shown hint so it does not repeat on another device`() {
        givenCurrentUser(testUser())
        `when`(userInfoService.markHintSeen(TEST_USER_ID, AppHint.WELCOME)).thenReturn(testUser().copy(seenHints = setOf(AppHint.WELCOME)))

        mockMvc.perform(post(HINTS_PATH).withTelegramAuth().contentType(MediaType.APPLICATION_JSON).content("""{"hint":"WELCOME"}"""))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.seenHints", contains("WELCOME")))
    }

    @Test
    fun `rejects an unknown hint`() {
        givenCurrentUser(testUser())

        mockMvc.perform(post(HINTS_PATH).withTelegramAuth().contentType(MediaType.APPLICATION_JSON).content("""{"hint":"SECRET"}"""))
            .andExpect(status().isBadRequest)
            .andExpect(jsonPath("$.code").value("BAD_REQUEST"))
    }

    @Test
    fun `mutes a digest kind and shows it among the muted ones`() {
        givenCurrentUser(testUser())
        `when`(userInfoService.setDigestMuted(TEST_USER_ID, DigestKind.DAY, true)).thenReturn(testUser().copy(mutedDigests = setOf(DigestKind.DAY)))

        mockMvc.perform(post(DIGESTS_PATH).withTelegramAuth().contentType(MediaType.APPLICATION_JSON).content("""{"kind":"DAY","muted":true}"""))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.mutedDigests", contains("DAY")))
    }

    @Test
    fun `tells whether the language was picked and onboarding is done`() {
        givenCurrentUser(testUser())

        mockMvc.perform(get(ME_PATH).withTelegramAuth())
            .andExpect(jsonPath("$.languageSelected").value(false))
            .andExpect(jsonPath("$.onboardingCompleted").value(false))
    }

    @Test
    fun `finishes onboarding with language, currency and opening balance in one call`() {
        givenCurrentUser(testUser())
        `when`(onboardingService.complete(TEST_USER_ID, ENGLISH, Currency.USD, BigDecimal(OPENING_BALANCE)))
            .thenReturn(testUser(language = ENGLISH).copy(onboardingCompleted = true))

        mockMvc.perform(postOnboarding("""{"language":"$ENGLISH","currency":"$USD","initialBalance":"$OPENING_BALANCE"}"""))
            .andExpect(status().isOk)
            .andExpect(jsonPath("$.languageSelected").value(true))
            .andExpect(jsonPath("$.onboardingCompleted").value(true))
    }

    @Test
    fun `finishes onboarding without an opening balance`() {
        givenCurrentUser(testUser())
        `when`(onboardingService.complete(TEST_USER_ID, ENGLISH, Currency.USD, null))
            .thenReturn(testUser(language = ENGLISH).copy(onboardingCompleted = true))

        mockMvc.perform(postOnboarding("""{"language":"$ENGLISH","currency":"$USD"}"""))
            .andExpect(status().isOk)
    }

    @Test
    fun `rejects onboarding with an unsupported language or a negative balance`() {
        givenCurrentUser(testUser())

        mockMvc.perform(postOnboarding("""{"language":"$UNSUPPORTED_LANGUAGE","currency":"$USD"}"""))
            .andExpect(status().isBadRequest)
        mockMvc.perform(postOnboarding("""{"language":"$ENGLISH","currency":"$USD","initialBalance":"-1"}"""))
            .andExpect(status().isBadRequest)
            .andExpect(jsonPath("$.message").value("Начальный баланс не может быть отрицательным."))

        assertOnboardingUntouched()
    }

    private fun postOnboarding(json: String) =
        post(ONBOARDING_PATH).withTelegramAuth().contentType(MediaType.APPLICATION_JSON).content(json)

    private fun patchLanguage(language: String) =
        patch(ME_PATH).withTelegramAuth()
            .contentType(MediaType.APPLICATION_JSON)
            .content("""{"language":"$language"}""")

    private fun givenCurrentUser(user: UserInfo) {
        `when`(userInfoService.getOrCreate(TestInitData.profile())).thenReturn(user)
    }

    private fun assertOnboardingUntouched() {
        check(mockingDetails(onboardingService).invocations.isEmpty()) { "onboarding must not be called" }
    }

    private fun ResultActions.andExpectPaidAiCap(): ResultActions =
        andExpect(jsonPath("$.subscription.aiRequestsPerDayPaid").value(limits.paidAiRequestsPerDay))
}
