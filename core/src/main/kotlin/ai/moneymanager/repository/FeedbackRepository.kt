package ai.moneymanager.repository

import ai.moneymanager.repository.entity.FeedbackEntity
import org.bson.types.ObjectId
import org.springframework.data.mongodb.repository.MongoRepository
import java.time.LocalDateTime

interface FeedbackRepository : MongoRepository<FeedbackEntity, ObjectId> {
    fun countByTelegramUserIdAndAuditInfoCreatedAtAfter(telegramUserId: Long, since: LocalDateTime): Long
}
