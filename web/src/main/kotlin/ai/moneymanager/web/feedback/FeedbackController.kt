package ai.moneymanager.web.feedback

import ai.moneymanager.domain.model.UserInfo
import ai.moneymanager.domain.model.feedback.AttachmentKind
import ai.moneymanager.domain.model.feedback.FeedbackDraft
import ai.moneymanager.domain.model.feedback.FeedbackLimitReachedException
import ai.moneymanager.domain.model.feedback.FeedbackSource
import ai.moneymanager.domain.model.feedback.FeedbackType
import ai.moneymanager.domain.model.feedback.FeedbackUpload
import ai.moneymanager.domain.model.feedback.MAX_FEEDBACK_PHOTOS
import ai.moneymanager.domain.model.feedback.MAX_FEEDBACK_TEXT_LENGTH
import ai.moneymanager.domain.model.feedback.MAX_FEEDBACK_VIDEOS
import ai.moneymanager.service.FeedbackService
import ai.moneymanager.web.API_V1_PREFIX
import ai.moneymanager.web.error.API_ERROR_KEY_PREFIX
import ai.moneymanager.web.error.ApiErrorCode
import ai.moneymanager.web.error.badRequest
import ai.moneymanager.web.error.limitReached
import ai.moneymanager.web.security.TelegramPrincipal
import org.springframework.http.HttpStatus
import org.springframework.http.MediaType
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestAttribute
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RequestParam
import org.springframework.web.bind.annotation.ResponseStatus
import org.springframework.web.bind.annotation.RestController
import org.springframework.web.multipart.MultipartFile

const val MAX_FEEDBACK_PHOTO_BYTES = 10 * 1024 * 1024
const val MAX_FEEDBACK_VIDEO_BYTES = 40 * 1024 * 1024

private const val EMPTY_KEY = "${API_ERROR_KEY_PREFIX}feedback_empty"
private const val TEXT_TOO_LONG_KEY = "${API_ERROR_KEY_PREFIX}feedback_text_too_long"
private const val ATTACHMENTS_KEY = "${API_ERROR_KEY_PREFIX}feedback_attachments"
private const val UPLOAD_TOO_BIG_KEY = "${API_ERROR_KEY_PREFIX}upload_too_big"
private const val DEFAULT_PHOTO_NAME = "screenshot"
private const val DEFAULT_VIDEO_NAME = "video"

private val PHOTO_TYPES = setOf(MediaType.IMAGE_JPEG_VALUE, MediaType.IMAGE_PNG_VALUE, "image/webp")
private val VIDEO_TYPES = setOf("video/mp4", "video/quicktime")

@RestController
@RequestMapping("$API_V1_PREFIX/feedback")
class FeedbackController(
    private val feedbackService: FeedbackService,
) {
    @PostMapping(consumes = [MediaType.MULTIPART_FORM_DATA_VALUE])
    @ResponseStatus(HttpStatus.NO_CONTENT)
    fun send(
        user: UserInfo,
        @RequestAttribute(TelegramPrincipal.REQUEST_ATTRIBUTE) principal: TelegramPrincipal,
        @RequestParam type: FeedbackType,
        @RequestParam(required = false) text: String?,
        @RequestParam(required = false) files: List<MultipartFile>?,
    ) {
        val trimmed = text?.trim()?.takeIf { it.isNotEmpty() }
        if (trimmed != null && trimmed.length > MAX_FEEDBACK_TEXT_LENGTH) throw badRequest(TEXT_TOO_LONG_KEY, MAX_FEEDBACK_TEXT_LENGTH)
        val uploads = uploadsOf(files.orEmpty())
        if (trimmed == null && uploads.isEmpty()) throw badRequest(EMPTY_KEY)
        val draft = FeedbackDraft(checkNotNull(user.telegramUserId), type, trimmed, FeedbackSource.MINI_APP, principal.isPremium)
        try {
            feedbackService.submit(draft, uploads)
        } catch (limit: FeedbackLimitReachedException) {
            throw limitReached(ApiErrorCode.FEEDBACK_LIMIT_REACHED, limit.limit)
        }
    }

    private fun uploadsOf(files: List<MultipartFile>): List<FeedbackUpload> {
        val uploads = files.map { it.toUpload() }
        val photos = uploads.count { it.kind == AttachmentKind.PHOTO }
        val videos = uploads.count { it.kind == AttachmentKind.VIDEO }
        val combinable = videos == 0 && photos <= MAX_FEEDBACK_PHOTOS || photos == 0 && videos <= MAX_FEEDBACK_VIDEOS
        if (!combinable) throw badRequest(ATTACHMENTS_KEY)
        return uploads
    }

    private fun MultipartFile.toUpload(): FeedbackUpload {
        val kind = kindOf(contentType)
        val limit = if (kind == AttachmentKind.PHOTO) MAX_FEEDBACK_PHOTO_BYTES else MAX_FEEDBACK_VIDEO_BYTES
        if (size > limit) throw badRequest(UPLOAD_TOO_BIG_KEY)
        val fallbackName = if (kind == AttachmentKind.PHOTO) DEFAULT_PHOTO_NAME else DEFAULT_VIDEO_NAME
        return FeedbackUpload(kind, originalFilename?.takeIf { it.isNotBlank() } ?: fallbackName, bytes)
    }

    private fun kindOf(contentType: String?): AttachmentKind = when (contentType) {
        in PHOTO_TYPES -> AttachmentKind.PHOTO
        in VIDEO_TYPES -> AttachmentKind.VIDEO
        else -> throw badRequest(ATTACHMENTS_KEY)
    }
}
