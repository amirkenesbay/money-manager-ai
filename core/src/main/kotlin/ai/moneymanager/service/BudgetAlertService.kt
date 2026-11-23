package ai.moneymanager.service

import ai.moneymanager.domain.model.Budget
import ai.moneymanager.domain.model.BudgetThreshold
import ai.moneymanager.domain.model.MoneyGroup
import ai.moneymanager.repository.BudgetAlertRepository
import ai.moneymanager.repository.entity.BudgetAlertEntity
import org.springframework.stereotype.Service

data class BudgetAlert(val budget: Budget, val threshold: BudgetThreshold)

@Service
class BudgetAlertService(
    private val budgetService: BudgetService,
    private val budgetAlertRepository: BudgetAlertRepository,
) {
    fun claimNewAlerts(group: MoneyGroup): List<BudgetAlert> =
        budgetService.budgets(group).mapNotNull { budget ->
            claimHighestThreshold(budget.reachedThresholds) { insert(budget, it) }?.let { BudgetAlert(budget, it) }
        }

    private fun insert(budget: Budget, threshold: BudgetThreshold) {
        budgetAlertRepository.insert(
            BudgetAlertEntity(
                groupId = budget.category.groupId,
                categoryId = checkNotNull(budget.category.id),
                periodStart = budget.period.start,
                threshold = threshold,
            )
        )
    }
}
