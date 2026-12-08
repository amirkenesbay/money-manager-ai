import { shareToTelegram } from '../telegram/share'
import { tourTarget } from '../onboarding/tourTarget'
import { ScreenTour } from '../onboarding/ScreenTour'
import { useCallback, useState } from 'react'
import type { Group, Me, Member } from '../api/types'
import { useAsync } from '../api/useAsync'
import { initialOf } from '../format'
import { strings } from '../strings'
import { Moment } from '../three/Moment'
import { MAX_GROUP_BALLS } from '../three/moments'
import { Button } from '../ui/Button'
import { ConfirmSheet } from '../ui/ConfirmSheet'
import { BellIcon, CoinIcon, CopyIcon, EditIcon, LogOutIcon, SendIcon, TrashIcon } from '../ui/icons'
import { LoadError } from '../ui/LoadError'
import { ScreenHeader } from '../ui/ScreenHeader'
import { SettingsRow } from '../ui/SettingsRow'
import { SkeletonRows } from '../ui/Skeleton'
import type { ToastMessage } from '../ui/Toast'
import type { Notify } from '../ui/useToast'
import { currencyToast, groupToast } from './groupToast'
import { currencyBadge } from './currencies'
import { CurrencySheet } from './CurrencySheet'
import { groupMeta } from './groupMeta'
import { deleteGroup, fetchInvite, leaveGroup } from './groupsApi'
import { BannedList, MemberList } from './GroupMembers'
import { useMembers } from './useMembers'
import { NoticesSheet } from './NoticesSheet'
import { RenameSheet } from './RenameSheet'
import { SplitSwitch } from './SplitSwitch'
import { WELL } from '../ui/styles'
import { CAPTION, HINT, SECTION_TITLE } from '../ui/textStyles'
import { cn } from '../ui/cn'
import { SETTINGS_LIST } from '../ui/rowStyles'
import { notifyOutcome } from '../telegram/haptics'

const MEMBER_SKELETON_ROWS = 2

type SheetKind = 'rename' | 'currency' | 'delete' | 'notices' | 'leave'

export function GroupDetail({ me, group, onBack, onActivate, onUpdated, onDeleted, notify }: {
  me: Me
  group: Group
  onBack: () => void
  onActivate: (group: Group) => void
  onUpdated: (group: Group) => void
  onDeleted: (group: Group) => void
  notify: Notify
}) {
  const [sheet, setSheet] = useState<SheetKind | null>(null)
  const shared = group.type === 'SHARED'

  const updated = (next: Group, toast: ToastMessage) => {
    setSheet(null)
    onUpdated(next)
    notify(toast)
  }

  return (
    <>
      <ScreenHeader title={group.name} onBack={onBack} />
      <p className={CAPTION}>{groupMeta(group)}</p>
      {!group.isActive && <Button variant="secondary" onClick={() => onActivate(group)}>{strings.makeActive}</Button>}
      {shared && <SharedGroupPanels me={me} group={group} notify={notify} />}
      {shared && (
        <ul className={SETTINGS_LIST}>
          <li><SettingsRow icon={<BellIcon />} label={strings.groupNoticesLabel} value={strings.groupNoticeLevels[group.noticeLevel]} onClick={() => setSheet('notices')} /></li>
        </ul>
      )}
      {group.isOwner
        ? (
          <ul className={SETTINGS_LIST}>
            <li><SettingsRow icon={<EditIcon />} label={strings.renameGroup} onClick={() => setSheet('rename')} /></li>
            <li><SettingsRow icon={<CoinIcon />} label={strings.currencyLabel} value={currencyBadge(group.currency)} onClick={() => setSheet('currency')} /></li>
            {shared && <li><SplitSwitch group={group} notify={notify} onUpdated={onUpdated} /></li>}
            {shared && <li><SettingsRow icon={<TrashIcon />} label={strings.deleteGroup} danger onClick={() => setSheet('delete')} /></li>}
          </ul>
        )
        : <p className={cn(CAPTION, 'text-center')}>{strings.ownerOnlyHint}</p>}
      {shared && !group.isOwner && (
        <ul className={SETTINGS_LIST}>
          <li><SettingsRow icon={<LogOutIcon />} label={strings.leaveGroup} danger onClick={() => setSheet('leave')} /></li>
        </ul>
      )}
      {sheet === 'rename' && <RenameSheet group={group} onSaved={(next) => updated(next, groupToast(strings.groupRenamedToast, 'changed', next.name))} onClose={() => setSheet(null)} />}
      {sheet === 'notices' && <NoticesSheet group={group} onSaved={(next) => updated(next, groupToast(strings.groupNoticesSavedToast, 'changed', next.name))} onClose={() => setSheet(null)} />}
      {sheet === 'currency' && <CurrencySheet group={group} language={me.language} onSaved={(next, undo) => updated(next, currencyToast(next, undo))} onClose={() => setSheet(null)} />}
      {sheet === 'leave' && (
        <ConfirmSheet
          title={strings.leaveGroupQuestion(group.name)}
          confirmLabel={strings.leaveGroup}
          onConfirm={() => leaveGroup(group.id)}
          onDone={() => onDeleted(group)}
          onClose={() => setSheet(null)}
        >
          <p className={HINT}>{strings.leaveGroupHint}</p>
        </ConfirmSheet>
      )}
      {sheet === 'delete' && (
        <ConfirmSheet
          title={strings.deleteGroupQuestion(group.name)}
          confirmLabel={strings.deleteGroup}
          onConfirm={() => deleteGroup(group.id)}
          onDone={() => onDeleted(group)}
          onClose={() => setSheet(null)}
        >
          <p className={HINT}>{strings.deleteGroupWarning(group.memberCount)}</p>
          <p className={cn(HINT, 'text-negative')}>{strings.irreversible}</p>
        </ConfirmSheet>
      )}
    </>
  )
}

function SharedGroupPanels({ me, group, notify }: { me: Me; group: Group; notify: Notify }) {
  const loadInvite = useCallback((signal: AbortSignal) => fetchInvite(group.id, signal), [group.id])
  const members = useMembers(group.id)
  const invite = useAsync(loadInvite)
  const [removals, setRemovals] = useState(0)

  const removed = () => {
    members.reload()
    setRemovals((count) => count + 1)
  }

  return (
    <>
      <section className={cn(WELL, 'gap-3 p-[1.125rem]')}>
        <h2 className={SECTION_TITLE}>{strings.membersTitle}</h2>
        {members.state.status === 'loading' && <SkeletonRows count={MEMBER_SKELETON_ROWS} />}
        {members.state.status === 'error' && <LoadError message={members.state.message} onRetry={members.reload} />}
        {members.state.status === 'ready' && <MembersMoment members={members.state.data} userId={me.userId} />}
        {members.state.status === 'ready' && <MemberList group={group} members={members.state.data} userId={me.userId} onRemoved={removed} notify={notify} />}
        {group.isOwner && <BannedList key={removals} group={group} notify={notify} />}
      </section>
      <section className={cn(WELL, 'gap-3 p-[1.125rem]')} {...tourTarget('group-invite')}>
        <h2 className={SECTION_TITLE}>{strings.inviteTitle(group.name)}</h2>
        {invite.state.status === 'loading' && <SkeletonRows count={1} />}
        {invite.state.status === 'error' && <LoadError message={invite.state.message} onRetry={invite.reload} />}
        {invite.state.status === 'ready' && <InviteActions url={invite.state.data.url} groupName={group.name} notify={notify} />}
        <ScreenTour hint="GROUP" />
      </section>
    </>
  )
}

function MembersMoment({ members, userId }: { members: Member[]; userId: number }) {
  const shown = members.slice(0, MAX_GROUP_BALLS)
  const you = Math.max(shown.findIndex((member) => member.userId === userId), 0)
  return (
    <Moment
      key={shown.map((member) => member.userId).join()}
      kind="group"
      input={{ initials: shown.map((member) => initialOf(member.name)), you }}
      className="h-36"
      fallback={null}
    />
  )
}

function InviteActions({ url, groupName, notify }: { url: string; groupName: string; notify: Notify }) {
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(url)
      notifyOutcome('success')
      notify(groupToast(strings.linkCopiedToast, 'saved'))
    } catch {
      notifyOutcome('error')
      notify({ tone: 'error', title: strings.copyFailed })
    }
  }

  const share = () => shareToTelegram(strings.shareText(groupName), url)

  return (
    <>
      <p className="truncate rounded-[0.875rem] bg-glass px-3.5 py-3 font-num text-xs text-muted shadow-glass-sm">{url}</p>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="secondary" size="small" onClick={() => void copy()}><CopyIcon />{strings.copyLink}</Button>
        <Button size="small" onClick={share}><SendIcon />{strings.shareLink}</Button>
      </div>
    </>
  )
}
