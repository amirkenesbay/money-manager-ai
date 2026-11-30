package ai.moneymanager.service

import ai.moneymanager.domain.event.FeedbackReceived
import ai.moneymanager.domain.model.feedback.FeedbackAttachment
import ai.moneymanager.domain.model.feedback.FeedbackDelivery
import ai.moneymanager.domain.model.feedback.FeedbackDraft
import ai.moneymanager.domain.model.feedback.FeedbackLimitReachedException
import ai.moneymanager.domain.model.feedback.MAX_FEEDBACK_PER_DAY
import ai.moneymanager.domain.model.feedback.FeedbackStatus
import ai.moneymanager.domain.model.feedback.FeedbackUpload
import ai.moneymanager.metrics.FeedbackMetrics
import ai.moneymanager.repository.FeedbackRepository
import ai.moneymanager.repository.entity.FeedbackEntity
import org.bson.types.ObjectId
import org.springframework.context.ApplicationEventPublisher
import org.springframework.stereotype.Service
import java.time.LocalDateTime
import java.util.concurrent.ConcurrentHashMap

private const val EMPTY_FEEDBACK_MESSAGE = "Feedback needs a text or an attachment"
private const val LIMIT_WINDOW_HOURS = 24L

@Service
class FeedbackService(
    private val feedbackRepository: FeedbackRepository,
    private val eventPublisher: ApplicationEventPublisher,
    private val feedbackMetrics: FeedbackMetrics,
) {
    private val submitLocks = ConcurrentHashMap<Long, Any>()

    fun hasRoom(telegramUserId: Long): Boolean =
        feedbackRepository.countByTelegramUserIdAndAuditInfoCreatedAtAfter(telegramUserId, LocalDateTime.now().minusHours(LIMIT_WINDOW_HOURS)) < MAX_FEEDBACK_PER_DAY

    fun submit(draft: FeedbackDraft, uploads: List<FeedbackUpload> = emptyList()): FeedbackEntity {
        val text = draft.text?.trim()?.takeIf { it.isNotEmpty() }
        val attachments = draft.attachments + uploads.map { FeedbackAttachment(it.kind) }
        require(text != null || attachments.isNotEmpty()) { EMPTY_FEEDBACK_MESSAGE }
        val saved = synchronized(submitLocks.computeIfAbsent(draft.telegramUserId) { Any() }) {
            if (!hasRoom(draft.telegramUserId)) throw FeedbackLimitReachedException(MAX_FEEDBACK_PER_DAY)
            feedbackRepository.save(
                FeedbackEntity(
                    telegramUserId = draft.telegramUserId,
                    type = draft.type,
                    text = text,
                    source = draft.source,
                    telegramPremium = draft.telegramPremium,
                    attachments = attachments,
                )
            )
        }
        feedbackMetrics.received(saved.type, saved.source)
        eventPublisher.publishEvent(FeedbackReceived(saved, uploads))
        return saved
    }

    fun find(id: ObjectId): FeedbackEntity? = feedbackRepository.findById(id).orElse(null)

    fun recordDelivery(id: ObjectId, delivery: FeedbackDelivery) {
        val feedback = find(id) ?: return
        val fileIds = delivery.fileIds.iterator()
        val attachments = feedback.attachments.map { attachment ->
            if (attachment.fileId == null && fileIds.hasNext()) attachment.copy(fileId = fileIds.next()) else attachment
        }
        feedbackRepository.save(feedback.copy(attachments = attachments, adminMessages = delivery.adminMessages))
    }

    fun markAnswered(id: ObjectId): FeedbackEntity? = changeStatus(id, FeedbackStatus.ANSWERED)

    fun markDone(id: ObjectId): FeedbackEntity? = changeStatus(id, FeedbackStatus.DONE)

    private fun changeStatus(id: ObjectId, status: FeedbackStatus): FeedbackEntity? =
        find(id)?.let { feedbackRepository.save(it.copy(status = status)) }
}
