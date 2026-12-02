package ai.moneymanager.chat.telegram.broadcast

import ai.moneymanager.chat.telegram.AdminService
import ai.moneymanager.chat.telegram.MiniAppGateway
import ai.moneymanager.chat.telegram.MiniAppProperties
import ai.moneymanager.domain.model.broadcast.BroadcastPost
import ai.moneymanager.domain.model.broadcast.BroadcastRecipient
import ai.moneymanager.domain.model.broadcast.BroadcastTextEntity
import ai.moneymanager.domain.model.broadcast.ENGLISH_LANGUAGE
import ai.moneymanager.domain.model.broadcast.KAZAKH_LANGUAGE
import ai.moneymanager.repository.entity.BroadcastEntity
import ai.moneymanager.service.BroadcastService
import ai.moneymanager.service.UserInfoService
import ai.moneymanager.testing.testLocalizationService
import com.fasterxml.jackson.databind.ObjectMapper
import org.assertj.core.api.Assertions.assertThat
import org.bson.types.ObjectId
import org.junit.jupiter.api.Test
import org.mockito.Mockito.mock
import org.mockito.Mockito.never
import org.mockito.Mockito.verify
import org.mockito.Mockito.`when`
import org.telegram.telegrambots.meta.api.methods.send.SendVideo
import org.telegram.telegrambots.meta.api.objects.ApiResponse
import org.telegram.telegrambots.meta.api.objects.Message
import org.telegram.telegrambots.meta.exceptions.TelegramApiRequestException

private const val BOT_TOKEN = "123456:TEST"
private const val APP_URL = "https://app.example.com"
private const val ADMIN_CHAT_ID = 7L
private const val DELIVERED_USER_ID = 1L
private const val RETRIED_USER_ID = 2L
private const val BLOCKED_USER_ID = 3L
private const val BROKEN_USER_ID = 4L
private const val FILE_ID = "video-file-id"
private const val RETRY_AFTER_SECONDS = 2
private const val BLOCKED_STATUS = 403
private const val TOO_MANY_REQUESTS_STATUS = 429
private const val SERVER_ERROR_STATUS = 500
private const val BOLD = "bold"
private const val RUSSIAN = "ru"
private const val SEND_INTERVAL_MILLIS = 50L
private const val MILLIS_IN_SECOND = 1000L
private const val REPORT = "✅ Рассылка завершена\nДоставлено: 2\nЗаблокировали бота: 1\nОшибки: 1"

private val POST = BroadcastPost("Привет", listOf(BroadcastTextEntity(BOLD, 0, 3)))

private fun apiError(status: Int, retryAfter: Int? = null): TelegramApiRequestException {
    val parameters = retryAfter?.let { ""","parameters":{"retry_after":$it}""" }.orEmpty()
    val response = ObjectMapper().readValue("""{"ok":false,"error_code":$status,"description":"error"$parameters}""", ApiResponse::class.java)
    return TelegramApiRequestException("error", response)
}

private class RecordingSender(
    broadcastService: BroadcastService,
    userInfoService: UserInfoService,
    adminService: AdminService,
    private val failures: MutableMap<Long, MutableList<TelegramApiRequestException>>,
) : BroadcastSender(BOT_TOKEN, broadcastService, userInfoService, gateway(userInfoService), adminService) {
    val sent = mutableListOf<SendVideo>()
    val pauses = mutableListOf<Long>()

    override fun sendVideoMessage(video: SendVideo): Message {
        failures[video.chatId.toLong()]?.removeFirstOrNull()?.let { throw it }
        sent += video
        return Message()
    }

    override fun pause(millis: Long) {
        pauses += millis
    }
}

private fun gateway(userInfoService: UserInfoService) = MiniAppGateway(
    MiniAppProperties().apply {
        url = APP_URL
        botGateway = true
    },
    userInfoService,
    testLocalizationService(),
    BOT_TOKEN,
)

class BroadcastSenderTest {
    private val broadcastId = ObjectId()
    private val broadcast = BroadcastEntity(
        id = broadcastId,
        adminChatId = ADMIN_CHAT_ID,
        videoFileId = FILE_ID,
        posts = mapOf(RUSSIAN to POST, KAZAKH_LANGUAGE to POST, ENGLISH_LANGUAGE to POST),
    )
    private val broadcastService = mock(BroadcastService::class.java)
    private val userInfoService = mock(UserInfoService::class.java)
    private val adminService = mock(AdminService::class.java)
    private val failures = mutableMapOf<Long, MutableList<TelegramApiRequestException>>()
    private val sender = RecordingSender(broadcastService, userInfoService, adminService, failures)

    init {
        `when`(broadcastService.find(broadcastId)).thenReturn(broadcast)
        `when`(broadcastService.recipients()).thenReturn(
            listOf(DELIVERED_USER_ID, RETRIED_USER_ID, BLOCKED_USER_ID, BROKEN_USER_ID).map { BroadcastRecipient(it, RUSSIAN) },
        )
        `when`(broadcastService.isDelivered(broadcastId, DELIVERED_USER_ID)).thenReturn(true)
    }

    @Test
    fun `skips users who already got the post`() {
        sender.deliver(broadcastId)

        assertThat(sender.sent.map { it.chatId }).doesNotContain(DELIVERED_USER_ID.toString())
    }

    @Test
    fun `waits and retries the same user after a rate limit`() {
        failures[RETRIED_USER_ID] = mutableListOf(apiError(TOO_MANY_REQUESTS_STATUS, RETRY_AFTER_SECONDS))

        sender.deliver(broadcastId)

        assertThat(sender.pauses).contains(RETRY_AFTER_SECONDS * MILLIS_IN_SECOND)
        assertThat(sender.sent.map { it.chatId }).contains(RETRIED_USER_ID.toString())
        verify(broadcastService).markDelivered(broadcastId, RETRIED_USER_ID)
    }

    @Test
    fun `marks a user who blocked the bot and carries on`() {
        failures[BLOCKED_USER_ID] = mutableListOf(apiError(BLOCKED_STATUS))

        sender.deliver(broadcastId)

        verify(userInfoService).markBotBlocked(BLOCKED_USER_ID, true)
        verify(broadcastService, never()).markDelivered(broadcastId, BLOCKED_USER_ID)
        verify(broadcastService).markDelivered(broadcastId, BROKEN_USER_ID)
    }

    @Test
    fun `reports delivered, blocked and failed counts and finishes`() {
        failures[BLOCKED_USER_ID] = mutableListOf(apiError(BLOCKED_STATUS))
        failures[BROKEN_USER_ID] = mutableListOf(apiError(SERVER_ERROR_STATUS))
        `when`(broadcastService.deliveredCount(broadcastId)).thenReturn(2L)

        sender.deliver(broadcastId)

        verify(broadcastService).finish(broadcastId)
        verify(adminService).reply(ADMIN_CHAT_ID, REPORT)
        verify(broadcastService, never()).markDelivered(broadcastId, BROKEN_USER_ID)
        assertThat(sender.pauses).contains(SEND_INTERVAL_MILLIS)
    }

    @Test
    fun `sends the caption with its entities and the open button`() {
        sender.sendPost(ADMIN_CHAT_ID, FILE_ID, POST, RUSSIAN)

        val video = sender.sent.single()
        assertThat(video.caption).isEqualTo(POST.text)
        assertThat(video.captionEntities.single().type).isEqualTo(BOLD)
        assertThat(video.video.attachName).isEqualTo(FILE_ID)
        assertThat(video.replyMarkup).isNotNull()
    }
}
