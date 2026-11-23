import { useState } from 'react'
import { playHaptic } from '../telegram/haptics'
import type { Account, Group, Operation } from '../api/types'
import { restrictToWindowEdges } from '@dnd-kit/modifiers'
import { DndContext, type DragEndEvent, type DragOverEvent, DragOverlay, type DragStartEvent } from '@dnd-kit/core'
import { AccountCarousel, CarouselCardGhost } from '../accounts/AccountCarousel'
import { AccountsOffer } from '../accounts/AccountsOffer'
import { AccountDock } from './AccountDock'
import { AskGreeting } from './AskGreeting'
import { bankIds, banksOf, primaryAccountOf } from '../accounts/accountLook'
import { useAccounts } from '../accounts/useAccounts'
import { ScreenTour } from '../onboarding/ScreenTour'
import { tourTarget } from '../onboarding/tourTarget'
import { formatMoney } from '../format'
import { strings } from '../strings'
import { ChevronDownIcon, EyeIcon, EyeOffIcon, RefreshIcon } from '../ui/icons'
import { GlassIcon } from '../ui/GlassIcon'
import { LoadError } from '../ui/LoadError'
import { HomeSkeleton } from '../ui/Skeleton'
import { MonthPulse } from './MonthPulse'
import { HomeScreenOffer } from './HomeScreenOffer'
import { HomeBudgets, HomeDebt, HomeRecent, OperationRowBody } from './HomeSections'
import { type BankDrop, type HomeDrag } from './homeDrag'
import { DND_MEASURING, DROP_ANIMATION, liftFeedback, useHoldSensors } from '../ui/dnd'
import { scrollToTop } from '../ui/motion'
import { useDashboard } from './useDashboard'
import { useBankView } from './useBankView'
import { useHiddenAmounts } from './useHiddenAmounts'
import { cn } from '../ui/cn'
import { ROW_LAYOUT } from './homeStyles'
import { AMOUNT, ERROR_TEXT } from '../ui/textStyles'

const HOME = '-mt-1 flex flex-col gap-4 leading-[1.2] *:[transition:opacity_0.25s_ease] short:gap-3 shorter:gap-2.5 motion-reduce:*:transition-none'
const HIDDEN_AMOUNTS = '[&_[data-secret]]:[filter:blur(0.45em)] [&_[data-secret]]:select-none [&_[data-secret]]:[transition:filter_var(--fade-duration)_ease-out]'
const DRAGGING = '[&>:not(header,[data-pinned])]:opacity-30 [&_[data-drop-bank]:not([data-drop-over],[data-lifted])]:animate-[home-drop-breathe_1.2s_var(--liquid-settle)_infinite_alternate] [&_[data-drop-bank]:not([data-drop-over],[data-lifted])]:outline-offset-3 [&_[data-drop-bank]:not([data-drop-over],[data-lifted])]:[outline:2px_dashed_color-mix(in_srgb,var(--accent)_70%,transparent)] motion-reduce:[&_[data-drop-bank]]:animate-none'
const GROUP = 'glass relative m-0 inline-flex h-touch min-w-0 items-center gap-1.5 rounded-pill px-4 text-[1.0625rem] font-label whitespace-nowrap focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-accent [&_select]:absolute [&_select]:inset-0 [&_select]:w-full [&_select]:cursor-pointer [&_select]:opacity-0 [&_span]:overflow-hidden [&_span]:text-ellipsis [&_svg]:flex-none'

const ASK_HINT_OPERATIONS = 5
const HOLD_RELEASE_PX = 8
const OVERLAY_MODIFIERS = [restrictToWindowEdges]

export function Dashboard({ groups, groupId, language, switchError, onSwitchGroup, onOpenOperations, onOpenBudgets, onOpenDebts, onOpenReports, onSelectOperation, onAsk, onCompose, onEditBalance, onOpenAccounts, onAddAccount, onTransfer, onMoveOperation, onPickAccount, onOperationMenu, onDeleteOperation, refreshPulse = 0 }: {
  groups: Group[]
  groupId: string
  language: string
  switchError: string | null
  onSwitchGroup: (groupId: string) => void
  onOpenOperations: () => void
  onOpenBudgets: () => void
  onOpenDebts: () => void
  onOpenReports: () => void
  onSelectOperation: (operation: Operation) => void
  onAsk: (question: string) => void
  onCompose: () => void
  onEditBalance: () => void
  onOpenAccounts: (bank: string | null) => void
  onAddAccount: () => void
  onTransfer: (fromAccountId: string, toAccountId: string) => void
  onMoveOperation: (operation: Operation, account: Account) => void
  onPickAccount: (operation: Operation) => void
  onOperationMenu: (operation: Operation) => void
  onDeleteOperation: (operation: Operation) => void
  refreshPulse?: number
}) {
  const dashboard = useDashboard(groupId)
  const ready = dashboard.state.status === 'ready' ? dashboard.state.data : null
  const group = groups.find((candidate) => candidate.id === groupId)
  const amounts = useHiddenAmounts()
  const accounts = useAccounts(groupId)
  const overview = accounts.state.status === 'ready' ? accounts.state.data : null
  const banks = overview ? banksOf(overview.accounts) : []
  const [activeSlide, setActiveSlide] = useState(0)
  const [dragging, setDragging] = useState<HomeDrag | null>(null)
  const [overBank, setOverBank] = useState<string | null>(null)
  const sensors = useHoldSensors()
  const activeBank = activeSlide > 0 ? banks[activeSlide - 1] ?? null : null
  const view = useBankView(groupId, activeBank ? bankIds(activeBank) : null)
  const accountNames = Object.fromEntries((overview?.accounts ?? []).map((account) => [account.id, account.name]))
  const primaryOf = (name: string) => {
    const bank = banks.find((candidate) => candidate.name === name)
    return bank ? primaryAccountOf(bank) : null
  }
  const transferBetween = (fromBank: string, toBank: string) => {
    const from = primaryOf(fromBank)
    const to = primaryOf(toBank)
    if (!from || !to) return
    playHaptic('liquidMerge')
    onTransfer(from.id, to.id)
  }
  const moveTo = (operation: Operation, bankName: string) => {
    const account = primaryOf(bankName)
    if (!account || account.id === operation.accountId) return
    playHaptic('liquidMerge')
    onMoveOperation(operation, account)
  }

  const toggleAmounts = () => {
    playHaptic('heartbeat')
    amounts.toggle()
  }

  const endDrag = () => {
    setDragging(null)
    setOverBank(null)
  }

  const dropped = ({ active, over, delta }: DragEndEvent) => {
    endDrag()
    const drag = active.data.current as HomeDrag | undefined
    const target = (over?.data.current as BankDrop | undefined)?.bank
    if (drag?.kind === 'operation' && !target && Math.hypot(delta.x, delta.y) < HOLD_RELEASE_PX) {
      onOperationMenu(drag.operation)
      return
    }
    if (!drag || !target) return
    if (drag.kind === 'operation') moveTo(drag.operation, target)
    else if (drag.bank !== target) transferBetween(drag.bank, target)
  }

  const hovered = ({ over }: DragOverEvent) => {
    const bank = (over?.data.current as BankDrop | undefined)?.bank ?? null
    if (bank && bank !== overBank) playHaptic('bubblePop')
    setOverBank(bank)
  }

  const lifted = ({ active }: DragStartEvent) => {
    const drag = active.data.current as HomeDrag | undefined
    liftFeedback()
    setDragging(drag ?? null)
    if (drag?.kind === 'bank') scrollToTop()
  }

  return (
    <DndContext sensors={sensors} measuring={DND_MEASURING} onDragStart={lifted} onDragOver={hovered} onDragEnd={dropped} onDragCancel={endDrag}>
    <div className={cn(HOME, amounts.hidden && HIDDEN_AMOUNTS, dragging && DRAGGING)}>
      {refreshPulse > 0 && <span key={refreshPulse} className="glass pointer-events-none top-[calc(var(--inset-top,0px)+0.75rem)] left-1/2 z-30 -ml-5 grid size-10 animate-[home-refresh_1s_ease-out_both] place-items-center rounded-full text-accent motion-reduce:[animation-name:home-refresh-fade] [&_svg]:animate-[home-refresh-spin_0.8s_linear_1] motion-reduce:[&_svg]:animate-none" role="status" aria-label={strings.refreshing}><RefreshIcon /></span>}
      <header className="flex items-center gap-2">
        <GroupSwitch groups={groups} activeGroupId={groupId} onSwitch={onSwitchGroup} />
        {ready && (
          <button
            type="button"
            className="glass pressable ml-auto inline-flex h-touch flex-none items-center gap-2 rounded-pill py-0 pr-3.5 pl-1.5"
            aria-label={strings.changeBalance(formatMoney(ready.balance.total, ready.balance.currency, language))}
            onClick={onEditBalance}
          >
            <GlassIcon kind="wallet" size="sm" className="rounded-full" />
            <b className={cn(AMOUNT, 'text-[1.0625rem]')} data-secret>{formatMoney(ready.balance.total, ready.balance.currency, language)}</b>
          </button>
        )}
        {ready && (
          <button
            type="button"
            className="glass pressable grid size-touch flex-none place-items-center rounded-full p-0 text-text"
            aria-label={amounts.hidden ? strings.showAmounts : strings.hideAmounts}
            aria-pressed={amounts.hidden}
            onClick={toggleAmounts}
          >
            {amounts.hidden ? <EyeOffIcon /> : <EyeIcon />}
          </button>
        )}
      </header>
      <AskGreeting onCompose={onCompose} />
      {switchError && <p className={ERROR_TEXT} role="alert">{switchError}</p>}
      {dashboard.state.status === 'loading' && <HomeSkeleton />}
      {dashboard.state.status === 'error' && <LoadError message={dashboard.state.message} onRetry={dashboard.reload} />}
      {ready && group && (
        <>
          {overview && banks.length > 0 && (
            <AccountCarousel banks={banks} total={Number(overview.total)} active={activeSlide} currency={ready.balance.currency} language={language}
              onSelect={setActiveSlide} onOpen={(index) => onOpenAccounts(index === 0 ? null : banks[index - 1]?.name ?? null)} />
          )}
          {overview && <AccountsOffer overview={overview} currency={ready.balance.currency} language={language} onOpen={onAddAccount} />}
          <MonthPulse summary={view?.summary ?? ready.summary} language={language} onOpen={onOpenReports} />
          <HomeDebt groupId={groupId} currency={ready.balance.currency} language={language} onOpen={onOpenDebts} />
          <HomeScreenOffer />
          {ready.summary.operationCount >= ASK_HINT_OPERATIONS && <ScreenTour hint="ASK" />}
          <HomeBudgets groupId={groupId} language={language} onOpenAll={onOpenBudgets} onAsk={onAsk} />
          <HomeRecent operations={(view?.operations ?? ready.operations).items} accountNames={accountNames} currency={ready.balance.currency} language={language} onOpenOperations={onOpenOperations} onSelectOperation={onSelectOperation} draggable={banks.length > 0}
            onPickAccount={banks.length > 0 ? onPickAccount : undefined} onDelete={onDeleteOperation} />
        </>
      )}
      {dragging?.kind === 'operation' && ready && banks.length > 0 && <AccountDock banks={banks} operation={dragging.operation} currency={ready.balance.currency} language={language} />}
    </div>
    <DragOverlay dropAnimation={DROP_ANIMATION} modifiers={OVERLAY_MODIFIERS}>
      {dragging?.kind === 'operation' && ready && (
        <div className={cn('glass', ROW_LAYOUT, 'w-full cursor-grabbing rounded-[1.25rem] px-3.5 shadow-[inset_0_1px_0_var(--glass-rim),0_22px_48px_var(--glass-shade)] [transform:scale(1.03)_rotate(-1.5deg)] [transition:width_0.35s_var(--liquid-settle)]', overBank && 'ml-auto w-64 [&_[data-slot=glass-icon]~span_span:last-child]:hidden')}>
          <OperationRowBody operation={dragging.operation} subtitle={dragging.subtitle} currency={ready.balance.currency} language={language}
            trailing={overBank && <span className="text-sm font-action whitespace-nowrap text-accent">{strings.moveTarget(overBank)}</span>} />
        </div>
      )}
      {dragging?.kind === 'bank' && ready && <CarouselCardGhost name={dragging.bank} tint={dragging.tint} balance={dragging.balance} currency={ready.balance.currency} language={language} />}
    </DragOverlay>
    </DndContext>
  )
}

function GroupSwitch({ groups, activeGroupId, onSwitch }: {
  groups: Group[]
  activeGroupId: string
  onSwitch: (groupId: string) => void
}) {
  const active = groups.find((group) => group.id === activeGroupId)
  if (groups.length < 2) return <h1 className={GROUP}>{active?.name}</h1>
  return (
    <label className={GROUP} {...tourTarget('group')}>
      <span>{active?.name}</span>
      <ChevronDownIcon />
      <select aria-label={strings.groupLabel} value={activeGroupId} onChange={(event) => onSwitch(event.target.value)}>
        {groups.map((group) => <option key={group.id} value={group.id}>{group.name}</option>)}
      </select>
    </label>
  )
}
