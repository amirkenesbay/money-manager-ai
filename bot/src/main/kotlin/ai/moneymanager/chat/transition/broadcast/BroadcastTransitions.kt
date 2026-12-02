package ai.moneymanager.chat.transition.broadcast

import ai.moneymanager.chat.state.MoneyManagerButtonType
import ai.moneymanager.chat.state.MoneyManagerContext
import ai.moneymanager.chat.state.MoneyManagerState
import ai.moneymanager.chat.telegram.AdminService
import ai.moneymanager.chat.telegram.TelegramFileService
import ai.moneymanager.chat.telegram.broadcast.BroadcastSender
import ai.moneymanager.chat.telegram.widget.MAX_CAPTION_LENGTH
import ai.moneymanager.domain.model.broadcast.BROADCAST_LANGUAGES
import ai.moneymanager.domain.model.broadcast.BroadcastPost
import ai.moneymanager.domain.model.broadcast.BroadcastTextEntity
import ai.moneymanager.service.BroadcastService
import kz.rmr.chatmachinist.api.transition.ChatBuilder
import kz.rmr.chatmachinist.api.transition.DialogBuilder
import kz.rmr.chatmachinist.model.ActionContext
import kz.rmr.chatmachinist.model.EventType
import org.bson.types.ObjectId

private const val BROADCAST_DIALOG_NAME = "Broadcast Dialog"
private const val BROADCAST_COMMAND = "/broadcast"
private const val MAX_VIDEO_BYTES = 20_000_000
private const val VIDEO_MIME_PREFIX = "video/"
private const val VIDEO_REJECTED = "Нужен видеофайл (mp4) до 20 МБ. Пришли его файлом."
private const val VIDEO_FAILED = "Не удалось загрузить видео. Попробуй ещё раз."
private const val TEXT_TOO_LONG = "Текст длиннее $MAX_CAPTION_LENGTH символов. Сократи и пришли снова."
private const val STARTED_TEMPLATE = "🚀 Рассылка запущена: %d"

private typealias BroadcastAction = ActionContext<MoneyManagerState, MoneyManagerContext>

fun ChatBuilder<MoneyManagerState, MoneyManagerContext>.broadcastDialog(
    adminService: AdminService,
    broadcastService: BroadcastService,
    broadcastSender: BroadcastSender,
    telegramFileService: TelegramFileService,
) {
    dialog {
        name = BROADCAST_DIALOG_NAME

        startTransition(adminService, broadcastService)
        videoTransitions(adminService, broadcastService, broadcastSender, telegramFileService)
        textTransitions(adminService, broadcastService, broadcastSender)
        confirmTransitions(adminService, broadcastService, broadcastSender)
        cancelTransitions(adminService, broadcastService, telegramFileService)
    }
}

private fun DialogBuilder<MoneyManagerState, MoneyManagerContext>.startTransition(
    adminService: AdminService,
    broadcastService: BroadcastService,
) {
    transition {
        name = "$BROADCAST_DIALOG_NAME: ask for the video"
        startDialog = true

        condition {
            eventType = EventType.COMMAND
            guard { update.message?.text?.split(" ")?.firstOrNull() == BROADCAST_COMMAND && adminService.isAdmin(user.id) }
        }

        action {
            context.broadcastId = broadcastService.createDraft(chat.id).id?.toHexString()
        }

        then {
            to = MoneyManagerState.BROADCAST_VIDEO
        }
    }
}

private fun DialogBuilder<MoneyManagerState, MoneyManagerContext>.videoTransitions(
    adminService: AdminService,
    broadcastService: BroadcastService,
    broadcastSender: BroadcastSender,
    telegramFileService: TelegramFileService,
) {
    transition {
        name = "$BROADCAST_DIALOG_NAME: take the video"

        condition {
            from = MoneyManagerState.BROADCAST_VIDEO
            eventType = EventType.DOCUMENT
            guard { adminService.isAdmin(user.id) && isVideoFile() }
        }

        action {
            val bytes = telegramFileService.downloadDocument(checkNotNull(update.message?.document), MAX_VIDEO_BYTES)
            val fileId = runCatching { broadcastSender.uploadVideo(chat.id, checkNotNull(bytes)) }
                .onFailure { adminService.reply(chat.id, VIDEO_FAILED) }
                .getOrThrow()
            broadcastService.setVideo(broadcastId(), fileId)
            context.broadcastLanguage = BROADCAST_LANGUAGES.first()
        }

        then {
            to = MoneyManagerState.BROADCAST_TEXT
        }
    }

    transition {
        name = "$BROADCAST_DIALOG_NAME: reject a file that is not a video"

        condition {
            from = MoneyManagerState.BROADCAST_VIDEO
            eventTypes = listOf(EventType.DOCUMENT, EventType.TEXT)
            guard { adminService.isAdmin(user.id) && !isVideoFile() }
        }

        action {
            adminService.reply(chat.id, VIDEO_REJECTED)
        }

        then {
            to = MoneyManagerState.BROADCAST_VIDEO
            noReply = true
        }
    }
}

private fun DialogBuilder<MoneyManagerState, MoneyManagerContext>.textTransitions(
    adminService: AdminService,
    broadcastService: BroadcastService,
    broadcastSender: BroadcastSender,
) {
    transition {
        name = "$BROADCAST_DIALOG_NAME: take the text and ask for the next language"

        condition {
            from = MoneyManagerState.BROADCAST_TEXT
            eventType = EventType.TEXT
            guard { adminService.isAdmin(user.id) && fitsCaption() && !broadcastService.isLastLanguage(broadcastId()) }
        }

        action {
            context.broadcastLanguage = broadcastService.addPost(broadcastId(), post())
        }

        then {
            to = MoneyManagerState.BROADCAST_TEXT
        }
    }

    transition {
        name = "$BROADCAST_DIALOG_NAME: take the last text and show the preview"

        condition {
            from = MoneyManagerState.BROADCAST_TEXT
            eventType = EventType.TEXT
            guard { adminService.isAdmin(user.id) && fitsCaption() && broadcastService.isLastLanguage(broadcastId()) }
        }

        action {
            broadcastService.addPost(broadcastId(), post())
            broadcastSender.preview(broadcastService.find(broadcastId()))
        }

        then {
            to = MoneyManagerState.BROADCAST_CONFIRM
        }
    }

    transition {
        name = "$BROADCAST_DIALOG_NAME: reject a text that does not fit a caption"

        condition {
            from = MoneyManagerState.BROADCAST_TEXT
            eventType = EventType.TEXT
            guard { adminService.isAdmin(user.id) && !fitsCaption() }
        }

        action {
            adminService.reply(chat.id, TEXT_TOO_LONG)
        }

        then {
            to = MoneyManagerState.BROADCAST_TEXT
            noReply = true
        }
    }
}

private fun DialogBuilder<MoneyManagerState, MoneyManagerContext>.confirmTransitions(
    adminService: AdminService,
    broadcastService: BroadcastService,
    broadcastSender: BroadcastSender,
) {
    transition {
        name = "$BROADCAST_DIALOG_NAME: ask for the final confirmation"

        condition {
            from = MoneyManagerState.BROADCAST_CONFIRM
            button = MoneyManagerButtonType.BROADCAST_SEND
            guard { adminService.isAdmin(user.id) }
        }

        then {
            to = MoneyManagerState.BROADCAST_CONFIRM_FINAL
        }
    }

    transition {
        name = "$BROADCAST_DIALOG_NAME: start sending"

        condition {
            from = MoneyManagerState.BROADCAST_CONFIRM_FINAL
            button = MoneyManagerButtonType.BROADCAST_SEND_CONFIRMED
            guard { adminService.isAdmin(user.id) }
        }

        action {
            broadcastService.start(broadcastId())
            broadcastSender.start(broadcastId())
            adminService.reply(chat.id, STARTED_TEMPLATE.format(broadcastService.recipients().size))
        }

        then {
            to = MoneyManagerState.MENU
            noReply = true
        }
    }
}

private fun DialogBuilder<MoneyManagerState, MoneyManagerContext>.cancelTransitions(
    adminService: AdminService,
    broadcastService: BroadcastService,
    telegramFileService: TelegramFileService,
) {
    listOf(
        MoneyManagerState.BROADCAST_VIDEO,
        MoneyManagerState.BROADCAST_TEXT,
        MoneyManagerState.BROADCAST_CONFIRM,
        MoneyManagerState.BROADCAST_CONFIRM_FINAL,
    ).forEach { broadcastState ->
        transition {
            name = "$BROADCAST_DIALOG_NAME: cancel in ${broadcastState.name}"

            condition {
                from = broadcastState
                button = MoneyManagerButtonType.CANCEL
                guard { adminService.isAdmin(user.id) }
            }

            action {
                broadcastService.cancel(broadcastId())
                update.callbackQuery?.message?.messageId?.let { telegramFileService.deleteMessage(chat.id, it) }
            }

            then {
                to = MoneyManagerState.MENU
                noReply = true
            }
        }
    }
}

private fun BroadcastAction.broadcastId(): ObjectId = ObjectId(checkNotNull(context.broadcastId))

private fun BroadcastAction.isVideoFile(): Boolean {
    val document = update.message?.document ?: return false
    return document.mimeType?.startsWith(VIDEO_MIME_PREFIX) == true && (document.fileSize ?: 0L) <= MAX_VIDEO_BYTES
}

private fun BroadcastAction.fitsCaption(): Boolean = update.message?.text.orEmpty().length <= MAX_CAPTION_LENGTH

private fun BroadcastAction.post(): BroadcastPost {
    val message = checkNotNull(update.message)
    val entities = message.entities.orEmpty().map { BroadcastTextEntity(it.type, it.offset, it.length, it.url) }
    return BroadcastPost(message.text.orEmpty(), entities)
}
