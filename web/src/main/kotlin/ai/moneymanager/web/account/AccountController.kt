package ai.moneymanager.web.account

import ai.moneymanager.domain.model.MoneyGroup
import ai.moneymanager.domain.model.UserInfo
import ai.moneymanager.domain.model.account.AccountDraft
import ai.moneymanager.domain.model.account.AccountKind
import ai.moneymanager.domain.model.account.ReconcileDraft
import ai.moneymanager.domain.model.account.TransferDraft
import ai.moneymanager.service.FinanceOperationService
import ai.moneymanager.service.LocalizationService
import ai.moneymanager.service.account.AccountLimitService
import ai.moneymanager.service.account.AccountService
import ai.moneymanager.web.API_V1_PREFIX
import ai.moneymanager.web.access.GroupAccessGuard
import ai.moneymanager.web.error.API_ERROR_KEY_PREFIX
import ai.moneymanager.web.error.ApiErrorCode
import ai.moneymanager.web.error.ApiException
import ai.moneymanager.web.error.badRequest
import ai.moneymanager.web.input.MAX_AMOUNT
import ai.moneymanager.web.input.normalizeNote
import ai.moneymanager.web.input.requireName
import ai.moneymanager.web.input.requireNotFuture
import ai.moneymanager.web.input.requirePositive
import ai.moneymanager.web.input.requireWithinMax
import ai.moneymanager.web.time.UserCalendar
import org.bson.types.ObjectId
import org.springframework.http.HttpStatus
import org.springframework.web.bind.annotation.DeleteMapping
import org.springframework.web.bind.annotation.GetMapping
import org.springframework.web.bind.annotation.PatchMapping
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.PutMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController
import java.math.BigDecimal

const val MAX_ACCOUNT_NAME_LENGTH = 30

private const val INVALID_ACCOUNT_OWNER_KEY = "${API_ERROR_KEY_PREFIX}invalid_account_owner"
private const val INVALID_ACCOUNT_BALANCE_KEY = "${API_ERROR_KEY_PREFIX}invalid_account_balance"
private const val INVALID_CREDIT_LIMIT_KEY = "${API_ERROR_KEY_PREFIX}invalid_credit_limit"
private const val INVALID_ACCOUNT_LIMIT_KEY = "${API_ERROR_KEY_PREFIX}invalid_account_limit"
private const val INVALID_TRANSFER_KEY = "${API_ERROR_KEY_PREFIX}invalid_transfer"
private const val ACCOUNT_NOT_FOUND_KEY = "${API_ERROR_KEY_PREFIX}account_not_found"
private const val ACCOUNT_OWNER_ONLY_KEY = "${API_ERROR_KEY_PREFIX}account_owner_only"
private const val TRANSFER_AUTHOR_ONLY_KEY = "${API_ERROR_KEY_PREFIX}transfer_author_only"
private const val MAX_ORDERED_ACCOUNTS = 100

@RestController
@RequestMapping("$API_V1_PREFIX/groups/{groupId}/accounts")
class AccountController(
    private val groupAccessGuard: GroupAccessGuard,
    private val accountService: AccountService,
    private val accountLimitService: AccountLimitService,
    private val financeOperationService: FinanceOperationService,
    private val userCalendar: UserCalendar,
    private val localizationService: LocalizationService,
) {
    @GetMapping
    fun overview(user: UserInfo, @PathVariable groupId: ObjectId): AccountsResponse {
        val group = groupAccessGuard.requireMember(user, groupId)
        return overviewOf(user, group)
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    fun create(user: UserInfo, @PathVariable groupId: ObjectId, @RequestBody request: AccountRequest): AccountsResponse {
        val group = groupAccessGuard.requireMember(user, groupId)
        accountService.create(groupId, draftOf(group, request))
        return overviewOf(user, group)
    }

    @PutMapping("/{accountId}")
    fun update(user: UserInfo, @PathVariable groupId: ObjectId, @PathVariable accountId: ObjectId, @RequestBody request: AccountRequest): AccountsResponse {
        val group = groupAccessGuard.requireMember(user, groupId)
        val draft = draftOf(group, request)
        requireAccountManager(user, group, accountId)
        accountService.update(groupId, accountId, draft) ?: throw notFound()
        return overviewOf(user, group)
    }

    @PutMapping("/{accountId}/limit")
    fun setLimit(user: UserInfo, @PathVariable groupId: ObjectId, @PathVariable accountId: ObjectId, @RequestBody request: AccountLimitRequest): AccountsResponse {
        val group = groupAccessGuard.requireMember(user, groupId)
        request.limit?.let(::requireValidLimit)
        requireAccountManager(user, group, accountId)
        accountLimitService.setMonthlyLimit(groupId, accountId, request.limit) ?: throw notFound()
        return overviewOf(user, group)
    }

    @PutMapping("/order")
    fun reorder(user: UserInfo, @PathVariable groupId: ObjectId, @RequestBody request: AccountOrderRequest): AccountsResponse {
        val group = groupAccessGuard.requireMember(user, groupId)
        if (request.accountIds.size > MAX_ORDERED_ACCOUNTS) throw ApiException(ApiErrorCode.BAD_REQUEST)
        accountService.reorder(groupId, request.accountIds)
        return overviewOf(user, group)
    }

    @PostMapping("/{accountId}/reconcile")
    fun reconcile(user: UserInfo, @PathVariable groupId: ObjectId, @PathVariable accountId: ObjectId, @RequestBody request: ReconcileRequest): AccountsResponse {
        val group = groupAccessGuard.requireMember(user, groupId)
        requireWithinMax(request.actualBalance)
        requireAccountManager(user, group, accountId)
        val draft = ReconcileDraft(request.actualBalance, userCalendar.today(user), localizationService.resolveLanguage(user.language, user.languageCode))
        accountService.reconcile(groupId, checkNotNull(user.telegramUserId), accountId, draft)
        return overviewOf(user, group)
    }

    @DeleteMapping("/{accountId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun delete(user: UserInfo, @PathVariable groupId: ObjectId, @PathVariable accountId: ObjectId) {
        val group = groupAccessGuard.requireMember(user, groupId)
        requireAccountManager(user, group, accountId)
        if (!accountService.delete(groupId, accountId)) throw notFound()
    }

    @DeleteMapping("/banks")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun deleteBank(user: UserInfo, @PathVariable groupId: ObjectId, @RequestParam name: String) {
        val group = groupAccessGuard.requireMember(user, groupId)
        val bank = name.trim()
        requireBankManager(user, group, bank)
        if (!accountService.deleteBank(groupId, bank)) throw notFound()
    }

    @PatchMapping("/banks")
    fun renameBank(user: UserInfo, @PathVariable groupId: ObjectId, @RequestBody request: BankRenameRequest): AccountsResponse {
        val group = groupAccessGuard.requireMember(user, groupId)
        val newName = requireName(request.newName, MAX_ACCOUNT_NAME_LENGTH)
        val bank = request.name.trim()
        requireBankManager(user, group, bank)
        if (!accountService.renameBank(groupId, bank, newName)) throw notFound()
        return overviewOf(user, group)
    }

    @GetMapping("/transfers")
    fun transfers(user: UserInfo, @PathVariable groupId: ObjectId): List<TransferResponse> {
        groupAccessGuard.requireMember(user, groupId)
        return accountService.transfers(groupId).map { it.toResponse() }
    }

    @PostMapping("/transfers")
    @ResponseStatus(HttpStatus.CREATED)
    fun transfer(user: UserInfo, @PathVariable groupId: ObjectId, @RequestBody request: TransferRequest): TransferResponse {
        groupAccessGuard.requireMember(user, groupId)
        val saved = accountService.transfer(groupId, checkNotNull(user.telegramUserId), transferOf(user, request)) ?: throw notFound()
        return saved.toResponse()
    }

    @DeleteMapping("/transfers/{transferId}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun deleteTransfer(user: UserInfo, @PathVariable groupId: ObjectId, @PathVariable transferId: ObjectId) {
        val group = groupAccessGuard.requireMember(user, groupId)
        val transfer = accountService.transfer(groupId, transferId) ?: throw notFound()
        if (!canManage(user, group, transfer.creatorId)) throw ApiException(ApiErrorCode.FORBIDDEN, TRANSFER_AUTHOR_ONLY_KEY)
        if (!accountService.deleteTransfer(groupId, transferId)) throw notFound()
    }

    private fun overviewOf(user: UserInfo, group: MoneyGroup): AccountsResponse {
        val groupId = checkNotNull(group.id)
        val total = financeOperationService.calculateBalance(groupId, group.initialBalance).total
        val overview = accountService.overview(groupId, checkNotNull(user.telegramUserId), total)
        return overview.toResponse(accountLimitService.spending(group))
    }

    private fun requireAccountManager(user: UserInfo, group: MoneyGroup, accountId: ObjectId) {
        val account = accountService.account(checkNotNull(group.id), accountId) ?: throw notFound()
        if (!canManage(user, group, account.ownerId)) throw ApiException(ApiErrorCode.FORBIDDEN, ACCOUNT_OWNER_ONLY_KEY)
    }

    private fun requireBankManager(user: UserInfo, group: MoneyGroup, bank: String) {
        val accounts = accountService.bankAccounts(checkNotNull(group.id), bank)
        if (accounts.isEmpty()) throw notFound()
        if (!accounts.all { canManage(user, group, it.ownerId) }) throw ApiException(ApiErrorCode.FORBIDDEN, ACCOUNT_OWNER_ONLY_KEY)
    }

    private fun canManage(user: UserInfo, group: MoneyGroup, ownerId: Long?): Boolean =
        ownerId == null || ownerId == user.telegramUserId || group.ownerId == user.telegramUserId

    private fun requireValidLimit(limit: BigDecimal) {
        if (limit > MAX_AMOUNT) throw badRequest(INVALID_ACCOUNT_LIMIT_KEY)
        requirePositive(limit)
    }

    private fun draftOf(group: MoneyGroup, request: AccountRequest): AccountDraft {
        val name = requireName(request.name, MAX_ACCOUNT_NAME_LENGTH)
        val bank = requireName(request.bank, MAX_ACCOUNT_NAME_LENGTH)
        if (request.ownerId != null && request.ownerId !in group.memberIds) throw badRequest(INVALID_ACCOUNT_OWNER_KEY)
        if (request.initialBalance.abs() > MAX_AMOUNT) throw badRequest(INVALID_ACCOUNT_BALANCE_KEY)
        val limit = request.creditLimit?.takeIf { request.kind == AccountKind.CREDIT }
        if (limit != null && (limit.signum() <= 0 || limit > MAX_AMOUNT)) throw badRequest(INVALID_CREDIT_LIMIT_KEY)
        return AccountDraft(name, bank, request.kind, request.color, request.ownerId, request.initialBalance, limit)
    }

    private fun transferOf(user: UserInfo, request: TransferRequest): TransferDraft {
        requirePositive(request.amount)
        if (request.fromAccountId == request.toAccountId) throw badRequest(INVALID_TRANSFER_KEY)
        val today = userCalendar.today(user)
        val date = request.date ?: today
        requireNotFuture(date, userCalendar.latestPossibleToday(user))
        return TransferDraft(request.fromAccountId, request.toAccountId, request.amount, date, normalizeNote(request.note))
    }

    private fun notFound() = ApiException(ApiErrorCode.NOT_FOUND, ACCOUNT_NOT_FOUND_KEY)
}
