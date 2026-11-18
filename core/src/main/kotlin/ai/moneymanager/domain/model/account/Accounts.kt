package ai.moneymanager.domain.model.account

import ai.moneymanager.repository.entity.AccountEntity
import org.bson.types.ObjectId
import java.math.BigDecimal
import java.time.LocalDate

enum class AccountKind {
    CARD,
    DEPOSIT,
    CREDIT,
}

enum class AccountColor {
    RED,
    ORANGE,
    YELLOW,
    GREEN,
    TEAL,
    BLUE,
    VIOLET,
    PINK,
}

data class AccountDraft(
    val name: String,
    val bank: String,
    val kind: AccountKind,
    val color: AccountColor,
    val ownerId: Long?,
    val initialBalance: BigDecimal,
    val creditLimit: BigDecimal?,
) {
    init {
        require(name.isNotBlank()) { "An account has a name" }
        require(bank.isNotBlank()) { "An account has a bank" }
        require(creditLimit == null || kind == AccountKind.CREDIT) { "Only a credit account has a limit" }
        require(creditLimit == null || creditLimit.signum() > 0) { "A credit limit is positive" }
    }
}

data class ReconcileDraft(
    val actualBalance: BigDecimal,
    val date: LocalDate,
    val language: String,
)

data class TransferDraft(
    val fromAccountId: ObjectId,
    val toAccountId: ObjectId,
    val amount: BigDecimal,
    val date: LocalDate,
    val note: String?,
) {
    init {
        require(amount.signum() > 0) { "A transfer moves a positive amount" }
        require(fromAccountId != toAccountId) { "A transfer goes between two accounts" }
    }
}

data class AccountBalance(
    val account: AccountEntity,
    val balance: BigDecimal,
)

data class AccountsOverview(
    val accounts: List<AccountBalance>,
    val total: BigDecimal,
    val unassigned: BigDecimal,
    val lastUsedAccountId: ObjectId?,
)
