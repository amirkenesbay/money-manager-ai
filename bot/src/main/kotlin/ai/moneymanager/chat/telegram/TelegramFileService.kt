package ai.moneymanager.chat.telegram

import ai.moneymanager.service.imports.MAX_IMPORT_BYTES
import org.telegram.telegrambots.meta.api.objects.Document
import ai.moneymanager.chat.telegram.TelegramFileProperties
import jakarta.annotation.PreDestroy
import kz.rmr.chatmachinist.ChatMachinistProperties
import org.slf4j.LoggerFactory
import org.springframework.stereotype.Service
import org.telegram.telegrambots.bots.DefaultAbsSender
import org.telegram.telegrambots.bots.DefaultBotOptions
import org.telegram.telegrambots.meta.api.methods.ActionType
import org.telegram.telegrambots.meta.api.methods.GetFile
import org.telegram.telegrambots.meta.api.methods.send.SendChatAction
import org.telegram.telegrambots.meta.api.methods.send.SendMessage
import org.telegram.telegrambots.meta.api.methods.updatingmessages.DeleteMessage
import org.telegram.telegrambots.meta.api.methods.updatingmessages.EditMessageText
import org.telegram.telegrambots.meta.api.objects.Voice
import java.net.URI
import java.util.concurrent.Executors
import java.util.concurrent.ScheduledExecutorService
import java.util.concurrent.TimeUnit

sealed class VoiceValidationResult {
    object Valid : VoiceValidationResult()
    data class Invalid(val reason: String) : VoiceValidationResult()
}

@Service
class TelegramFileService(
    private val chatMachinistProperties: ChatMachinistProperties,
    private val fileProperties: TelegramFileProperties
) : DefaultAbsSender(DefaultBotOptions(), chatMachinistProperties.bot.token) {
    private val log = LoggerFactory.getLogger(this::class.java)

    private val feedbackScheduler: ScheduledExecutorService = Executors.newSingleThreadScheduledExecutor { runnable ->
        Thread(runnable, "ai-feedback-heartbeat").apply { isDaemon = true }
    }

    @PreDestroy
    fun shutdown() {
        feedbackScheduler.shutdownNow()
    }

    fun scheduler(): ScheduledExecutorService = feedbackScheduler

    fun sendTyping(chatId: Long) {
        runCatching {
            val action = SendChatAction().apply {
                setChatId(chatId)
                setAction(ActionType.TYPING)
            }
            execute(action)
        }.onFailure { log.warn("Failed to send typing action: ${it.message}") }
    }

    fun sendPlaceholder(chatId: Long, text: String): Int? {
        return runCatching {
            val message = SendMessage().apply {
                setChatId(chatId)
                this.text = text
            }
            execute(message).messageId
        }.onFailure { log.warn("Failed to send placeholder: ${it.message}") }.getOrNull()
    }

    fun editPlaceholder(chatId: Long, messageId: Int, text: String) {
        runCatching {
            val edit = EditMessageText().apply {
                setChatId(chatId)
                this.messageId = messageId
                this.text = text
            }
            execute(edit)
        }.onFailure { log.warn("Failed to edit placeholder: ${it.message}") }
    }

    fun deletePlaceholder(chatId: Long, messageId: Int) {
        runCatching {
            val delete = DeleteMessage().apply {
                setChatId(chatId)
                this.messageId = messageId
            }
            execute(delete)
        }.onFailure { log.warn("Failed to delete placeholder: ${it.message}") }
    }

    fun deleteMessage(chatId: Long, messageId: Int) {
        runCatching {
            val delete = DeleteMessage().apply {
                setChatId(chatId)
                this.messageId = messageId
            }
            execute(delete)
        }.onFailure { log.warn("Failed to delete message $messageId in chat $chatId: ${it.message}") }
    }

    fun downloadVoice(voice: Voice): ByteArray? {
        val validationResult = validateVoice(voice)
        if (validationResult is VoiceValidationResult.Invalid) {
            log.warn("Voice validation failed: ${validationResult.reason}")
            return null
        }

        return try {
            log.info("Downloading voice: fileId=${voice.fileId}, duration=${voice.duration}s, size=${voice.fileSize} bytes")

            val filePath = getFilePath(voice.fileId)
            val audioBytes = fetchFileBytes(filePath)

            log.info("Voice downloaded: ${audioBytes.size} bytes")
            audioBytes
        } catch (e: Exception) {
            log.error("Failed to download voice: ${e.message}", e)
            null
        }
    }

    fun downloadDocument(document: Document, maxBytes: Int = MAX_IMPORT_BYTES): ByteArray? {
        if ((document.fileSize ?: 0L) > maxBytes) return null
        return runCatching { fetchFileBytes(getFilePath(document.fileId)) }
            .onFailure { log.error("Failed to download document: ${it.message}", it) }
            .getOrNull()
    }

    private fun validateVoice(voice: Voice): VoiceValidationResult {
        if (voice.duration > fileProperties.maxVoiceDurationSeconds) {
            return VoiceValidationResult.Invalid(
                "Duration ${voice.duration}s exceeds maximum ${fileProperties.maxVoiceDurationSeconds}s"
            )
        }

        if (voice.fileSize != null && voice.fileSize > fileProperties.maxFileSizeBytes) {
            val sizeMB = voice.fileSize / (1024.0 * 1024.0)
            val maxMB = fileProperties.maxFileSizeBytes / (1024.0 * 1024.0)
            return VoiceValidationResult.Invalid(
                "Size %.2f MB exceeds maximum %.2f MB".format(sizeMB, maxMB)
            )
        }

        return VoiceValidationResult.Valid
    }

    private fun getFilePath(fileId: String): String {
        val getFile = GetFile().apply {
            this.fileId = fileId
        }
        val file = execute(getFile)
        return file.filePath
    }

    private fun fetchFileBytes(filePath: String): ByteArray {
        val fileUrl = buildFileUrl(filePath)
        return URI(fileUrl).toURL().readBytes()
    }

    private fun buildFileUrl(filePath: String): String {
        return "${fileProperties.apiUrl}${chatMachinistProperties.bot.token}/$filePath"
    }
}
