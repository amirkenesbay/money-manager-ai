package ai.moneymanager.service

import org.springframework.beans.factory.annotation.Value
import org.springframework.stereotype.Service

@Service
class SubscriptionLimitsService(
    @Value("\${ai.rate-limit.free-requests-per-window:3}")
    val freeAiRequestsPerWindow: Int,
    @Value("\${ai.rate-limit.free-window-days:14}")
    val freeAiWindowDays: Long,
    @Value("\${ai.rate-limit.daily-requests-per-user-paid:20}")
    val paidAiRequestsPerDay: Int,
    @Value("\${category.max-per-type:1000}")
    val maxCategoriesPerType: Int,
)
