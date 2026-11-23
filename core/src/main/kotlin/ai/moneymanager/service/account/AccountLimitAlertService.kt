package ai.moneymanager.service.account

import ai.moneymanager.domain.model.BudgetThreshold
import ai.moneymanager.domain.model.MoneyGroup
import ai.moneymanager.domain.model.account.AccountLimit
import ai.moneymanager.repository.AccountLimitAlertRepository
import ai.moneymanager.repository.entity.AccountLimitAlertEntity
import ai.moneymanager.service.claimHighestThreshold
import org.springframework.stereotype.Service

data class AccountLimitAlert(val limit: AccountLimit, val threshold: BudgetThreshold)

@Service
class AccountLimitAlertService(
    private val accountLimitService: AccountLimitService,
    private val accountLimitAlertRepository: AccountLimitAlertRepository,
) {
    fun claimNewAlerts(group: MoneyGroup): List<AccountLimitAlert> =
        accountLimitService.limits(group).mapNotNull { limit ->
            claimHighestThreshold(limit.reachedThresholds) { insert(limit, it) }?.let { AccountLimitAlert(limit, it) }
        }

    private fun insert(limit: AccountLimit, threshold: BudgetThreshold) {
        accountLimitAlertRepository.insert(
            AccountLimitAlertEntity(
                groupId = limit.account.groupId,
                accountId = checkNotNull(limit.account.id),
                periodStart = limit.period.start,
                threshold = threshold,
            )
        )
    }
}
