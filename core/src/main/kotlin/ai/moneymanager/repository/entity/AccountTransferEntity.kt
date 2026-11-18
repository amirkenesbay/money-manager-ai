package ai.moneymanager.repository.entity

import ai.moneymanager.repository.entity.common.AuditInfo
import org.bson.types.ObjectId
import org.springframework.data.mongodb.core.index.CompoundIndex
import org.springframework.data.mongodb.core.mapping.Document
import java.math.BigDecimal
import java.time.LocalDate

@Document(collection = "account_transfer")
@CompoundIndex(def = "{'groupId': 1, 'transferDate': -1}")
data class AccountTransferEntity(
    val id: ObjectId? = null,
    val groupId: ObjectId,
    val creatorId: Long,
    val fromAccountId: ObjectId,
    val toAccountId: ObjectId,
    val amount: BigDecimal,
    val transferDate: LocalDate,
    val note: String? = null,
    val auditInfo: AuditInfo = AuditInfo(),
)
