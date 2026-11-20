package ai.moneymanager.testing

import ai.moneymanager.service.SubscriptionLimitsService

const val TEST_FREE_AI_REQUESTS_PER_WINDOW = 3
const val TEST_FREE_AI_WINDOW_DAYS = 14L
const val TEST_PAID_AI_REQUESTS_PER_DAY = 20
private const val CATEGORIES_PER_TYPE = 1000

fun testSubscriptionLimits(): SubscriptionLimitsService = SubscriptionLimitsService(
    freeAiRequestsPerWindow = TEST_FREE_AI_REQUESTS_PER_WINDOW,
    freeAiWindowDays = TEST_FREE_AI_WINDOW_DAYS,
    paidAiRequestsPerDay = TEST_PAID_AI_REQUESTS_PER_DAY,
    maxCategoriesPerType = CATEGORIES_PER_TYPE,
)
