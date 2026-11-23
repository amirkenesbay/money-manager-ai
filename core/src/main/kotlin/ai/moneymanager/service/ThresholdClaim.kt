package ai.moneymanager.service

import ai.moneymanager.domain.model.BudgetThreshold
import org.springframework.dao.DuplicateKeyException

internal fun claimHighestThreshold(reached: List<BudgetThreshold>, insertAlert: (BudgetThreshold) -> Unit): BudgetThreshold? =
    reached.filter { isClaimed(it, insertAlert) }.maxByOrNull { it.percent }

private fun isClaimed(threshold: BudgetThreshold, insertAlert: (BudgetThreshold) -> Unit): Boolean = try {
    insertAlert(threshold)
    true
} catch (exception: DuplicateKeyException) {
    false
}
