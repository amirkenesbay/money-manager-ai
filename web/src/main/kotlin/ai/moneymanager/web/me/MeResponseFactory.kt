package ai.moneymanager.web.me

import ai.moneymanager.domain.model.PREMIUM_SUBSCRIBE_LINK
import ai.moneymanager.domain.model.SubscriptionTier
import ai.moneymanager.domain.model.UserInfo
import ai.moneymanager.service.LocalizationService
import ai.moneymanager.service.SubscriptionLimitsService
import org.springframework.stereotype.Component
import java.time.ZoneId

@Component
class MeResponseFactory(
    private val subscriptionLimitsService: SubscriptionLimitsService,
    private val localizationService: LocalizationService,
) {
    fun create(user: UserInfo): MeResponse = MeResponse(
        userId = checkNotNull(user.telegramUserId),
        firstName = user.firstName,
        username = user.username,
        language = localizationService.resolveLanguage(user.language, user.languageCode),
        languageSelected = user.language != null,
        onboardingCompleted = user.onboardingCompleted,
        timezone = user.timezone,
        timezoneAuto = user.timezoneAuto,
        theme = user.theme,
        activeGroupId = user.activeGroupId,
        seenHints = user.seenHints,
        mutedDigests = user.mutedDigests,
        recurringHeadsUp = user.recurringHeadsUp,
        subscription = subscriptionOf(user),
    )

    private fun subscriptionOf(user: UserInfo): SubscriptionResponse {
        val paid = user.hasActivePaidSubscription()
        return SubscriptionResponse(
            tier = if (paid) SubscriptionTier.PAID else SubscriptionTier.FREE,
            expiresAt = user.subscriptionExpiresAt?.takeIf { paid }?.atZone(ZoneId.systemDefault())?.toInstant(),
            subscribeUrl = PREMIUM_SUBSCRIBE_LINK,
            aiRequestsPerDayPaid = subscriptionLimitsService.paidAiRequestsPerDay,
        )
    }
}
