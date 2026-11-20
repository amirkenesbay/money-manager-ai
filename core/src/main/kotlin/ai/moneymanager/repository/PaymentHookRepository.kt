package ai.moneymanager.repository

import ai.moneymanager.repository.entity.PaymentHookEntity
import org.bson.types.ObjectId
import org.springframework.data.mongodb.repository.MongoRepository

interface PaymentHookRepository : MongoRepository<PaymentHookEntity, ObjectId> {
    fun findByTokenHash(tokenHash: String): PaymentHookEntity?

    fun existsByUserId(userId: Long): Boolean

    fun deleteByUserId(userId: Long)
}
