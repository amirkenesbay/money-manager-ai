package ai.moneymanager.repository

import ai.moneymanager.repository.entity.AccountTransferEntity
import org.bson.types.ObjectId
import org.springframework.data.mongodb.repository.MongoRepository

interface AccountTransferRepository : MongoRepository<AccountTransferEntity, ObjectId> {
    fun findByGroupId(groupId: ObjectId): List<AccountTransferEntity>
    fun findByGroupIdAndId(groupId: ObjectId, id: ObjectId): AccountTransferEntity?
    fun deleteByGroupIdAndFromAccountId(groupId: ObjectId, fromAccountId: ObjectId): Long
    fun deleteByGroupIdAndToAccountId(groupId: ObjectId, toAccountId: ObjectId): Long
}
