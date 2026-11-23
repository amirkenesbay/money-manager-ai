package ai.moneymanager.chat.telegram.widget

import ai.moneymanager.domain.model.account.AccountColor
import ai.moneymanager.repository.entity.AccountEntity

private val ACCOUNT_COLOR_HEX = mapOf(
    AccountColor.RED to "#e2483a",
    AccountColor.ORANGE to "#ef9a2c",
    AccountColor.YELLOW to "#e9c12f",
    AccountColor.GREEN to "#22b46a",
    AccountColor.TEAL to "#14b8a6",
    AccountColor.BLUE to "#3b94ee",
    AccountColor.VIOLET to "#6a5ae8",
    AccountColor.PINK to "#f06fb0",
)

fun AccountEntity.bankMark(): BankMark = BankMark(bank, ACCOUNT_COLOR_HEX.getValue(color))

fun AccountEntity.badge(): Badge = Badge(name, bank = bankMark())
