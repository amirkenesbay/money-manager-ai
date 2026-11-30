package ai.moneymanager.web.finance

import ai.moneymanager.domain.model.Category
import ai.moneymanager.domain.model.CategoryType
import ai.moneymanager.domain.model.ExpenseShare
import ai.moneymanager.domain.model.ForeignAmount
import ai.moneymanager.domain.model.MoneyGroup
import ai.moneymanager.domain.model.OperationDraft
import ai.moneymanager.domain.model.Recurrence
import ai.moneymanager.domain.model.RecurringDraft
import ai.moneymanager.domain.model.UserInfo
import ai.moneymanager.service.account.AccountService
import ai.moneymanager.web.access.GroupCategoryLookup
import ai.moneymanager.web.error.API_ERROR_KEY_PREFIX
import ai.moneymanager.web.error.badRequest
import ai.moneymanager.web.input.normalizeNote
import ai.moneymanager.web.input.requireNotFuture
import ai.moneymanager.web.input.requirePositive
import ai.moneymanager.web.time.UserCalendar
import org.bson.types.ObjectId
import org.springframework.stereotype.Component

private const val CATEGORY_TYPE_MISMATCH_KEY = "${API_ERROR_KEY_PREFIX}category_type_mismatch"
private const val INVALID_INTERVAL_KEY = "${API_ERROR_KEY_PREFIX}invalid_interval"
private const val END_BEFORE_START_KEY = "${API_ERROR_KEY_PREFIX}end_before_start"
private const val INVALID_SHARE_KEY = "${API_ERROR_KEY_PREFIX}invalid_share"
private const val INVALID_ACCOUNT_KEY = "${API_ERROR_KEY_PREFIX}invalid_account"

@Component
class OperationDraftFactory(
    private val groupCategoryLookup: GroupCategoryLookup,
    private val userCalendar: UserCalendar,
    private val accountService: AccountService,
) {
    fun create(user: UserInfo, group: MoneyGroup, request: OperationRequest): OperationDraft {
        requirePositive(request.amount)
        requireNotFuture(request.operationDate, userCalendar.latestPossibleToday(user))
        val category = requireCategory(checkNotNull(group.id), request.categoryId, request.type)
        return OperationDraft(request.type, request.amount, category, request.operationDate, normalizeNote(request.description), shareOf(group, request), originalOf(group, request.original), accountOf(checkNotNull(group.id), request.accountId))
    }

    fun accountOf(groupId: ObjectId, accountId: ObjectId?): ObjectId? {
        if (accountId != null && accountService.account(groupId, accountId) == null) throw badRequest(INVALID_ACCOUNT_KEY)
        return accountId
    }

    private fun shareOf(group: MoneyGroup, request: OperationRequest): ExpenseShare? {
        val payerId = request.payerId ?: return null
        val share = runCatching { ExpenseShare(payerId, request.participantIds.orEmpty()) }.getOrNull()
        if (share == null || !share.fitsMembers(group.memberIds)) throw badRequest(INVALID_SHARE_KEY)
        return share
    }

    private fun originalOf(group: MoneyGroup, original: ForeignAmount?): ForeignAmount? {
        if (original == null || original.currency == group.currency) return null
        requirePositive(original.amount)
        return original
    }

    fun recurring(groupId: ObjectId, request: RecurringRequest): RecurringDraft {
        requirePositive(request.amount)
        val recurrence = runCatching { Recurrence(request.unit, request.interval) }.getOrElse { throw badRequest(INVALID_INTERVAL_KEY) }
        if (request.endDate != null && request.endDate.isBefore(request.startDate)) throw badRequest(END_BEFORE_START_KEY)
        val category = requireCategory(groupId, request.categoryId, request.type)
        return RecurringDraft(request.type, request.amount, category, normalizeNote(request.description), recurrence, request.startDate, request.endDate, request.mode)
    }

    private fun requireCategory(groupId: ObjectId, categoryId: ObjectId, type: CategoryType): Category {
        val category = groupCategoryLookup.requireCategory(groupId, categoryId)
        if (category.type != type) throw badRequest(CATEGORY_TYPE_MISMATCH_KEY)
        return category
    }
}
