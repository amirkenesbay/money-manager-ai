package ai.moneymanager.domain.event

import ai.moneymanager.domain.model.feedback.FeedbackUpload
import ai.moneymanager.repository.entity.FeedbackEntity

data class FeedbackReceived(val feedback: FeedbackEntity, val uploads: List<FeedbackUpload>)
