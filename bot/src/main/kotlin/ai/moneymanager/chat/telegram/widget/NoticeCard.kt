package ai.moneymanager.chat.telegram.widget

import ai.moneymanager.chat.reply.common.DOT_SEPARATOR
import ai.moneymanager.chat.reply.common.POSITIVE_SIGN
import ai.moneymanager.chat.reply.common.escapeHtml
import ai.moneymanager.chat.reply.common.formatSignedAmount
import ai.moneymanager.chat.reply.common.iconLabel
import ai.moneymanager.chat.telegram.widget.WidgetHtml.row
import ai.moneymanager.chat.telegram.widget.WidgetHtml.rows
import ai.moneymanager.chat.telegram.widget.WidgetHtml.span
import ai.moneymanager.domain.event.OperationChange
import ai.moneymanager.domain.model.Budget
import ai.moneymanager.domain.model.BudgetThreshold
import ai.moneymanager.domain.model.Currency
import ai.moneymanager.domain.model.DEFAULT_CATEGORY_ICON
import ai.moneymanager.domain.model.MoneyGroup
import ai.moneymanager.domain.model.MonthPeriod
import ai.moneymanager.domain.model.account.AccountLimit
import ai.moneymanager.domain.model.daysAfter
import ai.moneymanager.domain.model.percentOf
import ai.moneymanager.domain.text.formatAmount
import ai.moneymanager.repository.entity.AccountEntity
import ai.moneymanager.repository.entity.FinanceOperationEntity
import ai.moneymanager.service.LocalizationService
import org.bson.types.ObjectId
import org.springframework.stereotype.Component
import java.math.BigDecimal
import java.math.RoundingMode
import java.time.Clock
import java.time.LocalDate

private const val RING_LENGTH = 352
private const val FULL_PERCENT = 100
private const val NEAR_COLOR = "var(--warn)"
private const val OVER_COLOR = "var(--neg)"
private const val OVER_CLASS = " o"
private const val NEGATIVE_CLASS = "neg"
private const val DETAIL_SEPARATOR = ": "
private val HUNDRED = BigDecimal(FULL_PERCENT)

private data class LimitCardData(val title: String, val lead: CardLead, val limit: BigDecimal, val spent: BigDecimal, val period: MonthPeriod)

@Component
class NoticeCardRenderer(
    private val localizationService: LocalizationService,
    private val clock: Clock,
) {
    fun budget(budget: Budget, threshold: BudgetThreshold, group: MoneyGroup, language: String?): CardSpec {
        val lead = CardLead.Emoji(budget.category.icon ?: DEFAULT_CATEGORY_ICON)
        return limitCard(LimitCardData(budget.category.name, lead, budget.effectiveLimit, budget.spent, budget.period), threshold, group, language)
    }

    fun accountLimit(accountLimit: AccountLimit, threshold: BudgetThreshold, group: MoneyGroup, language: String?): CardSpec {
        val account = accountLimit.account
        return limitCard(LimitCardData(account.name, CardLead.Bank(account.bankMark()), accountLimit.limit, accountLimit.spent, accountLimit.period), threshold, group, language)
    }

    private fun limitCard(card: LimitCardData, threshold: BudgetThreshold, group: MoneyGroup, language: String?): CardSpec {
        val over = threshold == BudgetThreshold.OVER
        val remaining = card.limit - card.spent
        val limit = formatAmount(card.limit, group.currency)
        val note = if (over) t("widget.over_of", language, limit) else t("widget.left_per_day", language, formatAmount(perDay(remaining, card.period), group.currency))
        val amount = if (over) "$POSITIVE_SIGN${formatAmount(remaining.negate(), group.currency)}" else formatAmount(remaining, group.currency)
        val of = t("widget.of_limit", language, limit)
        val inside = if (over) "<b class=\"$NEGATIVE_CLASS\">$amount</b>" else "<b>$amount</b><small>$of</small>"
        return CardSpec(
            title = card.title,
            lead = card.lead,
            subtitle = group.name,
            badges = listOf(Badge("${percentOf(card.spent, card.limit)}%", if (over) BadgeTone.DUE else BadgeTone.SOON)),
            amount = amount,
            amountPlacement = AmountPlacement.TEXT_ONLY,
            visual = "<div class=\"bigring\">${ring(percentOf(card.spent, card.limit), over)}<span class=\"in\">$inside</span></div>" + span("st ctr", escapeHtml(note)),
            details = listOfNotNull(of.takeIf { !over }, note),
            alert = over,
        )
    }

    fun categoryCreated(actorName: String, group: MoneyGroup, memberNames: Collection<String>, icon: String?, name: String, language: String?): CardSpec {
        val label = t("widget.new_category", language)
        val iconText = icon ?: DEFAULT_CATEGORY_ICON
        return CardSpec(
            title = actorName,
            lead = CardLead.Person(actorName),
            badges = listOf(Badge(group.name, members = memberNames.toList())),
            visual = "<div class=\"nc g\">${WidgetHtml.ico(iconText)}<span>${span("st", escapeHtml(label))}<br>${span("nm", escapeHtml(name))}</span></div>",
            details = listOf("$label$DETAIL_SEPARATOR$iconText $name"),
        )
    }

    fun added(
        changes: List<OperationChange>,
        actorName: String,
        group: MoneyGroup,
        memberNames: Collection<String>,
        budgets: List<Budget>,
        accounts: Map<ObjectId, AccountEntity>,
        language: String?,
    ): CardSpec? {
        val operations = changes.map { (it as? OperationChange.Added)?.operation ?: return null }
        val person = CardSpec(title = actorName, lead = CardLead.Person(actorName), badges = listOf(Badge(group.name, members = memberNames.toList())))
        val single = operations.singleOrNull() ?: return person.copy(
            visual = rows(operations.joinToString("") { row(escapeHtml(describe(it)), signed(it, group.currency)) }),
            details = operations.map { "${describe(it)}$DETAIL_SEPARATOR${signed(it, group.currency)}" },
        )
        val account = single.accountId?.let(accounts::get)
        val chips = listOf(Badge(describe(single))) + listOfNotNull(account?.badge())
        return person.copy(
            amount = signed(single, group.currency),
            amountPlacement = AmountPlacement.HERO,
            visual = badgesHtml(chips) + budgetVisual(single, group.currency, budgets),
            details = chips.map(::badgeText) + budgetDetails(single, group.currency, budgets, language),
        )
    }

    fun cardPayment(operation: FinanceOperationEntity, group: MoneyGroup, budgets: List<Budget>, account: AccountEntity?, language: String?): CardSpec = CardSpec(
        title = operation.description ?: operation.categoryName,
        lead = CardLead.Emoji(operation.categoryIcon ?: DEFAULT_CATEGORY_ICON),
        badges = listOfNotNull(Badge(t("widget.apple_pay", language), glyph = Glyph.APPLE_PAY), account?.badge()),
        amount = signed(operation, group.currency),
        amountPlacement = AmountPlacement.HERO,
        visual = budgetVisual(operation, group.currency, budgets),
        details = budgetDetails(operation, group.currency, budgets, language),
    )

    private fun budgetVisual(operation: FinanceOperationEntity, currency: Currency, budgets: List<Budget>): String =
        budgetOf(operation, budgets)?.let { budgetBar(it, operation, currency) } ?: ""

    private fun budgetDetails(operation: FinanceOperationEntity, currency: Currency, budgets: List<Budget>, language: String?): List<String> =
        listOfNotNull(budgetOf(operation, budgets)?.let { "${t("widget.budget", language)}$DETAIL_SEPARATOR${budgetLeft(it, currency)}" })

    private fun budgetOf(operation: FinanceOperationEntity, budgets: List<Budget>): Budget? = budgets.find { it.category.id == operation.categoryId }

    private fun budgetLeft(budget: Budget, currency: Currency): String =
        if (budget.remaining.signum() < 0) "$POSITIVE_SIGN${formatAmount(budget.remaining.negate(), currency)}" else formatAmount(budget.remaining, currency)

    private fun budgetBar(budget: Budget, operation: FinanceOperationEntity, currency: Currency): String {
        val over = budget.remaining.signum() < 0
        val tone = if (over) OVER_CLASS else ""
        val was = ratioOf(budget.spent - operation.amount, budget.effectiveLimit)
        val now = ratioOf(operation.amount, budget.effectiveLimit).min(HUNDRED - was)
        val left = budgetLeft(budget, currency).let { if (over) span(NEGATIVE_CLASS, it) else it }
        return "<div class=\"imp g\"><span class=\"ibar\"><i class=\"was$tone\" style=\"width:$was%\"></i><i class=\"now$tone\" style=\"width:$now%\"></i></span><b>$left</b></div>"
    }

    private fun ratioOf(part: BigDecimal, whole: BigDecimal): BigDecimal =
        if (whole.signum() <= 0) BigDecimal.ZERO else part.multiply(HUNDRED).divide(whole, 1, RoundingMode.HALF_UP).max(BigDecimal.ZERO).min(HUNDRED)

    private fun describe(operation: FinanceOperationEntity): String =
        listOfNotNull(iconLabel(operation.categoryIcon, operation.categoryName), operation.description).joinToString(DOT_SEPARATOR)

    private fun signed(operation: FinanceOperationEntity, currency: Currency): String = formatSignedAmount(operation.type, operation.amount, currency)

    private fun perDay(remaining: BigDecimal, period: MonthPeriod): BigDecimal {
        val days = daysAfter(LocalDate.now(clock), period) + 1
        return remaining.max(BigDecimal.ZERO).divide(BigDecimal(days.coerceAtLeast(1)), 0, RoundingMode.DOWN)
    }

    private fun ring(percent: Int, over: Boolean): String {
        val filled = RING_LENGTH * percent.coerceIn(0, FULL_PERCENT) / FULL_PERCENT
        val color = if (over) OVER_COLOR else NEAR_COLOR
        return "<svg width=\"132\" height=\"132\" viewBox=\"0 0 132 132\"><circle cx=\"66\" cy=\"66\" r=\"56\" fill=\"none\" stroke-width=\"12\" style=\"stroke:var(--track)\"/>" +
            "<circle class=\"arc\" cx=\"66\" cy=\"66\" r=\"56\" fill=\"none\" stroke-width=\"12\" stroke-linecap=\"round\" stroke-dasharray=\"$filled $RING_LENGTH\" style=\"stroke:$color\"/></svg>"
    }

    private fun t(key: String, language: String?, vararg args: Any): String = localizationService.t(key, language, *args)
}
