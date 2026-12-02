package ai.moneymanager.repository.entity

import ai.moneymanager.domain.model.broadcast.BroadcastPost
import ai.moneymanager.domain.model.broadcast.BroadcastStatus
import org.bson.types.ObjectId
import org.springframework.data.mongodb.core.mapping.Document
import java.time.LocalDateTime

@Document(collection = "broadcast")
data class BroadcastEntity(
    val id: ObjectId? = null,
    val adminChatId: Long,
    val videoFileId: String? = null,
    val posts: Map<String, BroadcastPost> = emptyMap(),
    val status: BroadcastStatus = BroadcastStatus.DRAFT,
    val createdAt: LocalDateTime = LocalDateTime.now(),
)
