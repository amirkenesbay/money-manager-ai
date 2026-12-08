package ai.moneymanager.service.account

import ai.moneymanager.domain.model.CategoryType
import ai.moneymanager.domain.model.ExpenseShare
import ai.moneymanager.domain.model.OperationDraft
import ai.moneymanager.domain.model.account.ReconcileDraft
import ai.moneymanager.domain.model.account.AccountBalance
import ai.moneymanager.domain.model.account.AccountDraft
import ai.moneymanager.domain.model.account.AccountsOverview
import ai.moneymanager.domain.model.account.TransferDraft
import ai.moneymanager.domain.event.OperationsChanged
import ai.moneymanager.repository.AccountRepository
import ai.moneymanager.repository.AccountTransferRepository
import ai.moneymanager.repository.FinanceOperationRepository
import ai.moneymanager.repository.entity.AccountEntity
import ai.moneymanager.repository.entity.AccountTransferEntity
import ai.moneymanager.repository.entity.FinanceOperationEntity
import ai.moneymanager.service.CategoryService
import ai.moneymanager.service.FinanceOperationService
import org.bson.types.ObjectId
import org.springframework.context.ApplicationEventPublisher
import org.springframework.stereotype.Service
import java.math.BigDecimal

@Service
class AccountService(
    private val accountRepository: AccountRepository,
    private val transferRepository: AccountTransferRepository,
    private val financeOperationRepository: FinanceOperationRepository,
    private val financeOperationService: FinanceOperationService,
    private val categoryService: CategoryService,
    private val eventPublisher: ApplicationEventPublisher,
) {
    fun accounts(groupId: ObjectId): List<AccountEntity> =
        accountRepository.findByGroupId(groupId).sortedWith(compareBy({ it.position }, { it.auditInfo.createdAt }))

    fun account(groupId: ObjectId, accountId: ObjectId): AccountEntity? =
        accountRepository.findByGroupIdAndId(groupId, accountId)

    fun findSpoken(groupId: ObjectId, spoken: String): AccountEntity? = findSpokenAccount(accounts(groupId), spoken)

    fun overview(groupId: ObjectId, creatorId: Long, total: BigDecimal): AccountsOverview {
        val operations = financeOperationRepository.findByGroupId(groupId)
        val transfers = transferRepository.findByGroupId(groupId)
        val balances = accounts(groupId).map { AccountBalance(it, balanceOf(it, operations, transfers)) }
        val assigned = balances.fold(BigDecimal.ZERO) { sum, account -> sum + account.balance }
        return AccountsOverview(balances, total, total - assigned, lastUsedAccountId(groupId, creatorId))
    }

    fun create(groupId: ObjectId, draft: AccountDraft): AccountEntity {
        val position = accountRepository.findByGroupId(groupId).maxOfOrNull { it.position + 1 } ?: 0
        return save(entityOf(groupId, draft, position))
    }

    fun update(groupId: ObjectId, accountId: ObjectId, draft: AccountDraft): AccountEntity? =
        account(groupId, accountId)?.let { save(entityOf(groupId, draft, it.position).copy(id = it.id, monthlyLimit = it.monthlyLimit, auditInfo = it.auditInfo)) }

    fun reorder(groupId: ObjectId, accountIds: List<ObjectId>): List<AccountEntity> {
        val positions = accountIds.withIndex().associate { (index, id) -> id to index }
        val reordered = accountRepository.findByGroupId(groupId).map { it.copy(position = positions[it.id] ?: (positions.size + it.position)) }
        accountRepository.saveAll(reordered)
        return accounts(groupId)
    }

    fun bankAccounts(groupId: ObjectId, bank: String): List<AccountEntity> = accounts(groupId).filter { it.bank == bank }

    fun deleteBank(groupId: ObjectId, bank: String): Boolean {
        val bankAccounts = bankAccounts(groupId, bank)
        bankAccounts.forEach { delete(groupId, checkNotNull(it.id)) }
        return bankAccounts.isNotEmpty()
    }

    fun renameBank(groupId: ObjectId, bank: String, newName: String): Boolean {
        val renamed = bankAccounts(groupId, bank).map { it.copy(bank = newName.trim()) }
        if (renamed.isEmpty()) return false
        accountRepository.saveAll(renamed)
        eventPublisher.publishEvent(OperationsChanged(groupId))
        return true
    }

    fun delete(groupId: ObjectId, accountId: ObjectId): Boolean {
        val account = account(groupId, accountId) ?: return false
        financeOperationRepository.detachAccount(groupId, accountId)
        transferRepository.deleteByGroupIdAndFromAccountId(groupId, accountId)
        transferRepository.deleteByGroupIdAndToAccountId(groupId, accountId)
        accountRepository.delete(account)
        eventPublisher.publishEvent(OperationsChanged(groupId))
        return true
    }

    fun transfer(groupId: ObjectId, creatorId: Long, draft: TransferDraft): AccountTransferEntity? {
        if (account(groupId, draft.fromAccountId) == null || account(groupId, draft.toAccountId) == null) return null
        val saved = transferRepository.save(
            AccountTransferEntity(
                groupId = groupId,
                creatorId = creatorId,
                fromAccountId = draft.fromAccountId,
                toAccountId = draft.toAccountId,
                amount = draft.amount,
                transferDate = draft.date,
                note = draft.note,
            )
        )
        eventPublisher.publishEvent(OperationsChanged(groupId))
        return saved
    }

    fun transfer(groupId: ObjectId, transferId: ObjectId): AccountTransferEntity? = transferRepository.findByGroupIdAndId(groupId, transferId)

    fun deleteTransfer(groupId: ObjectId, transferId: ObjectId): Boolean {
        val transfer = transfer(groupId, transferId) ?: return false
        transferRepository.delete(transfer)
        eventPublisher.publishEvent(OperationsChanged(groupId))
        return true
    }

    fun reconcile(groupId: ObjectId, creatorId: Long, accountId: ObjectId, draft: ReconcileDraft): FinanceOperationEntity? {
        val account = account(groupId, accountId) ?: return null
        val difference = draft.actualBalance - currentBalance(account)
        if (difference.signum() == 0) return null
        val type = if (difference.signum() < 0) CategoryType.EXPENSE else CategoryType.INCOME
        val category = categoryService.untrackedCategory(groupId, type, draft.language)
        val operation = OperationDraft(
            type = type,
            amount = difference.abs(),
            category = category,
            operationDate = draft.date,
            description = null,
            share = ExpenseShare(creatorId, setOf(creatorId)),
            accountId = accountId,
        )
        return financeOperationService.create(groupId, creatorId, operation)
    }

    private fun currentBalance(account: AccountEntity): BigDecimal =
        balanceOf(account, financeOperationRepository.findByGroupId(account.groupId), transferRepository.findByGroupId(account.groupId))

    fun transfers(groupId: ObjectId): List<AccountTransferEntity> =
        transferRepository.findByGroupId(groupId).sortedWith(compareByDescending<AccountTransferEntity> { it.transferDate }.thenByDescending { it.auditInfo.createdAt })

    private fun lastUsedAccountId(groupId: ObjectId, creatorId: Long): ObjectId? =
        financeOperationRepository.findFirstByGroupIdAndCreatorIdAndAccountIdNotNullOrderByAuditInfoCreatedAtDesc(groupId, creatorId)?.accountId

    private fun save(account: AccountEntity): AccountEntity {
        val saved = accountRepository.save(account)
        eventPublisher.publishEvent(OperationsChanged(account.groupId))
        return saved
    }

    private fun entityOf(groupId: ObjectId, draft: AccountDraft, position: Int) = AccountEntity(
        groupId = groupId,
        name = draft.name.trim(),
        bank = draft.bank.trim(),
        kind = draft.kind,
        color = draft.color,
        ownerId = draft.ownerId,
        initialBalance = draft.initialBalance,
        creditLimit = draft.creditLimit,
        position = position,
    )
}

internal fun balanceOf(account: AccountEntity, operations: List<FinanceOperationEntity>, transfers: List<AccountTransferEntity>): BigDecimal {
    val accountId = account.id
    val operationsEffect = operations.filter { it.accountId == accountId }.fold(BigDecimal.ZERO) { sum, operation ->
        if (operation.type == CategoryType.INCOME) sum + operation.amount else sum - operation.amount
    }
    val transfersEffect = transfers.fold(BigDecimal.ZERO) { sum, transfer ->
        when (accountId) {
            transfer.toAccountId -> sum + transfer.amount
            transfer.fromAccountId -> sum - transfer.amount
            else -> sum
        }
    }
    return account.initialBalance + operationsEffect + transfersEffect
}
