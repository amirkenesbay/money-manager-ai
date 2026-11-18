package ai.moneymanager.chat.transition.ai.handler

import ai.moneymanager.chat.reply.common.resolveCurrency
import ai.moneymanager.chat.state.MoneyManagerContext
import ai.moneymanager.domain.model.account.TransferDraft
import ai.moneymanager.domain.model.nlp.AiPendingAction
import ai.moneymanager.domain.model.nlp.BotCommand
import ai.moneymanager.domain.text.formatAmount
import ai.moneymanager.service.GroupService
import ai.moneymanager.service.LocalizationService
import ai.moneymanager.service.account.AccountService
import org.bson.types.ObjectId
import org.springframework.stereotype.Component
import java.time.LocalDate

private const val UNKNOWN_ACCOUNT_KEY = "ai.transfer.unknown_account"
private const val SAME_ACCOUNT_KEY = "ai.transfer.same_account"
private const val NO_AMOUNT_KEY = "ai.transfer.no_amount"
private const val DONE_KEY = "ai.transfer.done"

@Component
class TransferAiHandler(
    private val accountService: AccountService,
    private val groupService: GroupService,
    private val localizationService: LocalizationService,
) : AiDomainHandler {
    override fun canHandle(command: BotCommand): Boolean = command is BotCommand.TransferBetweenAccounts

    override fun canExecute(action: AiPendingAction): Boolean = false

    override fun prepareAction(command: BotCommand, context: MoneyManagerContext): AiPreparationResult {
        val user = checkNotNull(context.userInfo)
        val language = user.language
        val groupId = user.activeGroupId ?: return AiPreparationResult.ImmediateResult(localizationService.t("ai.error.no_active_group", language))
        val transfer = command as BotCommand.TransferBetweenAccounts
        return AiPreparationResult.ImmediateResult(transferMessage(groupId, context.actorId(), transfer, LocalDate.now(user.zone), language))
    }

    private fun transferMessage(groupId: ObjectId, userId: Long, command: BotCommand.TransferBetweenAccounts, today: LocalDate, language: String?): String {
        val from = accountService.findSpoken(groupId, command.fromAccount) ?: return localizationService.t(UNKNOWN_ACCOUNT_KEY, language, command.fromAccount)
        val to = accountService.findSpoken(groupId, command.toAccount) ?: return localizationService.t(UNKNOWN_ACCOUNT_KEY, language, command.toAccount)
        if (from.id == to.id) return localizationService.t(SAME_ACCOUNT_KEY, language)
        val amount = command.amount ?: return localizationService.t(NO_AMOUNT_KEY, language)
        accountService.transfer(groupId, userId, TransferDraft(checkNotNull(from.id), checkNotNull(to.id), amount, today, null))
        return localizationService.t(DONE_KEY, language, from.name, to.name, formatAmount(amount, resolveCurrency(groupService, groupId)))
    }

    override fun execute(action: AiPendingAction, context: MoneyManagerContext): String =
        localizationService.t("ai.error.unknown_command", context.userInfo?.language)
}
