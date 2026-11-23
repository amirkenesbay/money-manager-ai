package ai.moneymanager.chat.telegram.widget

import ai.moneymanager.chat.reply.common.escapeHtml
import org.springframework.core.io.ClassPathResource

private const val STYLE_PATH = "widgets/card.css"
private const val SCRIPT_PATH = "widgets/card.js"
private const val ALERT_BLOB_CLASS = " r"
private const val STACK_LIMIT = 3
private const val PLUS_CLASS = " plus"
private const val OPEN_SVG = "<svg viewBox=\"0 0 24 24\" aria-hidden=\"true\">"
private val AVATAR_COLORS = listOf("#ef9a2c", "#3b94ee", "#7a6cf0", "#22b46a", "#d0473f")

enum class Glyph(val svg: String, val symbol: String) {
    REPEAT(
        "${OPEN_SVG}<path d=\"M4 12a8 8 0 0 1 13.7-5.6M20 12a8 8 0 0 1-13.7 5.6M17.7 3v3.4h-3.4M6.3 21v-3.4h3.4\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>",
        "↻",
    ),
    CLOCK(
        "${OPEN_SVG}<circle cx=\"12\" cy=\"13\" r=\"7.5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\"/><path d=\"M12 9.5V13l2.5 1.5M9.5 3h5\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\"/></svg>",
        "⏰",
    ),
    DOT("<i class=\"dot\"></i>", "●"),
    APPLE_PAY(
        "${OPEN_SVG}<path d=\"M15.6 12.6c0-1.9 1.6-2.8 1.6-2.9-.9-1.3-2.2-1.5-2.7-1.5-1.1-.1-2.2.7-2.8.7-.6 0-1.5-.7-2.4-.6-1.3 0-2.4.7-3 1.8-1.3 2.2-.3 5.5.9 7.3.6.9 1.3 1.9 2.3 1.8.9 0 1.3-.6 2.4-.6s1.4.6 2.4.6c1 0 1.6-.9 2.2-1.8.7-1 1-2 1-2.1-.1 0-1.9-.7-1.9-2.7zM13.8 6.9c.5-.6.8-1.4.7-2.2-.7 0-1.6.5-2.1 1.1-.5.5-.9 1.4-.8 2.2.8.1 1.7-.4 2.2-1.1z\" fill=\"currentColor\"/></svg>",
        "",
    ),
}

private const val FLOW_ARROW =
    "<svg viewBox=\"0 0 40 12\" aria-hidden=\"true\"><path class=\"dash\" d=\"M2 6h30M28 2l5 4-5 4\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"2\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></svg>"

object WidgetHtml {
    private val style: String by lazy { resource(STYLE_PATH) }
    private val script: String by lazy { resource(SCRIPT_PATH) }

    fun card(body: String, alert: Boolean = false): String {
        val blobs = "<span class=\"bl a${if (alert) ALERT_BLOB_CLASS else ""}\"></span><span class=\"bl b\"></span><span class=\"bl c\"></span>"
        return "<style>$style</style><div class=\"w\">$blobs$body</div><script>$script</script>"
    }

    fun span(className: String, content: String): String = "<span class=\"$className\">$content</span>"

    fun top(content: String): String = "<div class=\"top\">$content</div>"

    fun heading(title: String, subtitle: String? = null, extra: String = ""): String =
        span("grow", span("tt", title) + (subtitle?.let { "<br>" + span("st", it) } ?: "") + extra)

    fun hero(text: String, className: String = ""): String = span("hero $className".trim(), text)

    fun ico(icon: String): String = span("ico", escapeHtml(icon))

    fun avatar(name: String, plus: Boolean = false): String =
        "<span class=\"ava2${if (plus) PLUS_CLASS else ""}\" style=\"--t:${color(name)}\">${initial(name)}</span>"

    fun bankMark(bank: String, colorHex: String, className: String): String =
        "<span class=\"$className bk\" style=\"--t:$colorHex\">${initial(bank)}</span>"

    fun youAvatar(label: String): String = span("ava2 me2", escapeHtml(label))

    fun flow(from: String, to: String): String = span("flow", from + FLOW_ARROW + to)

    fun badge(content: String, tone: String = ""): String = span("bdg g $tone".trim(), content)

    fun badges(items: List<String>): String = if (items.isEmpty()) "" else span("bdgs", items.joinToString(""))

    fun groupBadge(groupName: String, memberNames: Collection<String>): String =
        badge(stack(memberNames) + escapeHtml(groupName))

    fun dateIcon(day: Int, month: String): String =
        "<span class=\"date\" style=\"--t:${color(month)}\"><b>$day</b><small>${escapeHtml(month)}</small></span>"

    fun row(label: String, value: String): String = "<div class=\"row\">${span("grow", label)}${span("m", value)}</div>"

    fun rows(content: String): String = "<div class=\"rows g\">$content</div>"

    private fun stack(names: Collection<String>): String =
        if (names.isEmpty()) "" else span("stack", names.take(STACK_LIMIT).joinToString("") { "<i style=\"--t:${color(it)}\">${initial(it)}</i>" })

    private fun initial(name: String): String = escapeHtml(name.take(1).uppercase())

    private fun color(name: String): String = AVATAR_COLORS[name.sumOf { it.code } % AVATAR_COLORS.size]

    private fun resource(path: String): String = ClassPathResource(path).inputStream.use { it.readBytes().decodeToString().trim() }
}
