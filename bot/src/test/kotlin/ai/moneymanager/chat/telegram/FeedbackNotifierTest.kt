package ai.moneymanager.chat.telegram

import ai.moneymanager.domain.model.startLink
import ai.moneymanager.domain.event.FeedbackReceived
import ai.moneymanager.domain.model.feedback.FeedbackDelivery
import ai.moneymanager.domain.model.feedback.FeedbackSource
import ai.moneymanager.repository.entity.FeedbackEntity
import ai.moneymanager.service.FeedbackService
import ai.moneymanager.service.UserInfoService
import ai.moneymanager.testing.TEST_USER_ID
import ai.moneymanager.testing.testLocalizationService
import ai.moneymanager.testing.testUser
import org.assertj.core.api.Assertions.assertThat
import org.bson.types.ObjectId
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.mockito.ArgumentMatchers.any
import org.mockito.Mockito.doReturn
import org.mockito.Mockito.doThrow
import org.mockito.Mockito.never
import org.mockito.Mockito.mock
import org.mockito.Mockito.mockingDetails
import org.mockito.Mockito.spy
import org.mockito.Mockito.verify
import org.mockito.Mockito.`when`
import org.springframework.scheduling.annotation.Async
import org.telegram.telegrambots.meta.api.methods.send.SendMessage
import org.telegram.telegrambots.meta.api.methods.updatingmessages.EditMessageText
import org.telegram.telegrambots.meta.api.objects.Message
import org.telegram.telegrambots.meta.api.objects.replykeyboard.InlineKeyboardMarkup
import kotlin.concurrent.thread

private const val BOT_TOKEN = "123456:TEST"
private const val BOT_NAME = "testBot"
private const val FIRST_ADMIN = 100L
private const val SECOND_ADMIN = 200L
private const val FIRST_ADMIN_MESSAGE_ID = 11
private const val FEEDBACK_TEXT = "Хочу видеть подписки календарём"

class FeedbackNotifierTest {
    private val feedbackService = mock(FeedbackService::class.java)
    private val userInfoService = mock(UserInfoService::class.java)
    private val feedbackId = ObjectId()
    private val feedback = FeedbackEntity(feedbackId, TEST_USER_ID, text = FEEDBACK_TEXT, source = FeedbackSource.BOT)

    @BeforeEach
    fun givenUser() {
        `when`(userInfoService.getUserInfoByTelegramId(TEST_USER_ID)).thenReturn(testUser(language = "en"))
    }

    @Test
    fun `sends the feedback to every admin with reply and done buttons and remembers the messages`() {
        val notifier = notifier()

        notifier.onFeedbackReceived(FeedbackReceived(feedback, emptyList()))

        val messages = executed(notifier, SendMessage::class.java)
        assertThat(messages.map { it.chatId }).containsExactly(FIRST_ADMIN.toString(), SECOND_ADMIN.toString())
        assertThat(messages.first().text).contains("Новый отзыв", "«$FEEDBACK_TEXT»")
        val buttons = (messages.first().replyMarkup as InlineKeyboardMarkup).keyboard.single()
        assertThat(buttons.map { it.text }).containsExactly("Ответить", "Готово")
        assertThat(buttons.map { it.url }).containsExactly(
            startLink(BOT_NAME, feedbackReplyParameter(feedbackId)),
            startLink(BOT_NAME, feedbackDoneParameter(feedbackId)),
        )
        verify(feedbackService).recordDelivery(
            feedbackId,
            FeedbackDelivery(emptyList(), mapOf(FIRST_ADMIN.toString() to FIRST_ADMIN_MESSAGE_ID, SECOND_ADMIN.toString() to FIRST_ADMIN_MESSAGE_ID)),
        )
    }

    @Test
    fun `delivers to admins from a separate thread and is marked asynchronous`() {
        val notifier = notifier()
        val listener = FeedbackNotifier::class.java.getMethod("onFeedbackReceived", FeedbackReceived::class.java)
        assertThat(listener.isAnnotationPresent(Async::class.java)).isTrue()

        thread { notifier.onFeedbackReceived(FeedbackReceived(feedback, emptyList())) }.join()

        assertThat(executed(notifier, SendMessage::class.java)).hasSize(2)
        verify(feedbackService).recordDelivery(
            feedbackId,
            FeedbackDelivery(emptyList(), mapOf(FIRST_ADMIN.toString() to FIRST_ADMIN_MESSAGE_ID, SECOND_ADMIN.toString() to FIRST_ADMIN_MESSAGE_ID)),
        )
    }

    @Test
    fun `answers the user in their language and marks the feedback answered`() {
        `when`(feedbackService.find(feedbackId)).thenReturn(feedback)
        val notifier = notifier()

        assertThat(notifier.answer(feedbackId, "Fixed in the next update")).isTrue()

        val reply = executed(notifier, SendMessage::class.java).single()
        assertThat(reply.chatId).isEqualTo(TEST_USER_ID.toString())
        assertThat(reply.text).isEqualTo("💬 Reply to your feedback\n\nFixed in the next update")
        verify(feedbackService).markAnswered(feedbackId)
    }

    @Test
    fun `reports a failed delivery and keeps the status when the user closed the chat`() {
        `when`(feedbackService.find(feedbackId)).thenReturn(feedback)
        val notifier = notifier()
        doThrow(RuntimeException("Forbidden: bot was blocked by the user")).`when`(notifier).execute(any(SendMessage::class.java))

        assertThat(notifier.answer(feedbackId, "Fixed")).isFalse()

        verify(feedbackService, never()).markAnswered(feedbackId)
    }

    @Test
    fun `replaces the admin card with a closed one when the feedback is done`() {
        val sent = feedback.copy(adminMessages = mapOf(FIRST_ADMIN.toString() to FIRST_ADMIN_MESSAGE_ID))
        `when`(feedbackService.markDone(feedbackId)).thenReturn(sent)
        val notifier = notifier()

        notifier.markDone(feedbackId)

        val edit = executed(notifier, EditMessageText::class.java).single()
        assertThat(edit.chatId).isEqualTo(FIRST_ADMIN.toString())
        assertThat(edit.messageId).isEqualTo(FIRST_ADMIN_MESSAGE_ID)
        assertThat(edit.text).endsWith("✅ Готово")
        assertThat(edit.replyMarkup).isNull()
    }

    private fun notifier(): FeedbackNotifier {
        val adminService = AdminService("$FIRST_ADMIN, $SECOND_ADMIN", BOT_TOKEN)
        val notifier = spy(FeedbackNotifier(feedbackService, userInfoService, testLocalizationService(), adminService, BOT_TOKEN, BOT_NAME))
        doReturn(Message().apply { messageId = FIRST_ADMIN_MESSAGE_ID }).`when`(notifier).execute(any(SendMessage::class.java))
        doReturn(Message()).`when`(notifier).execute(any(EditMessageText::class.java))
        return notifier
    }

    private fun <T> executed(notifier: FeedbackNotifier, type: Class<T>): List<T> =
        mockingDetails(notifier).invocations.filter { it.method.name == "execute" }.map { it.arguments.single() }.filterIsInstance(type)
}
