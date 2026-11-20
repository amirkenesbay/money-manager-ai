package ai.moneymanager.chat.telegram

import ai.moneymanager.chat.reply.common.formatOperationLabel
import ai.moneymanager.chat.reply.common.formatSignedAmount
import ai.moneymanager.domain.event.CardPaymentRecorded
import ai.moneymanager.domain.model.Currency
import ai.moneymanager.metrics.MessageMetrics
import ai.moneymanager.metrics.MessageType
import ai.moneymanager.service.FinanceOperationService
import ai.moneymanager.service.GroupService
import ai.moneymanager.service.LocalizationService
import ai.moneymanager.service.UserInfoService
import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.context.event.EventListener
import org.springframework.stereotype.Service
import org.telegram.telegrambots.bots.DefaultAbsSender
import org.telegram.telegrambots.bots.DefaultBotOptions
import org.telegram.telegrambots.meta.api.methods.ParseMode
import org.telegram.telegrambots.meta.api.methods.send.SendMessage
import org.telegram.telegrambots.meta.api.objects.replykeyboard.InlineKeyboardMarkup
import org.telegram.telegrambots.meta.api.objects.replykeyboard.buttons.InlineKeyboardButton

private const val RECORDED_KEY = "payment.recorded"
private const val UNDO_BUTTON_KEY = "recurring.button.undo"

@Service
class CardPaymentNotifier(
    private val financeOperationService: FinanceOperationService,
    private val userInfoService: UserInfoService,
    private val groupService: GroupService,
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
        val language = userInfoService.getUserInfoByTelegramId(event.userId)?.language
        val currency = groupService.getGroup(event.groupId)?.currency ?: Currency.DEFAULT
        val label = formatOperationLabel(operation.categoryIcon, operation.categoryName, operation.description)
        val text = localizationService.t(RECORDED_KEY, language, label, formatSignedAmount(operation.type, operation.amount, currency))
        val undo = InlineKeyboardButton(localizationService.t(UNDO_BUTTON_KEY, language)).apply { url = startLink(botUsername, undoOperationParameter(event.operationId)) }
        val message = SendMessage(event.userId.toString(), text).apply {
            parseMode = ParseMode.HTML
            replyMarkup = InlineKeyboardMarkup(listOf(listOf(undo)))
        }
        runCatching { messageMetrics.track(MessageType.CARD_PAYMENT, event.userId) { execute(message) } }
            .onFailure { log.warn("Failed to announce a card payment to {}: {}", event.userId, it.message) }
    }
}
