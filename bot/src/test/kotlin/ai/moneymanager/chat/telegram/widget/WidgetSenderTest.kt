package ai.moneymanager.chat.telegram.widget

import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import org.telegram.telegrambots.meta.api.methods.send.SendMessage
import org.telegram.telegrambots.meta.exceptions.TelegramApiException

private const val TEST_TOKEN = "123456:TEST"
private const val CHAT_ID = "42"
private const val HTML = "<div class=\"w\"></div>"
private const val WIDGET_ID = 1
private const val ANIMATION_ID = 2
private const val FALLBACK_ID = 3
private const val NOT_ALLOWED_ERROR = "[400] Bad Request: INPUT_MEDIA_WIDGET_NOT_ALLOWED"
private val VIDEO = byteArrayOf(1, 2, 3)

private class FakeAnimator(private val video: ByteArray?) : CardAnimator() {
    override fun render(html: String): ByteArray? = video
}

private class RecordingSender(video: ByteArray?, private val widgetError: String?) : WidgetSender(TEST_TOKEN, FakeAnimator(video)) {
    var widgetCalls = 0
    var animationCalls = 0

    override fun sendWidget(message: SendMessage, html: String): Int {
        widgetCalls++
        widgetError?.let { throw TelegramApiException(it) }
        return WIDGET_ID
    }

    override fun sendAnimation(message: SendMessage, video: ByteArray): Int {
        animationCalls++
        return ANIMATION_ID
    }
}

class WidgetSenderTest {
    private fun message(text: String = "text") = SendMessage(CHAT_ID, text)

    @Test
    fun `sends the widget when telegram accepts it`() {
        val sender = RecordingSender(VIDEO, null)

        assertThat(sender.sendCard(message(), HTML) { FALLBACK_ID }).isEqualTo(WIDGET_ID)
        assertThat(sender.animationCalls).isZero()
    }

    @Test
    fun `sends an animation and stops trying widgets once they are not allowed`() {
        val sender = RecordingSender(VIDEO, NOT_ALLOWED_ERROR)

        assertThat(sender.sendCard(message(), HTML) { FALLBACK_ID }).isEqualTo(ANIMATION_ID)
        assertThat(sender.sendCard(message(), HTML) { FALLBACK_ID }).isEqualTo(ANIMATION_ID)
        assertThat(sender.widgetCalls).isEqualTo(1)
        assertThat(sender.animationCalls).isEqualTo(2)
    }

    @Test
    fun `falls back to text when the render fails`() {
        val sender = RecordingSender(null, NOT_ALLOWED_ERROR)

        assertThat(sender.sendCard(message(), HTML) { FALLBACK_ID }).isEqualTo(FALLBACK_ID)
        assertThat(sender.animationCalls).isZero()
    }

    @Test
    fun `falls back to text when the caption is too long`() {
        val sender = RecordingSender(VIDEO, NOT_ALLOWED_ERROR)

        assertThat(sender.sendCard(message("a".repeat(MAX_CAPTION_LENGTH + 1)), HTML) { FALLBACK_ID }).isEqualTo(FALLBACK_ID)
        assertThat(sender.animationCalls).isZero()
    }

    @Test
    fun `keeps trying widgets after another kind of failure`() {
        val sender = RecordingSender(null, "[500] boom")

        sender.sendCard(message(), HTML) { FALLBACK_ID }
        sender.sendCard(message(), HTML) { FALLBACK_ID }

        assertThat(sender.widgetCalls).isEqualTo(2)
    }
}
