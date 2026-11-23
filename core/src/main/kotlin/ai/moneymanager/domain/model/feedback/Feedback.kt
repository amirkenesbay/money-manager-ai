package ai.moneymanager.domain.model.feedback

const val MAX_FEEDBACK_TEXT_LENGTH = 2000
const val MAX_FEEDBACK_PHOTOS = 3
const val MAX_FEEDBACK_VIDEOS = 1
const val MAX_FEEDBACK_PER_DAY = 5

class FeedbackLimitReachedException(val limit: Int) : RuntimeException()

enum class FeedbackType { IDEA, BUG, PRAISE }

enum class FeedbackSource { MINI_APP, BOT }

enum class FeedbackStatus { NEW, ANSWERED, DONE }

enum class AttachmentKind { PHOTO, VIDEO }

data class FeedbackAttachment(val kind: AttachmentKind, val fileId: String? = null)

class FeedbackUpload(val kind: AttachmentKind, val fileName: String, val content: ByteArray)

data class FeedbackDraft(
    val telegramUserId: Long,
    val type: FeedbackType?,
    val text: String?,
    val source: FeedbackSource,
    val telegramPremium: Boolean,
    val attachments: List<FeedbackAttachment> = emptyList(),
)

data class FeedbackDelivery(val fileIds: List<String>, val adminMessages: Map<String, Int>)
