package ai.moneymanager.repository.entity

import org.bson.types.ObjectId
import org.springframework.data.mongodb.core.index.Indexed
import org.springframework.data.mongodb.core.mapping.Document
import java.time.Instant

@Document(collection = "ai_quota_window")
data class AiQuotaWindowEntity(
    val id: ObjectId? = null,
    @Indexed(unique = true)
    val telegramUserId: Long,
    val windowStart: Instant,
    val count: Int,
)
