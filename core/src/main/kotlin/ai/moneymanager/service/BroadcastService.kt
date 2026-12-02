package ai.moneymanager.service

import ai.moneymanager.domain.model.UserAccess
import ai.moneymanager.domain.model.broadcast.BROADCAST_LANGUAGES
import ai.moneymanager.domain.model.broadcast.BroadcastPost
import ai.moneymanager.domain.model.broadcast.BroadcastRecipient
import ai.moneymanager.domain.model.broadcast.BroadcastStatus
import ai.moneymanager.repository.BroadcastDeliveryRepository
import ai.moneymanager.repository.BroadcastRepository
import ai.moneymanager.repository.UserInfoRepository
import ai.moneymanager.repository.entity.BroadcastDeliveryEntity
import ai.moneymanager.repository.entity.BroadcastEntity
import org.bson.types.ObjectId
import org.springframework.dao.DuplicateKeyException
import org.springframework.stereotype.Service

@Service
class BroadcastService(
    private val broadcastRepository: BroadcastRepository,
    private val deliveryRepository: BroadcastDeliveryRepository,
    private val userRepository: UserInfoRepository,
    private val localizationService: LocalizationService,
) {
    fun createDraft(adminChatId: Long): BroadcastEntity = broadcastRepository.save(BroadcastEntity(adminChatId = adminChatId))

    fun find(id: ObjectId): BroadcastEntity = checkNotNull(broadcastRepository.findById(id).orElse(null))

    fun findRunning(): List<BroadcastEntity> = broadcastRepository.findByStatus(BroadcastStatus.RUNNING)

    fun setVideo(id: ObjectId, videoFileId: String) {
        update(id) { it.copy(videoFileId = videoFileId) }
    }

    fun addPost(id: ObjectId, post: BroadcastPost): String? {
        val updated = update(id) { broadcast -> broadcast.copy(posts = broadcast.posts + (checkNotNull(broadcast.missingLanguages().firstOrNull()) to post)) }
        return updated.missingLanguages().firstOrNull()
    }

    fun isLastLanguage(id: ObjectId): Boolean = find(id).missingLanguages().size == 1

    fun start(id: ObjectId) = setStatus(id, BroadcastStatus.RUNNING)

    fun cancel(id: ObjectId) = setStatus(id, BroadcastStatus.CANCELLED)

    fun finish(id: ObjectId) = setStatus(id, BroadcastStatus.DONE)

    fun recipients(): List<BroadcastRecipient> =
        userRepository.findByTelegramUserIdIsNotNullAndAccessNotAndBotBlockedAtIsNull(UserAccess.BLOCKED).mapNotNull { user ->
            user.telegramUserId?.let { BroadcastRecipient(it, localizationService.resolveLanguage(user.language, user.languageCode)) }
        }

    fun countByLanguage(): Map<String, Int> {
        val counts = recipients().groupingBy { it.language }.eachCount()
        return BROADCAST_LANGUAGES.associateWith { counts[it] ?: 0 }
    }

    fun isDelivered(id: ObjectId, telegramUserId: Long): Boolean = deliveryRepository.existsByBroadcastIdAndTelegramUserId(id, telegramUserId)

    fun markDelivered(id: ObjectId, telegramUserId: Long) {
        try {
            deliveryRepository.insert(BroadcastDeliveryEntity(broadcastId = id, telegramUserId = telegramUserId))
        } catch (exception: DuplicateKeyException) {
            return
        }
    }

    fun deliveredCount(id: ObjectId): Long = deliveryRepository.countByBroadcastId(id)

    private fun setStatus(id: ObjectId, status: BroadcastStatus) {
        update(id) { it.copy(status = status) }
    }

    private fun update(id: ObjectId, change: (BroadcastEntity) -> BroadcastEntity): BroadcastEntity =
        broadcastRepository.save(change(find(id)))

    private fun BroadcastEntity.missingLanguages(): List<String> = BROADCAST_LANGUAGES.filter { it !in posts }
}
