package ai.moneymanager.chat.telegram

import ai.moneymanager.domain.model.startLink
import ai.moneymanager.chat.telegram.widget.NoticeCardRenderer
import ai.moneymanager.chat.telegram.widget.textOnlyWidgetSender
import ai.moneymanager.domain.event.CardPaymentRecorded
import ai.moneymanager.domain.model.CategoryType
import ai.moneymanager.metrics.MessageMetrics
import ai.moneymanager.repository.entity.FinanceOperationEntity
import ai.moneymanager.service.BudgetService
import ai.moneymanager.service.FinanceOperationService
import ai.moneymanager.service.GroupService
import ai.moneymanager.service.UserInfoService
import ai.moneymanager.service.account.AccountService
import ai.moneymanager.testing.TEST_USER_ID
import ai.moneymanager.testing.testGroup
import ai.moneymanager.testing.testLocalizationService
import ai.moneymanager.testing.testUser
import io.micrometer.core.instrument.simple.SimpleMeterRegistry
import org.assertj.core.api.Assertions.assertThat
import org.bson.types.ObjectId
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.mockito.ArgumentMatchers.any
import org.mockito.Mockito.doReturn
import org.mockito.Mockito.mock
import org.mockito.Mockito.mockingDetails
import org.mockito.Mockito.spy
import org.mockito.Mockito.`when`
import org.telegram.telegrambots.meta.api.methods.send.SendMessage
import org.telegram.telegrambots.meta.api.objects.Message
import org.telegram.telegrambots.meta.api.objects.replykeyboard.InlineKeyboardMarkup
import java.math.BigDecimal
import java.time.Clock
import java.time.LocalDate
import java.time.ZoneOffset

private const val BOT_TOKEN = "123456:TEST"
private const val BOT_NAME = "testBot"
private const val APP_URL = "https://app.example.com"
private val TODAY: LocalDate = LocalDate.of(2026, 11, 15)

class CardPaymentNotifierTest {
    private val group = testGroup()
    private val groupId = checkNotNull(group.id)
    private val operation = operation()
    private val operationId = checkNotNull(operation.id)
    private val financeOperationService = mock(FinanceOperationService::class.java)
    private val userInfoService = mock(UserInfoService::class.java)
    private val groupService = mock(GroupService::class.java)

    @BeforeEach
    fun givenPayment() {
        `when`(userInfoService.getUserInfoByTelegramId(TEST_USER_ID)).thenReturn(testUser())
        `when`(groupService.getGroup(groupId)).thenReturn(group)
        `when`(financeOperationService.getOperation(groupId, operationId)).thenReturn(operation)
    }

    @Test
    fun `offers to edit in the Mini App and to delete right under the card`() {
        val notifier = notifier(miniAppEnabled = true)

        notifier.onCardPaymentRecorded(CardPaymentRecorded(groupId, TEST_USER_ID, operationId))

        val row = (sent(notifier).single().replyMarkup as InlineKeyboardMarkup).keyboard.single()
        assertThat(row.map { it.text }).containsExactly("✏️ Изменить", "🗑 Удалить")
        assertThat(row[0].webApp.url).isEqualTo("$APP_URL?operation=${operationId.toHexString()}")
        assertThat(row[1].url).isEqualTo(startLink(BOT_NAME, undoOperationParameter(operationId)))
    }

    @Test
    fun `offers only delete while the Mini App gateway is off`() {
        val notifier = notifier(miniAppEnabled = false)

        notifier.onCardPaymentRecorded(CardPaymentRecorded(groupId, TEST_USER_ID, operationId))

        val row = (sent(notifier).single().replyMarkup as InlineKeyboardMarkup).keyboard.single()
        assertThat(row.map { it.text }).containsExactly("🗑 Удалить")
    }

    private fun notifier(miniAppEnabled: Boolean): CardPaymentNotifier {
        val localization = testLocalizationService()
        val properties = MiniAppProperties().apply {
            url = if (miniAppEnabled) APP_URL else ""
            botGateway = miniAppEnabled
        }
        val clock = Clock.fixed(TODAY.atStartOfDay().toInstant(ZoneOffset.UTC), ZoneOffset.UTC)
        val notifier = spy(
            CardPaymentNotifier(
                financeOperationService, userInfoService, groupService, mock(BudgetService::class.java), mock(AccountService::class.java),
                NoticeCardRenderer(localization, clock), textOnlyWidgetSender(), localization,
                MiniAppGateway(properties, userInfoService, localization, BOT_TOKEN), MessageMetrics(SimpleMeterRegistry()), BOT_TOKEN, BOT_NAME,
            )
        )
        doReturn(Message()).`when`(notifier).execute(any(SendMessage::class.java))
        return notifier
    }

    private fun sent(notifier: CardPaymentNotifier): List<SendMessage> =
        mockingDetails(notifier).invocations.filter { it.method.name == "execute" }.map { it.arguments.single() as SendMessage }

    private fun operation() = FinanceOperationEntity(
        id = ObjectId(), groupId = checkNotNull(group.id), creatorId = TEST_USER_ID, type = CategoryType.EXPENSE, amount = BigDecimal("3500"),
        categoryId = ObjectId(), categoryName = "Продукты", categoryIcon = "🛒", operationDate = TODAY, description = "Magnum",
    )
}
