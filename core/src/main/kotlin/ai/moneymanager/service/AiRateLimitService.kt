package ai.moneymanager.service

import ai.moneymanager.repository.AiQuotaWindowRepository
import ai.moneymanager.repository.AiRateLimitRepository
import org.slf4j.LoggerFactory
import org.springframework.stereotype.Service
import java.time.Clock
import java.time.Duration
import java.time.LocalDate

private const val FREE_LIMIT_KEY = "ai.limit.free"
private const val PAID_LIMIT_KEY = "ai.limit.paid"

sealed class AiRateLimitResult {
    object Allowed : AiRateLimitResult()
    data class Exceeded(val limit: Int, val paidDailyLimit: Int, val resetDate: LocalDate, val paid: Boolean) : AiRateLimitResult() {
        val messageKey: String get() = if (paid) PAID_LIMIT_KEY else FREE_LIMIT_KEY

        fun messageArgs(language: String?): List<Any> =
            if (paid) listOf(limit) else listOf(formatDayMonth(resetDate, language), paidDailyLimit)
    }
}

@Service
class AiRateLimitService(
    private val aiRateLimitRepository: AiRateLimitRepository,
    private val aiQuotaWindowRepository: AiQuotaWindowRepository,
    private val subscriptionLimitsService: SubscriptionLimitsService,
    private val clock: Clock
) {
    private val log = LoggerFactory.getLogger(this::class.java)

    fun tryConsume(telegramUserId: Long, hasPaidSubscription: Boolean): AiRateLimitResult =
        if (hasPaidSubscription) consumeDaily(telegramUserId) else consumeWindow(telegramUserId)

    private fun consumeDaily(telegramUserId: Long): AiRateLimitResult {
        val limit = subscriptionLimitsService.paidAiRequestsPerDay
        val today = LocalDate.now(clock)
        val updated = aiRateLimitRepository.incrementAndGet(telegramUserId, today)
        if (updated.count <= limit) return AiRateLimitResult.Allowed
        return exceeded(telegramUserId, updated.count, limit, today.plusDays(1), paid = true)
    }

    private fun consumeWindow(telegramUserId: Long): AiRateLimitResult {
        val limit = subscriptionLimitsService.freeAiRequestsPerWindow
        val windowLength = Duration.ofDays(subscriptionLimitsService.freeAiWindowDays)
        val window = aiQuotaWindowRepository.consume(telegramUserId, clock.instant(), windowLength)
        if (window.count <= limit) return AiRateLimitResult.Allowed
        val resetDate = window.windowStart.plus(windowLength).atZone(clock.zone).toLocalDate()
        return exceeded(telegramUserId, window.count, limit, resetDate, paid = false)
    }

    private fun exceeded(telegramUserId: Long, count: Int, limit: Int, resetDate: LocalDate, paid: Boolean): AiRateLimitResult {
        log.info("AI rate limit exceeded: userId=$telegramUserId, count=$count, limit=$limit, paid=$paid")
        return AiRateLimitResult.Exceeded(limit, subscriptionLimitsService.paidAiRequestsPerDay, resetDate, paid)
    }
}
