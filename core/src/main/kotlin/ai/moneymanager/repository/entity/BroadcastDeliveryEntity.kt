package ai.moneymanager.repository.entity

import org.bson.types.ObjectId
import org.springframework.data.mongodb.core.index.CompoundIndex
import org.springframework.data.mongodb.core.mapping.Document

@Document(collection = "broadcast_delivery")
@CompoundIndex(def = "{'broadcastId': 1, 'telegramUserId': 1}", unique = true)
data class BroadcastDeliveryEntity(
    val id: ObjectId? = null,
    val broadcastId: ObjectId,
    val telegramUserId: Long,
)
