package ai.moneymanager.chat.telegram.widget

import ai.moneymanager.chat.reply.common.DOT_SEPARATOR
import ai.moneymanager.chat.reply.common.LINE_BREAK
import ai.moneymanager.chat.reply.common.bold
import ai.moneymanager.chat.reply.common.escapeHtml
import ai.moneymanager.chat.telegram.widget.WidgetHtml.badge
import ai.moneymanager.chat.telegram.widget.WidgetHtml.badges
import ai.moneymanager.chat.telegram.widget.WidgetHtml.bankMark
import ai.moneymanager.chat.telegram.widget.WidgetHtml.groupBadge
import ai.moneymanager.chat.telegram.widget.WidgetHtml.heading
import ai.moneymanager.chat.telegram.widget.WidgetHtml.hero
import ai.moneymanager.chat.telegram.widget.WidgetHtml.top
import org.telegram.telegrambots.meta.api.methods.ParseMode
import org.telegram.telegrambots.meta.api.methods.send.SendMessage
import org.telegram.telegrambots.meta.api.objects.replykeyboard.ReplyKeyboard

private const val ARROW = " → "
private const val SMALL_HERO = "sm"
private const val EMPTY_SLOT = "<span class=\"grow\"></span>"
private const val BANK_TEXT_ICON = "💳"

enum class BadgeTone(val className: String) { PLAIN(""), SOON("soon"), DUE("due") }

data class BankMark(val bank: String, val colorHex: String)

data class Badge(
    val text: String,
    val tone: BadgeTone = BadgeTone.PLAIN,
    val glyph: Glyph? = null,
    val members: List<String>? = null,
    val bank: BankMark? = null,
)

data class Party(val name: String, val isYou: Boolean = false)

sealed interface CardLead {
    data object None : CardLead
    data class Emoji(val icon: String) : CardLead
    data class Bank(val mark: BankMark) : CardLead
    data class Person(val name: String) : CardLead
    data class Day(val day: Int, val month: String) : CardLead
    data class Flow(val from: Party, val to: Party) : CardLead
}

enum class AmountPlacement { INLINE, HERO, TEXT_ONLY }

data class CardSpec(
    val title: String,
    val lead: CardLead = CardLead.None,
    val subtitle: String? = null,
    val badges: List<Badge> = emptyList(),
    val amount: String? = null,
    val amountPlacement: AmountPlacement = AmountPlacement.INLINE,
    val visual: String = "",
    val details: List<String> = emptyList(),
    val alert: Boolean = false,
) {
    fun html(): String = WidgetHtml.card(header() + heroAmount() + visual, alert)

    fun text(): String = listOfNotNull(
        bold("${leadText()} ${escapeHtml(title)}".trim()),
        subtitle?.let(::escapeHtml),
        amount?.let { bold(escapeHtml(it)) },
        badges.takeIf { it.isNotEmpty() }?.joinToString(DOT_SEPARATOR) { badgeText(it) },
        *details.map(::escapeHtml).toTypedArray(),
    ).joinToString(LINE_BREAK)

    fun message(chatId: Long, keyboard: ReplyKeyboard?): SendMessage = SendMessage(chatId.toString(), text()).apply {
        parseMode = ParseMode.HTML
        replyMarkup = keyboard
    }

    private fun header(): String = when (lead) {
        is CardLead.Flow -> flowHeader(lead)
        is CardLead.Person -> top(WidgetHtml.avatar(lead.name, plus = true) + heading(escapeHtml(title), subtitle?.let(::escapeHtml)) + badges.joinToString("") { badgeHtml(it) })
        else -> top(leadHtml() + heading(escapeHtml(title), subtitle?.let(::escapeHtml), badges(badges.map(::badgeHtml))) + inlineAmount())
    }

    private fun flowHeader(flow: CardLead.Flow): String =
        top(WidgetHtml.flow(partyHtml(flow.from), partyHtml(flow.to)) + EMPTY_SLOT + inlineAmount()) +
            heading(escapeHtml(title), null, badges(badges.map(::badgeHtml)))

    private fun inlineAmount(): String =
        amount?.takeIf { amountPlacement == AmountPlacement.INLINE }?.let { hero(escapeHtml(it), SMALL_HERO) } ?: ""

    private fun heroAmount(): String =
        amount?.takeIf { amountPlacement == AmountPlacement.HERO }?.let { hero(escapeHtml(it)) } ?: ""

    private fun leadHtml(): String = when (lead) {
        is CardLead.Emoji -> WidgetHtml.ico(lead.icon)
        is CardLead.Bank -> bankMark(lead.mark.bank, lead.mark.colorHex, "ico")
        is CardLead.Day -> WidgetHtml.dateIcon(lead.day, lead.month)
        else -> ""
    }

    private fun partyHtml(party: Party): String = if (party.isYou) WidgetHtml.youAvatar(party.name) else WidgetHtml.avatar(party.name)

    private fun leadText(): String = when (lead) {
        is CardLead.Emoji -> lead.icon
        is CardLead.Bank -> BANK_TEXT_ICON
        is CardLead.Day -> "${lead.day} ${lead.month}"
        is CardLead.Flow -> "${lead.from.name}$ARROW${lead.to.name}"
        else -> ""
    }
}

fun badgeHtml(item: Badge): String {
    val members = item.members
    if (members != null) return groupBadge(item.text, members)
    val mark = item.bank?.let { bankMark(it.bank, it.colorHex, "lg") } ?: ""
    return badge((item.glyph?.svg ?: "") + mark + escapeHtml(item.text), item.tone.className)
}

fun badgesHtml(items: List<Badge>): String = badges(items.map(::badgeHtml))

fun badgeText(item: Badge): String = (item.glyph?.symbol?.takeIf { it.isNotEmpty() }?.let { "$it " } ?: "") + escapeHtml(item.text)
