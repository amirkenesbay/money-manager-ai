package ai.moneymanager.repository.entity

import ai.moneymanager.domain.model.account.AccountColor
import ai.moneymanager.domain.model.account.AccountKind
import ai.moneymanager.repository.entity.common.AuditInfo
import org.bson.types.ObjectId
import org.springframework.data.mongodb.core.index.Indexed
import org.springframework.data.mongodb.core.mapping.Document
import java.math.BigDecimal

@Document(collection = "account")
data class AccountEntity(
    val id: ObjectId? = null,
    @Indexed
    val groupId: ObjectId,
    val name: String,
    val bank: String,
    val kind: AccountKind,
    val color: AccountColor,
    val ownerId: Long? = null,
    val initialBalance: BigDecimal = BigDecimal.ZERO,
    val creditLimit: BigDecimal? = null,
    val monthlyLimit: BigDecimal? = null,
    val position: Int = 0,
    val auditInfo: AuditInfo = AuditInfo(),
)
