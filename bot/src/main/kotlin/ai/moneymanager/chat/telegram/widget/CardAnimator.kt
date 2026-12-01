package ai.moneymanager.chat.telegram.widget

import com.microsoft.playwright.Browser
import com.microsoft.playwright.BrowserType
import com.microsoft.playwright.Page
import com.microsoft.playwright.Playwright
import com.microsoft.playwright.options.ColorScheme
import com.microsoft.playwright.options.ScreenshotType
import jakarta.annotation.PreDestroy
import org.jcodec.api.awt.AWTSequenceEncoder
import org.jcodec.common.io.NIOUtils
import org.jcodec.common.model.Rational
import org.slf4j.LoggerFactory
import org.springframework.stereotype.Component
import java.awt.image.BufferedImage
import java.io.ByteArrayInputStream
import java.nio.file.Files
import javax.imageio.ImageIO

private const val TEMP_PREFIX = "card-"
private const val TEMP_SUFFIX = ".mp4"
private const val FPS = 15
private const val DURATION_MS = 2000
private const val JPEG_QUALITY = 90
private const val MS_PER_SECOND = 1000
private const val VIEWPORT_WIDTH = 400
private const val VIEWPORT_HEIGHT = 800
private const val DEVICE_SCALE_FACTOR = 2.0
private const val CARD_SELECTOR = ".w"
private const val PAGE_STYLE = "<style>html,body{margin:0;background:#1c1c1e}</style>"
private const val SEEK_SCRIPT = "t => document.getAnimations().forEach(a => { a.pause(); a.currentTime = t })"
private val BROWSER_ARGS = listOf("--no-sandbox", "--disable-dev-shm-usage")

@Component
class CardAnimator {
    private val log = LoggerFactory.getLogger(javaClass)
    private var playwright: Playwright? = null
    private var browser: Browser? = null

    @Synchronized
    fun render(html: String): ByteArray? =
        runCatching { encode(capture(html)) }
            .onFailure {
                log.warn("Card animation render failed: {}", it.message)
                closeBrowser()
            }
            .getOrNull()

    @PreDestroy
    @Synchronized
    fun closeBrowser() {
        runCatching { browser?.close() }
        runCatching { playwright?.close() }
        browser = null
        playwright = null
    }

    private fun browser(): Browser = browser ?: launchBrowser().also { browser = it }

    private fun launchBrowser(): Browser {
        val created = Playwright.create().also { playwright = it }
        return created.chromium().launch(BrowserType.LaunchOptions().setArgs(BROWSER_ARGS))
    }

    private fun capture(html: String): List<BufferedImage> {
        val context = browser().newContext(
            Browser.NewContextOptions()
                .setViewportSize(VIEWPORT_WIDTH, VIEWPORT_HEIGHT)
                .setDeviceScaleFactor(DEVICE_SCALE_FACTOR)
                .setColorScheme(ColorScheme.DARK),
        )
        return context.use {
            val page = it.newPage()
            page.setContent(PAGE_STYLE + html)
            val shot = frameShot(page)
            (0 until FPS * DURATION_MS / MS_PER_SECOND).map { frame -> frameImage(page, shot, frame) }
        }
    }

    private fun frameShot(page: Page): Page.ScreenshotOptions {
        val box = requireNotNull(page.locator(CARD_SELECTOR).boundingBox())
        return Page.ScreenshotOptions().setType(ScreenshotType.JPEG).setQuality(JPEG_QUALITY).setClip(box.x, box.y, box.width, box.height)
    }

    private fun frameImage(page: Page, shot: Page.ScreenshotOptions, frame: Int): BufferedImage {
        page.evaluate(SEEK_SCRIPT, frame * MS_PER_SECOND / FPS)
        return evenSized(ImageIO.read(ByteArrayInputStream(page.screenshot(shot))))
    }

    private fun evenSized(image: BufferedImage): BufferedImage =
        image.getSubimage(0, 0, image.width and 1.inv(), image.height and 1.inv())

    private fun encode(frames: List<BufferedImage>): ByteArray {
        val file = Files.createTempFile(TEMP_PREFIX, TEMP_SUFFIX)
        try {
            NIOUtils.writableChannel(file.toFile()).use { channel ->
                val encoder = AWTSequenceEncoder(channel, Rational.R(FPS, 1))
                frames.forEach(encoder::encodeImage)
                encoder.finish()
            }
            return Files.readAllBytes(file)
        } finally {
            Files.deleteIfExists(file)
        }
    }
}
