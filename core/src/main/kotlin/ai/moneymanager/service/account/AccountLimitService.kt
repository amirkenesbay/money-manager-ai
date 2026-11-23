package ai.moneymanager.service.account

import ai.moneymanager.domain.event.OperationsChanged
import ai.moneymanager.domain.model.CategoryType
import ai.moneymanager.domain.model.MoneyGroup
import ai.moneymanager.domain.model.MonthPeriod
import ai.moneymanager.domain.model.account.AccountLimit
import ai.moneymanager.domain.model.account.AccountSpending
import ai.moneymanager.domain.model.currentMonthPeriod
import ai.moneymanager.domain.model.periodStartingAt
import ai.moneymanager.repository.AccountRepository
import ai.moneymanager.repository.FinanceOperationRepository
import ai.moneymanager.repository.entity.AccountEntity
import ai.moneymanager.repository.entity.FinanceOperationEntity
import org.bson.types.ObjectId
import org.springframework.context.ApplicationEventPublisher
import org.springframework.stereotype.Service
import java.math.BigDecimal
import java.time.Clock
import java.time.LocalDate

@Service
class AccountLimitService(
    private val accountRepository: AccountRepository,
    private val financeOperationRepository: FinanceOperationRepository,
    private val eventPublisher: ApplicationEventPublisher,
    private val clock: Clock,
) {
    fun limits(group: MoneyGroup): List<AccountLimit> {
        val period = currentPeriod(group)
        val groupId = checkNotNull(group.id)
        val limited = accountRepository.findByGroupId(groupId).filter { it.monthlyLimit != null }
        if (limited.isEmpty()) return emptyList()
        val spent = expensesByAccount(groupId, period, period)
        return limited.map { AccountLimit(it, checkNotNull(it.monthlyLimit), spent.spentOn(it, period), period) }
    }

    fun spending(group: MoneyGroup): Map<ObjectId, AccountSpending> {
        val period = currentPeriod(group)
        val previous = periodStartingAt(period.start.minusMonths(1))
        val groupId = checkNotNull(group.id)
        val expenses = expensesByAccount(groupId, previous, period)
        return accountRepository.findByGroupId(groupId).associate {
            checkNotNull(it.id) to AccountSpending(expenses.spentOn(it, period), expenses.spentOn(it, previous))
        }
    }

    fun setMonthlyLimit(groupId: ObjectId, accountId: ObjectId, limit: BigDecimal?): AccountEntity? {
        val account = accountRepository.findByGroupIdAndId(groupId, accountId) ?: return null
        val saved = accountRepository.save(account.copy(monthlyLimit = limit))
        eventPublisher.publishEvent(OperationsChanged(groupId))
        return saved
    }

    private fun currentPeriod(group: MoneyGroup): MonthPeriod = currentMonthPeriod(LocalDate.now(clock), group.monthStartDay)

    private fun expensesByAccount(groupId: ObjectId, from: MonthPeriod, to: MonthPeriod): Map<ObjectId, List<FinanceOperationEntity>> =
        financeOperationRepository
            .findByGroupIdAndOperationDateBetweenOrderByOperationDateDesc(groupId, from.start, to.end)
            .filter { it.type == CategoryType.EXPENSE }
            .groupBy { it.accountId }
            .mapNotNull { (accountId, operations) -> accountId?.let { it to operations } }
            .toMap()

    private fun Map<ObjectId, List<FinanceOperationEntity>>.spentOn(account: AccountEntity, period: MonthPeriod): BigDecimal =
        this[account.id].orEmpty()
            .filter { it.operationDate in period.start..period.end }
            .fold(BigDecimal.ZERO) { total, operation -> total + operation.amount }
}
