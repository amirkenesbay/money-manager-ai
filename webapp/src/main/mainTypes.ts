import type { CategoryType, Currency, Group, Me, Operation } from '../api/types'
import type { GroupActions } from '../groups/GroupsScreen'
import type { Section } from '../more/MoreScreen'
import type { Tab } from '../ui/tabs'
import type { Notify } from '../ui/useToast'
import type { VoiceStart } from '../voice/VoiceFlow'

export type SecondaryTab = Exclude<Tab, 'home'>

export type Overlay =
  | { kind: 'form'; operation: Operation | null; type?: CategoryType; categoryId?: string; currency?: Currency; amount?: string; bank?: string; accountId?: string }
  | { kind: 'detail'; operation: Operation }
  | { kind: 'section'; section: Section }
  | { kind: 'voice'; start?: VoiceStart }
  | { kind: 'accounts'; bank: string | null; create?: boolean }
  | { kind: 'transfer'; fromAccountId: string | null; toAccountId?: string | null; amount: string; back: Overlay | null }

export type OperationOverlayState = Extract<Overlay, { kind: 'form' | 'detail' }>

export interface Navigation {
  addOperation: (type?: CategoryType) => void
  selectOperation: (operation: Operation) => void
  openSection: (section: Section) => void
  showWelcome: () => void
  ask: (question: string) => void
}

export interface Workspace {
  me: Me
  group: Group
  groups: Group[]
  actions: GroupActions
  notify: Notify
  onMeChanged: (me: Me) => void
}
