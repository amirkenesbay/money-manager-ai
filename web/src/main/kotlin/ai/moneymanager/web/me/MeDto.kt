package ai.moneymanager.web.me

import ai.moneymanager.domain.model.AppHint
import ai.moneymanager.domain.model.AppTheme
import ai.moneymanager.domain.model.Currency
import ai.moneymanager.domain.model.DigestKind
import ai.moneymanager.domain.model.SubscriptionTier
import org.bson.types.ObjectId
import java.math.BigDecimal
import java.time.Instant

data class MeResponse(
    val userId: Long,
    val firstName: String?,
    val username: String?,
    val language: String,
    val languageSelected: Boolean,
    val onboardingCompleted: Boolean,
    val timezone: String?,
    val timezoneAuto: Boolean,
    val theme: AppTheme,
    val activeGroupId: ObjectId?,
    val seenHints: Set<AppHint>,
    val mutedDigests: Set<DigestKind>,
    val recurringHeadsUp: Boolean,
    val subscription: SubscriptionResponse,
)

data class SubscriptionResponse(
    val tier: SubscriptionTier,
    val expiresAt: Instant?,
    val subscribeUrl: String,
    val aiRequestsPerDayPaid: Int,
)

data class DigestSettingRequest(
    val kind: DigestKind,
    val muted: Boolean,
)

data class CompleteOnboardingRequest(
    val language: String,
    val currency: Currency,
    val initialBalance: BigDecimal? = null,
)

data class MarkHintRequest(
    val hint: AppHint,
)

data class UpdateMeRequest(
    val language: String? = null,
    val timezone: String? = null,
    val timezoneAuto: Boolean? = null,
    val theme: AppTheme? = null,
    val recurringHeadsUp: Boolean? = null,
) {
    fun isEmpty(): Boolean = language == null && timezone == null && theme == null && recurringHeadsUp == null
}

data class OpenedFromRequest(val source: String? = null)
