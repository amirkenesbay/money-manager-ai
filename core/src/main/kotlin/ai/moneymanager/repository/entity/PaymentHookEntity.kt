package ai.moneymanager.repository.entity

import ai.moneymanager.repository.entity.common.AuditInfo
import org.bson.types.ObjectId
import org.springframework.data.mongodb.core.index.Indexed
import org.springframework.data.mongodb.core.mapping.Document

@Document(collection = "payment_hook")
data class PaymentHookEntity(
    val id: ObjectId? = null,
    @Indexed(unique = true)
    val userId: Long,
    @Indexed(unique = true)
    val tokenHash: String,
    val auditInfo: AuditInfo = AuditInfo(),
)
