package ai.moneymanager.repository.entity

import ai.moneymanager.domain.model.BudgetThreshold
import org.bson.types.ObjectId
import org.springframework.data.mongodb.core.index.CompoundIndex
import org.springframework.data.mongodb.core.mapping.Document
import java.time.LocalDate

@Document(collection = "account_limit_alert")
@CompoundIndex(def = "{'groupId': 1, 'accountId': 1, 'periodStart': 1, 'threshold': 1}", unique = true)
data class AccountLimitAlertEntity(
    val id: ObjectId? = null,
    val groupId: ObjectId,
    val accountId: ObjectId,
    val periodStart: LocalDate,
    val threshold: BudgetThreshold,
)
