package ai.moneymanager.web.account

import ai.moneymanager.domain.model.account.AccountBalance
import ai.moneymanager.domain.model.account.AccountColor
import ai.moneymanager.domain.model.account.AccountKind
import ai.moneymanager.domain.model.account.AccountsOverview
import ai.moneymanager.repository.entity.AccountTransferEntity
import org.bson.types.ObjectId
import java.math.BigDecimal
import java.time.LocalDate

data class AccountRequest(
    val name: String?,
    val bank: String?,
    val kind: AccountKind,
    val color: AccountColor,
    val ownerId: Long? = null,
    val initialBalance: BigDecimal = BigDecimal.ZERO,
    val creditLimit: BigDecimal? = null,
)

data class ReconcileRequest(
    val actualBalance: BigDecimal,
)

data class AccountOrderRequest(
    val accountIds: List<ObjectId>,
)

data class TransferRequest(
    val fromAccountId: ObjectId,
    val toAccountId: ObjectId,
    val amount: BigDecimal,
    val date: LocalDate? = null,
    val note: String? = null,
)

data class AccountResponse(
    val id: ObjectId,
    val name: String,
    val bank: String,
    val kind: AccountKind,
    val color: AccountColor,
    val ownerId: Long?,
    val initialBalance: BigDecimal,
    val creditLimit: BigDecimal?,
    val balance: BigDecimal,
)

data class AccountsResponse(
    val accounts: List<AccountResponse>,
    val total: BigDecimal,
    val unassigned: BigDecimal,
    val lastUsedAccountId: ObjectId?,
)

data class TransferResponse(
    val id: ObjectId,
    val fromAccountId: ObjectId,
    val toAccountId: ObjectId,
    val amount: BigDecimal,
    val date: LocalDate,
    val note: String?,
    val creatorId: Long,
)

fun AccountBalance.toResponse() = AccountResponse(
    id = checkNotNull(account.id),
    name = account.name,
    bank = account.bank,
    kind = account.kind,
    color = account.color,
    ownerId = account.ownerId,
    initialBalance = account.initialBalance,
    creditLimit = account.creditLimit,
    balance = balance,
)

fun AccountsOverview.toResponse() = AccountsResponse(accounts.map { it.toResponse() }, total, unassigned, lastUsedAccountId)

fun AccountTransferEntity.toResponse() = TransferResponse(checkNotNull(id), fromAccountId, toAccountId, amount, transferDate, note, creatorId)
