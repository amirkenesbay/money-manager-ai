package ai.moneymanager.chat.config

import ai.moneymanager.chat.reply.ai.aiConfirmBatchReply
import ai.moneymanager.chat.reply.ai.aiConfirmReply
import ai.moneymanager.chat.reply.ai.aiModeReply
import ai.moneymanager.chat.reply.ai.aiResultReply
import ai.moneymanager.chat.reply.ai.aiTransactionPickCategoryAllReply
import ai.moneymanager.chat.reply.ai.aiTransactionPickCategoryReply
import ai.moneymanager.chat.reply.category.*
import ai.moneymanager.chat.reply.broadcast.broadcastReplies
import ai.moneymanager.chat.reply.feedback.feedbackReplies
import ai.moneymanager.chat.reply.finance.financeManagementReply
import ai.moneymanager.chat.reply.finance.financeOperationSavedReply
import ai.moneymanager.chat.reply.finance.financeHistoryReply
import ai.moneymanager.chat.reply.finance.financeReportMenuReply
import ai.moneymanager.chat.reply.finance.financeReportComparisonReply
import ai.moneymanager.chat.reply.finance.financeReportAnalyticsReply
import ai.moneymanager.chat.reply.finance.financeReportMembersReply
import ai.moneymanager.chat.reply.finance.financeReportCategorySelectReply
import ai.moneymanager.chat.reply.finance.financeReportCategoryViewReply
import ai.moneymanager.chat.reply.finance.financeHistorySelectStartDateReply
import ai.moneymanager.chat.reply.finance.financeHistorySelectEndDateReply
import ai.moneymanager.chat.reply.finance.financeHistoryCalendarReply
import ai.moneymanager.chat.reply.finance.financeHistorySelectYearReply
import ai.moneymanager.chat.reply.finance.financeHistorySelectMonthReply
import ai.moneymanager.chat.reply.finance.financeCalendarReply
import ai.moneymanager.chat.reply.finance.financeEnterAmountReply
import ai.moneymanager.chat.reply.finance.financeEnterCommentReply
import ai.moneymanager.chat.reply.finance.financeNoCategoriesWarningReply
import ai.moneymanager.chat.reply.finance.financeSelectCategoryReply
import ai.moneymanager.chat.reply.finance.financeSelectDateReply
import ai.moneymanager.chat.reply.finance.financeSelectMonthReply
import ai.moneymanager.chat.reply.finance.financeSelectYearReply
import ai.moneymanager.chat.reply.finance.operationListReply
import ai.moneymanager.chat.reply.finance.operationActionsReply
import ai.moneymanager.chat.reply.finance.operationEditAmountReply
import ai.moneymanager.chat.reply.finance.operationEditSelectTypeReply
import ai.moneymanager.chat.reply.finance.operationEditSelectCategoryReply
import ai.moneymanager.chat.reply.finance.operationEditDateReply
import ai.moneymanager.chat.reply.finance.operationEditCommentReply
import ai.moneymanager.chat.reply.finance.operationDeleteConfirmReply
import ai.moneymanager.chat.reply.group.*
import ai.moneymanager.chat.reply.money.balanceOnboardingEnterAmountReply
import ai.moneymanager.chat.reply.money.balanceOnboardingPromptReply
import ai.moneymanager.chat.reply.money.balanceViewReply
import ai.moneymanager.chat.reply.money.menuReply
import ai.moneymanager.chat.reply.notification.*
import ai.moneymanager.chat.reply.nlp.nlpConfirmCreateGroupReply
import ai.moneymanager.chat.reply.nlp.nlpConfirmDeleteGroupReply
import ai.moneymanager.chat.reply.nlp.nlpResponseReply
import ai.moneymanager.chat.reply.settings.currencySelectReply
import ai.moneymanager.chat.reply.settings.languageSelectReply
import ai.moneymanager.chat.reply.settings.proInfoReply
import ai.moneymanager.chat.reply.settings.settingsReply
import ai.moneymanager.chat.reply.settings.subscriptionViewReply
import ai.moneymanager.chat.state.MoneyManagerContext
import ai.moneymanager.chat.state.MoneyManagerState
import ai.moneymanager.service.BroadcastService
import ai.moneymanager.service.FinanceHistoryService
import ai.moneymanager.service.GroupService
import ai.moneymanager.service.LocalizationService
import ai.moneymanager.service.SubscriptionLimitsService
import kz.rmr.chatmachinist.api.reply.RepliesBuilder
import kz.rmr.chatmachinist.api.reply.replies
import org.springframework.beans.factory.annotation.Value
import org.springframework.context.annotation.Bean
import org.springframework.context.annotation.Configuration

@Configuration
class MoneyManagerReplyConfig {
    @Bean
    fun replyBuilder(
        financeHistoryService: FinanceHistoryService,
        localizationService: LocalizationService,
        groupService: GroupService,
        broadcastService: BroadcastService,
        subscriptionLimitsService: SubscriptionLimitsService,
        @Value("\${chat-machinist.bot.name}") botUsername: String
    ): RepliesBuilder<MoneyManagerState, MoneyManagerContext> {
        return replies {
            chatName = "Money Manager Chat"

            menuReply(localizationService)

            settingsReply(localizationService)
            languageSelectReply(localizationService)
            currencySelectReply(localizationService)
            subscriptionViewReply(localizationService, subscriptionLimitsService)
            proInfoReply(localizationService, subscriptionLimitsService)

            balanceOnboardingPromptReply(localizationService)
            balanceOnboardingEnterAmountReply(localizationService)
            balanceViewReply(localizationService)

            financeManagementReply(financeHistoryService, groupService, localizationService)
            financeSelectCategoryReply(localizationService)
            financeNoCategoriesWarningReply(localizationService)
            financeEnterAmountReply(localizationService)
            financeEnterCommentReply(localizationService)
            financeSelectDateReply(localizationService)
            financeCalendarReply(localizationService)
            financeSelectYearReply(localizationService)
            financeSelectMonthReply(localizationService)
            financeOperationSavedReply(localizationService)

            financeReportMenuReply(localizationService)
            financeReportComparisonReply(localizationService)
            financeReportAnalyticsReply(localizationService)
            financeReportMembersReply(localizationService)
            financeReportCategorySelectReply(localizationService)
            financeReportCategoryViewReply(localizationService)

            financeHistoryReply(localizationService)
            financeHistorySelectStartDateReply(localizationService)
            financeHistorySelectEndDateReply(localizationService)
            financeHistoryCalendarReply(localizationService)
            financeHistorySelectYearReply(localizationService)
            financeHistorySelectMonthReply(localizationService)

            operationListReply(localizationService, groupService)
            operationActionsReply(localizationService, groupService)
            operationEditAmountReply(localizationService)
            operationEditSelectTypeReply(localizationService)
            operationEditSelectCategoryReply(localizationService)
            operationEditDateReply(localizationService)
            operationEditCommentReply(localizationService)
            operationDeleteConfirmReply(localizationService, groupService)

            groupManagementReply(localizationService)
            groupCreateEnterNameReply(localizationService)
            groupInviteShowReply(localizationService, botUsername)
            groupJoinConfirmReply(localizationService)
            groupListReply(localizationService)
            groupActionsReply(localizationService)
            groupMembersReply(localizationService)
            groupEditEnterNameReply(localizationService)
            groupDeleteConfirmReply(localizationService)

            categoryManagementReply(localizationService)
            categoryNoGroupWarningReply(localizationService)
            categoryCreateSelectTypeReply(localizationService)
            categoryCreateEnterNameReply(localizationService)
            categoryCreateResultReply(localizationService)
            categoryListSelectTypeReply(localizationService)
            categoryListReply(localizationService)
            categoryActionsReply(localizationService)
            categoryEditIconReply(localizationService)
            categoryEditNameReply(localizationService)
            categoryDeleteConfirmReply(localizationService)
            categoryDeleteAllConfirmReply(localizationService)

            notificationTimezoneSelectReply(localizationService)
            notificationTimezoneExtendedReply(localizationService)
            notificationCreateIconReply(localizationService)
            notificationListReply(localizationService)
            notificationActionsReply(localizationService)
            notificationCreateNameReply(localizationService)
            notificationCreateFrequencyReply(localizationService)
            notificationCreateCustomUnitReply(localizationService)
            notificationCreateCustomNReply(localizationService)
            notificationCreateDayOfWeekReply(localizationService)
            notificationCreateDayOfMonthReply(localizationService)
            notificationCreateMonthReply(localizationService)
            notificationCreateSelectHourReply(localizationService)
            notificationCreateSelectMinuteReply(localizationService)
            notificationCreateConfirmReply(localizationService)
            notificationEditMenuReply(localizationService)
            notificationEditNameReply(localizationService)
            notificationDeleteConfirmReply(localizationService)
            notificationDeleteAllConfirmReply(localizationService)

            aiModeReply(localizationService)
            aiConfirmReply(localizationService, groupService)
            aiConfirmBatchReply(localizationService, groupService)
            aiTransactionPickCategoryReply(localizationService)
            aiTransactionPickCategoryAllReply(localizationService)
            aiResultReply(localizationService)

            feedbackReplies(localizationService)
            broadcastReplies(broadcastService)
        }
    }
}
