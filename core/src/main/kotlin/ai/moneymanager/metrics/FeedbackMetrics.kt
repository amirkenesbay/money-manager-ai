package ai.moneymanager.metrics

import ai.moneymanager.domain.model.feedback.FeedbackSource
import ai.moneymanager.domain.model.feedback.FeedbackType
import io.micrometer.core.instrument.Counter
import io.micrometer.core.instrument.MeterRegistry
import org.springframework.stereotype.Component

private const val FEEDBACK = "moneymanager.feedback"
private const val TYPE_TAG = "type"
private const val SOURCE_TAG = "source"
private const val NO_TYPE = "none"

@Component
class FeedbackMetrics(private val registry: MeterRegistry) {
    init {
        (FeedbackType.entries + null).forEach { type -> FeedbackSource.entries.forEach { source -> counter(type, source) } }
    }

    fun received(type: FeedbackType?, source: FeedbackSource) = counter(type, source).increment()

    private fun counter(type: FeedbackType?, source: FeedbackSource): Counter =
        registry.counter(FEEDBACK, TYPE_TAG, type?.name?.lowercase() ?: NO_TYPE, SOURCE_TAG, source.name.lowercase())
}
