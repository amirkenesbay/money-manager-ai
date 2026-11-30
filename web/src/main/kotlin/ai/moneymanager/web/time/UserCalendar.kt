package ai.moneymanager.web.time

import ai.moneymanager.domain.model.FALLBACK_TIMEZONE
import ai.moneymanager.domain.model.UserInfo
import org.springframework.stereotype.Component
import java.time.Clock
import java.time.LocalDate
import java.time.ZoneId
import java.time.ZoneOffset

private val FALLBACK_ZONE: ZoneId = ZoneId.of(FALLBACK_TIMEZONE)
private val EARLIEST_ZONE_ON_EARTH: ZoneId = ZoneOffset.MAX

@Component
class UserCalendar(
    private val clock: Clock,
) {
    fun today(user: UserInfo): LocalDate = dateIn(knownZone(user) ?: FALLBACK_ZONE)

    fun latestPossibleToday(user: UserInfo): LocalDate = dateIn(knownZone(user) ?: EARLIEST_ZONE_ON_EARTH)

    private fun dateIn(zone: ZoneId): LocalDate = LocalDate.now(clock.withZone(zone))

    private fun knownZone(user: UserInfo): ZoneId? = user.timezone?.let { runCatching { ZoneId.of(it) }.getOrNull() }
}
