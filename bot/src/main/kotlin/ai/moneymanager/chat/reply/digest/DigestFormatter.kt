package ai.moneymanager.chat.reply.digest

import ai.moneymanager.domain.model.DigestKind
import ai.moneymanager.service.LocalizationService
import org.springframework.stereotype.Component

@Component
class DigestFormatter(
    private val localizationService: LocalizationService,
) {
    fun muteButton(kind: DigestKind, language: String?): String = t("digest.mute.${kind.name.lowercase()}", language)

    fun mutedConfirmation(kind: DigestKind, language: String?): String = t("digest.muted.${kind.name.lowercase()}", language)

    private fun t(key: String, language: String?, vararg args: Any): String = localizationService.t(key, language, *args)
}
