package ai.moneymanager.repository.entity

import ai.moneymanager.domain.model.feedback.FeedbackAttachment
import ai.moneymanager.domain.model.feedback.FeedbackSource
import ai.moneymanager.domain.model.feedback.FeedbackStatus
import ai.moneymanager.domain.model.feedback.FeedbackType
import ai.moneymanager.repository.entity.common.AuditInfo
import org.bson.types.ObjectId
import org.springframework.data.mongodb.core.mapping.Document

@Document(collection = "feedback")
data class FeedbackEntity(
    val id: ObjectId? = null,
    val telegramUserId: Long,
    val type: FeedbackType? = null,
    val text: String? = null,
    val source: FeedbackSource,
    val telegramPremium: Boolean = false,
    val attachments: List<FeedbackAttachment> = emptyList(),
    val status: FeedbackStatus = FeedbackStatus.NEW,
    val adminMessages: Map<String, Int> = emptyMap(),
    val auditInfo: AuditInfo = AuditInfo(),
)
