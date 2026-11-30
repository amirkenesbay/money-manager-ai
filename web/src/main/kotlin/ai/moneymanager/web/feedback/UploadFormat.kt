package ai.moneymanager.web.feedback

import ai.moneymanager.domain.model.feedback.AttachmentKind

private val JPEG_SIGNATURE = byteArrayOf(0xFF.toByte(), 0xD8.toByte(), 0xFF.toByte())
private val PNG_SIGNATURE = byteArrayOf(0x89.toByte(), 'P'.code.toByte(), 'N'.code.toByte(), 'G'.code.toByte())
private val RIFF_SIGNATURE = "RIFF".toByteArray()
private val WEBP_MARK = "WEBP".toByteArray()
private val FTYP_MARK = "ftyp".toByteArray()
private val QUICKTIME_BRAND = "qt  ".toByteArray()
private const val WEBP_OFFSET = 8
private const val FTYP_OFFSET = 4
private const val BRAND_OFFSET = 8

enum class UploadFormat(val kind: AttachmentKind, val fileName: String) {
    JPEG(AttachmentKind.PHOTO, "screenshot.jpg"),
    PNG(AttachmentKind.PHOTO, "screenshot.png"),
    WEBP(AttachmentKind.PHOTO, "screenshot.webp"),
    MP4(AttachmentKind.VIDEO, "video.mp4"),
    MOV(AttachmentKind.VIDEO, "video.mov");

    companion object {
        fun of(content: ByteArray): UploadFormat? = when {
            content.hasAt(0, JPEG_SIGNATURE) -> JPEG
            content.hasAt(0, PNG_SIGNATURE) -> PNG
            content.hasAt(0, RIFF_SIGNATURE) && content.hasAt(WEBP_OFFSET, WEBP_MARK) -> WEBP
            content.hasAt(FTYP_OFFSET, FTYP_MARK) -> if (content.hasAt(BRAND_OFFSET, QUICKTIME_BRAND)) MOV else MP4
            else -> null
        }
    }
}

private fun ByteArray.hasAt(offset: Int, mark: ByteArray): Boolean =
    size >= offset + mark.size && mark.indices.all { this[offset + it] == mark[it] }
