import { useCallback, useState } from 'react'
import type { Group, Member } from '../api/types'
import { useAsync } from '../api/useAsync'
import { initialOf } from '../format'
import { strings } from '../strings'
import { Button } from '../ui/Button'
import { cn } from '../ui/cn'
import { ConfirmSheet } from '../ui/ConfirmSheet'
import { ChevronRightIcon } from '../ui/icons'
import { ROW_TITLE, SWITCH_ROW } from '../ui/rowStyles'
import { AVATAR } from '../ui/styles'
import { Switch } from '../ui/Switch'
import { BADGE, CAPTION, HINT, SECTION_TITLE } from '../ui/textStyles'
import type { Notify } from '../ui/useToast'
import { groupToast } from './groupToast'
import { fetchBans, removeMember, unbanMember } from './groupsApi'

const MEMBER_ROW = 'flex items-center gap-2.5'
const MEMBER_BUTTON = cn(MEMBER_ROW, 'pressable -mx-1.5 rounded-row border-0 bg-transparent px-1.5 py-1 text-left text-text')

function MemberLine({ member, you }: { member: Member; you: boolean }) {
  return (
    <>
      <span className={AVATAR} aria-hidden="true">{initialOf(member.name)}</span>
      <span className={cn(ROW_TITLE, 'min-w-0 grow truncate')}>{member.name}</span>
      {you && <span className={CAPTION}>{strings.youMark}</span>}
      {member.isOwner && <span className={BADGE}>{strings.ownerMark}</span>}
    </>
  )
}

export function MemberList({ group, members, userId, onRemoved, notify }: {
  group: Group
  members: Member[]
  userId: number
  onRemoved: () => void
  notify: Notify
}) {
  const [removing, setRemoving] = useState<Member | null>(null)
  const [ban, setBan] = useState(false)
  const removable = (member: Member) => group.isOwner && !member.isOwner

  const done = () => {
    notify(groupToast(ban ? strings.memberBannedToast : strings.memberRemovedToast, 'deleted', removing?.name))
    setRemoving(null)
    onRemoved()
  }

  return (
    <>
      <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
        {members.map((member) => (
          <li key={member.userId}>
            {removable(member)
              ? <button type="button" className={cn(MEMBER_BUTTON, 'w-full')} aria-label={`${member.name}, ${strings.removeMember}`} onClick={() => { setBan(false); setRemoving(member) }}><MemberLine member={member} you={false} /><span className="text-muted" aria-hidden="true"><ChevronRightIcon /></span></button>
              : <span className={MEMBER_ROW}><MemberLine member={member} you={member.userId === userId} /></span>}
          </li>
        ))}
      </ul>
      {removing && (
        <ConfirmSheet
          title={strings.removeMemberQuestion(removing.name)}
          confirmLabel={strings.removeMember}
          onConfirm={() => removeMember(group.id, removing.userId, ban)}
          onDone={done}
          onClose={() => setRemoving(null)}
        >
          <p className={HINT}>{strings.removeMemberHint}</p>
          <div className={SWITCH_ROW}>
            <span className={cn(ROW_TITLE, 'grow')}>{strings.banMember}</span>
            <Switch checked={ban} label={strings.banMember} onChange={setBan} />
          </div>
        </ConfirmSheet>
      )}
    </>
  )
}

export function BannedList({ group, notify }: { group: Group; notify: Notify }) {
  const load = useCallback((signal: AbortSignal) => fetchBans(group.id, signal), [group.id])
  const bans = useAsync(load)
  const [pending, setPending] = useState<number | null>(null)
  if (bans.state.status !== 'ready' || bans.state.data.length === 0) return null

  const unban = async (member: Member) => {
    setPending(member.userId)
    try {
      await unbanMember(group.id, member.userId)
      notify(groupToast(strings.memberUnbannedToast, 'saved', member.name))
      bans.reload()
    } catch {
      notify({ tone: 'error', title: strings.saveFailed })
    } finally {
      setPending(null)
    }
  }

  return (
    <>
      <h2 className={SECTION_TITLE}>{strings.bannedTitle}</h2>
      <ul className="m-0 flex list-none flex-col gap-2.5 p-0">
        {bans.state.data.map((member) => (
          <li key={member.userId} className={MEMBER_ROW}>
            <MemberLine member={member} you={false} />
            <Button variant="secondary" size="small" disabled={pending === member.userId} onClick={() => void unban(member)}>{strings.unbanMember}</Button>
          </li>
        ))}
      </ul>
    </>
  )
}
