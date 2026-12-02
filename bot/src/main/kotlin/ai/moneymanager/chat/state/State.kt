package ai.moneymanager.chat.state

import ai.moneymanager.domain.model.BalanceBreakdown
import ai.moneymanager.domain.model.Category
import ai.moneymanager.domain.model.CategoryCreationResult
import ai.moneymanager.domain.model.CategoryType
import ai.moneymanager.domain.model.FrequencyType
import ai.moneymanager.domain.model.feedback.FeedbackType
import ai.moneymanager.domain.model.MoneyGroup
import ai.moneymanager.domain.model.UserInfo
import ai.moneymanager.domain.model.nlp.AiPendingAction
import ai.moneymanager.domain.model.nlp.BotCommand
import ai.moneymanager.repository.entity.FinanceOperationEntity
import ai.moneymanager.repository.entity.NotificationEntity
import com.fasterxml.jackson.annotation.JsonFormat
import java.time.DayOfWeek

@JsonFormat(shape = JsonFormat.Shape.BINARY)
enum class MoneyManagerState {
    STARTED,
    MENU,

    GROUP_MANAGEMENT,
    GROUP_CREATE_ENTER_NAME,
    GROUP_INVITE_SHOW,
    GROUP_JOIN_CONFIRM,
    GROUP_LIST,
    GROUP_ACTIONS,
    GROUP_MEMBERS,
    GROUP_EDIT_ENTER_NAME,
    GROUP_DELETE_CONFIRM,

    SETTINGS,
    LANGUAGE_SELECT,
    CURRENCY_SELECT,
    SUBSCRIPTION_VIEW,
    PRO_INFO,

    BALANCE_ONBOARDING_PROMPT,
    BALANCE_ONBOARDING_ENTER_AMOUNT,
    BALANCE_VIEW,

    FINANCE_MANAGEMENT,
    FINANCE_SELECT_CATEGORY,
    FINANCE_NO_CATEGORIES_WARNING,
    FINANCE_ENTER_AMOUNT,
    FINANCE_ENTER_COMMENT,
    FINANCE_SELECT_DATE,
    FINANCE_CALENDAR,
    FINANCE_SELECT_YEAR,
    FINANCE_SELECT_MONTH,
    FINANCE_OPERATION_SAVED,

    FINANCE_REPORT_MENU,
    FINANCE_REPORT_COMPARISON,
    FINANCE_REPORT_ANALYTICS,
    FINANCE_REPORT_MEMBERS,
    FINANCE_REPORT_CATEGORY_SELECT,
    FINANCE_REPORT_CATEGORY_VIEW,

    FINANCE_HISTORY_VIEW,
    FINANCE_HISTORY_SELECT_START_DATE,
    FINANCE_HISTORY_SELECT_END_DATE,
    FINANCE_HISTORY_CALENDAR,
    FINANCE_HISTORY_SELECT_YEAR,
    FINANCE_HISTORY_SELECT_MONTH,

    OPERATION_LIST,
    OPERATION_ACTIONS,
    OPERATION_EDIT_SELECT_TYPE,
    OPERATION_EDIT_AMOUNT,
    OPERATION_EDIT_DATE,
    OPERATION_EDIT_COMMENT,
    OPERATION_EDIT_SELECT_CATEGORY,
    OPERATION_DELETE_CONFIRM,

    NLP_CONFIRM_CREATE_GROUP,
    NLP_CONFIRM_DELETE_GROUP,
    NLP_RESPONSE,

    AI_MODE,
    AI_CONFIRM,
    AI_CONFIRM_BATCH,
    AI_TRANSACTION_PICK_CATEGORY,
    AI_TRANSACTION_PICK_CATEGORY_ALL,
    AI_RESULT,

    CATEGORY_MANAGEMENT,
    CATEGORY_NO_GROUP_WARNING,
    CATEGORY_CREATE_SELECT_TYPE,
    CATEGORY_CREATE_ENTER_NAME,
    CATEGORY_CREATE_RESULT,
    CATEGORY_LIST_SELECT_TYPE,
    CATEGORY_LIST,
    CATEGORY_ACTIONS,
    CATEGORY_EDIT_NAME,
    CATEGORY_EDIT_ICON,
    CATEGORY_DELETE_CONFIRM,
    CATEGORY_DELETE_ALL_CONFIRM,

    NOTIFICATION_LIST,
    NOTIFICATION_ACTIONS,
    NOTIFICATION_CREATE_ICON,
    NOTIFICATION_CREATE_NAME,
    NOTIFICATION_CREATE_FREQUENCY,
    NOTIFICATION_CREATE_CUSTOM_UNIT,
    NOTIFICATION_CREATE_CUSTOM_N,
    NOTIFICATION_CREATE_DAY_OF_WEEK,
    NOTIFICATION_CREATE_DAY_OF_MONTH,
    NOTIFICATION_CREATE_MONTH,
    NOTIFICATION_CREATE_SELECT_HOUR,
    NOTIFICATION_CREATE_SELECT_MINUTE,
    NOTIFICATION_CREATE_CONFIRM,
    NOTIFICATION_EDIT_MENU,
    NOTIFICATION_EDIT_NAME,
    NOTIFICATION_DELETE_CONFIRM,
    NOTIFICATION_DELETE_ALL_CONFIRM,
    NOTIFICATION_TIMEZONE_SELECT,
    NOTIFICATION_TIMEZONE_EXTENDED,
    MINI_APP_GATEWAY,

    FEEDBACK_ENTER,
    FEEDBACK_TYPED_ENTER,
    FEEDBACK_SENT,
    FEEDBACK_REPLY_ENTER,
    FEEDBACK_REPLY_SENT,
    BROADCAST_VIDEO,
    BROADCAST_TEXT,
    BROADCAST_CONFIRM,
    BROADCAST_CONFIRM_FINAL,
}

enum class MoneyManagerButtonType {
    PERSONAL_ACCOUNTING,
    SHARED_ACCOUNTING,
    BALANCE,
    BALANCE_SET_AMOUNT,
    BALANCE_START_FROM_ZERO,
    NOTIFICATIONS,
    AI_ASSISTANT,
    FINANCE,
    ADD_EXPENSE,
    ADD_INCOME,

    CREATE_GROUP,
    MY_GROUPS,
    GROUP_ITEM,
    GROUP_MEMBERS,
    SWITCH_GROUP,
    EDIT_GROUP,
    DELETE_GROUP,
    INVITE_TO_GROUP,

    QUICK_GROUP_FAMILY,
    QUICK_GROUP_WITH_FRIEND,
    QUICK_GROUP_WORK,
    QUICK_GROUP_TRIP,

    CATEGORIES,
    CREATE_CATEGORY,
    MY_CATEGORIES,
    CATEGORY_TYPE_EXPENSE,
    CATEGORY_TYPE_INCOME,
    CATEGORY_ITEM,
    EDIT_CATEGORY,
    EDIT_CATEGORY_ICON,
    DELETE_CATEGORY_BUTTON,
    DELETE_ALL_CATEGORIES,

    QUICK_CATEGORY_FOOD_OUT,
    QUICK_CATEGORY_UTILITIES,
    QUICK_CATEGORY_MEDICINE,
    QUICK_CATEGORY_ENTERTAINMENT,
    QUICK_CATEGORY_CLOTHES,
    QUICK_CATEGORY_TAXI,

    QUICK_CATEGORY_SALARY,
    QUICK_CATEGORY_BONUS,
    QUICK_CATEGORY_GIFT,
    QUICK_CATEGORY_FREELANCE,
    QUICK_CATEGORY_INVESTMENTS,
    QUICK_CATEGORY_DEBT_RETURN,

    FINANCE_ADD_EXPENSE,
    FINANCE_ADD_INCOME,
    FINANCE_CATEGORY_ITEM,
    CREATE_CATEGORY_FROM_FINANCE,
    FINANCE_HISTORY,
    FINANCE_REPORT,
    FINANCE_EDIT_OPERATIONS,

    OPERATION_LIST_ITEM,
    OPERATION_EDIT_AMOUNT_BTN,
    OPERATION_EDIT_TYPE_BTN,
    OPERATION_EDIT_DATE_BTN,
    OPERATION_EDIT_COMMENT_BTN,
    OPERATION_EDIT_CATEGORY_BTN,
    OPERATION_DELETE_BTN,
    OPERATION_TYPE_EXPENSE,
    OPERATION_TYPE_INCOME,
    OPERATION_CATEGORY_ITEM,
    BACK_TO_OPERATION_LIST,
    BACK_TO_OPERATION_ACTIONS,

    REPORT_COMPARISON,
    REPORT_ANALYTICS,
    REPORT_BY_MEMBERS,
    REPORT_BY_CATEGORY,
    REPORT_PREV,
    REPORT_NEXT,
    REPORT_CATEGORY_ITEM,
    BACK_TO_REPORT_MENU,

    CHANGE_PERIOD,
    QUICK_PERIOD_THIS_MONTH,
    QUICK_PERIOD_LAST_MONTH,
    QUICK_PERIOD_THIS_YEAR,
    HISTORY_DAY_TODAY,
    HISTORY_DAY_YESTERDAY,
    HISTORY_DAY_BEFORE_YESTERDAY,
    BACK_TO_HISTORY,

    QUICK_DATE_TODAY,
    QUICK_DATE_YESTERDAY,
    QUICK_DATE_BEFORE_YESTERDAY,
    OPEN_CALENDAR,
    SKIP_COMMENT,
    BACK_TO_AMOUNT,

    ENTER_CUSTOM_NAME,
    CONFIRM_JOIN,
    CONFIRM_DELETE,
    CANCEL,
    FEEDBACK_IDEA,
    FEEDBACK_BUG,
    FEEDBACK_PRAISE,
    BROADCAST_SEND,
    BROADCAST_SEND_CONFIRMED,
    BACK_TO_MENU,
    BACK_TO_FINANCE,
    BACK_TO_FINANCE_DATE,
    BACK_TO_CALENDAR,
    BACK_TO_SETTINGS,

    SETTINGS,
    OPEN_LANGUAGE_PICKER,
    LANGUAGE_RU,
    LANGUAGE_EN,
    LANGUAGE_KK,
    OPEN_CURRENCY_PICKER,
    CURRENCY_KZT,
    CURRENCY_USD,
    CURRENCY_RUB,
    CURRENCY_EUR,
    CURRENCY_KGS,
    OPEN_SUBSCRIPTION_VIEW,
    SUBSCRIBE_PRO_LINK,

    CONFIRM_NLP_ACTION,

    WHAT_TO_ASK,

    CONFIRM_AI_ACTION,
    AI_PICK_DIFFERENT_CATEGORY,
    AI_PICK_SHOW_ALL,
    AI_PICK_BACK_TO_CONFIRM,
    AI_PICK_CATEGORY_ITEM,

    CREATE_NOTIFICATION,
    NOTIFICATION_ITEM,
    EDIT_NOTIFICATION,
    DELETE_NOTIFICATION,
    DELETE_ALL_NOTIFICATIONS,
    TOGGLE_NOTIFICATION,
    BACK_TO_NOTIFICATIONS,

    NOTIFICATION_FREQ_DAILY,
    NOTIFICATION_FREQ_WEEKLY,
    NOTIFICATION_FREQ_BIWEEKLY,
    NOTIFICATION_FREQ_MONTHLY,
    NOTIFICATION_FREQ_BIMONTHLY,
    NOTIFICATION_FREQ_YEARLY,
    NOTIFICATION_FREQ_CUSTOM,

    NOTIFICATION_CUSTOM_DAYS,
    NOTIFICATION_CUSTOM_WEEKS,
    NOTIFICATION_CUSTOM_MONTHS,
    NOTIFICATION_CUSTOM_YEARS,

    NOTIFICATION_DAY_OF_WEEK,
    NOTIFICATION_HOUR,
    NOTIFICATION_MINUTE,
    NOTIFICATION_DAY_OF_MONTH,
    NOTIFICATION_MONTH_ITEM,

    NOTIFICATION_EDIT_NAME_BTN,
    NOTIFICATION_EDIT_ICON_BTN,
    NOTIFICATION_EDIT_FREQUENCY_BTN,
    NOTIFICATION_SKIP_ICON,

    TIMEZONE_ITEM,
    TIMEZONE_OTHER,

    QUICK_NOTIF_DAILY_EXPENSES,
    QUICK_NOTIF_WEEKLY_REPORT,
    QUICK_NOTIF_MONTHLY_BUDGET,
    QUICK_NOTIF_SALARY_DAY,

    NOTIFICATION_CONFIRM_CREATE,
}

enum class PersistentAction {
    OPEN_FINANCE,
    OPEN_SETTINGS,
    OPEN_AI,
    OPEN_REPORT,
    ADD_INCOME,
    ADD_EXPENSE,
    OPEN_PRO_INFO,
}

class MoneyManagerContext {
    var userInfo: UserInfo? = null

    var pendingInviteToken: String? = null
    var pendingGroup: MoneyGroup? = null
    var pendingGroupOwnerInfo: UserInfo? = null
    var currentGroup: MoneyGroup? = null
    var groupNameInput: String? = null
    var userGroups: List<MoneyGroup> = emptyList()
    var groupMembersList: List<UserInfo> = emptyList()
    var isQuickGroupCreation: Boolean = false
    var inviteFromActions: Boolean = false
    var categoriesCountToDelete: Int = 0

    var activeGroupName: String? = null
    var categoryNameInput: String? = null
    var categoryIconInput: String? = null
    var categoryTypeInput: CategoryType? = null
    var currentCategory: Category? = null
    var categories: List<Category> = emptyList()
    var isQuickCategoryCreation: Boolean = false
    var categoryCreationResult: CategoryCreationResult? = null

    var languageReturnToSettings: Boolean = false
    var languageJustChanged: Boolean = false
    var currencyReturnToSettings: Boolean = false
    var currencyJustChanged: Boolean = false
    var currencyForPendingGroupCreation: Boolean = false

    var renameConfirmation: String? = null
    var textInputResponse: Boolean = false
    var iconInputError: Boolean = false
    var groupNameDuplicateError: Boolean = false
    var groupCreationLimitReached: Int? = null

    var isActive: Boolean = false
    var pendingPersistentAction: PersistentAction? = null

    var manualTextInputActive: Boolean = false
    var customNameInputMode: Boolean = false

    var currentBalance: BalanceBreakdown? = null
    var balanceAmountInputError: Boolean = false

    var financeOperationType: CategoryType? = null
    var selectedCategory: Category? = null
    var financeAmount: Double? = null
    var financeComment: String? = null
    var amountInputError: Boolean = false

    var calendarYear: Int = java.time.LocalDate.now().year
    var calendarMonth: Int = java.time.LocalDate.now().monthValue
    var selectedDate: java.time.LocalDate? = null

    fun clearFinanceData() {
        financeOperationType = null
        selectedCategory = null
        financeAmount = null
        financeComment = null
        selectedDate = null
    }

    var operationsList: List<FinanceOperationEntity> = emptyList()
    var selectedOperation: FinanceOperationEntity? = null
    var operationEditField: String? = null
    var operationEditError: Boolean = false

    fun clearOperationEdit() {
        selectedOperation = null
        operationEditField = null
        operationEditError = false
    }

    var reportMonth: java.time.LocalDate? = null
    var reportText: String? = null
    var reportCategory: Category? = null

    var historyStartDate: java.time.LocalDate? = null
    var historyEndDate: java.time.LocalDate? = null
    var historyReport: String? = null
    var historySelectingStart: Boolean = true

    var notifications: List<NotificationEntity> = emptyList()
    var currentNotification: NotificationEntity? = null
    var notifIconInput: String? = null
    var notifNameInput: String? = null
    var notifFrequencyType: FrequencyType? = null
    var notifCustomInterval: Int? = null
    var notifHour: Int? = null
    var notifMinute: Int? = null
    var notifDayOfWeek: DayOfWeek? = null
    var notifDayOfMonth: Int? = null
    var notifMonthOfYear: Int? = null
    var notifCustomInputError: Boolean = false
    var notifNameInputError: Boolean = false
    var notifEditMode: Boolean = false
    var notifLimitReached: Int? = null

    fun clearNotificationInput() {
        notifIconInput = null
        notifNameInput = null
        notifFrequencyType = null
        notifCustomInterval = null
        notifHour = null
        notifMinute = null
        notifDayOfWeek = null
        notifDayOfMonth = null
        notifMonthOfYear = null
        notifCustomInputError = false
        notifNameInputError = false
        notifEditMode = false
        customNameInputMode = false
    }

    var nlpGroupName: String? = null
    var nlpGroupToDelete: MoneyGroup? = null
    var nlpResponse: String? = null
    var nlpNewMessage: Boolean = true
    var nlpTargetState: MoneyManagerState? = null
    var parsedCommand: BotCommand? = null

    var pendingAiAction: AiPendingAction? = null
    var pendingAiActions: List<AiPendingAction> = emptyList()
    var aiBatchNotes: List<String> = emptyList()
    var aiResultMessage: String? = null
    var aiRedirectState: MoneyManagerState? = null
    var aiCategoriesCache: List<Category>? = null

    var feedbackPromptedAtMillis: Long? = null
    var feedbackType: FeedbackType? = null
    var feedbackReplyTarget: String? = null
    var feedbackLimit: Int? = null
    var feedbackReplyDelivered: Boolean = true

    var broadcastId: String? = null
    var broadcastLanguage: String? = null
}
