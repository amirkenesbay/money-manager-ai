package ai.moneymanager.service.payment

import ai.moneymanager.domain.event.CardPaymentRecorded
import ai.moneymanager.domain.model.Category
import ai.moneymanager.domain.model.CategoryRule
import ai.moneymanager.domain.model.CategoryType
import ai.moneymanager.repository.FinanceOperationRepository
import ai.moneymanager.repository.PaymentHookRepository
import ai.moneymanager.repository.entity.FinanceOperationEntity
import ai.moneymanager.repository.entity.PaymentHookEntity
import ai.moneymanager.service.CategoryRuleService
import ai.moneymanager.service.CategoryService
import ai.moneymanager.service.UserInfoService
import ai.moneymanager.service.account.AccountService
import ai.moneymanager.testing.TEST_USER_ID
import ai.moneymanager.testing.anyOf
import ai.moneymanager.testing.testFinanceOperationService
import ai.moneymanager.testing.testUser
import org.assertj.core.api.Assertions.assertThat
import org.bson.types.ObjectId
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.mockito.ArgumentMatchers.anyString
import org.mockito.Mockito.mock
import org.mockito.Mockito.`when`
import java.math.BigDecimal
import java.time.Clock
import java.time.Instant
import java.time.ZoneOffset

private const val MERCHANT = "MAGNUM CASH&CARRY"

class PaymentHookServiceTest {
    private val groupId = ObjectId()
    private val groceries = Category(ObjectId(), "Продукты", "🛒", CategoryType.EXPENSE, groupId)
    private val untracked = Category(ObjectId(), "Без категории", "❔", CategoryType.EXPENSE, groupId)
    private val hooks = mutableListOf<PaymentHookEntity>()
    private val events = mutableListOf<Any>()
    private val hookRepository = mock(PaymentHookRepository::class.java)
    private val operationRepository = mock(FinanceOperationRepository::class.java)
    private val userInfoService = mock(UserInfoService::class.java)
    private val categoryService = mock(CategoryService::class.java)
    private val categoryRuleService = mock(CategoryRuleService::class.java)
    private val service = PaymentHookService(
        hookRepository, userInfoService, categoryService, categoryRuleService, mock(AccountService::class.java),
        testFinanceOperationService(operationRepository), { events.add(it) }, Clock.fixed(Instant.parse("2026-11-20T10:00:00Z"), ZoneOffset.UTC),
    )

    @BeforeEach
    fun givenUserWithGroup() {
        `when`(hookRepository.save(anyOf(PaymentHookEntity::class.java))).thenAnswer { invocation -> invocation.getArgument<PaymentHookEntity>(0).also(hooks::add) }
        `when`(hookRepository.findByTokenHash(anyString())).thenAnswer { invocation -> hooks.firstOrNull { it.tokenHash == invocation.getArgument<String>(0) } }
        `when`(operationRepository.save(anyOf(FinanceOperationEntity::class.java))).thenAnswer { invocation -> invocation.getArgument<FinanceOperationEntity>(0).copy(id = ObjectId()) }
        `when`(userInfoService.getUserInfoByTelegramId(TEST_USER_ID)).thenReturn(testUser(activeGroupId = groupId))
        `when`(categoryService.getCategoriesByGroupAndType(groupId, CategoryType.EXPENSE)).thenReturn(listOf(groceries, untracked))
        `when`(categoryService.untrackedCategory(groupId, CategoryType.EXPENSE, "ru")).thenReturn(untracked)
    }

    @Test
    fun `records a payment into the category learned for that merchant`() {
        `when`(categoryRuleService.rules(groupId)).thenReturn(listOf(CategoryRule(ObjectId(), "magnum cash carry", checkNotNull(groceries.id))))
        val token = service.issue(TEST_USER_ID)

        val result = service.record(token, CardPayment(BigDecimal("3500"), MERCHANT, null))

        val operation = (result as PaymentRecordResult.Recorded).operation
        assertThat(operation.categoryName).isEqualTo("Продукты")
        assertThat(operation.description).isEqualTo(MERCHANT)
        assertThat(events).contains(CardPaymentRecorded(groupId, TEST_USER_ID, checkNotNull(operation.id)))
    }

    @Test
    fun `puts an unknown merchant without a category and ignores the same payment sent twice`() {
        `when`(categoryRuleService.rules(groupId)).thenReturn(emptyList())
        val token = service.issue(TEST_USER_ID)

        val first = service.record(token, CardPayment(BigDecimal("990"), "Coffee Boom", null))
        val repeat = service.record(token, CardPayment(BigDecimal("990.00"), "COFFEE BOOM", null))

        assertThat((first as PaymentRecordResult.Recorded).operation.categoryName).isEqualTo("Без категории")
        assertThat(repeat).isEqualTo(PaymentRecordResult.Repeated)
    }

    @Test
    fun `refuses a token that was never issued`() {
        assertThat(service.record("not-a-token", CardPayment(BigDecimal.TEN, MERCHANT, null))).isEqualTo(PaymentRecordResult.UnknownToken)
    }
}
