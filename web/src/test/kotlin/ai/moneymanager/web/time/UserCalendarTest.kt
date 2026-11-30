package ai.moneymanager.web.time

import ai.moneymanager.testing.testUser
import org.assertj.core.api.Assertions.assertThat
import org.junit.jupiter.api.Test
import java.time.Clock
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneOffset

private val NOON_UTC_LAST_DAY_OF_NOVEMBER: Instant = Instant.parse("2026-11-30T12:19:00Z")

class UserCalendarTest {
    private val calendar = UserCalendar(Clock.fixed(NOON_UTC_LAST_DAY_OF_NOVEMBER, ZoneOffset.UTC))

    @Test
    fun `counts today in Almaty for a user who never shared a time zone`() {
        assertThat(calendar.today(testUser())).isEqualTo(LocalDate.of(2026, 11, 30))
    }

    @Test
    fun `counts today in the user's own time zone`() {
        assertThat(calendar.today(testUser().copy(timezone = "Pacific/Kiritimati"))).isEqualTo(LocalDate.of(2026, 12, 1))
    }

    @Test
    fun `lets a user without a time zone pick the date of the earliest zone as today at most`() {
        assertThat(calendar.latestPossibleToday(testUser())).isEqualTo(LocalDate.of(2026, 12, 1))
    }
}
