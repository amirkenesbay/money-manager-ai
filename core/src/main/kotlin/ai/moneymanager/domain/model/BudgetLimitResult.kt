package ai.moneymanager.domain.model

sealed class BudgetLimitResult {
    data class Updated(val category: Category) : BudgetLimitResult()
    object NotExpense : BudgetLimitResult()
    object NotFound : BudgetLimitResult()
}
