package ai.moneymanager.chat.telegram.broadcast

import ai.moneymanager.service.BroadcastService
import org.springframework.boot.ApplicationArguments
import org.springframework.boot.ApplicationRunner
import org.springframework.stereotype.Component

@Component
class BroadcastResumer(
    private val broadcastService: BroadcastService,
    private val broadcastSender: BroadcastSender,
) : ApplicationRunner {
    override fun run(args: ApplicationArguments) {
        broadcastService.findRunning().forEach { broadcastSender.start(checkNotNull(it.id)) }
    }
}
