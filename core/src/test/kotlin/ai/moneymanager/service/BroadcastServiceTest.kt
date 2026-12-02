package ai.moneymanager.service

import ai.moneymanager.domain.model.UserAccess
import ai.moneymanager.domain.model.broadcast.BroadcastPost
import ai.moneymanager.domain.model.broadcast.BroadcastRecipient
import ai.moneymanager.domain.model.broadcast.BroadcastStatus
import ai.moneymanager.domain.model.broadcast.ENGLISH_LANGUAGE
import ai.moneymanager.domain.model.broadcast.KAZAKH_LANGUAGE
import ai.moneymanager.repository.BroadcastDeliveryRepository
import ai.moneymanager.repository.BroadcastRepository
import ai.moneymanager.repository.UserInfoRepository
import ai.moneymanager.repository.entity.BroadcastDeliveryEntity
import ai.moneymanager.repository.entity.BroadcastEntity
import ai.moneymanager.repository.entity.UserInfoEntity
import ai.moneymanager.testing.TEST_USER_ID
import ai.moneymanager.testing.anyOf
import ai.moneymanager.testing.testLocalizationService
import org.assertj.core.api.Assertions.assertThat
import org.assertj.core.api.Assertions.entry
import org.bson.types.ObjectId
import org.junit.jupiter.api.Test
import org.mockito.Mockito.mock
import org.mockito.Mockito.verify
import org.mockito.Mockito.`when`
import org.springframework.dao.DuplicateKeyException
import java.util.Optional

private const val ADMIN_CHAT_ID = 7L
private const val KAZAKH_USER_ID = 11L
private const val ENGLISH_USER_ID = 12L
private const val UNKNOWN_LANGUAGE_USER_ID = 13L
private const val UNSUPPORTED_LANGUAGE_CODE = "de"
private val POST = BroadcastPost("text")

class BroadcastServiceTest {
    private val broadcastId = ObjectId()
    private var stored = BroadcastEntity(id = broadcastId, adminChatId = ADMIN_CHAT_ID)
    private val broadcastRepository = mock(BroadcastRepository::class.java).also { repository ->
        `when`(repository.findById(broadcastId)).thenAnswer { Optional.of(stored) }
        `when`(repository.save(anyOf(BroadcastEntity::class.java))).thenAnswer { invocation ->
            invocation.getArgument<BroadcastEntity>(0).also { stored = it }
        }
    }
    private val deliveryRepository = mock(BroadcastDeliveryRepository::class.java)
    private val userRepository = mock(UserInfoRepository::class.java)
    private val service = BroadcastService(broadcastRepository, deliveryRepository, userRepository, testLocalizationService())

    @Test
    fun `asks for the next language until every post is stored`() {
        assertThat(service.addPost(broadcastId, POST)).isEqualTo(KAZAKH_LANGUAGE)
        assertThat(service.isLastLanguage(broadcastId)).isFalse()
        assertThat(service.addPost(broadcastId, POST)).isEqualTo(ENGLISH_LANGUAGE)
        assertThat(service.isLastLanguage(broadcastId)).isTrue()
        assertThat(service.addPost(broadcastId, POST)).isNull()
        assertThat(stored.posts.keys).containsExactly("ru", KAZAKH_LANGUAGE, ENGLISH_LANGUAGE)
    }

    @Test
    fun `moves a draft through its statuses`() {
        service.start(broadcastId)
        assertThat(stored.status).isEqualTo(BroadcastStatus.RUNNING)
        service.finish(broadcastId)
        assertThat(stored.status).isEqualTo(BroadcastStatus.DONE)
        service.cancel(broadcastId)
        assertThat(stored.status).isEqualTo(BroadcastStatus.CANCELLED)
    }

    @Test
    fun `reaches users who can receive messages and resolves their language`() {
        `when`(userRepository.findByTelegramUserIdIsNotNullAndAccessNotAndBotBlockedAtIsNull(UserAccess.BLOCKED)).thenReturn(
            listOf(
                user(KAZAKH_USER_ID, language = KAZAKH_LANGUAGE),
                user(ENGLISH_USER_ID, languageCode = ENGLISH_LANGUAGE),
                user(UNKNOWN_LANGUAGE_USER_ID, languageCode = UNSUPPORTED_LANGUAGE_CODE),
                user(null),
            ),
        )

        assertThat(service.recipients()).containsExactly(
            BroadcastRecipient(KAZAKH_USER_ID, KAZAKH_LANGUAGE),
            BroadcastRecipient(ENGLISH_USER_ID, ENGLISH_LANGUAGE),
            BroadcastRecipient(UNKNOWN_LANGUAGE_USER_ID, "ru"),
        )
        verify(userRepository).findByTelegramUserIdIsNotNullAndAccessNotAndBotBlockedAtIsNull(UserAccess.BLOCKED)
        assertThat(service.countByLanguage()).containsExactly(
            entry("ru", 1),
            entry(KAZAKH_LANGUAGE, 1),
            entry(ENGLISH_LANGUAGE, 1),
        )
    }

    @Test
    fun `treats a repeated delivery as already delivered`() {
        `when`(deliveryRepository.insert(anyOf(BroadcastDeliveryEntity::class.java))).thenThrow(DuplicateKeyException("delivered"))

        service.markDelivered(broadcastId, TEST_USER_ID)
    }

    private fun user(telegramUserId: Long?, language: String? = null, languageCode: String? = null) = UserInfoEntity(
        username = null,
        firstName = null,
        lastName = null,
        telegramUserId = telegramUserId,
        languageCode = languageCode,
        language = language,
    )
}
