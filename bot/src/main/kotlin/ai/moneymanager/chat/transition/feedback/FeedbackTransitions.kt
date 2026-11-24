package ai.moneymanager.chat.transition.feedback

import ai.moneymanager.chat.reply.feedback.FEEDBACK_TYPE_BUTTONS
import ai.moneymanager.chat.state.MoneyManagerButtonType
import ai.moneymanager.chat.state.MoneyManagerContext
import ai.moneymanager.chat.state.MoneyManagerState
import ai.moneymanager.chat.telegram.AdminService
import ai.moneymanager.chat.telegram.FeedbackNotifier
import ai.moneymanager.chat.telegram.TelegramFileService
import ai.moneymanager.chat.telegram.feedbackReplyId
import ai.moneymanager.domain.model.feedback.AttachmentKind
import ai.moneymanager.domain.model.feedback.FeedbackAttachment
import ai.moneymanager.domain.model.feedback.FeedbackDraft
import ai.moneymanager.domain.model.feedback.FeedbackLimitReachedException
import ai.moneymanager.domain.model.feedback.FeedbackSource
import ai.moneymanager.domain.model.feedback.FeedbackType
import ai.moneymanager.service.FeedbackService
import ai.moneymanager.service.UserInfoService
import kz.rmr.chatmachinist.api.transition.ChatBuilder
import kz.rmr.chatmachinist.api.transition.DialogBuilder
import kz.rmr.chatmachinist.model.ActionContext
import kz.rmr.chatmachinist.model.EventType
import org.bson.types.ObjectId
import org.telegram.telegrambots.meta.api.objects.Message
import java.time.Duration

private const val FEEDBACK_DIALOG_NAME = "Feedback Dialog"
private const val FEEDBACK_REPLY_DIALOG_NAME = "Feedback Reply Dialog"
private const val FEEDBACK_COMMAND = "/feedback"
private val ANSWER_WINDOW_MILLIS = Duration.ofMinutes(10).toMillis()

private typealias FeedbackAction = ActionContext<MoneyManagerState, MoneyManagerContext>

fun ChatBuilder<MoneyManagerState, MoneyManagerContext>.feedbackDialogs(
    userInfoService: UserInfoService,
    feedbackService: FeedbackService,
    feedbackNotifier: FeedbackNotifier,
    adminService: AdminService,
    telegramFileService: TelegramFileService,
) {
    promptDialog(
        dialogName = FEEDBACK_DIALOG_NAME,
        userInfoService = userInfoService,
        telegramFileService = telegramFileService,
        enterStates = listOf(MoneyManagerState.FEEDBACK_ENTER, MoneyManagerState.FEEDBACK_TYPED_ENTER),
        sentState = MoneyManagerState.FEEDBACK_SENT,
        answerEvents = listOf(EventType.TEXT, EventType.PHOTO),
        startsWhen = { update.message?.text?.split(" ")?.firstOrNull() == FEEDBACK_COMMAND },
        onStart = { context.feedbackType = null },
        onAnswer = { saveBotFeedback(feedbackService) },
        extraTransitions = { feedbackTypeTransitions() },
    )
    promptDialog(
        dialogName = FEEDBACK_REPLY_DIALOG_NAME,
        userInfoService = userInfoService,
        telegramFileService = telegramFileService,
        enterStates = listOf(MoneyManagerState.FEEDBACK_REPLY_ENTER),
        sentState = MoneyManagerState.FEEDBACK_REPLY_SENT,
        answerEvents = listOf(EventType.TEXT),
        startsWhen = { feedbackReplyId(update.message?.text) != null && adminService.isAdmin(user.id) },
        onStart = {
            context.feedbackReplyTarget = checkNotNull(feedbackReplyId(update.message?.text)).toHexString()
            update.message?.messageId?.let { telegramFileService.deleteMessage(chat.id, it) }
        },
        onAnswer = { context.feedbackReplyDelivered = feedbackNotifier.answer(ObjectId(checkNotNull(context.feedbackReplyTarget)), checkNotNull(update.message?.text)) },
    )
}

private fun ChatBuilder<MoneyManagerState, MoneyManagerContext>.promptDialog(
    dialogName: String,
    userInfoService: UserInfoService,
    telegramFileService: TelegramFileService,
    enterStates: List<MoneyManagerState>,
    sentState: MoneyManagerState,
    answerEvents: List<EventType>,
    startsWhen: FeedbackAction.() -> Boolean,
    onStart: FeedbackAction.() -> Unit,
    onAnswer: FeedbackAction.() -> Unit,
    extraTransitions: DialogBuilder<MoneyManagerState, MoneyManagerContext>.() -> Unit = {},
) {
    dialog {
        name = dialogName

        transition {
            name = "$dialogName: ask for a message"
            startDialog = true

            condition {
                eventType = EventType.COMMAND
                guard { startsWhen() }
            }

            action {
                context.userInfo = userInfoService.getUserInfoByTelegramId(user.id)
                context.feedbackPromptedAtMillis = System.currentTimeMillis()
                onStart()
            }

            then {
                to = enterStates.first()
            }
        }

        extraTransitions()

        enterStates.forEach { enterState ->
            transition {
                name = "$dialogName: take the message in ${enterState.name}"

                condition {
                    from = enterState
                    eventTypes = answerEvents
                    guard { isStillAnswering() }
                }

                action {
                    onAnswer()
                }

                then {
                    to = sentState
                }
            }

            transition {
                name = "$dialogName: cancel in ${enterState.name}"

                condition {
                    from = enterState
                    button = MoneyManagerButtonType.CANCEL
                }

                action {
                    update.callbackQuery?.message?.messageId?.let { telegramFileService.deleteMessage(chat.id, it) }
                }

                then {
                    to = MoneyManagerState.MENU
                    noReply = true
                }
            }
        }
    }
}

private fun DialogBuilder<MoneyManagerState, MoneyManagerContext>.feedbackTypeTransitions() {
    FEEDBACK_TYPE_BUTTONS.forEach { (feedbackType, buttonType) ->
        transition {
            name = "$FEEDBACK_DIALOG_NAME: choose ${feedbackType.name.lowercase()}"

            condition {
                from = MoneyManagerState.FEEDBACK_ENTER
                button = buttonType
                guard { isStillAnswering() }
            }

            action {
                context.feedbackType = feedbackType
            }

            then {
                to = MoneyManagerState.FEEDBACK_TYPED_ENTER
            }
        }
    }
}

private fun FeedbackAction.isStillAnswering(): Boolean {
    val promptedAt = context.feedbackPromptedAtMillis ?: return false
    return System.currentTimeMillis() - promptedAt <= ANSWER_WINDOW_MILLIS
}

private fun FeedbackAction.saveBotFeedback(feedbackService: FeedbackService) {
    try {
        feedbackService.submit(botFeedbackDraft(user.id, user.isPremium == true, checkNotNull(update.message), context.feedbackType))
    } catch (limit: FeedbackLimitReachedException) {
        context.feedbackLimit = limit.limit
    }
}

internal fun botFeedbackDraft(userId: Long, isPremium: Boolean, message: Message, type: FeedbackType?): FeedbackDraft {
    val photos = message.photo.orEmpty().lastOrNull()?.let { listOf(FeedbackAttachment(AttachmentKind.PHOTO, it.fileId)) }.orEmpty()
    return FeedbackDraft(userId, type, message.text ?: message.caption, FeedbackSource.BOT, isPremium, photos)
}
