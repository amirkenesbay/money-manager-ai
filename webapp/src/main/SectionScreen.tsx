import type { Currency } from '../api/types'
import type { Section } from '../more/MoreScreen'
import { lazyNamed } from '../ui/lazyNamed'
import type { Workspace } from './mainTypes'

const CategoriesScreen = lazyNamed(() => import('../categories/CategoriesScreen'), 'CategoriesScreen')
const GroupsScreen = lazyNamed(() => import('../groups/GroupsScreen'), 'GroupsScreen')
const RemindersScreen = lazyNamed(() => import('../reminders/RemindersScreen'), 'RemindersScreen')
const RecurringScreen = lazyNamed(() => import('../recurring/RecurringScreen'), 'RecurringScreen')
const DebtsScreen = lazyNamed(() => import('../debts/DebtsScreen'), 'DebtsScreen')
const ConverterScreen = lazyNamed(() => import('../converter/ConverterScreen'), 'ConverterScreen')
const ImportScreen = lazyNamed(() => import('../imports/ImportScreen'), 'ImportScreen')
const PremiumScreen = lazyNamed(() => import('../premium/PremiumScreen'), 'PremiumScreen')

export function SectionScreen({ section, workspace, importToken, onBack, onRecord, onOpenOperations }: {
  section: Section
  workspace: Workspace
  importToken: string | null
  onBack: () => void
  onRecord: (currency: Currency, amount: string) => void
  onOpenOperations: () => void
}) {
  const { me, group, groups, actions, notify, onMeChanged } = workspace
  switch (section) {
    case 'categories':
      return <CategoriesScreen me={me} group={group} notify={notify} onBack={onBack} />
    case 'groups':
      return <GroupsScreen me={me} groups={groups} actions={actions} notify={notify} onBack={onBack} />
    case 'reminders':
      return <RemindersScreen me={me} notify={notify} onBack={onBack} />
    case 'recurring':
      return <RecurringScreen me={me} group={group} onMeChanged={onMeChanged} notify={notify} onBack={onBack} />
    case 'debts':
      return <DebtsScreen me={me} group={group} notify={notify} onBack={onBack} />
    case 'converter':
      return <ConverterScreen group={group} language={me.language} onBack={onBack} onRecord={onRecord} />
    case 'import':
      return <ImportScreen me={me} group={group} initialToken={importToken} notify={notify} onBack={onBack} onOpenOperations={onOpenOperations} />
    default:
      return <PremiumScreen me={me} onBack={onBack} />
  }
}
