package ai.moneymanager.chat.telegram.widget

import org.telegram.telegrambots.meta.api.methods.send.SendMessage
import org.telegram.telegrambots.meta.api.objects.replykeyboard.ReplyKeyboard

private const val TEST_TOKEN = "123456:TEST"

private class TextOnlyWidgetSender : WidgetSender(TEST_TOKEN, CardAnimator()) {
    override fun sendCard(message: SendMessage, html: String, fallback: () -> Int): Int = fallback()

    override fun sendCard(spec: CardSpec, chatId: Long, keyboard: ReplyKeyboard?, fallback: (SendMessage) -> Int): Int =
        fallback(spec.message(chatId, keyboard))
}

fun textOnlyWidgetSender(): WidgetSender = TextOnlyWidgetSender()
