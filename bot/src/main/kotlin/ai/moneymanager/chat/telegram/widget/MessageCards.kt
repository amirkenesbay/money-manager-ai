package ai.moneymanager.chat.telegram.widget

import ai.moneymanager.chat.reply.common.DOT_SEPARATOR
import ai.moneymanager.chat.reply.common.formatIconPrefix
import ai.moneymanager.chat.reply.common.shortDateFormatter
import ai.moneymanager.domain.model.MoneyGroup
import ai.moneymanager.domain.model.SubscriptionChange
import ai.moneymanager.domain.model.imports.ImportPreview
import ai.moneymanager.domain.model.imports.ImportSource
import ai.moneymanager.repository.entity.LoanEntity
import ai.moneymanager.repository.entity.RecurringPaymentEntity
import ai.moneymanager.service.LocalizationService
import ai.moneymanager.service.localeFor
import org.springframework.stereotype.Component
import java.time.LocalDate
import java.time.format.DateTimeFormatter

private const val PREMIUM_ICON = "💎"
private const val PREMIUM_TITLE = "Premium"
private const val IMPORT_ICON = "📥"
private const val SHORT_MONTH_PATTERN = "LLL"
private const val ABBREVIATION_DOT = "."
private const val SHORT_MONTH_LENGTH = 3
private const val RANGE_SEPARATOR = " – "
private const val SINGLE_INTERVAL = 1
private const val EVERY_KEY_PREFIX = "widget.every."
private const val SOURCE_KEY_PREFIX = "import.source."
private const val FILE_SOURCE_KEY = "import.source.file"
private val NAMED_SOURCES = setOf(ImportSource.ZENMONEY, ImportSource.COINKEEPER, ImportSource.MONEY_MANAGER)
private val CHANGE_KEYS = mapOf(
    SubscriptionChange.STARTED to "widget.premium.started",
    SubscriptionChange.RENEWED to "widget.premium.renewed",
    SubscriptionChange.CANCELLED to "widget.premium.cancelled",
)

enum class RecurringStatus { RECORDED, DUE_TODAY, TOMORROW_AUTO, TOMORROW_REMIND }

@Component
class MessageCards(private val localizationService: LocalizationService) {
    fun recurring(payment: RecurringPaymentEntity, date: LocalDate, amount: String, status: RecurringStatus, language: String?): CardSpec = CardSpec(
        lead = CardLead.Day(date.dayOfMonth, shortMonth(date, language)),
        title = formatIconPrefix(payment.categoryIcon) + payment.categoryName + (payment.description?.let { DOT_SEPARATOR + it } ?: ""),
        badges = statusBadges(status, language) + Badge(repeatLabel(payment, language), glyph = Glyph.REPEAT),
        amount = amount,
    )

    fun debtReminder(creditorName: String, amount: String, group: MoneyGroup, memberNames: List<String>, language: String?): CardSpec = CardSpec(
        lead = CardLead.Flow(Party(t("widget.you", language), isYou = true), Party(creditorName)),
        title = creditorName,
        badges = listOf(Badge(t("widget.debt.remind", language), BadgeTone.DUE, Glyph.CLOCK), Badge(group.name, members = memberNames)),
        amount = amount,
        alert = true,
    )

    fun debtSettled(from: Party, to: Party, amount: String, group: MoneyGroup, memberNames: List<String>, language: String?): CardSpec = CardSpec(
        lead = CardLead.Flow(from, to),
        title = t("widget.debt.returned", language),
        badges = listOf(Badge(group.name, members = memberNames)),
        amount = amount,
    )

    fun loanDue(loan: LoanEntity, lent: Boolean, amount: String, today: LocalDate, language: String?): CardSpec {
        val person = Party(loan.person)
        val you = Party(t("widget.you", language), isYou = true)
        val due = checkNotNull(loan.dueDate)
        val dueLabel = if (due == today) t("widget.when.today", language) else due.format(shortDateFormatter)
        return CardSpec(
            lead = if (lent) CardLead.Flow(person, you) else CardLead.Flow(you, person),
            title = loan.person,
            badges = listOf(Badge(dueLabel, BadgeTone.DUE, Glyph.CLOCK)),
            amount = amount,
            alert = true,
        )
    }

    fun premium(change: SubscriptionChange, until: String, language: String?): CardSpec = CardSpec(
        lead = CardLead.Emoji(PREMIUM_ICON),
        title = PREMIUM_TITLE,
        badges = listOf(Badge(t(checkNotNull(CHANGE_KEYS[change]), language)), Badge(t("widget.until", language, until))),
    )

    fun import(preview: ImportPreview, language: String?): CardSpec {
        val from = preview.from
        val to = preview.to
        val details = if (from == null || to == null) {
            listOf(Badge(t("widget.import.columns", language)))
        } else {
            listOf(Badge(t("widget.import.count", language, preview.count)), Badge(from.format(shortDateFormatter) + RANGE_SEPARATOR + to.format(shortDateFormatter)))
        }
        return CardSpec(lead = CardLead.Emoji(IMPORT_ICON), title = sourceName(preview.source, language), badges = details)
    }

    private fun statusBadges(status: RecurringStatus, language: String?): List<Badge> = when (status) {
        RecurringStatus.RECORDED -> listOf(Badge(t("widget.recurring.recorded", language)))
        RecurringStatus.DUE_TODAY -> listOf(Badge(t("widget.when.today", language), BadgeTone.SOON, Glyph.DOT))
        RecurringStatus.TOMORROW_AUTO -> listOf(tomorrow(language), Badge(t("widget.recurring.auto", language)))
        RecurringStatus.TOMORROW_REMIND -> listOf(tomorrow(language), Badge(t("widget.recurring.remind", language)))
    }

    private fun tomorrow(language: String?) = Badge(t("widget.when.tomorrow", language), BadgeTone.SOON, Glyph.DOT)

    private fun repeatLabel(payment: RecurringPaymentEntity, language: String?): String {
        val unit = t(EVERY_KEY_PREFIX + payment.unit.name.lowercase(), language)
        return if (payment.interval == SINGLE_INTERVAL) unit else "${payment.interval} $unit"
    }

    private fun sourceName(source: ImportSource?, language: String?): String =
        source?.takeIf { it in NAMED_SOURCES }?.let { t(SOURCE_KEY_PREFIX + it.name.lowercase(), language) } ?: t(FILE_SOURCE_KEY, language)

    private fun shortMonth(date: LocalDate, language: String?): String =
        date.format(DateTimeFormatter.ofPattern(SHORT_MONTH_PATTERN, localeFor(language))).removeSuffix(ABBREVIATION_DOT).take(SHORT_MONTH_LENGTH)

    private fun t(key: String, language: String?, vararg args: Any): String = localizationService.t(key, language, *args)
}
