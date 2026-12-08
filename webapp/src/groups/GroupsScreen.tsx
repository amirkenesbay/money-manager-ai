import { useState } from 'react'
import { tourTarget } from '../onboarding/tourTarget'
import { ScreenTour } from '../onboarding/ScreenTour'
import type { Group, Me } from '../api/types'
import { strings } from '../strings'
import { BottomBar } from '../ui/BottomBar'
import { Button } from '../ui/Button'
import { ChevronRightIcon, UserIcon, UsersIcon } from '../ui/icons'
import { ScreenHeader } from '../ui/ScreenHeader'
import type { Notify } from '../ui/useToast'
import { groupToast } from './groupToast'
import { GroupDetail } from './GroupDetail'
import { GroupForm } from './GroupForm'
import { GroupReady } from './GroupReady'
import type { GroupPurpose } from './groupPurposes'
import { groupMeta } from './groupMeta'
import { cn } from '../ui/cn'
import { BADGE, CAPTION } from '../ui/textStyles'
import { ICON_CIRCLE, ROWS, ROW_BUTTON, ROW_MAIN, ROW_TITLE } from '../ui/rowStyles'

type Mode = { kind: 'list' } | { kind: 'create' } | { kind: 'ready'; group: Group; purpose: GroupPurpose | null } | { kind: 'detail'; groupId: string }

export interface GroupActions {
  created: (group: Group) => void
  updated: (group: Group) => void
  deleted: (group: Group) => void
  activate: (group: Group) => Promise<boolean>
}

export function GroupsScreen({ me, groups, actions, notify, onBack }: {
  me: Me
  groups: Group[]
  actions: GroupActions
  notify: Notify
  onBack: () => void
}) {
  const [mode, setMode] = useState<Mode>({ kind: 'list' })
  const toList = () => setMode({ kind: 'list' })
  const selected = mode.kind === 'detail' ? groups.find((group) => group.id === mode.groupId) : undefined

  if (mode.kind === 'create') {
    return (
      <GroupForm
        defaultCurrency={groups.find((group) => group.isActive)?.currency ?? 'KZT'}
        onBack={toList}
        onCreated={(group, purpose) => {
          actions.created(group)
          setMode({ kind: 'ready', group, purpose })
        }}
      />
    )
  }
  if (mode.kind === 'ready') {
    return <GroupReady group={mode.group} purpose={mode.purpose} onLater={() => setMode({ kind: 'detail', groupId: mode.group.id })} />
  }
  if (selected) {
    return (
      <GroupDetail
        me={me}
        group={selected}
        onBack={toList}
        onActivate={async (group) => {
          const activated = await actions.activate(group)
          notify(activated ? groupToast(strings.groupActivatedToast(group.name), 'saved', group.name) : { tone: 'error', title: strings.groupSwitchFailed })
        }}
        onUpdated={actions.updated}
        onDeleted={(group) => {
          actions.deleted(group)
          notify(groupToast(strings.groupDeletedToast, 'deleted', group.name))
          toList()
        }}
        notify={notify}
      />
    )
  }

  return (
    <>
      <ScreenHeader title={strings.groupsTitle} onBack={onBack} />
      <ScreenTour hint="GROUPS" />
      <ul className={ROWS} {...tourTarget('groups-list')}>
        {groups.map((group) => (
          <li key={group.id}>
            <button type="button" className={cn(ROW_BUTTON, group.isActive && 'shadow-glass-well')} onClick={() => setMode({ kind: 'detail', groupId: group.id })}>
              <span className={ICON_CIRCLE} aria-hidden="true">{group.type === 'SHARED' ? <UsersIcon /> : <UserIcon />}</span>
              <span className={ROW_MAIN}>
                <span className={ROW_TITLE}>{group.name}</span>
                <span className={cn(CAPTION, 'whitespace-normal')}>{groupMeta(group)}</span>
              </span>
              {group.isActive && <span className={BADGE}>{strings.activeBadge}</span>}
              <ChevronRightIcon />
            </button>
          </li>
        ))}
      </ul>
      {!groups.some((group) => group.type === 'SHARED') && <p className={CAPTION}>{strings.noSharedGroupsHint}</p>}
      <BottomBar>
        <Button {...tourTarget('groups-create')} onClick={() => setMode({ kind: 'create' })}>{strings.createGroup}</Button>
      </BottomBar>
    </>
  )
}
