package ai.moneymanager.service

import ai.moneymanager.domain.event.MemberLeft
import ai.moneymanager.domain.event.MemberRemoved
import ai.moneymanager.domain.model.GroupType
import ai.moneymanager.repository.MoneyGroupRepository
import ai.moneymanager.repository.UserInfoRepository
import ai.moneymanager.repository.entity.MoneyGroupEntity
import ai.moneymanager.service.fx.GroupCurrencyConverter
import org.assertj.core.api.Assertions.assertThat
import org.assertj.core.api.Assertions.assertThatThrownBy
import org.bson.types.ObjectId
import org.junit.jupiter.api.BeforeEach
import org.junit.jupiter.api.Test
import org.mockito.ArgumentMatchers.any
import org.mockito.Mockito.mock
import org.mockito.Mockito.`when`
import java.util.Optional

private const val OWNER = 1L
private const val MEMBER = 2L
private const val TOKEN = "FAMILY123"

class GroupMembershipTest {
    private val groupId = ObjectId()
    private val groupRepository = mock(MoneyGroupRepository::class.java)
    private val events = mutableListOf<Any>()
    private val service = GroupService(groupRepository, mock(UserInfoRepository::class.java), mock(CategoryService::class.java), mock(GroupCurrencyConverter::class.java)) { events.add(it) }
    private var stored = MoneyGroupEntity(groupId, "Семья", TOKEN, OWNER, setOf(OWNER, MEMBER), GroupType.SHARED)

    @BeforeEach
    fun givenFamilyGroup() {
        `when`(groupRepository.findById(groupId)).thenAnswer { Optional.of(stored) }
        `when`(groupRepository.findByInviteToken(TOKEN)).thenAnswer { stored }
        `when`(groupRepository.save(any(MoneyGroupEntity::class.java))).thenAnswer { invocation ->
            invocation.getArgument<MoneyGroupEntity>(0).also { stored = it }
        }
    }

    @Test
    fun `removed member can come back by the invite link`() {
        service.removeMember(OWNER, groupId, MEMBER, ban = false)

        assertThat(stored.memberIds).containsExactly(OWNER)
        assertThat(events).containsExactly(MemberRemoved(groupId, OWNER, MEMBER, "Семья", banned = false))
        assertThat(service.joinGroup(MEMBER, TOKEN)).isNotNull
        assertThat(stored.memberIds).contains(MEMBER)
    }

    @Test
    fun `banned member cannot join until unbanned`() {
        service.removeMember(OWNER, groupId, MEMBER, ban = true)

        assertThat(service.joinGroup(MEMBER, TOKEN)).isNull()
        assertThat(stored.memberIds).containsExactly(OWNER)

        service.unbanMember(groupId, MEMBER)

        assertThat(service.joinGroup(MEMBER, TOKEN)).isNotNull
    }

    @Test
    fun `owner can neither be removed nor leave`() {
        assertThatThrownBy { service.removeMember(OWNER, groupId, OWNER, ban = true) }.isInstanceOf(IllegalArgumentException::class.java)
        assertThatThrownBy { service.leaveGroup(OWNER, groupId) }.isInstanceOf(IllegalArgumentException::class.java)
        assertThatThrownBy { service.removeMember(MEMBER, groupId, OWNER, ban = false) }.isInstanceOf(IllegalArgumentException::class.java)
    }

    @Test
    fun `member leaves the group and the others are told`() {
        assertThat(service.leaveGroup(MEMBER, groupId)).isTrue()

        assertThat(stored.memberIds).containsExactly(OWNER)
        assertThat(events).containsExactly(MemberLeft(groupId, MEMBER))
    }
}
