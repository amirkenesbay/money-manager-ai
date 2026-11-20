package ai.moneymanager.service

import ai.moneymanager.repository.AiQuotaWindowRepository
import ai.moneymanager.repository.AiRateLimitRepository
import ai.moneymanager.repository.entity.AiQuotaWindowEntity
import ai.moneymanager.repository.entity.AiRateLimitEntity
import ai.moneymanager.testing.TEST_FREE_AI_REQUESTS_PER_WINDOW
import ai.moneymanager.testing.TEST_FREE_AI_WINDOW_DAYS
import ai.moneymanager.testing.TEST_PAID_AI_REQUESTS_PER_DAY
import ai.moneymanager.testing.testSubscriptionLimits
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.mockito.ArgumentMatchers.anyLong
import org.mockito.Mockito.any
import org.mockito.Mockito.mock
import org.mockito.Mockito.`when`
import java.time.Clock
import java.time.Duration
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.time.ZoneOffset

private const val USER_ID = 42L
private const val OTHER_USER_ID = 43L
private const val RUSSIAN = "ru"
private val FIRST_REQUEST: Instant = Instant.parse("2026-11-20T10:00:00Z")
private val WINDOW_LENGTH: Duration = Duration.ofDays(TEST_FREE_AI_WINDOW_DAYS)

private class MutableClock(var current: Instant) : Clock() {
    override fun getZone(): ZoneId = ZoneOffset.UTC
    override fun withZone(zone: ZoneId): Clock = this
    override fun instant(): Instant = current
}

class AiRateLimitServiceTest {
    private val clock = MutableClock(FIRST_REQUEST)
    private val windows = mutableMapOf<Long, AiQuotaWindowEntity>()
    private val dailyCounts = mutableMapOf<Pair<Long, LocalDate>, Int>()
    private val windowRepository = mock(AiQuotaWindowRepository::class.java)
    private val dailyRepository = mock(AiRateLimitRepository::class.java)
    private val service = AiRateLimitService(dailyRepository, windowRepository, testSubscriptionLimits(), clock)

    @BeforeEach
    fun givenInMemoryRepositories() {
        `when`(windowRepository.consume(anyLong(), any(Instant::class.java) ?: Instant.EPOCH, any(Duration::class.java) ?: Duration.ZERO)).thenAnswer {
            val userId = it.getArgument<Long>(0)
            val now = it.getArgument<Instant>(1)
            val open = windows[userId]?.takeIf { window -> !window.windowStart.isBefore(now.minus(it.getArgument<Duration>(2))) }
            (open?.copy(count = open.count + 1) ?: AiQuotaWindowEntity(telegramUserId = userId, windowStart = now, count = 1)).also { next -> windows[userId] = next }
        }
        `when`(dailyRepository.incrementAndGet(anyLong(), any(LocalDate::class.java) ?: LocalDate.MIN)).thenAnswer {
            val key = it.getArgument<Long>(0) to it.getArgument<LocalDate>(1)
            val count = (dailyCounts[key] ?: 0) + 1
            dailyCounts[key] = count
            AiRateLimitEntity(telegramUserId = key.first, date = key.second, count = count)
        }
    }

    @Test
    fun `a free user gets the window quota and is then stopped until the window ends`() {
        repeat(TEST_FREE_AI_REQUESTS_PER_WINDOW) { assertThat(free()).isEqualTo(AiRateLimitResult.Allowed) }

        val exceeded = free() as AiRateLimitResult.Exceeded

        assertThat(exceeded.paid).isFalse()
        assertThat(exceeded.limit).isEqualTo(TEST_FREE_AI_REQUESTS_PER_WINDOW)
        assertThat(exceeded.paidDailyLimit).isEqualTo(TEST_PAID_AI_REQUESTS_PER_DAY)
        assertThat(exceeded.resetDate).isEqualTo(LocalDate.of(2026, 12, 4))
        assertThat(exceeded.messageArgs(RUSSIAN)).containsExactly("4 декабря", TEST_PAID_AI_REQUESTS_PER_DAY)
    }

    @Test
    fun `the window starts at the first request, not at registration`() {
        clock.current = FIRST_REQUEST.plus(Duration.ofDays(5))
        repeat(TEST_FREE_AI_REQUESTS_PER_WINDOW) { free() }

        val exceeded = free() as AiRateLimitResult.Exceeded

        assertThat(windows.getValue(USER_ID).windowStart).isEqualTo(clock.current)
        assertThat(exceeded.resetDate).isEqualTo(LocalDate.of(2026, 12, 9))
    }

    @Test
    fun `a new window opens with the first request after the old one ended`() {
        repeat(TEST_FREE_AI_REQUESTS_PER_WINDOW) { free() }

        clock.current = FIRST_REQUEST.plus(WINDOW_LENGTH)
        assertThat(free()).isInstanceOf(AiRateLimitResult.Exceeded::class.java)

        clock.current = FIRST_REQUEST.plus(WINDOW_LENGTH).plusSeconds(1)
        repeat(TEST_FREE_AI_REQUESTS_PER_WINDOW) { assertThat(free()).isEqualTo(AiRateLimitResult.Allowed) }
        assertThat(free()).isInstanceOf(AiRateLimitResult.Exceeded::class.java)
        assertThat(windows.getValue(USER_ID).windowStart).isEqualTo(clock.current)
    }

    @Test
    fun `every user has their own window`() {
        repeat(TEST_FREE_AI_REQUESTS_PER_WINDOW) { free() }

        assertThat(service.tryConsume(OTHER_USER_ID, hasPaidSubscription = false)).isEqualTo(AiRateLimitResult.Allowed)
    }

    @Test
    fun `a paid user gets the daily quota, then waits for tomorrow, and it renews the next day`() {
        repeat(TEST_PAID_AI_REQUESTS_PER_DAY) { assertThat(paid()).isEqualTo(AiRateLimitResult.Allowed) }

        val exceeded = paid() as AiRateLimitResult.Exceeded

        assertThat(exceeded.paid).isTrue()
        assertThat(exceeded.limit).isEqualTo(TEST_PAID_AI_REQUESTS_PER_DAY)
        assertThat(exceeded.resetDate).isEqualTo(LocalDate.of(2026, 11, 21))
        assertThat(exceeded.messageArgs(RUSSIAN)).containsExactly(TEST_PAID_AI_REQUESTS_PER_DAY)

        clock.current = FIRST_REQUEST.plus(Duration.ofDays(1))
        assertThat(paid()).isEqualTo(AiRateLimitResult.Allowed)
    }

    @Test
    fun `a paid user's requests never touch the free window`() {
        repeat(TEST_PAID_AI_REQUESTS_PER_DAY) { paid() }

        assertThat(windows).isEmpty()
    }

    private fun free() = service.tryConsume(USER_ID, hasPaidSubscription = false)

    private fun paid() = service.tryConsume(USER_ID, hasPaidSubscription = true)
}
