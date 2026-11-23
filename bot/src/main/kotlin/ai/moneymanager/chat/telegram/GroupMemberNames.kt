package ai.moneymanager.chat.telegram

import ai.moneymanager.domain.model.MoneyGroup
import ai.moneymanager.service.UserInfoService

fun UserInfoService.memberNames(group: MoneyGroup): List<String> = displayNames(group.memberIds).values.toList()
