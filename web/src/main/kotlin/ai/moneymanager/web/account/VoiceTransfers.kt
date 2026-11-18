package ai.moneymanager.web.account

import ai.moneymanager.domain.model.nlp.BotCommand
import ai.moneymanager.service.account.AccountService
import org.bson.types.ObjectId
import org.springframework.stereotype.Component
import java.math.BigDecimal

data class VoiceTransferResponse(
    val fromAccountId: ObjectId?,
    val toAccountId: ObjectId?,
    val amount: BigDecimal?,
)

@Component
class VoiceTransfers(
    private val accountService: AccountService,
) {
    fun transferOf(groupId: ObjectId, commands: List<BotCommand>): VoiceTransferResponse? =
        commands.filterIsInstance<BotCommand.TransferBetweenAccounts>().firstOrNull()?.let { command ->
            VoiceTransferResponse(
                fromAccountId = accountService.findSpoken(groupId, command.fromAccount)?.id,
                toAccountId = accountService.findSpoken(groupId, command.toAccount)?.id,
                amount = command.amount,
            )
        }
}
