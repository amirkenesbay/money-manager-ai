package ai.moneymanager.repository

import ai.moneymanager.repository.entity.AiQuotaWindowEntity
import java.time.Duration
import java.time.Instant

interface AiQuotaWindowRepositoryCustom {
    fun consume(telegramUserId: Long, now: Instant, windowLength: Duration): AiQuotaWindowEntity
}
