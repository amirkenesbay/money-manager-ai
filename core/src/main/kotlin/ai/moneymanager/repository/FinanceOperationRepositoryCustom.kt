package ai.moneymanager.repository

import ai.moneymanager.domain.model.OperationFilter
import ai.moneymanager.repository.entity.FinanceOperationEntity
import org.bson.types.ObjectId
import org.springframework.data.domain.Page
import org.springframework.data.domain.Pageable

interface FinanceOperationRepositoryCustom {
    fun findPage(filter: OperationFilter, pageable: Pageable): Page<FinanceOperationEntity>
    fun findAll(filter: OperationFilter): List<FinanceOperationEntity>
    fun detachAccount(groupId: ObjectId, accountId: ObjectId): Long
}
