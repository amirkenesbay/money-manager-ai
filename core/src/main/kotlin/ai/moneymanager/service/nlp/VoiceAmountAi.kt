package ai.moneymanager.service.nlp

import ai.moneymanager.service.AiPromptService
import ai.moneymanager.service.GeminiService
import org.springframework.stereotype.Component
import java.math.BigDecimal

private val AMOUNT_PATTERN = Regex("\\d+(?:[.,]\\d+)?")
private const val COMMA = ','
private const val DOT = '.'
private const val SPACE = " "
private const val NOTHING = ""

@Component
class VoiceAmountAi(
    private val geminiService: GeminiService,
    private val aiPromptService: AiPromptService,
) {
    fun amountOf(audio: ByteArray, mimeType: String): BigDecimal? =
        geminiService.generateFromAudio(audio, mimeType, aiPromptService.voiceAmountPrompt)?.let(::parseSpokenAmount)
}

fun parseSpokenAmount(reply: String): BigDecimal? =
    AMOUNT_PATTERN.find(reply.replace(SPACE, NOTHING))?.value?.replace(COMMA, DOT)?.toBigDecimalOrNull()?.takeIf { it.signum() >= 0 }
