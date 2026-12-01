package ai.moneymanager.chat.telegram.widget

import ai.moneymanager.domain.model.Digest
import ai.moneymanager.domain.model.DigestKind
import ai.moneymanager.domain.model.DigestPeriod
import ai.moneymanager.domain.model.MonthLeft
import ai.moneymanager.domain.model.report.CategoryTotal
import ai.moneymanager.testing.testGroup
import ai.moneymanager.testing.testLocalizationService
import org.junit.jupiter.api.Tag
import org.junit.jupiter.api.Test
import java.io.File
import java.math.BigDecimal
import java.time.LocalDate
import java.time.YearMonth

private const val OUTPUT_PROPERTY = "cardAnimator.output"
private const val DEFAULT_OUTPUT = "build/jvm-card.mp4"
private val DAY: LocalDate = LocalDate.of(2026, 11, 10)

@Tag("manual")
class CardAnimatorManualTest {
    @Test
    fun `renders a digest card into an mp4 file`() {
        val digest = Digest(
            DigestPeriod(DigestKind.DAY, DAY, DAY), testGroup(), BigDecimal("8400"), BigDecimal.ZERO, 2,
            listOf(CategoryTotal("🛒", "Продукты", BigDecimal("4200")), CategoryTotal("🚕", "Такси", BigDecimal("2000"))),
            null, emptyList(), MonthLeft(YearMonth.of(2026, 11), BigDecimal("246000"), 20),
        )
        val html = DigestCardRenderer(testLocalizationService()).spec(digest, "ru").html()
        val animator = CardAnimator()

        repeat(2) {
            val started = System.nanoTime()
            val video = requireNotNull(animator.render(html)) { "render returned null" }
            println("render ${(System.nanoTime() - started) / 1_000_000} ms, ${video.size} bytes")
            File(System.getProperty(OUTPUT_PROPERTY, DEFAULT_OUTPUT)).writeBytes(video)
        }
        animator.closeBrowser()
    }
}
