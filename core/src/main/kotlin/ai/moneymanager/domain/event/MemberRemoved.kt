package ai.moneymanager.domain.event

import org.bson.types.ObjectId

data class MemberRemoved(
    val groupId: ObjectId,
    val actorId: Long,
    val memberId: Long,
    val groupName: String,
    val banned: Boolean,
)
