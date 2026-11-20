package ai.moneymanager.chat.reply.settings

import ai.moneymanager.domain.model.PREMIUM_SUBSCRIBE_LINK
import ai.moneymanager.chat.state.MoneyManagerButtonType
import ai.moneymanager.chat.state.MoneyManagerContext
import ai.moneymanager.chat.state.MoneyManagerState
import ai.moneymanager.service.LocalizationService
import ai.moneymanager.service.SubscriptionLimitsService
import kz.rmr.chatmachinist.api.reply.ParseMode
import kz.rmr.chatmachinist.api.reply.RepliesBuilder

fun RepliesBuilder<MoneyManagerState, MoneyManagerContext>.proInfoReply(
    localizationService: LocalizationService,
    subscriptionLimitsService: SubscriptionLimitsService
) {
    reply {
        state = MoneyManagerState.PRO_INFO

        message {
            parseMode = ParseMode.HTML
            val lang = context.userInfo?.language

            val title = localizationService.t("pro.info.title", lang)
            val body = localizationService.t(
                "pro.info.body", lang,
                subscriptionLimitsService.paidAiRequestsPerDay, subscriptionLimitsService.freeAiRequestsPerWindow, subscriptionLimitsService.freeAiWindowDays
            )
            val note = localizationService.t("pro.info.activation_note", lang)

            text = "$title\n\n$body\n\n$note"

            keyboard {
                buttonRow {
                    button {
                        text = localizationService.t("pro.info.button.subscribe", lang)
                        type = MoneyManagerButtonType.SUBSCRIBE_PRO_LINK
                        link = PREMIUM_SUBSCRIBE_LINK
                    }
                }
            }
        }
    }
}
