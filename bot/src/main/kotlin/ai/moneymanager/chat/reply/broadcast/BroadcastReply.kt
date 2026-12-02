package ai.moneymanager.chat.reply.broadcast

import ai.moneymanager.chat.reply.common.cancelButton
import ai.moneymanager.chat.reply.common.confirmAndCancelButtons
import ai.moneymanager.chat.state.MoneyManagerButtonType
import ai.moneymanager.chat.state.MoneyManagerContext
import ai.moneymanager.chat.state.MoneyManagerState
import ai.moneymanager.chat.telegram.widget.MAX_CAPTION_LENGTH
import ai.moneymanager.domain.model.broadcast.BROADCAST_LANGUAGES
import ai.moneymanager.domain.model.broadcast.ENGLISH_LANGUAGE
import ai.moneymanager.domain.model.broadcast.KAZAKH_LANGUAGE
import ai.moneymanager.service.BroadcastService
import ai.moneymanager.service.LocalizationService
import kz.rmr.chatmachinist.api.reply.KeyboardBuilder
import kz.rmr.chatmachinist.api.reply.RepliesBuilder

private const val VIDEO_PROMPT = "📣 Рассылка\n\nПришли видео файлом (mp4, до 20 МБ)."
private const val TEXT_PROMPT = "✍️ Текст на %s\n\nДо $MAX_CAPTION_LENGTH символов."
private const val AUDIENCE_TEMPLATE = "Получат: ru — %d, kk — %d, en — %d\nВсего: %d"
private const val CONFIRM_FINAL_TEMPLATE = "Отправить %d людям? Отменить будет нельзя."
private const val SEND_ALL_BUTTON = "📣 Отправить всем"
private const val SEND_CONFIRMED_BUTTON = "✅ Да, отправить"

private val LANGUAGE_NAMES = mapOf(
    LocalizationService.FALLBACK_LANGUAGE to "русском",
    KAZAKH_LANGUAGE to "казахском",
    ENGLISH_LANGUAGE to "английском",
)

fun RepliesBuilder<MoneyManagerState, MoneyManagerContext>.broadcastReplies(broadcastService: BroadcastService) {
    broadcastReply(MoneyManagerState.BROADCAST_VIDEO, { VIDEO_PROMPT })
    broadcastReply(MoneyManagerState.BROADCAST_TEXT, { TEXT_PROMPT.format(LANGUAGE_NAMES.getValue(checkNotNull(it.broadcastLanguage))) })
    broadcastReply(MoneyManagerState.BROADCAST_CONFIRM, { audienceText(broadcastService.countByLanguage()) }) {
        confirmAndCancelButtons(SEND_ALL_BUTTON, MoneyManagerButtonType.BROADCAST_SEND)
    }
    broadcastReply(MoneyManagerState.BROADCAST_CONFIRM_FINAL, { CONFIRM_FINAL_TEMPLATE.format(broadcastService.recipients().size) }) {
        confirmAndCancelButtons(SEND_CONFIRMED_BUTTON, MoneyManagerButtonType.BROADCAST_SEND_CONFIRMED)
    }
}

private fun audienceText(counts: Map<String, Int>): String {
    val (ru, kk, en) = BROADCAST_LANGUAGES.map { counts.getValue(it) }
    return AUDIENCE_TEMPLATE.format(ru, kk, en, counts.values.sum())
}

private fun RepliesBuilder<MoneyManagerState, MoneyManagerContext>.broadcastReply(
    replyState: MoneyManagerState,
    textOf: (MoneyManagerContext) -> String,
    buttons: KeyboardBuilder<MoneyManagerState, MoneyManagerContext>.() -> Unit = { cancelButton() },
) {
    reply {
        state = replyState

        message {
            text = textOf(context)
            newMessage = true

            keyboard {
                buttons()
            }
        }
    }
}
