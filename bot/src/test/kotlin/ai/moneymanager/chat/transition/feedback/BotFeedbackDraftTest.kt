package ai.moneymanager.chat.transition.feedback

import ai.moneymanager.chat.reply.feedback.FEEDBACK_TYPE_BUTTONS
import ai.moneymanager.chat.reply.feedback.labelKey
import ai.moneymanager.chat.reply.feedback.promptKey
import ai.moneymanager.domain.model.feedback.FeedbackSource
import ai.moneymanager.domain.model.feedback.FeedbackType
import ai.moneymanager.testing.TEST_USER_ID
import ai.moneymanager.testing.testLocalizationService
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.telegram.telegrambots.meta.api.objects.Message

private const val FEEDBACK_TEXT = "Кнопка не нажимается"

class BotFeedbackDraftTest {
    private val message = Message().apply { text = FEEDBACK_TEXT }

    @Test
    fun `carries the type chosen with the inline button`() {
        val draft = botFeedbackDraft(TEST_USER_ID, false, message, FeedbackType.BUG)

        assertThat(draft.type).isEqualTo(FeedbackType.BUG)
        assertThat(draft.text).isEqualTo(FEEDBACK_TEXT)
        assertThat(draft.source).isEqualTo(FeedbackSource.BOT)
    }

    @Test
    fun `leaves the type empty when the user skipped the buttons`() {
        assertThat(botFeedbackDraft(TEST_USER_ID, true, message, null).type).isNull()
    }

    @Test
    fun `has a button label and a prompt in every language for each type`() {
        val localization = testLocalizationService()
        listOf("ru", "en", "kk").forEach { language ->
            FEEDBACK_TYPE_BUTTONS.keys.forEach { type ->
                assertThat(localization.t(type.labelKey(), language)).isNotEqualTo(type.labelKey())
                assertThat(localization.t(type.promptKey(), language)).isNotEqualTo(type.promptKey())
            }
        }
    }
}
