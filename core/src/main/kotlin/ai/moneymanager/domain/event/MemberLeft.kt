package ai.moneymanager.domain.event

import org.bson.types.ObjectId

data class MemberLeft(
    val groupId: ObjectId,
    val memberId: Long,
)
