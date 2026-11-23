package ai.moneymanager.service.account

import ai.moneymanager.domain.event.OperationsChanged
import ai.moneymanager.domain.model.BudgetThreshold
import ai.moneymanager.domain.model.CategoryType
import ai.moneymanager.domain.model.account.AccountColor
import ai.moneymanager.domain.model.account.AccountKind
import ai.moneymanager.repository.AccountLimitAlertRepository
import ai.moneymanager.repository.AccountRepository
import ai.moneymanager.repository.FinanceOperationRepository
import ai.moneymanager.repository.entity.AccountEntity
import ai.moneymanager.repository.entity.AccountLimitAlertEntity
import ai.moneymanager.repository.entity.FinanceOperationEntity
import ai.moneymanager.testing.TEST_USER_ID
import ai.moneymanager.testing.testGroup
import org.assertj.core.api.Assertions.assertThat
import org.bson.types.ObjectId
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.mockito.Mockito.any
import org.mockito.Mockito.mock
import org.mockito.Mockito.verify
import org.mockito.Mockito.`when`
import org.springframework.context.ApplicationEventPublisher
import org.springframework.dao.DuplicateKeyException
import java.math.BigDecimal
import java.time.Clock
import java.time.LocalDate
import java.time.ZoneOffset

private const val SALARY_DAY = 25
private val TODAY: LocalDate = LocalDate.of(2026, 10, 15)
private val PERIOD_START: LocalDate = LocalDate.of(2026, 9, SALARY_DAY)
private val PERIOD_END: LocalDate = LocalDate.of(2026, 10, SALARY_DAY - 1)
private val PREVIOUS_START: LocalDate = PERIOD_START.minusMonths(1)
private val LIMIT = BigDecimal("100000")

class AccountLimitServiceTest {
    private val groupId = ObjectId()
    private val group = testGroup(groupId).copy(monthStartDay = SALARY_DAY)
    private val kaspi = AccountEntity(id = ObjectId(), groupId = groupId, name = "Kaspi Gold", bank = "Kaspi", kind = AccountKind.CARD, color = AccountColor.RED, monthlyLimit = LIMIT)
    private val halyk = AccountEntity(id = ObjectId(), groupId = groupId, name = "Halyk", bank = "Halyk", kind = AccountKind.CARD, color = AccountColor.BLUE)
    private val accounts = mock(AccountRepository::class.java)
    private val operations = mock(FinanceOperationRepository::class.java)
    private val alerts = mock(AccountLimitAlertRepository::class.java)
    private val events = mutableListOf<Any>()
    private val clock = Clock.fixed(TODAY.atStartOfDay(ZoneOffset.UTC).toInstant(), ZoneOffset.UTC)
    private val limitService = AccountLimitService(accounts, operations, ApplicationEventPublisher { events.add(it) }, clock)
    private val alertService = AccountLimitAlertService(limitService, alerts)
    private val claimed = mutableSetOf<Pair<ObjectId, BudgetThreshold>>()

    @BeforeEach
    fun givenAccounts() {
        `when`(accounts.findByGroupId(groupId)).thenReturn(listOf(kaspi, halyk))
        `when`(accounts.findByGroupIdAndId(groupId, checkNotNull(kaspi.id))).thenReturn(kaspi)
        `when`(accounts.save(any(AccountEntity::class.java))).thenAnswer { it.getArgument<AccountEntity>(0) }
        `when`(alerts.insert(any(AccountLimitAlertEntity::class.java))).thenAnswer {
            val alert = it.getArgument<AccountLimitAlertEntity>(0)
            if (!claimed.add(alert.accountId to alert.threshold)) throw DuplicateKeyException("E11000")
            alert
        }
    }

    @Test
    fun `counts only expenses of the account inside the group month`() {
        givenOperations(
            expense(kaspi, 12000, TODAY), expense(kaspi, 5000, PERIOD_START), expense(halyk, 7000, TODAY),
            income(kaspi, 90000, TODAY), expense(null, 3000, TODAY), expense(kaspi, 4000, PREVIOUS_START),
        )

        val limit = limitService.limits(group).single()

        assertThat(limit.account).isEqualTo(kaspi)
        assertThat(limit.spent).isEqualByComparingTo("17000")
        assertThat(limit.remaining).isEqualByComparingTo("83000")
        assertThat(limit.percent).isEqualTo(17)
        assertThat(limit.period.start).isEqualTo(PERIOD_START)
    }

    @Test
    fun `gives every account its spending this month and the month before from one query`() {
        givenOperations(expense(kaspi, 12000, TODAY), expense(kaspi, 4000, PREVIOUS_START), expense(kaspi, 1000, PERIOD_START.minusDays(1)), expense(halyk, 700, TODAY))

        val spending = limitService.spending(group)

        assertThat(spending.getValue(checkNotNull(kaspi.id)).monthSpent).isEqualByComparingTo("12000")
        assertThat(spending.getValue(checkNotNull(kaspi.id)).previousMonthSpent).isEqualByComparingTo("5000")
        assertThat(spending.getValue(checkNotNull(halyk.id)).monthSpent).isEqualByComparingTo("700")
        assertThat(spending.getValue(checkNotNull(halyk.id)).previousMonthSpent).isEqualByComparingTo("0")
        verify(operations).findByGroupIdAndOperationDateBetweenOrderByOperationDateDesc(groupId, PREVIOUS_START, PERIOD_END)
    }

    @Test
    fun `sets and clears the limit and rechecks the alerts`() {
        assertThat(limitService.setMonthlyLimit(groupId, checkNotNull(kaspi.id), BigDecimal("50000"))?.monthlyLimit).isEqualByComparingTo("50000")
        assertThat(limitService.setMonthlyLimit(groupId, checkNotNull(kaspi.id), null)?.monthlyLimit).isNull()
        assertThat(events).containsExactly(OperationsChanged(groupId), OperationsChanged(groupId))
    }

    @Test
    fun `reports nothing for an unknown account`() {
        assertThat(limitService.setMonthlyLimit(groupId, ObjectId(), LIMIT)).isNull()
        assertThat(events).isEmpty()
    }

    @Test
    fun `lists no limits when no account has one`() {
        `when`(accounts.findByGroupId(groupId)).thenReturn(listOf(halyk))

        assertThat(limitService.limits(group)).isEmpty()
    }

    @Test
    fun `warns once at 80 percent and once more over the limit`() {
        givenOperations(expense(kaspi, 85000, TODAY))
        assertThat(alertService.claimNewAlerts(group).map { it.threshold }).containsExactly(BudgetThreshold.NEAR)

        givenOperations(expense(kaspi, 90000, TODAY))
        assertThat(alertService.claimNewAlerts(group)).isEmpty()

        givenOperations(expense(kaspi, 120000, TODAY))
        assertThat(alertService.claimNewAlerts(group).map { it.threshold }).containsExactly(BudgetThreshold.OVER)
    }

    @Test
    fun `sends only the over-limit warning when one expense jumps past both thresholds`() {
        givenOperations(expense(kaspi, 150000, TODAY))

        assertThat(alertService.claimNewAlerts(group).map { it.threshold }).containsExactly(BudgetThreshold.OVER)
        assertThat(claimed.map { it.second }).containsExactlyInAnyOrder(BudgetThreshold.NEAR, BudgetThreshold.OVER)
    }

    private fun givenOperations(vararg spent: FinanceOperationEntity) {
        `when`(operations.findByGroupIdAndOperationDateBetweenOrderByOperationDateDesc(groupId, PERIOD_START, PERIOD_END)).thenReturn(spent.toList())
        `when`(operations.findByGroupIdAndOperationDateBetweenOrderByOperationDateDesc(groupId, PREVIOUS_START, PERIOD_END)).thenReturn(spent.toList())
    }

    private fun expense(account: AccountEntity?, amount: Int, date: LocalDate) = operation(account, CategoryType.EXPENSE, amount, date)

    private fun income(account: AccountEntity?, amount: Int, date: LocalDate) = operation(account, CategoryType.INCOME, amount, date)

    private fun operation(account: AccountEntity?, type: CategoryType, amount: Int, date: LocalDate) = FinanceOperationEntity(
        groupId = groupId,
        creatorId = TEST_USER_ID,
        type = type,
        amount = BigDecimal(amount),
        categoryId = ObjectId(),
        categoryName = "Еда",
        operationDate = date,
        accountId = account?.id,
    )
}
