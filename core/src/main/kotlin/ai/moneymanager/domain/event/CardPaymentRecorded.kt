package ai.moneymanager.domain.event

import org.bson.types.ObjectId

data class CardPaymentRecorded(
    val groupId: ObjectId,
    val userId: Long,
    val operationId: ObjectId,
)
