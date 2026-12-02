package ai.moneymanager.domain.model.broadcast

import ai.moneymanager.service.LocalizationService

const val KAZAKH_LANGUAGE = "kk"
const val ENGLISH_LANGUAGE = "en"

val BROADCAST_LANGUAGES = listOf(LocalizationService.FALLBACK_LANGUAGE, KAZAKH_LANGUAGE, ENGLISH_LANGUAGE)

enum class BroadcastStatus { DRAFT, RUNNING, DONE, CANCELLED }

data class BroadcastTextEntity(val type: String, val offset: Int, val length: Int, val url: String? = null)

data class BroadcastPost(val text: String, val entities: List<BroadcastTextEntity> = emptyList())

data class BroadcastRecipient(val telegramUserId: Long, val language: String)
