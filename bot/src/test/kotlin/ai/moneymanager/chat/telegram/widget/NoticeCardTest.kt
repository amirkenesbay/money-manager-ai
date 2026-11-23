package ai.moneymanager.chat.telegram.widget

import ai.moneymanager.domain.event.OperationChange
import ai.moneymanager.domain.model.Budget
import ai.moneymanager.domain.model.BudgetThreshold
import ai.moneymanager.domain.model.Category
import ai.moneymanager.domain.model.CategoryType
import ai.moneymanager.domain.model.MonthPeriod
import ai.moneymanager.domain.model.account.AccountColor
import ai.moneymanager.domain.model.account.AccountKind
import ai.moneymanager.domain.model.account.AccountLimit
import ai.moneymanager.repository.entity.AccountEntity
import ai.moneymanager.repository.entity.FinanceOperationEntity
import ai.moneymanager.testing.testGroup
import ai.moneymanager.testing.testLocalizationService
import org.assertj.core.api.Assertions.assertThat
import org.bson.types.ObjectId
import org.junit.jupiter.api.Test
import java.math.BigDecimal
import java.time.Clock
import java.time.LocalDate
import java.time.YearMonth
import java.time.ZoneOffset

private val TODAY: LocalDate = LocalDate.of(2026, 11, 11)
private val MEMBERS = listOf("Dana", "Аня")

class NoticeCardTest {
    private val renderer = NoticeCardRenderer(testLocalizationService(), Clock.fixed(TODAY.atStartOfDay().toInstant(ZoneOffset.UTC), ZoneOffset.UTC))
    private val group = testGroup()
    private val food = Category(ObjectId(), "Еда", "🍔", CategoryType.EXPENSE, ObjectId())
    private val period = MonthPeriod(YearMonth.of(2026, 11), LocalDate.of(2026, 11, 1), LocalDate.of(2026, 11, 30))

    private fun operation(amount: String, categoryId: ObjectId = food.id!!, name: String = "Еда", description: String? = null) = FinanceOperationEntity(
        id = ObjectId(), groupId = ObjectId(), creatorId = 1, type = CategoryType.EXPENSE, amount = BigDecimal(amount),
        categoryId = categoryId, categoryName = name, categoryIcon = "🍔", operationDate = TODAY, description = description,
    )

    @Test
    fun `budget card shows what is left per day and shows the ring`() {
        val html = renderer.budget(Budget(food, BigDecimal("40000"), BigDecimal("36800"), period), BudgetThreshold.NEAR, group, "ru").html()

        assertThat(html).contains("🍔", "Еда", "3 200₸", "из 40 000₸", "по 160₸ в день", "stroke-dasharray=\"323 352\"").doesNotContain("stroke:var(--neg)", "bl a r")
        assertFitsWidgetLimits(html)
    }

    @Test
    fun `budget card over the limit shows the overspend`() {
        val html = renderer.budget(Budget(food, BigDecimal("40000"), BigDecimal("43200"), period), BudgetThreshold.OVER, group, "ru").html()

        assertThat(html).contains("bl a r", "+3 200₸", "сверх лимита 40 000₸", "stroke:var(--neg)")
    }

    @Test
    fun `new category card shows who added it with the icon and name`() {
        val html = renderer.categoryCreated("Dana", group, MEMBERS, "💐", "Далия", "ru").html()

        assertThat(html).contains(">D</span>", "Dana", "class=\"ico\">💐", "Новая категория", "Далия", "Семья")
        assertFitsWidgetLimits(html)
    }

    @Test
    fun `one added operation shows the amount, category and its budget`() {
        val budget = Budget(food, BigDecimal("50000"), BigDecimal("32400"), period)
        val html = renderer.added(listOf(OperationChange.Added(operation("3180"))), "Dana", group, MEMBERS, listOf(budget), emptyMap(), "ru")!!.html()

        assertThat(html).contains("−3 180₸", "🍔 Еда", "class=\"was\" style=\"width:58.4%\"", "class=\"now\" style=\"width:6.4%\"", "17 600₸")
    }

    @Test
    fun `one added operation without a budget shows no budget line`() {
        val html = renderer.added(listOf(OperationChange.Added(operation("3180"))), "Dana", group, MEMBERS, emptyList(), emptyMap(), "ru")!!.html()

        assertThat(html).doesNotContain("imp g")
    }

    @Test
    fun `several added operations are listed`() {
        val html = renderer.added(listOf(OperationChange.Added(operation("12400")), OperationChange.Added(operation("2000", name = "Такси"))), "Dana", group, MEMBERS, emptyList(), emptyMap(), "ru")!!.html()

        assertThat(html).contains("🍔 Еда", "−12 400₸", "🍔 Такси", "−2 000₸")
    }

    @Test
    fun `one added operation over its budget turns the bar red`() {
        val budget = Budget(food, BigDecimal("30000"), BigDecimal("32400"), period)
        val html = renderer.added(listOf(OperationChange.Added(operation("3180"))), "Dana", group, MEMBERS, listOf(budget), emptyMap(), "ru")!!.html()

        assertThat(html).contains("was o", "now o", "+2 400₸")
    }

    @Test
    fun `account limit card puts the bank mark in the header`() {
        val account = AccountEntity(id = ObjectId(), groupId = group.id!!, name = "Kaspi Gold", bank = "Kaspi", kind = AccountKind.CARD, color = AccountColor.RED)
        val limit = AccountLimit(account, BigDecimal("100000"), BigDecimal("85000"), period)
        val html = renderer.accountLimit(limit, BudgetThreshold.NEAR, group, "ru").html()

        assertThat(html).contains("ico bk", "--t:#e2483a", ">K</span>", "Kaspi Gold", "15 000₸", "85%")
        assertFitsWidgetLimits(html)
    }

    @Test
    fun `card payment shows the pay badge, the account mark and the budget bar`() {
        val account = AccountEntity(id = ObjectId(), groupId = group.id!!, name = "Kaspi Gold", bank = "Kaspi", kind = AccountKind.CARD, color = AccountColor.RED)
        val budget = Budget(food, BigDecimal("50000"), BigDecimal("32400"), period)
        val spec = renderer.cardPayment(operation("3180", description = "Magnum"), group, listOf(budget), account, "ru")

        assertThat(spec.html()).contains("Magnum", "Apple Pay", "lg bk", "Kaspi Gold", "−3 180₸", "class=\"was\"")
        assertThat(spec.text()).contains("🍔 Magnum", "Apple Pay · Kaspi Gold", "Бюджет: 17 600₸")
        assertFitsWidgetLimits(spec.html())
    }

    @Test
    fun `edits and deletions stay as text`() {
        assertThat(renderer.added(listOf(OperationChange.Deleted(operation("12400"))), "Dana", group, MEMBERS, emptyList(), emptyMap(), "ru")).isNull()
    }

    @Test
    fun `escapes names typed by people`() {
        assertThat(renderer.categoryCreated("<b>", group, MEMBERS, "💐", "<i>", "ru").html()).contains("&lt;b&gt;", "&lt;i&gt;")
    }
}
