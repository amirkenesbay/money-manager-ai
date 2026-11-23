package ai.moneymanager.repository

import ai.moneymanager.repository.entity.AccountLimitAlertEntity
import org.bson.types.ObjectId
import org.springframework.data.mongodb.repository.MongoRepository

interface AccountLimitAlertRepository : MongoRepository<AccountLimitAlertEntity, ObjectId>
