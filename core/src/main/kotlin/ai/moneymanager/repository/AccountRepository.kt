package ai.moneymanager.repository

import ai.moneymanager.repository.entity.AccountEntity
import org.bson.types.ObjectId
import org.springframework.data.mongodb.repository.MongoRepository

interface AccountRepository : MongoRepository<AccountEntity, ObjectId> {
    fun findByGroupId(groupId: ObjectId): List<AccountEntity>
    fun findByGroupIdAndId(groupId: ObjectId, id: ObjectId): AccountEntity?
}
