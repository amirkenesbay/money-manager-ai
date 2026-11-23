package ai.moneymanager.chat.telegram

import ai.moneymanager.chat.telegram.widget.NoticeCardRenderer
import ai.moneymanager.chat.telegram.widget.WidgetSender
import ai.moneymanager.domain.event.CardPaymentRecorded
import ai.moneymanager.metrics.MessageMetrics
import ai.moneymanager.metrics.MessageType
import ai.moneymanager.service.BudgetService
import ai.moneymanager.service.FinanceOperationService
import ai.moneymanager.service.GroupService
import ai.moneymanager.service.LocalizationService
import ai.moneymanager.service.UserInfoService
import ai.moneymanager.service.account.AccountService
import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.context.event.EventListener
import org.springframework.stereotype.Service
import org.telegram.telegrambots.bots.DefaultAbsSender
import org.telegram.telegrambots.bots.DefaultBotOptions
import org.telegram.telegrambots.meta.api.objects.replykeyboard.InlineKeyboardMarkup
import org.telegram.telegrambots.meta.api.objects.replykeyboard.buttons.InlineKeyboardButton

private const val UNDO_BUTTON_KEY = "recurring.button.undo"

@Service
class CardPaymentNotifier(
    private val financeOperationService: FinanceOperationService,
    private val userInfoService: UserInfoService,
    private val groupService: GroupService,
    private val budgetService: BudgetService,
    private val accountService: AccountService,
    private val noticeCardRenderer: NoticeCardRenderer,
    private val widgetSender: WidgetSender,
    private val localizationService: LocalizationService,
    private val messageMetrics: MessageMetrics,
    @Value("\${chat-machinist.bot.token}")
    botToken: String,
    @Value("\${chat-machinist.bot.name}")
    private val botUsername: String,
) : DefaultAbsSender(DefaultBotOptions(), botToken) {
    private val log = LoggerFactory.getLogger(this::class.java)

    @EventListener
    fun onCardPaymentRecorded(event: CardPaymentRecorded) {
        val operation = financeOperationService.getOperation(event.groupId, event.operationId) ?: return
        val group = groupService.getGroup(event.groupId) ?: return
        val language = userInfoService.getUserInfoByTelegramId(event.userId)?.language
        val account = operation.accountId?.let { accountService.account(event.groupId, it) }
        val card = noticeCardRenderer.cardPayment(operation, group, budgetService.budgets(group), account, language)
        val undo = InlineKeyboardButton(localizationService.t(UNDO_BUTTON_KEY, language)).apply { url = startLink(botUsername, undoOperationParameter(event.operationId)) }
        runCatching { messageMetrics.track(MessageType.CARD_PAYMENT, event.userId) { widgetSender.sendCard(card, event.userId, InlineKeyboardMarkup(listOf(listOf(undo)))) { execute(it).messageId } } }
            .onFailure { log.warn("Failed to announce a card payment to {}: {}", event.userId, it.message) }
    }
}
