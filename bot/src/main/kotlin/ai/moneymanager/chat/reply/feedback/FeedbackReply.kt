package ai.moneymanager.chat.reply.feedback

import ai.moneymanager.chat.reply.common.cancelButton
import ai.moneymanager.chat.state.MoneyManagerContext
import ai.moneymanager.chat.state.MoneyManagerState
import ai.moneymanager.service.LocalizationService
import kz.rmr.chatmachinist.api.reply.KeyboardBuilder
import kz.rmr.chatmachinist.api.reply.RepliesBuilder

private const val CANCEL_KEY = "common.cancel"
private const val PROMPT_KEY = "feedback.prompt"
private const val SENT_KEY = "feedback.sent"
private const val REPLY_PROMPT_KEY = "feedback.reply.prompt"
private const val REPLY_SENT_KEY = "feedback.reply.sent"
private const val REPLY_FAILED_KEY = "feedback.reply.failed"
private const val LIMIT_KEY = "api.error.feedback_limit_reached"

fun RepliesBuilder<MoneyManagerState, MoneyManagerContext>.feedbackReplies(localizationService: LocalizationService) {
    promptReply(MoneyManagerState.FEEDBACK_ENTER, localizationService, { PROMPT_KEY }) { language ->
        buttonRow {
            FEEDBACK_TYPE_BUTTONS.forEach { (feedbackType, buttonType) ->
                button {
                    text = localizationService.t(feedbackType.labelKey(), language)
                    type = buttonType
                }
            }
        }
    }
    promptReply(MoneyManagerState.FEEDBACK_TYPED_ENTER, localizationService, { checkNotNull(it.feedbackType).promptKey() })
    textReply(MoneyManagerState.FEEDBACK_SENT, localizationService) { context, language ->
        context.feedbackLimit?.let { localizationService.t(LIMIT_KEY, language, it) } ?: localizationService.t(SENT_KEY, language)
    }
    promptReply(MoneyManagerState.FEEDBACK_REPLY_ENTER, localizationService, { REPLY_PROMPT_KEY })
    textReply(MoneyManagerState.FEEDBACK_REPLY_SENT, localizationService) { context, language ->
        localizationService.t(if (context.feedbackReplyDelivered) REPLY_SENT_KEY else REPLY_FAILED_KEY, language)
    }
}

private fun RepliesBuilder<MoneyManagerState, MoneyManagerContext>.promptReply(
    replyState: MoneyManagerState,
    localizationService: LocalizationService,
    textKeyOf: (MoneyManagerContext) -> String,
    extraButtons: KeyboardBuilder<MoneyManagerState, MoneyManagerContext>.(String?) -> Unit = {},
) {
    reply {
        state = replyState

        message {
            val language = context.userInfo?.language
            text = localizationService.t(textKeyOf(context), language)

            keyboard {
                extraButtons(language)
                cancelButton(localizationService.t(CANCEL_KEY, language))
            }
        }
    }
}

private fun RepliesBuilder<MoneyManagerState, MoneyManagerContext>.textReply(
    replyState: MoneyManagerState,
    localizationService: LocalizationService,
    textOf: (MoneyManagerContext, String?) -> String,
) {
    reply {
        state = replyState

        message {
            text = textOf(context, context.userInfo?.language)
        }
    }
}
