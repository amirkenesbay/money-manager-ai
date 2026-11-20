package ai.moneymanager.service.payment

import ai.moneymanager.domain.event.CardPaymentRecorded
import ai.moneymanager.domain.model.Category
import ai.moneymanager.domain.model.CategoryType
import ai.moneymanager.domain.model.OperationDraft
import ai.moneymanager.domain.model.UserInfo
import ai.moneymanager.domain.text.merchantKey
import ai.moneymanager.repository.PaymentHookRepository
import ai.moneymanager.repository.entity.FinanceOperationEntity
import ai.moneymanager.repository.entity.PaymentHookEntity
import ai.moneymanager.service.CategoryRuleService
import ai.moneymanager.service.CategoryService
import ai.moneymanager.service.FinanceOperationService
import ai.moneymanager.service.LocalizationService
import ai.moneymanager.service.UserInfoService
import ai.moneymanager.service.account.AccountService
import org.bson.types.ObjectId
import org.springframework.context.ApplicationEventPublisher
import org.springframework.stereotype.Service
import java.math.BigDecimal
import java.security.MessageDigest
import java.security.SecureRandom
import java.time.Clock
import java.time.Duration
import java.time.Instant
import java.time.LocalDate
import java.util.Base64
import java.util.concurrent.ConcurrentHashMap

const val MAX_MERCHANT_LENGTH = 100
private const val TOKEN_BYTES = 32
private const val HASH_ALGORITHM = "SHA-256"
private const val HEX_FORMAT = "%02x"
private val REPEAT_WINDOW: Duration = Duration.ofMinutes(2)

data class CardPayment(val amount: BigDecimal, val merchant: String?, val card: String?)

sealed interface PaymentRecordResult {
    data class Recorded(val operation: FinanceOperationEntity) : PaymentRecordResult
    data object Repeated : PaymentRecordResult
    data object UnknownToken : PaymentRecordResult
    data object NoGroup : PaymentRecordResult
}

@Service
class PaymentHookService(
    private val paymentHookRepository: PaymentHookRepository,
    private val userInfoService: UserInfoService,
    private val categoryService: CategoryService,
    private val categoryRuleService: CategoryRuleService,
    private val accountService: AccountService,
    private val financeOperationService: FinanceOperationService,
    private val eventPublisher: ApplicationEventPublisher,
    private val clock: Clock,
) {
    private val random = SecureRandom()
    private val recentPayments = ConcurrentHashMap<String, Instant>()

    fun isEnabled(userId: Long): Boolean = paymentHookRepository.existsByUserId(userId)

    fun issue(userId: Long): String {
        val token = ByteArray(TOKEN_BYTES).also(random::nextBytes).let { Base64.getUrlEncoder().withoutPadding().encodeToString(it) }
        paymentHookRepository.deleteByUserId(userId)
        paymentHookRepository.save(PaymentHookEntity(userId = userId, tokenHash = hashOf(token)))
        return token
    }

    fun revoke(userId: Long) = paymentHookRepository.deleteByUserId(userId)

    fun record(token: String, payment: CardPayment): PaymentRecordResult {
        val hook = paymentHookRepository.findByTokenHash(hashOf(token)) ?: return PaymentRecordResult.UnknownToken
        val user = userInfoService.getUserInfoByTelegramId(hook.userId) ?: return PaymentRecordResult.UnknownToken
        val groupId = user.activeGroupId ?: return PaymentRecordResult.NoGroup
        if (isRepeat(hook.userId, payment)) return PaymentRecordResult.Repeated
        val draft = OperationDraft(
            type = CategoryType.EXPENSE,
            amount = payment.amount,
            category = categoryFor(groupId, payment.merchant, user),
            operationDate = LocalDate.now(clock.withZone(user.zone)),
            description = payment.merchant,
            accountId = payment.card?.let { accountService.findSpoken(groupId, it) }?.id,
        )
        val operation = financeOperationService.create(groupId, hook.userId, draft)
        eventPublisher.publishEvent(CardPaymentRecorded(groupId, hook.userId, checkNotNull(operation.id)))
        return PaymentRecordResult.Recorded(operation)
    }

    private fun categoryFor(groupId: ObjectId, merchant: String?, user: UserInfo): Category {
        val categories = categoryService.getCategoriesByGroupAndType(groupId, CategoryType.EXPENSE)
        val key = merchantKey(merchant)
        val learned = key?.let { categoryRuleService.rules(groupId).firstOrNull { rule -> rule.merchantKey == it } }
            ?.let { rule -> categories.firstOrNull { it.id == rule.categoryId } }
        return learned ?: categoryService.untrackedCategory(groupId, CategoryType.EXPENSE, user.language ?: LocalizationService.FALLBACK_LANGUAGE)
    }

    private fun isRepeat(userId: Long, payment: CardPayment): Boolean {
        val now = clock.instant()
        recentPayments.entries.removeIf { it.value.isBefore(now.minus(REPEAT_WINDOW)) }
        val key = listOf(userId, payment.amount.stripTrailingZeros().toPlainString(), merchantKey(payment.merchant)).joinToString()
        return recentPayments.putIfAbsent(key, now) != null
    }

    private fun hashOf(token: String): String =
        MessageDigest.getInstance(HASH_ALGORITHM).digest(token.toByteArray()).joinToString("") { HEX_FORMAT.format(it) }
}
