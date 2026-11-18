package ai.moneymanager.service.account

import ai.moneymanager.domain.model.account.AccountColor
import ai.moneymanager.domain.model.account.AccountKind
import ai.moneymanager.repository.entity.AccountEntity
import org.assertj.core.api.Assertions.assertThat
import org.bson.types.ObjectId
import org.junit.jupiter.params.ParameterizedTest
import org.junit.jupiter.params.provider.CsvSource

class SpokenAccountsTest {
    private val groupId = ObjectId()
    private val accounts = listOf(
        account("Kaspi Gold", "Kaspi", AccountKind.CARD),
        account("Подушка", "Kaspi", AccountKind.DEPOSIT),
        account("Отпуск", "Kaspi", AccountKind.DEPOSIT),
        account("Kaspi Red", "Kaspi", AccountKind.CREDIT),
        account("Halyk Карта", "Halyk", AccountKind.CARD),
        account("Кошелёк", "Наличные", AccountKind.CARD),
    )

    @ParameterizedTest
    @CsvSource(
        "Каспи, Kaspi Gold",
        "голды, Kaspi Gold",
        "Халыка, Halyk Карта",
        "отпуск, Отпуск",
        "депозит, Подушка",
        "кредитка, Kaspi Red",
        "наличными, Кошелёк",
        "каспи ред, Kaspi Red",
    )
    fun `finds the account a person names out loud`(spoken: String, expected: String) {
        assertThat(findSpokenAccount(accounts, spoken)?.name).isEqualTo(expected)
    }

    @ParameterizedTest
    @CsvSource("Freedom", "сбер")
    fun `finds nothing for an unknown bank`(spoken: String) {
        assertThat(findSpokenAccount(accounts, spoken)).isNull()
    }

    private fun account(name: String, bank: String, kind: AccountKind) =
        AccountEntity(id = ObjectId(), groupId = groupId, name = name, bank = bank, kind = kind, color = AccountColor.RED)
}
