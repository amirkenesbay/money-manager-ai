package ai.moneymanager.chat.telegram.widget

import ai.moneymanager.chat.reply.common.NEGATIVE_SIGN
import ai.moneymanager.chat.reply.common.POSITIVE_SIGN
import ai.moneymanager.chat.reply.common.escapeHtml
import ai.moneymanager.chat.reply.common.formatIconPrefix
import ai.moneymanager.chat.reply.digest.changePercent
import ai.moneymanager.chat.reply.digest.dailyAverage
import ai.moneymanager.chat.reply.digest.monthName
import ai.moneymanager.chat.reply.digest.perDay
import ai.moneymanager.chat.reply.digest.sharePercent
import ai.moneymanager.chat.reply.digest.weekDay
import ai.moneymanager.chat.telegram.widget.WidgetHtml.row
import ai.moneymanager.chat.telegram.widget.WidgetHtml.rows
import ai.moneymanager.chat.telegram.widget.WidgetHtml.span
import ai.moneymanager.domain.model.Budget
import ai.moneymanager.domain.model.Digest
import ai.moneymanager.domain.model.DigestKind
import ai.moneymanager.domain.model.MonthLeft
import ai.moneymanager.domain.model.report.CategoryTotal
import ai.moneymanager.domain.text.formatAmount
import ai.moneymanager.service.LocalizationService
import ai.moneymanager.service.localeFor
import org.springframework.stereotype.Component
import java.math.BigDecimal
import java.math.RoundingMode
import java.time.format.DateTimeFormatter
import kotlin.math.abs

private const val DAY_ICON = "🌙"
private const val WEEK_ICON = "🗓"
private const val MONTH_ICON = "📊"
private const val OVER_ICON = "⚠️"
private const val DAY_PATTERN = "d MMMM"
private const val RANGE_SEPARATOR = " — "
private const val DETAIL_SEPARATOR = ": "
private const val SHORT_TOP = 3
private const val LEGEND_TOP = 4
private const val OTHER_COLOR = "rgba(139,154,168,.45)"
private const val NEGATIVE_CLASS = "neg"
private val PALETTE = listOf("#22b46a", "#ef9a2c", "#3b94ee", "#b46fd6")
private val HUNDRED = BigDecimal(100)

private data class Section(val visual: String = "", val details: List<String> = emptyList(), val badges: List<Badge> = emptyList())

@Component
class DigestCardRenderer(private val localizationService: LocalizationService) {
    fun spec(digest: Digest, language: String?): CardSpec {
        val (icon, title) = headline(digest, language)
        val section = when (digest.period.kind) {
            DigestKind.DAY -> day(digest, language)
            DigestKind.WEEK -> week(digest, language)
            DigestKind.MONTH -> month(digest, language)
        }
        return CardSpec(
            title = "$icon $title",
            subtitle = digest.group.name,
            badges = section.badges,
            amount = money(digest, digest.spent),
            amountPlacement = AmountPlacement.HERO,
            visual = section.visual,
            details = section.details,
        )
    }

    private fun headline(digest: Digest, language: String?): Pair<String, String> = when (digest.period.kind) {
        DigestKind.DAY -> DAY_ICON to digest.period.start.format(DateTimeFormatter.ofPattern(DAY_PATTERN, localeFor(language)))
        DigestKind.WEEK -> WEEK_ICON to "${weekDay(digest.period.start, language)}$RANGE_SEPARATOR${weekDay(digest.period.end, language)}"
        DigestKind.MONTH -> MONTH_ICON to monthName(digest, language)
    }

    private fun day(digest: Digest, language: String?): Section {
        val left = monthLeft(digest, language, t("widget.tomorrow", language)) { it.perDay() }
        val shares = shares(digest, SHORT_TOP)
        return Section(shares.visual + left.visual, shares.details + left.details)
    }

    private fun week(digest: Digest, language: String?): Section {
        val average = t("widget.per_day", language, money(digest, digest.dailyAverage()))
        val left = monthLeft(digest, language, t("widget.month_left", language)) { it.amount }
        val shares = shares(digest, SHORT_TOP)
        return Section(span("st", average) + shares.visual + left.visual, listOf(average) + shares.details + left.details)
    }

    private fun month(digest: Digest, language: String?): Section {
        val shares = shares(digest, LEGEND_TOP)
        val balance = balance(digest, language)
        val over = overBudgets(digest)
        return Section(shares.visual + balance.visual + over.visual, shares.details + balance.details + over.details, change(digest, language))
    }

    private fun change(digest: Digest, language: String?): List<Badge> {
        val percent = digest.changePercent() ?: return emptyList()
        val sign = if (percent > 0) POSITIVE_SIGN else if (percent < 0) NEGATIVE_SIGN else ""
        val tone = if (percent > 0) BadgeTone.SOON else BadgeTone.PLAIN
        return listOf(Badge(t("widget.change", language, "$sign${abs(percent)}"), tone))
    }

    private fun overBudgets(digest: Digest): Section {
        val over = digest.budgets.filter { it.remaining.signum() < 0 }
        if (over.isEmpty()) return Section()
        val lines = over.map { overBudgetLine(digest, it) }
        return Section(rows(lines.joinToString("") { row(escapeHtml(it.first), span(NEGATIVE_CLASS, escapeHtml(it.second))) }), lines.map { "${it.first}$DETAIL_SEPARATOR${it.second}" })
    }

    private fun overBudgetLine(digest: Digest, budget: Budget): Pair<String, String> =
        "$OVER_ICON ${formatIconPrefix(budget.category.icon)}${budget.category.name}" to "$POSITIVE_SIGN${money(digest, budget.remaining.negate())}"

    private fun shares(digest: Digest, limit: Int): Section {
        val leaders = digest.topExpenses.take(limit)
        if (leaders.isEmpty() || digest.spent.signum() <= 0) return Section()
        val shares = leaders.map { digest.sharePercent(it) }
        val other = (HUNDRED - shares.fold(BigDecimal.ZERO, BigDecimal::add)).max(BigDecimal.ZERO)
        val segments = shares.mapIndexed { index, share -> segment(share, PALETTE[index]) } + listOfNotNull(other.takeIf { it.signum() > 0 }?.let { segment(it, OTHER_COLOR) })
        val legend = leaders.zip(shares).mapIndexed { index, (category, share) -> legendItem(category, share, PALETTE[index]) }
        val details = leaders.zip(shares).map { (category, share) -> "${formatIconPrefix(category.icon)}${category.name}$DETAIL_SEPARATOR${money(digest, category.total)} · $share%" }
        return Section("<div class=\"tube\">${segments.joinToString("")}</div><div class=\"legend\">${legend.joinToString("")}</div>", details)
    }

    private fun segment(share: BigDecimal, color: String) = "<i style=\"flex:$share;background:$color\"></i>"

    private fun legendItem(category: CategoryTotal, share: BigDecimal, color: String) =
        "<span style=\"--t:$color\"><b></b>${escapeHtml(category.name)} $share%</span>"

    private fun balance(digest: Digest, language: String?): Section {
        if (digest.income.signum() <= 0) return Section()
        val peak = digest.income.max(digest.spent)
        val over = (digest.spent - digest.income).max(BigDecimal.ZERO)
        val left = digest.income - digest.spent
        val incomeBar = "<i class=\"inc\" style=\"width:${widthOf(digest.income, peak)}%\"></i>"
        val expenseValue = if (over.signum() > 0) span(NEGATIVE_CLASS, "$POSITIVE_SIGN${money(digest, over)}") else money(digest, digest.spent)
        val income = t("widget.income", language)
        val expense = t("widget.expense", language)
        val visual = "<div class=\"vs g\">" +
            balanceLine(income, incomeBar, money(digest, digest.income)) +
            balanceLine(expense, expenseBars(digest, peak, over), expenseValue) +
            "</div>" + leftChip(digest, left, language)
        val leftLine = if (left.signum() >= 0) "${t("widget.left", language)}$DETAIL_SEPARATOR${money(digest, left)}" else "${t("widget.overspent", language)}$DETAIL_SEPARATOR${money(digest, left.negate())}"
        return Section(visual, listOf("$income$DETAIL_SEPARATOR${money(digest, digest.income)}", "$expense$DETAIL_SEPARATOR${money(digest, digest.spent)}", leftLine))
    }

    private fun balanceLine(label: String, bars: String, value: String): String =
        "<span>$label</span><span class=\"vbar\">$bars</span><span class=\"vn\">$value</span>"

    private fun expenseBars(digest: Digest, peak: BigDecimal, over: BigDecimal): String {
        val within = widthOf(digest.spent.min(digest.income), peak)
        if (over.signum() <= 0) return "<i class=\"exp all\" style=\"width:$within%\"></i>"
        return "<i class=\"exp\" style=\"width:$within%\"></i><i class=\"over\" style=\"width:${widthOf(over, peak)}%\"></i>"
    }

    private fun leftChip(digest: Digest, left: BigDecimal, language: String?): String =
        if (left.signum() > 0) span("chip g", "${t("widget.left", language)} ${money(digest, left)}") else ""

    private fun widthOf(part: BigDecimal, whole: BigDecimal): BigDecimal = part.multiply(HUNDRED).divide(whole, 1, RoundingMode.HALF_UP)

    private fun monthLeft(digest: Digest, language: String?, label: String, value: (MonthLeft) -> BigDecimal): Section {
        val left = digest.monthLeft ?: return Section()
        val (name, amount) = if (left.amount.signum() < 0) t("widget.overspent", language) to left.amount.negate() else label to value(left)
        val tone = if (left.amount.signum() < 0) span(NEGATIVE_CLASS, money(digest, amount)) else money(digest, amount)
        return Section(rows(row(escapeHtml(name), tone)), listOf("$name$DETAIL_SEPARATOR${money(digest, amount)}"))
    }

    private fun money(digest: Digest, amount: BigDecimal): String = formatAmount(amount, digest.group.currency)

    private fun t(key: String, language: String?, vararg args: Any): String = localizationService.t(key, language, *args)
}
