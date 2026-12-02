package ai.moneymanager.chat.telegram

import org.telegram.telegrambots.meta.exceptions.TelegramApiRequestException

private const val BOT_BLOCKED_STATUS = 403
private const val TOO_MANY_REQUESTS_STATUS = 429

fun Throwable.isBotBlocked(): Boolean = this is TelegramApiRequestException && errorCode == BOT_BLOCKED_STATUS

fun Throwable.retryAfterSeconds(): Int? =
    (this as? TelegramApiRequestException)?.takeIf { it.errorCode == TOO_MANY_REQUESTS_STATUS }?.parameters?.retryAfter
