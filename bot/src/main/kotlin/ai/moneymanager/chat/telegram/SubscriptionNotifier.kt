package ai.moneymanager.chat.telegram

import ai.moneymanager.chat.reply.common.dateFormatter
import ai.moneymanager.domain.event.SubscriptionUpdated
import ai.moneymanager.chat.telegram.widget.MessageCards
import ai.moneymanager.chat.telegram.widget.WidgetSender
import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.context.event.EventListener
import org.springframework.stereotype.Service
import org.telegram.telegrambots.bots.DefaultAbsSender
import org.telegram.telegrambots.bots.DefaultBotOptions

@Service
class SubscriptionNotifier(
    private val messageCards: MessageCards,
    private val widgetSender: WidgetSender,
    @Value("\${chat-machinist.bot.token}")
    botToken: String,
) : DefaultAbsSender(DefaultBotOptions(), botToken) {
    private val log = LoggerFactory.getLogger(this::class.java)

    @EventListener
    fun onSubscriptionUpdated(event: SubscriptionUpdated) {
        val chatId = event.user.telegramUserId ?: return
        val expiresAt = checkNotNull(event.user.subscriptionExpiresAt).toLocalDate().format(dateFormatter)
        val card = messageCards.premium(event.subscription.change, expiresAt, event.user.language)
        runCatching { widgetSender.sendCard(card, chatId, null) { execute(it).messageId } }
            .onFailure { log.warn("Failed to tell user {} about the subscription: {}", chatId, it.message) }
    }
}
