package ai.moneymanager.chat.telegram

import ai.moneymanager.domain.model.startLink
import ai.moneymanager.chat.reply.common.escapeHtml
import ai.moneymanager.chat.reply.feedback.feedbackCardText
import ai.moneymanager.domain.event.FeedbackReceived
import ai.moneymanager.domain.model.feedback.AttachmentKind
import ai.moneymanager.domain.model.feedback.FeedbackDelivery
import ai.moneymanager.domain.model.feedback.FeedbackUpload
import ai.moneymanager.service.FeedbackService
import ai.moneymanager.service.LocalizationService
import ai.moneymanager.service.UserInfoService
import org.bson.types.ObjectId
import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.context.event.EventListener
import org.springframework.scheduling.annotation.Async
import org.springframework.stereotype.Service
import org.telegram.telegrambots.bots.DefaultAbsSender
import org.telegram.telegrambots.bots.DefaultBotOptions
import org.telegram.telegrambots.meta.api.methods.ParseMode
import org.telegram.telegrambots.meta.api.methods.send.SendMediaGroup
import org.telegram.telegrambots.meta.api.methods.send.SendMessage
import org.telegram.telegrambots.meta.api.methods.send.SendPhoto
import org.telegram.telegrambots.meta.api.methods.send.SendVideo
import org.telegram.telegrambots.meta.api.methods.updatingmessages.EditMessageText
import org.telegram.telegrambots.meta.api.objects.InputFile
import org.telegram.telegrambots.meta.api.objects.Message
import org.telegram.telegrambots.meta.api.objects.media.InputMedia
import org.telegram.telegrambots.meta.api.objects.media.InputMediaPhoto
import org.telegram.telegrambots.meta.api.objects.replykeyboard.InlineKeyboardMarkup
import org.telegram.telegrambots.meta.api.objects.replykeyboard.buttons.InlineKeyboardButton
import java.io.ByteArrayInputStream

private const val REPLY_HEADER_KEY = "feedback.reply.header"
private const val REPLY_BUTTON = "Ответить"
private const val DONE_BUTTON = "Готово"
private const val REPLY_TEMPLATE = "%s\n\n%s"

private class MediaItem(val kind: AttachmentKind, val fileId: String? = null, val upload: FeedbackUpload? = null) {
    fun inputFile(): InputFile = fileId?.let { InputFile(it) } ?: checkNotNull(upload).let { InputFile(ByteArrayInputStream(it.content), it.fileName) }

    fun inputPhoto(): InputMedia = InputMediaPhoto().apply {
        if (upload != null) setMedia(ByteArrayInputStream(upload.content), upload.fileName) else media = checkNotNull(fileId)
    }
}

@Service
class FeedbackNotifier(
    private val feedbackService: FeedbackService,
    private val userInfoService: UserInfoService,
    private val localizationService: LocalizationService,
    private val adminService: AdminService,
    @Value("\${chat-machinist.bot.token}")
    botToken: String,
    @Value("\${chat-machinist.bot.name}")
    private val botUsername: String,
) : DefaultAbsSender(DefaultBotOptions(), botToken) {
    private val log = LoggerFactory.getLogger(this::class.java)

    @Async
    @EventListener
    fun onFeedbackReceived(event: FeedbackReceived) {
        val feedback = event.feedback
        val feedbackId = checkNotNull(feedback.id)
        val card = feedbackCardText(feedback, userInfoService.getUserInfoByTelegramId(feedback.telegramUserId))
        var media = mediaOf(event)
        val fileIds = mutableListOf<String>()
        val adminMessages = mutableMapOf<String, Int>()
        adminService.adminIds.forEach { adminId ->
            sendCard(adminId, feedbackId, card)?.let { adminMessages[adminId.toString()] = it }
            val sent = sendMedia(adminId, media)
            if (fileIds.isEmpty() && sent.isNotEmpty()) {
                fileIds += sent
                media = media.zip(sent).map { (item, fileId) -> MediaItem(item.kind, fileId) }
            }
        }
        feedbackService.recordDelivery(feedbackId, FeedbackDelivery(fileIds, adminMessages))
    }

    fun answer(feedbackId: ObjectId, text: String): Boolean {
        val feedback = feedbackService.find(feedbackId) ?: return false
        val language = userInfoService.getUserInfoByTelegramId(feedback.telegramUserId)?.language
        val header = localizationService.t(REPLY_HEADER_KEY, language)
        val delivered = runCatching { execute(htmlMessage(feedback.telegramUserId, REPLY_TEMPLATE.format(header, escapeHtml(text)))) }
            .onFailure { log.warn("Failed to deliver an answer to feedback {}: {}", feedbackId, it.message) }
            .isSuccess
        if (delivered) feedbackService.markAnswered(feedbackId)
        return delivered
    }

    fun markDone(feedbackId: ObjectId) {
        val feedback = feedbackService.markDone(feedbackId) ?: return
        val card = feedbackCardText(feedback, userInfoService.getUserInfoByTelegramId(feedback.telegramUserId), done = true)
        feedback.adminMessages.forEach { (chatId, messageId) ->
            runCatching { execute(EditMessageText.builder().chatId(chatId).messageId(messageId).text(card).parseMode(ParseMode.HTML).build()) }
                .onFailure { log.warn("Failed to close feedback {} for admin {}: {}", feedbackId, chatId, it.message) }
        }
    }

    private fun sendCard(adminId: Long, feedbackId: ObjectId, card: String): Int? =
        runCatching { execute(htmlMessage(adminId, card).apply { replyMarkup = actions(feedbackId) }).messageId }
            .onFailure { log.warn("Failed to send feedback {} to admin {}: {}", feedbackId, adminId, it.message) }
            .getOrNull()

    private fun sendMedia(adminId: Long, media: List<MediaItem>): List<String> =
        runCatching { send(adminId, media).map { fileIdOf(it) } }
            .onFailure { log.warn("Failed to send feedback media to admin {}: {}", adminId, it.message) }
            .getOrDefault(emptyList())

    private fun send(adminId: Long, media: List<MediaItem>): List<Message> {
        val chatId = adminId.toString()
        return when (media.size) {
            0 -> emptyList()
            1 -> listOf(sendSingle(chatId, media.single()))
            else -> execute(SendMediaGroup(chatId, media.map { it.inputPhoto() }))
        }
    }

    private fun sendSingle(chatId: String, item: MediaItem): Message = when (item.kind) {
        AttachmentKind.PHOTO -> execute(SendPhoto(chatId, item.inputFile()))
        AttachmentKind.VIDEO -> execute(SendVideo(chatId, item.inputFile()))
    }

    private fun fileIdOf(message: Message): String = message.video?.fileId ?: message.photo.last().fileId

    private fun mediaOf(event: FeedbackReceived): List<MediaItem> =
        if (event.uploads.isNotEmpty()) {
            event.uploads.map { MediaItem(it.kind, upload = it) }
        } else {
            event.feedback.attachments.mapNotNull { attachment -> attachment.fileId?.let { MediaItem(attachment.kind, it) } }
        }

    private fun actions(feedbackId: ObjectId): InlineKeyboardMarkup {
        fun button(text: String, parameter: String) = InlineKeyboardButton(text).apply { url = startLink(botUsername, parameter) }
        return InlineKeyboardMarkup(listOf(listOf(button(REPLY_BUTTON, feedbackReplyParameter(feedbackId)), button(DONE_BUTTON, feedbackDoneParameter(feedbackId)))))
    }

    private fun htmlMessage(chatId: Long, text: String): SendMessage =
        SendMessage(chatId.toString(), text).apply { parseMode = ParseMode.HTML }
}
