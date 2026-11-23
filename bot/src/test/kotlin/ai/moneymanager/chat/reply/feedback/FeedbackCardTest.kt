package ai.moneymanager.chat.reply.feedback

import ai.moneymanager.domain.model.feedback.AttachmentKind
import ai.moneymanager.domain.model.feedback.FeedbackAttachment
import ai.moneymanager.domain.model.feedback.FeedbackSource
import ai.moneymanager.domain.model.feedback.FeedbackType
import ai.moneymanager.repository.entity.FeedbackEntity
import ai.moneymanager.testing.TEST_USER_ID
import ai.moneymanager.testing.testUser
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test

class FeedbackCardTest {
    private val video = FeedbackAttachment(AttachmentKind.VIDEO, "video-id")

    @Test
    fun `describes a typed feedback from the mini app with its video`() {
        val feedback = FeedbackEntity(
            telegramUserId = TEST_USER_ID,
            type = FeedbackType.BUG,
            text = "Голос не понял «тысяча двести»",
            source = FeedbackSource.MINI_APP,
            telegramPremium = true,
            attachments = listOf(video),
        )

        assertThat(feedbackCardText(feedback, testUser(language = "ru"))).isEqualTo(
            "<b>💬 Новый отзыв: ошибка</b>\nAmir, ru, Premium\nИз Mini App\n\n«Голос не понял «тысяча двести»»\n📎 1 видео"
        )
    }

    @Test
    fun `leaves the type out when the user gave none and escapes the text`() {
        val feedback = FeedbackEntity(telegramUserId = TEST_USER_ID, text = "a < b", source = FeedbackSource.BOT)

        assertThat(feedbackCardText(feedback, null)).isEqualTo("<b>💬 Новый отзыв</b>\nID $TEST_USER_ID, без Premium\nИз бота\n\n«a &lt; b»")
    }

    @Test
    fun `counts photos and marks a closed feedback`() {
        val photos = List(3) { FeedbackAttachment(AttachmentKind.PHOTO) }
        val feedback = FeedbackEntity(telegramUserId = TEST_USER_ID, source = FeedbackSource.BOT, attachments = photos)

        assertThat(feedbackCardText(feedback, testUser(), done = true)).endsWith("📎 3 фото\n\n✅ Готово")
    }
}
