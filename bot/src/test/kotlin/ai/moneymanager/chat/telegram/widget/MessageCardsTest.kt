package ai.moneymanager.chat.telegram.widget

import ai.moneymanager.domain.model.CategoryType
import ai.moneymanager.domain.model.RecurrenceUnit
import ai.moneymanager.domain.model.RecurringMode
import ai.moneymanager.domain.model.SubscriptionChange
import ai.moneymanager.domain.model.imports.ImportPreview
import ai.moneymanager.domain.model.imports.ImportSource
import ai.moneymanager.domain.model.loan.LoanDirection
import ai.moneymanager.repository.entity.LoanEntity
import ai.moneymanager.repository.entity.RecurringPaymentEntity
import ai.moneymanager.testing.testGroup
import ai.moneymanager.testing.testLocalizationService
import org.assertj.core.api.Assertions.assertThat
import org.bson.types.ObjectId
import org.junit.jupiter.api.Test
import java.math.BigDecimal
import java.time.LocalDate

private val TODAY: LocalDate = LocalDate.of(2026, 11, 23)
private val MEMBERS = listOf("Dana", "Аня")

class MessageCardsTest {
    private val cards = MessageCards(testLocalizationService())
    private val group = testGroup()

    private fun payment(interval: Int = 1) = RecurringPaymentEntity(
        id = ObjectId(), groupId = ObjectId(), creatorId = 1, type = CategoryType.EXPENSE, amount = BigDecimal("6990"),
        categoryId = ObjectId(), categoryName = "Интернет", categoryIcon = "🌐", description = null,
        unit = RecurrenceUnit.MONTH, interval = interval, startDate = TODAY, endDate = null, nextDate = TODAY, mode = RecurringMode.AUTO,
    )

    private fun loan(direction: LoanDirection) = LoanEntity(
        id = ObjectId(), groupId = ObjectId(), creatorId = 1, direction = direction, person = "Дана",
        amount = BigDecimal("12000"), lentOn = TODAY.minusDays(10), dueDate = TODAY,
    )

    @Test
    fun `recurring payment shows the day, the soon badge and the repeat`() {
        val spec = cards.recurring(payment(), TODAY.plusDays(1), "−6 990₸", RecurringStatus.TOMORROW_AUTO, "ru")

        assertThat(spec.html()).contains("class=\"date\"", "<b>24</b>", "ноя", "bdg g soon", "class=\"dot\"", "запишу сам", "мес", "−6 990₸")
        assertThat(spec.text()).contains("24 ноя 🌐 Интернет", "−6 990₸", "● завтра · запишу сам · ↻ мес")
        assertFitsWidgetLimits(spec.html())
    }

    @Test
    fun `recurring payment with a longer interval names it`() {
        val spec = cards.recurring(payment(interval = 2), TODAY, "−6 990₸", RecurringStatus.DUE_TODAY, "ru")

        assertThat(spec.text()).contains("↻ 2 мес")
    }

    @Test
    fun `a person who owes you flows into you`() {
        val spec = cards.loanDue(loan(LoanDirection.LENT), true, "12 000₸", TODAY, "ru")

        assertThat(spec.html()).contains("class=\"flow\"", "ava2 me2", "bdg g due", "сегодня", "bl a r", "12 000₸")
        assertThat(spec.text()).contains("Дана → ты Дана", "12 000₸", "⏰ сегодня")
        assertFitsWidgetLimits(spec.html())
    }

    @Test
    fun `a debt you owe flows out of you`() {
        val spec = cards.loanDue(loan(LoanDirection.BORROWED), false, "12 000₸", TODAY, "ru")

        assertThat(spec.text()).contains("ты → Дана")
    }

    @Test
    fun `debt reminder shows the group with its members`() {
        val spec = cards.debtReminder("Дана", "12 000₸", group, MEMBERS, "ru")

        assertThat(spec.html()).contains("class=\"stack\"", "напоминает про долг", group.name)
        assertThat(spec.text()).contains("ты → Дана", "12 000₸")
        assertFitsWidgetLimits(spec.html())
    }

    @Test
    fun `settlement names who paid whom`() {
        val spec = cards.debtSettled(Party("Дана"), Party("Ты", isYou = true), "5 000₸", group, MEMBERS, "ru")

        assertThat(spec.text()).contains("Долг возвращён", "5 000₸")
    }

    @Test
    fun `premium card tells the change and the date`() {
        val spec = cards.premium(SubscriptionChange.RENEWED, "23.12.2026", "ru")

        assertThat(spec.html()).contains("class=\"ico\">💎", "продлён", "до 23.12.2026")
        assertThat(spec.text()).contains("💎 Premium", "продлён · до 23.12.2026")
    }

    @Test
    fun `import card shows the source, the count and the period`() {
        val preview = ImportPreview("t", ImportSource.ZENMONEY, emptyList(), 42, TODAY.minusDays(30), TODAY, emptyMap(), emptyList())

        assertThat(cards.import(preview, "ru").text()).contains("📥 Дзен-мани", "42 операций", "24.10 – 23.11")
    }

    @Test
    fun `import card without a period asks for the columns`() {
        val preview = ImportPreview("t", null, emptyList(), 0, null, null, emptyMap(), emptyList())

        assertThat(cards.import(preview, "ru").text()).contains("Файл", "колонки выберешь в приложении")
    }

    @Test
    fun `names typed by people are escaped in the card and in the text`() {
        val spec = CardSpec(title = "<b>", lead = CardLead.Emoji("💎"))

        assertThat(spec.html()).contains("&lt;b&gt;")
        assertThat(spec.text()).contains("&lt;b&gt;")
    }
}
