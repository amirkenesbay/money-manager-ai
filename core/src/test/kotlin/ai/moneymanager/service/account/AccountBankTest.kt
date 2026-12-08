package ai.moneymanager.service.account

import ai.moneymanager.domain.model.account.AccountColor
import ai.moneymanager.domain.model.account.AccountKind
import ai.moneymanager.repository.AccountRepository
import ai.moneymanager.repository.AccountTransferRepository
import ai.moneymanager.repository.FinanceOperationRepository
import ai.moneymanager.repository.entity.AccountEntity
import ai.moneymanager.service.CategoryService
import ai.moneymanager.service.FinanceOperationService
import org.assertj.core.api.Assertions.assertThat
import org.bson.types.ObjectId
import org.junit.jupiter.api.Test
import org.mockito.Mockito.mock
import org.mockito.Mockito.verify
import org.mockito.Mockito.`when`

class AccountBankTest {
    private val groupId = ObjectId()
    private val gold = account("Kaspi Gold", "Kaspi")
    private val red = account("Kaspi Red", "Kaspi")
    private val halyk = account("Halyk Card", "Halyk")
    private val accounts = mock(AccountRepository::class.java)
    private val transfers = mock(AccountTransferRepository::class.java)
    private val operations = mock(FinanceOperationRepository::class.java)
    private val service = AccountService(accounts, transfers, operations, mock(FinanceOperationService::class.java), mock(CategoryService::class.java)) {}

    init {
        `when`(accounts.findByGroupId(groupId)).thenReturn(listOf(gold, red, halyk))
        listOf(gold, red, halyk).forEach { `when`(accounts.findByGroupIdAndId(groupId, checkNotNull(it.id))).thenReturn(it) }
    }

    @Test
    fun `deletes every account of the bank and keeps the others`() {
        assertThat(service.deleteBank(groupId, "Kaspi")).isTrue()

        verify(accounts).delete(gold)
        verify(accounts).delete(red)
        verify(operations).detachAccount(groupId, checkNotNull(gold.id))
    }

    @Test
    fun `reports an unknown bank`() {
        assertThat(service.deleteBank(groupId, "Nowhere")).isFalse()
        assertThat(service.renameBank(groupId, "Nowhere", "Halyk")).isFalse()
    }

    @Test
    fun `renames the bank on all its accounts`() {
        assertThat(service.renameBank(groupId, "Kaspi", " Kaspi Bank ")).isTrue()

        verify(accounts).saveAll(listOf(gold.copy(bank = "Kaspi Bank"), red.copy(bank = "Kaspi Bank")))
    }

    private fun account(name: String, bank: String) =
        AccountEntity(id = ObjectId(), groupId = groupId, name = name, bank = bank, kind = AccountKind.CARD, color = AccountColor.RED)
}
