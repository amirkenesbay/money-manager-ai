package ai.moneymanager.repository

import ai.moneymanager.domain.model.broadcast.BroadcastStatus
import ai.moneymanager.repository.entity.BroadcastEntity
import org.bson.types.ObjectId
import org.springframework.data.mongodb.repository.MongoRepository

interface BroadcastRepository : MongoRepository<BroadcastEntity, ObjectId> {
    fun findByStatus(status: BroadcastStatus): List<BroadcastEntity>
}
