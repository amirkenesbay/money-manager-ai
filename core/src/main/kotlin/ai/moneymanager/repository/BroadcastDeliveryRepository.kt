package ai.moneymanager.repository

import ai.moneymanager.repository.entity.BroadcastDeliveryEntity
import org.bson.types.ObjectId
import org.springframework.data.mongodb.repository.MongoRepository

interface BroadcastDeliveryRepository : MongoRepository<BroadcastDeliveryEntity, ObjectId> {
    fun existsByBroadcastIdAndTelegramUserId(broadcastId: ObjectId, telegramUserId: Long): Boolean
    fun countByBroadcastId(broadcastId: ObjectId): Long
}
