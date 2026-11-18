package ai.moneymanager.service

import ai.moneymanager.metrics.GeminiCall
import ai.moneymanager.metrics.GeminiMetrics
import ai.moneymanager.config.GeminiProperties
import com.google.genai.Client
import com.google.genai.types.Blob
import com.google.genai.types.Content
import com.google.genai.types.GenerateContentResponse
import com.google.genai.types.Part
import jakarta.annotation.PostConstruct
import org.slf4j.Logger
import org.slf4j.LoggerFactory
import org.springframework.stereotype.Service

@Service
class GeminiService(
    private val geminiProperties: GeminiProperties,
    private val geminiMetrics: GeminiMetrics
) {
    private lateinit var client: Client

    private val log: Logger = LoggerFactory.getLogger(this::class.java)

    @PostConstruct
    fun init() {
        client = Client.builder()
            .apiKey(geminiProperties.apiKey)
            .build()
        log.info("Gemini client initialized with model: ${geminiProperties.model}")
    }

    fun generateText(prompt: String): String? {
        return try {
            val response: GenerateContentResponse = geminiMetrics.timed(GeminiCall.TEXT) {
                client.models.generateContent(geminiProperties.model, prompt, null)
            }
            response.text()
        } catch (e: Exception) {
            log.error("Gemini generateText error: ${e.message}", e)
            null
        }
    }

    fun generateFromAudio(audio: ByteArray, mimeType: String, prompt: String): String? {
        val content = Content.builder().parts(listOf(
            Part.builder().inlineData(Blob.builder().mimeType(mimeType).data(audio).build()).build(),
            Part.fromText(prompt),
        )).build()
        return try {
            geminiMetrics.timed(GeminiCall.VOICE) { client.models.generateContent(geminiProperties.model, content, null) }.text()
        } catch (e: Exception) {
            log.error("Gemini generateFromAudio error: ${e.message}", e)
            null
        }
    }

    fun healthCheck(): Boolean {
        return try {
            val response = generateText("Ответь одним словом: работает")
            response != null && response.isNotBlank()
        } catch (e: Exception) {
            false
        }
    }
}
