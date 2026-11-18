import { Suspense, useEffect, useMemo, useState } from 'react'
import { GROUPS_CACHE_KEY } from '../api/cacheKeys'
import { serverMessage } from '../api/client'
import { RefreshEpoch } from '../api/refreshEpoch'
import type { AnswerLink, AppHint, Group, Me, Operation } from '../api/types'
import { useAsync } from '../api/useAsync'
import { AskTopicsSheet } from '../ask/AskTopicsSheet'
import { Dashboard } from '../dashboard/Dashboard'
import { activateGroup, fetchGroups } from '../groups/groupsApi'
import type { GroupActions } from '../groups/GroupsScreen'
import { useDeviceTimezone } from '../me/useDeviceTimezone'
import { BalanceSheet } from '../more/BalanceSheet'
import { HintsProvider } from '../onboarding/Hint'
import { useHints } from '../onboarding/hintsContext'
import { SpotlightTour } from '../onboarding/SpotlightTour'
import { tourSteps } from '../onboarding/tourSteps'
import type { SaveResult } from '../operation/OperationForm'
import { OperationMenu } from '../operation/OperationMenu'
import { operationSummary } from '../operation/operationSummary'
import { useQuickCategories } from '../operation/useQuickCategories'
import type { OperationActions } from '../operations/operationActions'
import { startRepeating } from '../recurring/repeatOperation'
import { strings } from '../strings'
import { cn } from '../ui/cn'
import { lazyNamed } from '../ui/lazyNamed'
import { LoadError } from '../ui/LoadError'
import { ManualFab } from '../ui/ManualFab'
import { scrollToTop, withMotion } from '../ui/motion'
import { BootSkeleton, SkeletonRows } from '../ui/Skeleton'
import { TabBar } from '../ui/TabBar'
import { type Tab, TABS } from '../ui/tabs'
import { IslandToaster } from '../ui/Toast'
import { useRefreshOnReturn } from '../ui/useRefreshOnReturn'
import { useToast } from '../ui/useToast'
import { launchImportToken, launchMonth, launchScreen } from './launchScreen'
import { reportLaunchSource } from './launchSourceReport'
import { launchOverlay, launchTab } from './launchState'
import type { Navigation, Overlay, SecondaryTab, Workspace } from './mainTypes'
import { OperationOverlay } from './OperationOverlay'
import { SectionScreen } from './SectionScreen'
import { TabContent, TabPanel } from './TabContent'
import { useOperationMutations } from './useOperationMutations'
import { SCREEN, WITH_TAB_BAR } from '../ui/styles'

const ENTRY_SCREEN = 'has-data-entry:gap-2 has-data-entry:pt-[calc(0.75rem+var(--inset-top))] [@media(max-height:680px)]:has-data-entry:gap-2 [@media(max-height:680px)]:has-data-entry:pt-[calc(0.75rem+var(--inset-top))]'

const SECONDARY_TABS = TABS.filter((candidate): candidate is SecondaryTab => candidate !== 'home')

const WELCOME_COVERS: AppHint[] = ['WELCOME', 'ASK']

const OVERLAY_SKELETON_ROWS = 3

const MONTHLY = { unit: 'MONTH', interval: 1 } as const

const AccountsScreen = lazyNamed(() => import('../accounts/AccountsScreen'), 'AccountsScreen')
const TransferScreen = lazyNamed(() => import('../accounts/TransferScreen'), 'TransferScreen')
const VoiceFlow = lazyNamed(() => import('../voice/VoiceFlow'), 'VoiceFlow')

export function MainScreen({ me, activeGroupId, onMeChanged }: { me: Me; activeGroupId: string; onMeChanged: (me: Me) => void }) {
  const groups = useAsync(fetchGroups, GROUPS_CACHE_KEY)
  useDeviceTimezone(me, onMeChanged)

  if (groups.state.status === 'loading') return <BootSkeleton />
  if (groups.state.status === 'error') {
    return <main className={SCREEN} data-screen><LoadError message={groups.state.message} onRetry={groups.reload} /></main>
  }
  return (
    <HintsProvider me={me} onMeChanged={onMeChanged}>
      <GroupScreens me={me} initialGroups={groups.state.data} initialGroupId={activeGroupId} onMeChanged={onMeChanged} />
    </HintsProvider>
  )
}

function GroupScreens({ me, initialGroups, initialGroupId, onMeChanged }: {
  me: Me
  initialGroups: Group[]
  initialGroupId: string
  onMeChanged: (me: Me) => void
}) {
  const [groups, setGroups] = useState(initialGroups)
  const [groupId, setGroupId] = useState(initialGroupId)
  const [switchError, setSwitchError] = useState<string | null>(null)
  const [tab, setTab] = useState<Tab>(launchTab)
  const [overlay, setOverlay] = useState<Overlay | null>(launchOverlay)
  const [version, setVersion] = useState(0)
  const [epoch, setEpoch] = useState(0)
  const [homePulse, setHomePulse] = useState(0)
  const [questionsOpen, setQuestionsOpen] = useState(() => launchScreen() === 'ask')
  const [reportsMonth, setReportsMonth] = useState<string | null>(launchMonth)
  const [operationsSearch, setOperationsSearch] = useState<string | null>(null)
  const [importToken, setImportToken] = useState<string | null>(launchImportToken)
  const [menuFor, setMenuFor] = useState<Operation | null>(null)
  const [balanceOpen, setBalanceOpen] = useState(false)
  const quickCategories = useQuickCategories(groupId)
  const hints = useHints()
  const [welcomeOpen, setWelcomeOpen] = useState(() => !hints.isSeen('WELCOME') && launchScreen() === null)
  const toast = useToast()
  useEffect(() => reportLaunchSource(), [])
  const group = groups.find((candidate) => candidate.id === groupId)
  const refresh = () => setVersion((value) => value + 1)
  const summary = (operation: Operation) => group ? operationSummary(operation, group.currency, me.language) : undefined
  const open = (next: Overlay) => withMotion('forward', () => setOverlay(next))
  const goBack = (next: Overlay | null, after?: () => void) => withMotion('back', () => {
    setOverlay(next)
    after?.()
  })
  const refreshData = () => setEpoch((value) => value + 1)
  useRefreshOnReturn(refreshData)
  const switchTab = (next: Tab) => {
    if (next === 'home' && tab === 'home' && !overlay) {
      scrollToTop()
      refreshData()
      setHomePulse((value) => value + 1)
      return
    }
    withMotion('fade', () => setTab(next))
  }

  const activate = async (target: Group): Promise<boolean> => {
    setSwitchError(null)
    try {
      await activateGroup(target.id)
      setGroupId(target.id)
      setGroups((list) => list.map((candidate) => ({ ...candidate, isActive: candidate.id === target.id })))
      return true
    } catch (error) {
      setSwitchError(serverMessage(error) ?? strings.groupSwitchFailed)
      return false
    }
  }

  const actions: GroupActions = {
    created: (created) => {
      setGroups((list) => [...list.map((candidate) => ({ ...candidate, isActive: false })), { ...created, isActive: true }])
      setGroupId(created.id)
      refresh()
    },
    updated: (updated) => {
      setGroups((list) => list.map((candidate) => (candidate.id === updated.id ? { ...updated, isActive: candidate.isActive } : candidate)))
      refresh()
    },
    deleted: (deleted) => {
      const remaining = groups.filter((candidate) => candidate.id !== deleted.id)
      setGroups(remaining)
      const fallback = remaining.find((candidate) => candidate.type === 'PERSONAL') ?? remaining[0]
      if (deleted.id === groupId && fallback) void activate(fallback)
      refresh()
    },
    activate,
  }

  const navigation: Navigation = {
    addOperation: (type) => open({ kind: 'form', operation: null, type }),
    selectOperation: (operation) => open({ kind: 'detail', operation }),
    openSection: (section) => open(section === 'accounts' ? { kind: 'accounts', bank: null } : { kind: 'section', section }),
    showWelcome: () => {
      setTab('home')
      window.scrollTo({ top: 0 })
      setWelcomeOpen(true)
    },
    ask: (question) => {
      setQuestionsOpen(false)
      open({ kind: 'voice', start: { kind: 'question', text: question } })
    },
  }

  const recordVoice = () => {
    setQuestionsOpen(false)
    open({ kind: 'voice' })
  }

  const openLink = (link: AnswerLink) => {
    if (link.screen === 'CATEGORIES' || link.screen === 'RECURRING') {
      open({ kind: 'section', section: link.screen === 'CATEGORIES' ? 'categories' : 'recurring' })
      return
    }
    goBack(null, () => {
      if (link.screen === 'REPORTS') setReportsMonth(link.month)
      else setOperationsSearch(link.search)
      refresh()
      setTab(link.screen === 'REPORTS' ? 'reports' : 'operations')
    })
  }

  const welcomeSteps = useMemo(() => (group ? tourSteps(group) : []), [group])

  const finishWelcome = (tryVoice: boolean) => {
    setWelcomeOpen(false)
    WELCOME_COVERS.filter((hint) => !hints.isSeen(hint)).forEach(hints.dismiss)
    if (tryVoice) open({ kind: 'voice' })
  }

  const mutations = useOperationMutations({ groupId, refresh, summary, toast })

  const recorded = (operations: Operation[], note?: string) => {
    goBack(null, () => {
      refresh()
      setTab('home')
    })
    const detail = note ?? mutations.listDetail(operations)
    toast.show({ title: strings.savedToast, detail, celebrate: true, action: { label: strings.undo, onClick: () => void mutations.undo(operations) } })
  }

  const operationActions: OperationActions = {
    edit: (operation) => open({ kind: 'form', operation }),
    remove: (operation) => void mutations.remove(operation),
    menu: setMenuFor,
  }

  const saved = ({ operation, created, note }: SaveResult) => {
    if (created) {
      recorded([operation], note)
      return
    }
    goBack({ kind: 'detail', operation }, refresh)
    toast.show({ title: strings.changedToast, detail: summary(operation) })
  }

  const deleted = (operation: Operation) => {
    goBack(null, refresh)
    toast.show({ title: strings.deletedToast, detail: summary(operation) })
  }

  const closeSection = () => goBack(null, refresh)

  const balanceChanged = (next: Group) => {
    actions.updated(next)
    toast.show({ title: strings.balanceSavedToast, detail: next.name })
  }

  const workspace: Workspace | null = group ? { me, group, groups, actions, notify: toast.show, onMeChanged } : null

  return (
    <RefreshEpoch.Provider value={epoch}>
      <main className={cn(SCREEN, ENTRY_SCREEN, !overlay && WITH_TAB_BAR)} data-screen>
        <Suspense fallback={<SkeletonRows count={OVERLAY_SKELETON_ROWS} />}>
        {overlay?.kind === 'section' && workspace && (
          <SectionScreen
            key={overlay.section}
            section={overlay.section}
            workspace={workspace}
            importToken={importToken}
            onBack={() => {
              setImportToken(null)
              closeSection()
            }}
            onRecord={(currency, amount) => open({ kind: 'form', operation: null, currency, amount })}
            onOpenOperations={() => goBack(null, () => {
              setImportToken(null)
              refresh()
              setTab('operations')
            })}
          />
        )}
        {overlay?.kind === 'voice' && group && (
          <VoiceFlow
            me={me}
            group={group}
            onClose={closeSection}
            onManual={() => navigation.addOperation()}
            onSaved={recorded}
            onLoanSaved={(title, detail) => {
              goBack(null, refresh)
              toast.show({ title, detail })
            }}
            onTransfer={(transfer) => open({ kind: 'transfer', fromAccountId: transfer.fromAccountId, toAccountId: transfer.toAccountId, amount: transfer.amount ?? '', back: null })}
            onOpenLink={openLink}
          />
        )}
        {overlay?.kind === 'accounts' && group && (
          <AccountsScreen
            group={group}
            userId={me.userId}
            language={me.language}
            initialBank={overlay.bank}
            navigation={{
              onBack: closeSection,
              onTransfer: (fromAccountId, toAccountId) => open({ kind: 'transfer', fromAccountId, toAccountId, amount: '', back: overlay }),
              onChanged: (title) => toast.show({ title }),
              onRecord: ({ accountId, amount, type }) => open({ kind: 'form', operation: null, type, amount, accountId }),
            }}
          />
        )}
        {overlay?.kind === 'transfer' && group && (
          <TransferScreen
            group={group}
            userId={me.userId}
            language={me.language}
            initialFromId={overlay.fromAccountId}
            initialToId={overlay.toAccountId ?? null}
            initialAmount={overlay.amount}
            onBack={() => goBack(overlay.back)}
            onExit={() => goBack({ kind: 'form', operation: null, amount: overlay.amount })}
            onDone={(detail) => {
              goBack(overlay.back, refresh)
              toast.show({ title: strings.accountTransferDone, detail })
            }}
          />
        )}
        {overlay && (overlay.kind === 'form' || overlay.kind === 'detail') && group && (
          <OperationOverlay
            overlay={overlay}
            group={group}
            me={me}
            onClose={() => goBack(null)}
            onEdit={(operation) => open({ kind: 'form', operation })}
            onBackToDetail={(operation) => goBack({ kind: 'detail', operation })}
            onSaved={saved}
            onDeleted={deleted}
            onBalanceChanged={balanceChanged}
            onTransfer={(fromAccountId, amount) => open({ kind: 'transfer', fromAccountId, amount, back: null })}
          />
        )}
        </Suspense>
        <div className="contents" style={overlay ? { display: 'none' } : undefined}>
          <TabPanel active={tab === 'home' || !workspace} hintsVisible={!overlay && !welcomeOpen}>
            <Dashboard
              key={`${groupId}-${version}`}
              groups={groups}
              groupId={groupId}
              language={me.language}
              switchError={switchError}
              onSwitchGroup={(nextGroupId) => {
                const target = groups.find((candidate) => candidate.id === nextGroupId)
                if (target) void activate(target)
              }}
              onOpenOperations={() => switchTab('operations')}
              onOpenBudgets={() => navigation.openSection('categories')}
              onOpenDebts={() => navigation.openSection('debts')}
              onAddIncome={() => navigation.addOperation('INCOME')}
              onSelectOperation={navigation.selectOperation}
              onAsk={navigation.ask}
              onEditBalance={() => setBalanceOpen(true)}
              onOpenAccounts={(bank) => open({ kind: 'accounts', bank })}
              refreshPulse={homePulse}
              onTransfer={(fromAccountId, toAccountId) => open({ kind: 'transfer', fromAccountId, toAccountId, amount: '', back: null })}
              onMoveOperation={(operation, account) => void mutations.moveToAccount(operation, account)}
              onDeleteOperation={operationActions.remove}
            />
          </TabPanel>
          {workspace && SECONDARY_TABS.map((candidate) => (
            <TabPanel key={`${candidate}-${groupId}-${version}`} active={tab === candidate} hintsVisible={!overlay && !welcomeOpen}>
              <TabContent tab={candidate} workspace={workspace} navigation={navigation} reportsMonth={reportsMonth} operationsSearch={operationsSearch} operationActions={operationActions} />
            </TabPanel>
          ))}
          <TabBar active={tab} onSelect={switchTab} onRecordVoice={recordVoice} onShowQuestions={() => setQuestionsOpen(true)} />
          <ManualFab quickCategories={quickCategories} onOpen={(category) => open({ kind: 'form', operation: null, categoryId: category?.id })} onDropOnBank={tab === 'home' ? (bank) => open({ kind: 'form', operation: null, bank }) : undefined} />
        </div>
      </main>
      {welcomeOpen && group && !overlay && <SpotlightTour steps={welcomeSteps} finishLabel={strings.welcomeTryVoice} laterLabel={strings.homeScreenLater} onFinish={finishWelcome} />}
      {questionsOpen && !welcomeOpen && !overlay && (
        <AskTopicsSheet groupId={groupId} onAsk={navigation.ask} onRecord={recordVoice} onClose={() => setQuestionsOpen(false)} />
      )}
      {menuFor && group && (
        <OperationMenu
          operation={menuFor}
          currency={group.currency}
          language={me.language}
          onRepeat={() => void mutations.repeatToday(menuFor)}
          onRecurring={() => void startRepeating(groupId, menuFor, MONTHLY).then((note) => toast.show({ title: note }))}
          onCopy={() => void mutations.copy(menuFor)}
          onDelete={() => void mutations.remove(menuFor)}
          onClose={() => setMenuFor(null)}
        />
      )}
      {balanceOpen && group && (
        <BalanceSheet group={group} onSaved={(next) => { setBalanceOpen(false); balanceChanged(next) }} onClose={() => setBalanceOpen(false)} />
      )}
      <IslandToaster />
    </RefreshEpoch.Provider>
  )
}
