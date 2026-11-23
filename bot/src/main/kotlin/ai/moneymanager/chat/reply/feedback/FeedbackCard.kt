package ai.moneymanager.chat.reply.feedback

import ai.moneymanager.chat.reply.common.LINE_BREAK
import ai.moneymanager.chat.reply.common.bold
import ai.moneymanager.chat.reply.common.escapeHtml
import ai.moneymanager.domain.model.UserInfo
import ai.moneymanager.domain.model.feedback.AttachmentKind
import ai.moneymanager.domain.model.feedback.FeedbackSource
import ai.moneymanager.domain.model.feedback.FeedbackType
import ai.moneymanager.domain.model.formatUserDisplayName
import ai.moneymanager.repository.entity.FeedbackEntity

private const val TITLE = "💬 Новый отзыв"
private const val TITLE_WITH_TYPE = "$TITLE: %s"
private const val BLANK_LINE = "\n\n"
private const val FIELD_SEPARATOR = ", "
private const val PREMIUM = "Premium"
private const val NO_PREMIUM = "без Premium"
private const val QUOTE_TEMPLATE = "«%s»"
private const val ATTACHMENT_TEMPLATE = "📎 %d %s"
private const val PHOTOS = "фото"
private const val VIDEOS = "видео"

const val FEEDBACK_DONE_FOOTER = "✅ Готово"

private val TYPE_LABELS = mapOf(
    FeedbackType.IDEA to "идея",
    FeedbackType.BUG to "ошибка",
    FeedbackType.PRAISE to "похвала",
)

private val SOURCE_LABELS = mapOf(
    FeedbackSource.MINI_APP to "Из Mini App",
    FeedbackSource.BOT to "Из бота",
)

private val ATTACHMENT_LABELS = mapOf(
    AttachmentKind.PHOTO to PHOTOS,
    AttachmentKind.VIDEO to VIDEOS,
)

fun feedbackCardText(feedback: FeedbackEntity, user: UserInfo?, done: Boolean = false): String {
    val header = listOf(titleOf(feedback), senderOf(feedback, user), checkNotNull(SOURCE_LABELS[feedback.source])).joinToString(LINE_BREAK)
    val body = listOfNotNull(feedback.text?.let { QUOTE_TEMPLATE.format(escapeHtml(it)) }, attachmentsOf(feedback)).joinToString(LINE_BREAK)
    val footer = if (done) FEEDBACK_DONE_FOOTER else ""
    return listOf(header, body, footer).filter { it.isNotEmpty() }.joinToString(BLANK_LINE)
}

private fun titleOf(feedback: FeedbackEntity): String =
    bold(feedback.type?.let { TITLE_WITH_TYPE.format(TYPE_LABELS[it]) } ?: TITLE)

private fun senderOf(feedback: FeedbackEntity, user: UserInfo?): String =
    listOfNotNull(
        escapeHtml(formatUserDisplayName(user, feedback.telegramUserId)),
        user?.language ?: user?.languageCode,
        if (feedback.telegramPremium) PREMIUM else NO_PREMIUM,
    ).joinToString(FIELD_SEPARATOR)

private fun attachmentsOf(feedback: FeedbackEntity): String? =
    feedback.attachments
        .groupingBy { it.kind }
        .eachCount()
        .entries
        .joinToString(LINE_BREAK) { (kind, count) -> ATTACHMENT_TEMPLATE.format(count, ATTACHMENT_LABELS[kind]) }
        .takeIf { it.isNotEmpty() }
