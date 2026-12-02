package ai.moneymanager.chat.telegram.broadcast

import ai.moneymanager.chat.telegram.AdminService
import ai.moneymanager.chat.telegram.MiniAppGateway
import ai.moneymanager.chat.telegram.MiniAppScreen
import ai.moneymanager.chat.telegram.isBotBlocked
import ai.moneymanager.chat.telegram.retryAfterSeconds
import ai.moneymanager.domain.model.broadcast.BROADCAST_LANGUAGES
import ai.moneymanager.domain.model.broadcast.BroadcastPost
import ai.moneymanager.domain.model.broadcast.BroadcastRecipient
import ai.moneymanager.repository.entity.BroadcastEntity
import ai.moneymanager.service.BroadcastService
import ai.moneymanager.service.UserInfoService
import jakarta.annotation.PreDestroy
import org.bson.types.ObjectId
import org.slf4j.LoggerFactory
import org.springframework.beans.factory.annotation.Value
import org.springframework.stereotype.Component
import org.telegram.telegrambots.bots.DefaultAbsSender
import org.telegram.telegrambots.bots.DefaultBotOptions
import org.telegram.telegrambots.meta.api.methods.send.SendVideo
import org.telegram.telegrambots.meta.api.objects.InputFile
import org.telegram.telegrambots.meta.api.objects.Message
import org.telegram.telegrambots.meta.api.objects.MessageEntity
import org.telegram.telegrambots.meta.exceptions.TelegramApiException
import java.io.ByteArrayInputStream
import java.util.concurrent.Executors

private const val OPEN_BUTTON_KEY = "mini_app.button.open"
private const val VIDEO_FILE_NAME = "broadcast.mp4"
private const val SEND_INTERVAL_MILLIS = 50L
private const val MILLIS_IN_SECOND = 1000L
private const val MAX_ATTEMPTS = 3
private const val WORKER_THREAD_NAME = "broadcast-sender"
private const val STOPPED_MESSAGE = "⚠️ Рассылка остановилась с ошибкой. После перезапуска бота она продолжится с того же места."
private const val REPORT_TEMPLATE = "✅ Рассылка завершена\nДоставлено: %d\nЗаблокировали бота: %d\nОшибки: %d"

private enum class Outcome { SENT, BLOCKED, FAILED }

@Component
class BroadcastSender(
    @Value("\${chat-machinist.bot.token}")
    botToken: String,
    private val broadcastService: BroadcastService,
    private val userInfoService: UserInfoService,
    private val miniAppGateway: MiniAppGateway,
    private val adminService: AdminService,
) : DefaultAbsSender(DefaultBotOptions(), botToken) {
    private val log = LoggerFactory.getLogger(javaClass)

    private val worker = Executors.newSingleThreadExecutor { runnable -> Thread(runnable, WORKER_THREAD_NAME).apply { isDaemon = true } }

    @PreDestroy
    fun shutdown() {
        worker.shutdownNow()
    }

    fun uploadVideo(chatId: Long, bytes: ByteArray): String {
        val video = SendVideo(chatId.toString(), InputFile(ByteArrayInputStream(bytes), VIDEO_FILE_NAME)).apply { supportsStreaming = true }
        return sendVideoMessage(video).video.fileId
    }

    fun sendPost(chatId: Long, fileId: String, post: BroadcastPost, language: String) {
        sendVideoMessage(
            SendVideo(chatId.toString(), InputFile(fileId)).apply {
                caption = post.text
                captionEntities = post.entities.map { MessageEntity(it.type, it.offset, it.length).apply { url = it.url } }
                replyMarkup = if (miniAppGateway.enabled) miniAppGateway.keyboard(OPEN_BUTTON_KEY, language, MiniAppScreen.HOME) else null
            },
        )
    }

    fun preview(broadcast: BroadcastEntity) {
        BROADCAST_LANGUAGES.forEach { language ->
            sendPost(broadcast.adminChatId, checkNotNull(broadcast.videoFileId), checkNotNull(broadcast.posts[language]), language)
        }
    }

    fun start(broadcastId: ObjectId) {
        worker.submit {
            runCatching { deliver(broadcastId) }.onFailure { error ->
                log.error("Broadcast {} stopped", broadcastId, error)
                runCatching { adminService.reply(broadcastService.find(broadcastId).adminChatId, STOPPED_MESSAGE) }
            }
        }
    }

    internal fun deliver(broadcastId: ObjectId) {
        val broadcast = broadcastService.find(broadcastId)
        val outcomes = broadcastService.recipients()
            .filterNot { broadcastService.isDelivered(broadcastId, it.telegramUserId) }
            .map { recipient -> deliverTo(broadcast, recipient).also { pause(SEND_INTERVAL_MILLIS) } }
        broadcastService.finish(broadcastId)
        report(broadcast, outcomes)
    }

    protected fun sendVideoMessage(video: SendVideo): Message = execute(video)

    protected fun pause(millis: Long) {
        Thread.sleep(millis)
    }

    private fun deliverTo(broadcast: BroadcastEntity, recipient: BroadcastRecipient): Outcome {
        val broadcastId = checkNotNull(broadcast.id)
        val outcome = attempt(broadcast, recipient)
        when (outcome) {
            Outcome.SENT -> broadcastService.markDelivered(broadcastId, recipient.telegramUserId)
            Outcome.BLOCKED -> userInfoService.markBotBlocked(recipient.telegramUserId, true)
            Outcome.FAILED -> Unit
        }
        return outcome
    }

    private fun attempt(broadcast: BroadcastEntity, recipient: BroadcastRecipient): Outcome {
        val post = checkNotNull(broadcast.posts[recipient.language])
        repeat(MAX_ATTEMPTS) {
            try {
                sendPost(recipient.telegramUserId, checkNotNull(broadcast.videoFileId), post, recipient.language)
                return Outcome.SENT
            } catch (error: TelegramApiException) {
                if (error.isBotBlocked()) return Outcome.BLOCKED
                val retryAfter = error.retryAfterSeconds()
                log.warn("Broadcast {} failed for user {}: {}", broadcast.id, recipient.telegramUserId, error.javaClass.simpleName)
                if (retryAfter == null) return Outcome.FAILED
                pause(retryAfter * MILLIS_IN_SECOND)
            }
        }
        return Outcome.FAILED
    }

    private fun report(broadcast: BroadcastEntity, outcomes: List<Outcome>) {
        val delivered = broadcastService.deliveredCount(checkNotNull(broadcast.id))
        adminService.reply(
            broadcast.adminChatId,
            REPORT_TEMPLATE.format(delivered, outcomes.count { it == Outcome.BLOCKED }, outcomes.count { it == Outcome.FAILED }),
        )
    }
}
