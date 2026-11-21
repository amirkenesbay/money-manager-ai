package ai.moneymanager.web.voice

import ai.moneymanager.domain.model.Category
import ai.moneymanager.domain.model.CategoryRule
import ai.moneymanager.domain.model.CategoryType
import ai.moneymanager.domain.model.MoneyGroup
import ai.moneymanager.domain.model.ExpenseShare
import ai.moneymanager.domain.model.Recurrence
import ai.moneymanager.domain.model.UserInfo
import ai.moneymanager.domain.model.nlp.BotCommand
import ai.moneymanager.domain.model.nlp.OperationSuggestion
import ai.moneymanager.service.CategoryRuleService
import ai.moneymanager.service.CategoryService
import ai.moneymanager.service.nlp.CommandParserService
import ai.moneymanager.service.nlp.WAV_MIME_TYPE
import ai.moneymanager.service.nlp.expenseShareOf
import ai.moneymanager.service.nlp.repeatOf
import ai.moneymanager.service.nlp.suggestOperation
import ai.moneymanager.service.nlp.ForeignCommands
import ai.moneymanager.service.nlp.originalOf
import ai.moneymanager.web.API_V1_PREFIX
import ai.moneymanager.web.access.GroupAccessGuard
import ai.moneymanager.web.ai.AiRequestGuard
import ai.moneymanager.web.ask.AskAnswers
import ai.moneymanager.service.nlp.VoiceAmountAi
import ai.moneymanager.web.account.VoiceTransfers
import ai.moneymanager.web.loan.VoiceLoans
import ai.moneymanager.web.error.API_ERROR_KEY_PREFIX
import ai.moneymanager.web.error.badRequest
import ai.moneymanager.web.time.UserCalendar
import org.bson.types.ObjectId
import org.springframework.http.MediaType
import org.springframework.web.bind.annotation.PathVariable
import org.springframework.web.bind.annotation.PostMapping
import org.springframework.web.bind.annotation.RequestBody
import org.springframework.web.bind.annotation.RequestMapping
import org.springframework.web.bind.annotation.RestController
import java.math.BigDecimal
import java.time.LocalDate
import ai.moneymanager.domain.model.nlp.enum.AiSurface

const val MAX_VOICE_BYTES = 2_500_000
const val MAX_VOICE_OPERATIONS = 10
const val MAX_VOICE_TEXT_LENGTH = 500

private const val INVALID_AUDIO_KEY = "${API_ERROR_KEY_PREFIX}invalid_audio"
private const val INVALID_TEXT_KEY = "${API_ERROR_KEY_PREFIX}voice_text_invalid"
private const val WAV_HEADER_SIZE = 44
private const val RIFF_MARKER = "RIFF"
private const val WAVE_MARKER = "WAVE"
private const val WAVE_MARKER_OFFSET = 8

@RestController
@RequestMapping("$API_V1_PREFIX/groups/{groupId}/voice")
class VoiceController(
    private val groupAccessGuard: GroupAccessGuard,
    private val categoryService: CategoryService,
    private val categoryRuleService: CategoryRuleService,
    private val commandParserService: CommandParserService,
    private val userCalendar: UserCalendar,
    private val aiRequestGuard: AiRequestGuard,
    private val askAnswers: AskAnswers,
    private val voiceLoans: VoiceLoans,
    private val voiceTransfers: VoiceTransfers,
    private val foreignCommands: ForeignCommands,
    private val voiceAmountAi: VoiceAmountAi,
) {
    @PostMapping("/amount", consumes = [WAV_MIME_TYPE])
    fun amount(user: UserInfo, @PathVariable groupId: ObjectId, @RequestBody audio: ByteArray): VoiceAmountResponse {
        groupAccessGuard.requireMember(user, groupId)
        requireWav(audio)
        aiRequestGuard.requireQuota(user)
        return VoiceAmountResponse(voiceAmountAi.amountOf(audio, WAV_MIME_TYPE))
    }

    @PostMapping(consumes = [WAV_MIME_TYPE])
    fun parse(user: UserInfo, @PathVariable groupId: ObjectId, @RequestBody audio: ByteArray): VoiceResponse {
        val group = groupAccessGuard.requireMember(user, groupId)
        requireWav(audio)
        aiRequestGuard.requireQuota(user)
        val categories = categoryService.getCategoriesByGroup(groupId)
        val rules = categoryRuleService.rules(groupId)
        val parsed = commandParserService.parseVoiceCommands(audio, aiRequestGuard.groupContext(user, group, categories, rules), WAV_MIME_TYPE, AiSurface.MINI_APP)
        return respond(user, groupId, group, categories, rules, parsed)
    }

    @PostMapping("/text", consumes = [MediaType.APPLICATION_JSON_VALUE])
    fun parseText(user: UserInfo, @PathVariable groupId: ObjectId, @RequestBody request: VoiceTextRequest): VoiceResponse {
        val group = groupAccessGuard.requireMember(user, groupId)
        val text = request.text?.trim().orEmpty()
        if (text.isEmpty() || text.length > MAX_VOICE_TEXT_LENGTH) throw badRequest(INVALID_TEXT_KEY)
        aiRequestGuard.requireQuota(user)
        val categories = categoryService.getCategoriesByGroup(groupId)
        val rules = categoryRuleService.rules(groupId)
        val parsed = commandParserService.parseCommands(text, aiRequestGuard.groupContext(user, group, categories, rules), AiSurface.MINI_APP)
        return respond(user, groupId, group, categories, rules, parsed)
    }

    private fun respond(user: UserInfo, groupId: ObjectId, group: MoneyGroup, categories: List<Category>, rules: List<CategoryRule>, parsed: List<BotCommand>): VoiceResponse {
        aiRequestGuard.requireParsed(parsed)
        val today = userCalendar.today(user)
        val commands = foreignCommands.inGroupCurrency(parsed, group.currency, today)
        val members = aiRequestGuard.memberNames(group)
        val speakerId = checkNotNull(user.telegramUserId)
        val operations = commands
            .mapNotNull { command ->
                suggestOperation(command, categories, today, rules)?.toResponse()?.withRepeat(repeatOf(command))?.withShare(expenseShareOf(command, speakerId, members))?.copy(original = originalOf(command))
            }
            .take(MAX_VOICE_OPERATIONS)
        return VoiceResponse(operations, askAnswers.answerOf(user, group, commands), voiceLoans.loanOf(groupId, speakerId, commands, today), voiceTransfers.transferOf(groupId, commands))
    }

    private fun requireWav(audio: ByteArray) {
        val wav = audio.size in (WAV_HEADER_SIZE + 1)..MAX_VOICE_BYTES &&
            marker(audio, 0) == RIFF_MARKER &&
            marker(audio, WAVE_MARKER_OFFSET) == WAVE_MARKER
        if (!wav) throw badRequest(INVALID_AUDIO_KEY)
    }

    private fun marker(audio: ByteArray, offset: Int): String = String(audio, offset, RIFF_MARKER.length, Charsets.US_ASCII)

    private fun OperationSuggestion.toResponse(): VoiceOperationResponse? = when (this) {
        is OperationSuggestion.Ready ->
            voiceOperation(type, amount, operationDate, description, category.id, category.name, category.icon)
        is OperationSuggestion.NewCategory ->
            voiceOperation(type, amount, operationDate, description, null, categoryName, categoryIcon, isNewCategory = true)
        is OperationSuggestion.AmbiguousCategory -> voiceOperation(type, amount, operationDate, description)
        is OperationSuggestion.CategoryMissing -> voiceOperation(type, amount, operationDate, description)
        OperationSuggestion.AmountNotPositive -> null
    }

    private fun VoiceOperationResponse.withShare(share: ExpenseShare?) =
        share?.let { copy(payerId = it.payerId, participantIds = it.participantIds) } ?: this

    private fun VoiceOperationResponse.withRepeat(repeat: Recurrence?) =
        repeat?.let { copy(repeat = VoiceRepeatResponse(it.unit, it.interval)) } ?: this

    private fun voiceOperation(
        type: CategoryType,
        amount: Double,
        operationDate: LocalDate,
        description: String?,
        categoryId: ObjectId? = null,
        categoryName: String? = null,
        categoryIcon: String? = null,
        isNewCategory: Boolean = false,
    ) = VoiceOperationResponse(type, BigDecimal.valueOf(amount), categoryId, categoryName, categoryIcon, isNewCategory, operationDate, description)
}
