package ai.moneymanager.service.account

import ai.moneymanager.domain.model.Category
import ai.moneymanager.domain.model.CategoryType
import ai.moneymanager.domain.model.account.AccountColor
import ai.moneymanager.domain.model.account.AccountKind
import ai.moneymanager.domain.model.account.ReconcileDraft
import ai.moneymanager.repository.AccountRepository
import ai.moneymanager.repository.AccountTransferRepository
import ai.moneymanager.repository.FinanceOperationRepository
import ai.moneymanager.repository.MoneyGroupRepository
import ai.moneymanager.repository.entity.AccountEntity
import ai.moneymanager.repository.entity.FinanceOperationEntity
import ai.moneymanager.service.CategoryService
import ai.moneymanager.testing.testFinanceOperationService
import org.assertj.core.api.Assertions.assertThat
import org.bson.types.ObjectId
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.mockito.Mockito.any
import org.mockito.Mockito.mock
import org.mockito.Mockito.`when`
import java.math.BigDecimal
import java.time.LocalDate
import java.util.Optional

private const val ME = 1L
private const val LANGUAGE = "ru"
private val TODAY: LocalDate = LocalDate.of(2026, 11, 13)

class AccountReconcileTest {
    private val groupId = ObjectId()
    private val kaspi = AccountEntity(id = ObjectId(), groupId = groupId, name = "Kaspi Gold", bank = "Kaspi", kind = AccountKind.CARD, color = AccountColor.RED, initialBalance = BigDecimal("500000"))
    private val untracked = Category(ObjectId(), "Неучтённое", "❔", CategoryType.EXPENSE, groupId)
    private val accounts = mock(AccountRepository::class.java)
    private val transfers = mock(AccountTransferRepository::class.java)
    private val operations = mock(FinanceOperationRepository::class.java)
    private val groups = mock(MoneyGroupRepository::class.java)
    private val categories = mock(CategoryService::class.java)
    private val service = AccountService(accounts, transfers, operations, testFinanceOperationService(operations, groups) {}, categories) {}

    @BeforeEach
    fun givenKaspi() {
        `when`(accounts.findByGroupIdAndId(groupId, checkNotNull(kaspi.id))).thenReturn(kaspi)
        `when`(operations.findByGroupId(groupId)).thenReturn(emptyList())
        `when`(transfers.findByGroupId(groupId)).thenReturn(emptyList())
        `when`(groups.findById(groupId)).thenReturn(Optional.empty())
        `when`(categories.untrackedCategory(groupId, CategoryType.EXPENSE, LANGUAGE)).thenReturn(untracked)
        `when`(operations.save(any(FinanceOperationEntity::class.java))).thenAnswer { it.getArgument<FinanceOperationEntity>(0) }
    }

    @Test
    fun `records the missing money as an untracked expense on the account`() {
        val saved = service.reconcile(groupId, ME, checkNotNull(kaspi.id), ReconcileDraft(BigDecimal("487600"), TODAY, LANGUAGE))

        assertThat(saved?.type).isEqualTo(CategoryType.EXPENSE)
        assertThat(saved?.amount).isEqualByComparingTo("12400")
        assertThat(saved?.categoryName).isEqualTo("Неучтённое")
        assertThat(saved?.accountId).isEqualTo(kaspi.id)
    }

    @Test
    fun `records nothing when the balance already matches`() {
        val saved = service.reconcile(groupId, ME, checkNotNull(kaspi.id), ReconcileDraft(BigDecimal("500000"), TODAY, LANGUAGE))

        assertThat(saved).isNull()
    }
}
