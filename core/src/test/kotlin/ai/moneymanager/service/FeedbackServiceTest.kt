package ai.moneymanager.service

import ai.moneymanager.domain.event.FeedbackReceived
import ai.moneymanager.domain.model.feedback.AttachmentKind
import ai.moneymanager.domain.model.feedback.FeedbackAttachment
import ai.moneymanager.domain.model.feedback.FeedbackDelivery
import ai.moneymanager.domain.model.feedback.FeedbackDraft
import ai.moneymanager.domain.model.feedback.FeedbackLimitReachedException
import ai.moneymanager.domain.model.feedback.MAX_FEEDBACK_PER_DAY
import ai.moneymanager.domain.model.feedback.FeedbackSource
import ai.moneymanager.domain.model.feedback.FeedbackStatus
import ai.moneymanager.domain.model.feedback.FeedbackType
import ai.moneymanager.domain.model.feedback.FeedbackUpload
import ai.moneymanager.metrics.FeedbackMetrics
import ai.moneymanager.repository.FeedbackRepository
import ai.moneymanager.repository.entity.FeedbackEntity
import ai.moneymanager.testing.TEST_USER_ID
import ai.moneymanager.testing.anyOf
import io.micrometer.core.instrument.simple.SimpleMeterRegistry
import org.assertj.core.api.Assertions.assertThat
import org.assertj.core.api.Assertions.assertThatThrownBy
import org.bson.types.ObjectId
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.mockito.ArgumentCaptor
import org.mockito.ArgumentMatchers.any
import org.mockito.ArgumentMatchers.eq
import org.mockito.Mockito.mock
import org.mockito.Mockito.never
import org.mockito.Mockito.verify
import org.mockito.Mockito.`when`
import org.springframework.context.ApplicationEventPublisher
import java.time.LocalDateTime
import java.util.Optional

private const val TEXT = "Голос не понял «тысяча двести»"
private const val FILE_ID = "file-id-1"
private const val ADMIN_CHAT = "100"
private const val ADMIN_MESSAGE_ID = 7

class FeedbackServiceTest {
    private val repository = mock(FeedbackRepository::class.java)
    private val publisher = mock(ApplicationEventPublisher::class.java)
    private val registry = SimpleMeterRegistry()
    private val service = FeedbackService(repository, publisher, FeedbackMetrics(registry))

    @BeforeEach
    fun savesWhatItGets() {
        `when`(repository.save(any(FeedbackEntity::class.java))).thenAnswer { (it.arguments.first() as FeedbackEntity).copy(id = ObjectId()) }
    }

    @Test
    fun `saves a trimmed feedback, counts it and hands the uploads to the bot`() {
        val upload = FeedbackUpload(AttachmentKind.VIDEO, "clip.mp4", byteArrayOf(1, 2))

        val saved = service.submit(draft(type = FeedbackType.BUG, text = "  $TEXT  "), listOf(upload))

        assertThat(saved.text).isEqualTo(TEXT)
        assertThat(saved.status).isEqualTo(FeedbackStatus.NEW)
        assertThat(saved.attachments).containsExactly(FeedbackAttachment(AttachmentKind.VIDEO))
        val event = ArgumentCaptor.forClass(FeedbackReceived::class.java)
        verify(publisher).publishEvent(event.capture())
        assertThat(event.value.uploads).containsExactly(upload)
        assertThat(counter("bug", "mini_app")).isEqualTo(1.0)
    }

    @Test
    fun `counts a feedback without a type under none`() {
        service.submit(draft(type = null, source = FeedbackSource.BOT))

        assertThat(counter("none", "bot")).isEqualTo(1.0)
    }

    @Test
    fun `keeps the file ids of a bot feedback`() {
        val saved = service.submit(draft(text = null, source = FeedbackSource.BOT, attachments = listOf(FeedbackAttachment(AttachmentKind.PHOTO, FILE_ID))))

        assertThat(saved.attachments.single().fileId).isEqualTo(FILE_ID)
    }

    @Test
    fun `rejects a feedback with neither text nor attachment`() {
        assertThatThrownBy { service.submit(draft(text = "   ")) }.isInstanceOf(IllegalArgumentException::class.java)

        verify(repository, never()).save(any(FeedbackEntity::class.java))
        verify(publisher, never()).publishEvent(any(Any::class.java))
    }

    @Test
    fun `refuses a sixth feedback within a day without saving or announcing it`() {
        `when`(repository.countByTelegramUserIdAndAuditInfoCreatedAtAfter(eq(TEST_USER_ID), anyOf(LocalDateTime::class.java))).thenReturn(MAX_FEEDBACK_PER_DAY.toLong())

        assertThatThrownBy { service.submit(draft()) }.isInstanceOf(FeedbackLimitReachedException::class.java)

        verify(repository, never()).save(any(FeedbackEntity::class.java))
        verify(publisher, never()).publishEvent(any(Any::class.java))
        assertThat(counter("none", "mini_app")).isEqualTo(0.0)
    }

    @Test
    fun `accepts the last feedback of the day`() {
        `when`(repository.countByTelegramUserIdAndAuditInfoCreatedAtAfter(eq(TEST_USER_ID), anyOf(LocalDateTime::class.java))).thenReturn(MAX_FEEDBACK_PER_DAY - 1L)

        assertThat(service.submit(draft()).text).isEqualTo(TEXT)
    }

    @Test
    fun `stores telegram file ids and admin messages after delivery`() {
        val id = ObjectId()
        val stored = FeedbackEntity(id, TEST_USER_ID, text = TEXT, source = FeedbackSource.MINI_APP, attachments = listOf(FeedbackAttachment(AttachmentKind.PHOTO)))
        `when`(repository.findById(id)).thenReturn(Optional.of(stored))

        service.recordDelivery(id, FeedbackDelivery(listOf(FILE_ID), mapOf(ADMIN_CHAT to ADMIN_MESSAGE_ID)))

        val saved = ArgumentCaptor.forClass(FeedbackEntity::class.java)
        verify(repository).save(saved.capture())
        assertThat(saved.value.attachments.single().fileId).isEqualTo(FILE_ID)
        assertThat(saved.value.adminMessages).containsEntry(ADMIN_CHAT, ADMIN_MESSAGE_ID)
    }

    @Test
    fun `moves a feedback through answered and done`() {
        val id = ObjectId()
        `when`(repository.findById(id)).thenReturn(Optional.of(FeedbackEntity(id, TEST_USER_ID, text = TEXT, source = FeedbackSource.BOT)))

        assertThat(service.markAnswered(id)?.status).isEqualTo(FeedbackStatus.ANSWERED)
        assertThat(service.markDone(id)?.status).isEqualTo(FeedbackStatus.DONE)
    }

    @Test
    fun `answers null for an unknown feedback`() {
        val id = ObjectId()
        `when`(repository.findById(id)).thenReturn(Optional.empty())

        assertThat(service.markDone(id)).isNull()
    }

    private fun counter(type: String, source: String) = registry.counter("moneymanager.feedback", "type", type, "source", source).count()

    private fun draft(
        type: FeedbackType? = null,
        text: String? = TEXT,
        source: FeedbackSource = FeedbackSource.MINI_APP,
        attachments: List<FeedbackAttachment> = emptyList(),
    ) = FeedbackDraft(TEST_USER_ID, type, text, source, telegramPremium = false, attachments = attachments)
}
