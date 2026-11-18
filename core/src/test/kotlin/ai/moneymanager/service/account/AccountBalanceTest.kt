package ai.moneymanager.service.account

import ai.moneymanager.domain.model.CategoryType
import ai.moneymanager.domain.model.account.AccountColor
import ai.moneymanager.domain.model.account.AccountKind
import ai.moneymanager.repository.entity.AccountEntity
import ai.moneymanager.repository.entity.AccountTransferEntity
import ai.moneymanager.repository.entity.FinanceOperationEntity
import org.assertj.core.api.Assertions.assertThat
import org.bson.types.ObjectId
import org.junit.jupiter.api.Test
import java.math.BigDecimal
import java.time.LocalDate

private const val ME = 1L
private val TODAY: LocalDate = LocalDate.of(2026, 11, 13)

class AccountBalanceTest {
    private val groupId = ObjectId()
    private val kaspi = account("Kaspi Gold", "50000")
    private val halyk = account("Halyk", "10000")

    @Test
    fun `adds income and takes away expenses of its own operations only`() {
        val operations = listOf(
            operation(CategoryType.EXPENSE, "3000", kaspi.id),
            operation(CategoryType.INCOME, "20000", kaspi.id),
            operation(CategoryType.EXPENSE, "7000", halyk.id),
            operation(CategoryType.EXPENSE, "1000", null),
        )

        assertThat(balanceOf(kaspi, operations, emptyList())).isEqualByComparingTo("67000")
    }

    @Test
    fun `moves a transfer out of one account and into the other`() {
        val transfers = listOf(transfer(kaspi, halyk, "15000"))

        assertThat(balanceOf(kaspi, emptyList(), transfers)).isEqualByComparingTo("35000")
        assertThat(balanceOf(halyk, emptyList(), transfers)).isEqualByComparingTo("25000")
    }

    private fun account(name: String, initial: String) = AccountEntity(
        id = ObjectId(), groupId = groupId, name = name, bank = name, kind = AccountKind.CARD, color = AccountColor.RED, initialBalance = BigDecimal(initial),
    )

    private fun operation(type: CategoryType, amount: String, accountId: ObjectId?) = FinanceOperationEntity(
        groupId = groupId, creatorId = ME, type = type, amount = BigDecimal(amount), categoryId = ObjectId(), categoryName = "Продукты", operationDate = TODAY, accountId = accountId,
    )

    private fun transfer(from: AccountEntity, to: AccountEntity, amount: String) = AccountTransferEntity(
        groupId = groupId, creatorId = ME, fromAccountId = checkNotNull(from.id), toAccountId = checkNotNull(to.id), amount = BigDecimal(amount), transferDate = TODAY,
    )
}
