package ai.moneymanager.repository

import ai.moneymanager.repository.entity.AiQuotaWindowEntity
import org.springframework.data.mongodb.core.FindAndModifyOptions
import org.springframework.data.mongodb.core.MongoTemplate
import org.springframework.data.mongodb.core.query.Criteria
import org.springframework.data.mongodb.core.query.Query
import org.springframework.data.mongodb.core.query.Update
import org.springframework.stereotype.Repository
import java.time.Duration
import java.time.Instant

private const val USER_FIELD = "telegramUserId"
private const val WINDOW_START_FIELD = "windowStart"
private const val COUNT_FIELD = "count"

@Repository
class AiQuotaWindowRepositoryImpl(
    private val mongoTemplate: MongoTemplate
) : AiQuotaWindowRepositoryCustom {
    override fun consume(telegramUserId: Long, now: Instant, windowLength: Duration): AiQuotaWindowEntity {
        val userQuery = Criteria.where(USER_FIELD).`is`(telegramUserId)
        val openWindow = Query(userQuery.and(WINDOW_START_FIELD).gte(now.minus(windowLength)))
        return mongoTemplate.findAndModify(openWindow, Update().inc(COUNT_FIELD, 1), FindAndModifyOptions.options().returnNew(true), AiQuotaWindowEntity::class.java)
            ?: startWindow(telegramUserId, now)
    }

    private fun startWindow(telegramUserId: Long, now: Instant): AiQuotaWindowEntity {
        val update = Update().set(WINDOW_START_FIELD, now).set(COUNT_FIELD, 1)
        val options = FindAndModifyOptions.options().upsert(true).returnNew(true)
        return checkNotNull(mongoTemplate.findAndModify(Query(Criteria.where(USER_FIELD).`is`(telegramUserId)), update, options, AiQuotaWindowEntity::class.java))
    }
}
