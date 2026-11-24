package ai.moneymanager.chat.reply.feedback

import ai.moneymanager.chat.state.MoneyManagerButtonType
import ai.moneymanager.domain.model.feedback.FeedbackType

val FEEDBACK_TYPE_BUTTONS = mapOf(
    FeedbackType.IDEA to MoneyManagerButtonType.FEEDBACK_IDEA,
    FeedbackType.BUG to MoneyManagerButtonType.FEEDBACK_BUG,
    FeedbackType.PRAISE to MoneyManagerButtonType.FEEDBACK_PRAISE,
)

fun FeedbackType.labelKey(): String = "feedback.type.${name.lowercase()}"

fun FeedbackType.promptKey(): String = "${labelKey()}.prompt"
