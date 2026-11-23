package ai.moneymanager.domain.model.account

import ai.moneymanager.domain.model.BudgetThreshold
import ai.moneymanager.domain.model.MonthPeriod
import ai.moneymanager.domain.model.percentOf
import ai.moneymanager.domain.model.thresholdsReachedAt
import ai.moneymanager.repository.entity.AccountEntity
import java.math.BigDecimal

data class AccountLimit(
    val account: AccountEntity,
    val limit: BigDecimal,
    val spent: BigDecimal,
    val period: MonthPeriod,
) {
    val remaining: BigDecimal
        get() = limit - spent

    val percent: Int
        get() = percentOf(spent, limit)

    val reachedThresholds: List<BudgetThreshold>
        get() = thresholdsReachedAt(percent)
}

data class AccountSpending(
    val monthSpent: BigDecimal,
    val previousMonthSpent: BigDecimal,
) {
    companion object {
        val NONE = AccountSpending(BigDecimal.ZERO, BigDecimal.ZERO)
    }
}
