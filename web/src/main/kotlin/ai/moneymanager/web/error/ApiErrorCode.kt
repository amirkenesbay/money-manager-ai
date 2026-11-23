package ai.moneymanager.web.error

import org.springframework.http.HttpStatus

const val API_ERROR_KEY_PREFIX = "api.error."

enum class ApiErrorCode(val status: HttpStatus) {
    BAD_REQUEST(HttpStatus.BAD_REQUEST),
    UNAUTHORIZED(HttpStatus.UNAUTHORIZED),
    FORBIDDEN(HttpStatus.FORBIDDEN),
    USER_BLOCKED(HttpStatus.FORBIDDEN),
    NOT_FOUND(HttpStatus.NOT_FOUND),
    CATEGORY_DUPLICATE(HttpStatus.CONFLICT),
    CATEGORY_LIMIT_REACHED(HttpStatus.UNPROCESSABLE_CONTENT),
    GROUP_DUPLICATE(HttpStatus.CONFLICT),
    AI_LIMIT_REACHED(HttpStatus.TOO_MANY_REQUESTS),
    AI_BUSY(HttpStatus.SERVICE_UNAVAILABLE),
    AI_UNAVAILABLE(HttpStatus.SERVICE_UNAVAILABLE),
    REMINDER_TOO_SOON(HttpStatus.TOO_MANY_REQUESTS),
    FEEDBACK_LIMIT_REACHED(HttpStatus.TOO_MANY_REQUESTS),
    INTERNAL_ERROR(HttpStatus.INTERNAL_SERVER_ERROR);

    val messageKey: String get() = API_ERROR_KEY_PREFIX + name.lowercase()
}
