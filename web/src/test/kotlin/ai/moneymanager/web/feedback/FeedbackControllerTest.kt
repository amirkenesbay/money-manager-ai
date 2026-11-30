package ai.moneymanager.web.feedback

import ai.moneymanager.domain.model.feedback.AttachmentKind
import ai.moneymanager.domain.model.feedback.FeedbackDraft
import ai.moneymanager.domain.model.feedback.FeedbackSource
import ai.moneymanager.domain.model.feedback.FeedbackType
import ai.moneymanager.domain.model.feedback.FeedbackUpload
import ai.moneymanager.domain.model.feedback.FeedbackLimitReachedException
import ai.moneymanager.domain.model.feedback.MAX_FEEDBACK_PER_DAY
import ai.moneymanager.domain.model.feedback.MAX_FEEDBACK_TEXT_LENGTH
import ai.moneymanager.service.FeedbackService
import ai.moneymanager.service.UserInfoService
import ai.moneymanager.testing.TEST_USER_ID
import ai.moneymanager.testing.anyOf
import ai.moneymanager.testing.testUser
import ai.moneymanager.web.ApiWebLayerSetup
import ai.moneymanager.web.security.TestInitData
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.mockito.Mockito.doAnswer
import org.mockito.Mockito.doThrow
import org.mockito.Mockito.`when`
import org.springframework.beans.factory.annotation.Autowired
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest
import org.springframework.http.HttpHeaders
import org.springframework.mock.web.MockMultipartFile
import org.springframework.test.context.bean.override.mockito.MockitoBean
import org.springframework.test.web.servlet.MockMvc
import org.springframework.test.web.servlet.ResultActions
import org.springframework.test.web.servlet.request.MockMultipartHttpServletRequestBuilder
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath
import org.springframework.test.web.servlet.result.MockMvcResultMatchers.status

private const val FEEDBACK_URL = "/api/v1/feedback"
private const val FILES_PART = "files"
private const val TEXT = "Голос не понял «тысяча двести»"
private const val PNG = "image/png"
private const val MP4 = "video/mp4"

@Suppress("UNCHECKED_CAST")
private val PNG_BYTES = byteArrayOf(0x89.toByte(), 0x50, 0x4E, 0x47, 0x0D, 0x0A)
private val MP4_BYTES = byteArrayOf(0, 0, 0, 0x18) + "ftypisom".toByteArray()
private val UPLOADS_TYPE = List::class.java as Class<List<FeedbackUpload>>

@WebMvcTest(controllers = [FeedbackController::class])
@ApiWebLayerSetup
class FeedbackControllerTest {
    @Autowired
    private lateinit var mockMvc: MockMvc

    @MockitoBean
    private lateinit var userInfoService: UserInfoService

    @MockitoBean
    private lateinit var feedbackService: FeedbackService

    private val sent = mutableListOf<Pair<FeedbackDraft, List<FeedbackUpload>>>()

    @BeforeEach
    fun givenUser() {
        `when`(userInfoService.getOrCreate(TestInitData.profile())).thenReturn(testUser())
        `when`(feedbackService.hasRoom(TEST_USER_ID)).thenReturn(true)
        doAnswer { sent += Pair(it.arguments[0] as FeedbackDraft, (it.arguments[1] as List<*>).filterIsInstance<FeedbackUpload>()); null }
            .`when`(feedbackService).submit(anyOf(FeedbackDraft::class.java), anyOf(UPLOADS_TYPE))
    }

    @Test
    fun `passes a typed feedback with its screenshots to the service`() {
        val shot = MockMultipartFile(FILES_PART, "shot.png", PNG, PNG_BYTES)

        send(builder().file(shot).param("type", "BUG").param("text", "  $TEXT  ")).andExpect(status().isNoContent)

        assertThat(sent.single().first).isEqualTo(FeedbackDraft(TEST_USER_ID, FeedbackType.BUG, TEXT, FeedbackSource.MINI_APP, telegramPremium = false))
        val uploads = recordedUploads()
        assertThat(uploads.single().kind).isEqualTo(AttachmentKind.PHOTO)
        assertThat(uploads.single().fileName).isEqualTo("screenshot.png")
    }

    @Test
    fun `accepts a feedback with only a video`() {
        val clip = MockMultipartFile(FILES_PART, "clip.mp4", MP4, MP4_BYTES)

        send(builder().file(clip).param("type", "IDEA")).andExpect(status().isNoContent)

        assertThat(recordedUploads().single().kind).isEqualTo(AttachmentKind.VIDEO)
    }

    @Test
    fun `refuses a feedback with neither text nor files`() {
        send(builder().param("type", "IDEA").param("text", "   "))
            .andExpect(status().isBadRequest)
            .andExpect(jsonPath("$.code").value("BAD_REQUEST"))
            .andExpect(jsonPath("$.message").value("Напиши текст или прикрепи файл."))

        verifyNothingSent()
    }

    @Test
    fun `refuses a text over the limit`() {
        send(builder().param("type", "IDEA").param("text", "a".repeat(MAX_FEEDBACK_TEXT_LENGTH + 1))).andExpect(status().isBadRequest)

        verifyNothingSent()
    }

    @Test
    fun `answers too many requests with the daily limit`() {
        doThrow(FeedbackLimitReachedException(MAX_FEEDBACK_PER_DAY)).`when`(feedbackService).submit(anyOf(FeedbackDraft::class.java), anyOf(UPLOADS_TYPE))

        send(builder().param("type", "IDEA").param("text", TEXT))
            .andExpect(status().isTooManyRequests)
            .andExpect(jsonPath("$.code").value("FEEDBACK_LIMIT_REACHED"))
            .andExpect(jsonPath("$.message").value("Слишком много отзывов за сутки: не больше $MAX_FEEDBACK_PER_DAY. Напиши завтра."))
    }

    @Test
    fun `answers the daily limit before reading any file`() {
        `when`(feedbackService.hasRoom(TEST_USER_ID)).thenReturn(false)

        send(builder().file(MockMultipartFile(FILES_PART, "shot.png", PNG, PNG_BYTES)).param("type", "IDEA"))
            .andExpect(status().isTooManyRequests)

        verifyNothingSent()
    }

    @Test
    fun `refuses a file whose content is not the image it claims to be`() {
        val disguised = MockMultipartFile(FILES_PART, "shot.png", PNG, "#!/bin/sh".toByteArray())

        send(builder().file(disguised).param("type", "BUG")).andExpect(status().isBadRequest)

        verifyNothingSent()
    }

    @Test
    fun `refuses an unknown type`() {
        send(builder().param("type", "RANT").param("text", TEXT)).andExpect(status().isBadRequest)

        verifyNothingSent()
    }

    @Test
    fun `refuses a file that is neither an image nor a video`() {
        val note = MockMultipartFile(FILES_PART, "note.txt", "text/plain", byteArrayOf(1))

        send(builder().file(note).param("type", "IDEA")).andExpect(status().isBadRequest)

        verifyNothingSent()
    }

    @Test
    fun `refuses more than three screenshots`() {
        val shots = (1..4).map { MockMultipartFile(FILES_PART, "$it.png", PNG, PNG_BYTES) }

        send(shots.fold(builder().param("type", "IDEA")) { request, shot -> request.file(shot) }).andExpect(status().isBadRequest)

        verifyNothingSent()
    }

    @Test
    fun `refuses a video together with a screenshot`() {
        val shot = MockMultipartFile(FILES_PART, "shot.png", PNG, PNG_BYTES)
        val clip = MockMultipartFile(FILES_PART, "clip.mp4", MP4, MP4_BYTES)

        send(builder().file(shot).file(clip).param("type", "IDEA")).andExpect(status().isBadRequest)

        verifyNothingSent()
    }

    @Test
    fun `refuses a screenshot over the size limit`() {
        val huge = MockMultipartFile(FILES_PART, "shot.png", PNG, PNG_BYTES + ByteArray(MAX_FEEDBACK_PHOTO_BYTES))

        send(builder().file(huge).param("type", "IDEA"))
            .andExpect(status().isBadRequest)
            .andExpect(jsonPath("$.message").value("Файл слишком большой."))

        verifyNothingSent()
    }

    private fun builder(): MockMultipartHttpServletRequestBuilder =
        multipart(FEEDBACK_URL).header(HttpHeaders.AUTHORIZATION, "tma ${TestInitData.valid()}")

    private fun send(request: MockMultipartHttpServletRequestBuilder): ResultActions = mockMvc.perform(request)

    private fun verifyNothingSent() {
        assertThat(sent).isEmpty()
    }

    private fun recordedUploads(): List<FeedbackUpload> = sent.single().second
}
