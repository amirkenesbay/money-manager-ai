package ai.moneymanager.chat.telegram.widget

import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.stereotype.Component
import org.telegram.telegrambots.bots.DefaultAbsSender
import org.telegram.telegrambots.bots.DefaultBotOptions
import org.telegram.telegrambots.meta.api.methods.send.SendAnimation
import org.telegram.telegrambots.meta.api.methods.send.SendMessage
import org.telegram.telegrambots.meta.api.objects.InputFile
import org.telegram.telegrambots.meta.api.objects.replykeyboard.ReplyKeyboard
import java.io.ByteArrayInputStream

private const val WIDGET_NOT_ALLOWED = "INPUT_MEDIA_WIDGET_NOT_ALLOWED"
private const val ANIMATION_FILE_NAME = "card.mp4"
const val MAX_CAPTION_LENGTH = 1024

@Component
class WidgetSender(
    @Value("\${chat-machinist.bot.token}")
    botToken: String,
    private val cardAnimator: CardAnimator,
) : DefaultAbsSender(DefaultBotOptions(), botToken) {
    private val log = LoggerFactory.getLogger(javaClass)

    @Volatile
    private var widgetAllowed = true

    fun sendCard(message: SendMessage, html: String, fallback: () -> Int): Int =
        trySendWidget(message, html) ?: trySendAnimation(message, html) ?: fallback()

    fun sendCard(spec: CardSpec, chatId: Long, keyboard: ReplyKeyboard?, fallback: (SendMessage) -> Int): Int {
        val message = spec.message(chatId, keyboard)
        return sendCard(message, spec.html()) { fallback(message) }
    }

    protected fun sendWidget(message: SendMessage, html: String): Int =
        execute(SendWidget(message.chatId, html, message.replyMarkup)).messageId

    protected fun sendAnimation(message: SendMessage, video: ByteArray): Int =
        execute(
            SendAnimation().apply {
                chatId = message.chatId
                animation = InputFile(ByteArrayInputStream(video), ANIMATION_FILE_NAME)
                caption = message.text
                parseMode = message.parseMode
                replyMarkup = message.replyMarkup
            },
        ).messageId

    private fun trySendWidget(message: SendMessage, html: String): Int? {
        if (!widgetAllowed) return null
        return runCatching { sendWidget(message, html) }
            .onFailure(::onWidgetFailure)
            .getOrNull()
    }

    private fun onWidgetFailure(error: Throwable) {
        if (error.message?.contains(WIDGET_NOT_ALLOWED) == true) {
            widgetAllowed = false
            log.info("Telegram does not allow widgets for this bot, sending animated cards instead")
        } else {
            log.warn("Widget send failed: {}", error.message)
        }
    }

    private fun trySendAnimation(message: SendMessage, html: String): Int? {
        if (message.text.length > MAX_CAPTION_LENGTH) return null
        val video = cardAnimator.render(html) ?: return null
        return runCatching { sendAnimation(message, video) }
            .onFailure { log.warn("Animation send failed, falling back to text: {}", it.message) }
            .getOrNull()
    }
}
