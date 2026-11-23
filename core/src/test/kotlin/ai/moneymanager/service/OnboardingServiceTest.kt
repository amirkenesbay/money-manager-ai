package ai.moneymanager.service

import ai.moneymanager.domain.model.Currency
import ai.moneymanager.domain.model.GroupType
import ai.moneymanager.testing.ENGLISH
import ai.moneymanager.testing.testGroup
import ai.moneymanager.testing.TEST_USER_ID
import ai.moneymanager.testing.testLocalizationService
import ai.moneymanager.testing.testUser
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.mockito.Mockito.`when`
import org.mockito.Mockito.verify
import org.mockito.Mockito.mock
import org.mockito.Mockito.mockingDetails
import java.math.BigDecimal

private const val CREATE_PERSONAL_GROUP = "createPersonalGroup"
private const val SET_INITIAL_BALANCE = "setInitialBalance"
private val OPENING_BALANCE = BigDecimal("250000")

class OnboardingServiceTest {
    private val userInfoService = mock(UserInfoService::class.java)
    private val groupService = mock(GroupService::class.java)
    private val localizationService = testLocalizationService()
    private val service = OnboardingService(userInfoService, groupService, localizationService)

    @Test
    fun `creates localized personal group when user has none`() {
        `when`(userInfoService.updateLanguage(TEST_USER_ID, ENGLISH)).thenReturn(testUser(language = ENGLISH))
        `when`(groupService.getUserGroups(TEST_USER_ID)).thenReturn(emptyList())
        `when`(userInfoService.getUserInfoByTelegramId(TEST_USER_ID)).thenReturn(testUser(language = ENGLISH))

        val user = service.selectLanguage(TEST_USER_ID, ENGLISH)

        assertThat(user?.language).isEqualTo(ENGLISH)
        val creation = personalGroupCreations().single()
        assertThat(creation[0]).isEqualTo(TEST_USER_ID)
        assertThat(creation[1]).isEqualTo(localizationService.t(PERSONAL_GROUP_NAME_KEY, ENGLISH))
        assertThat(creation[2]).isEqualTo(ENGLISH)
    }

    @Test
    fun `keeps existing groups untouched`() {
        `when`(userInfoService.updateLanguage(TEST_USER_ID, ENGLISH)).thenReturn(testUser(language = ENGLISH))
        `when`(groupService.getUserGroups(TEST_USER_ID)).thenReturn(listOf(testGroup(type = GroupType.PERSONAL)))
        `when`(userInfoService.getUserInfoByTelegramId(TEST_USER_ID)).thenReturn(testUser(language = ENGLISH))

        service.selectLanguage(TEST_USER_ID, ENGLISH)

        assertThat(personalGroupCreations()).isEmpty()
    }

    @Test
    fun `does not complete onboarding for an unknown user`() {
        `when`(userInfoService.updateLanguage(TEST_USER_ID, ENGLISH)).thenReturn(null)

        assertThat(service.complete(TEST_USER_ID, ENGLISH, Currency.USD, OPENING_BALANCE)).isNull()
        assertThat(personalGroupCreations()).isEmpty()
    }

    @Test
    fun `does nothing for unknown user`() {
        `when`(userInfoService.updateLanguage(TEST_USER_ID, ENGLISH)).thenReturn(null)

        assertThat(service.selectLanguage(TEST_USER_ID, ENGLISH)).isNull()
        assertThat(personalGroupCreations()).isEmpty()
    }

    @Test
    fun `completes onboarding with the chosen currency and opening balance`() {
        val created = testGroup(type = GroupType.PERSONAL)
        givenFreshUser()
        `when`(groupService.createPersonalGroup(TEST_USER_ID, localizationService.t(PERSONAL_GROUP_NAME_KEY, ENGLISH), ENGLISH, Currency.USD)).thenReturn(created)

        service.complete(TEST_USER_ID, ENGLISH, Currency.USD, OPENING_BALANCE)

        verify(groupService).setInitialBalance(TEST_USER_ID, checkNotNull(created.id), OPENING_BALANCE)
        verify(userInfoService).updateLanguage(TEST_USER_ID, ENGLISH)
        verify(userInfoService).markOnboardingCompleted(TEST_USER_ID)
    }

    @Test
    fun `completes onboarding without touching the balance when it was skipped`() {
        givenFreshUser()
        `when`(groupService.createPersonalGroup(TEST_USER_ID, localizationService.t(PERSONAL_GROUP_NAME_KEY, ENGLISH), ENGLISH, Currency.USD)).thenReturn(testGroup(type = GroupType.PERSONAL))

        service.complete(TEST_USER_ID, ENGLISH, Currency.USD, null)

        assertThat(groupInvocations(SET_INITIAL_BALANCE)).isEmpty()
        verify(userInfoService).markOnboardingCompleted(TEST_USER_ID)
    }

    @Test
    fun `completes onboarding for a user who already has a group without changing it`() {
        `when`(userInfoService.updateLanguage(TEST_USER_ID, ENGLISH)).thenReturn(testUser(language = ENGLISH))
        `when`(groupService.getUserGroups(TEST_USER_ID)).thenReturn(listOf(testGroup()))

        service.complete(TEST_USER_ID, ENGLISH, Currency.USD, OPENING_BALANCE)

        assertThat(personalGroupCreations()).isEmpty()
        assertThat(groupInvocations(SET_INITIAL_BALANCE)).isEmpty()
        verify(userInfoService).markOnboardingCompleted(TEST_USER_ID)
    }

    private fun givenFreshUser() {
        `when`(userInfoService.updateLanguage(TEST_USER_ID, ENGLISH)).thenReturn(testUser(language = ENGLISH))
        `when`(groupService.getUserGroups(TEST_USER_ID)).thenReturn(emptyList())
    }

    private fun personalGroupCreations(): List<Array<Any?>> = groupInvocations(CREATE_PERSONAL_GROUP)

    private fun groupInvocations(method: String): List<Array<Any?>> =
        mockingDetails(groupService).invocations
            .filter { it.method.name == method }
            .map { it.arguments }
}
