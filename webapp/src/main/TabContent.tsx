import { Activity, type ReactNode } from 'react'
import type { Me } from '../api/types'
import { MoreScreen } from '../more/MoreScreen'
import { HintScope } from '../onboarding/Hint'
import type { OperationActions } from '../operations/operationActions'
import { OperationsScreen } from '../operations/OperationsScreen'
import { ReportsScreen } from '../reports/ReportsScreen'
import { strings } from '../strings'
import type { Navigation, SecondaryTab, Workspace } from './mainTypes'

export function TabPanel({ active, hintsVisible, children }: { active: boolean; hintsVisible: boolean; children: ReactNode }) {
  return (
    <Activity mode={active ? 'visible' : 'hidden'}>
      <HintScope visible={active && hintsVisible}>{children}</HintScope>
    </Activity>
  )
}

export function TabContent({ tab, workspace, navigation, reportsMonth, operationsSearch, operationActions }: {
  tab: SecondaryTab
  workspace: Workspace
  navigation: Navigation
  reportsMonth: string | null
  operationsSearch: string | null
  operationActions: OperationActions
}) {
  const { me, group, groups, actions, notify, onMeChanged } = workspace
  switch (tab) {
    case 'operations':
      return <OperationsScreen me={me} group={group} initialSearch={operationsSearch} actions={operationActions} onSelectOperation={navigation.selectOperation} onAddOperation={() => navigation.addOperation()} />
    case 'reports':
      return <ReportsScreen me={me} group={group} initialMonth={reportsMonth} onAddOperation={() => navigation.addOperation()} onAsk={navigation.ask} />
    default:
      return (
        <MoreScreen
          me={me}
          group={group}
          groups={groups}
          name={displayName(me)}
          onMeChanged={onMeChanged}
          onGroupUpdated={actions.updated}
          onOpenSection={navigation.openSection}
          onShowWelcome={navigation.showWelcome}
          notify={notify}
        />
      )
  }
}

function displayName(me: Me): string {
  return me.firstName ?? me.username ?? strings.defaultName
}
