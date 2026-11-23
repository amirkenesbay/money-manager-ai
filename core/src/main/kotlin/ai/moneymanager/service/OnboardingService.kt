package ai.moneymanager.service

import ai.moneymanager.domain.model.Currency
import ai.moneymanager.domain.model.MoneyGroup
import ai.moneymanager.domain.model.UserInfo
import org.springframework.stereotype.Service
import java.math.BigDecimal

const val PERSONAL_GROUP_NAME_KEY = "group.default.personal_name"

@Service
class OnboardingService(
    private val userInfoService: UserInfoService,
    private val groupService: GroupService,
    private val localizationService: LocalizationService,
) {
    fun selectLanguage(telegramUserId: Long, language: String): UserInfo? {
        userInfoService.updateLanguage(telegramUserId, language) ?: return null
        ensurePersonalGroup(telegramUserId, language)
        return userInfoService.getUserInfoByTelegramId(telegramUserId)
    }

    fun complete(telegramUserId: Long, language: String, currency: Currency, initialBalance: BigDecimal?): UserInfo? {
        userInfoService.updateLanguage(telegramUserId, language) ?: return null
        val group = ensurePersonalGroup(telegramUserId, language, currency)
        val groupId = group?.id
        if (groupId != null && initialBalance != null) groupService.setInitialBalance(telegramUserId, groupId, initialBalance)
        return userInfoService.markOnboardingCompleted(telegramUserId)
    }

    fun ensurePersonalGroup(telegramUserId: Long, language: String, currency: Currency = Currency.DEFAULT): MoneyGroup? {
        if (groupService.getUserGroups(telegramUserId).isNotEmpty()) return null
        val personalName = localizationService.t(PERSONAL_GROUP_NAME_KEY, language)
        return groupService.createPersonalGroup(telegramUserId, personalName, language, currency)
    }
}
