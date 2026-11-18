import { useState, type ReactNode } from 'react'
import { AnimatePresence, motion, useDragControls } from 'motion/react'
import { useDraggable } from '@dnd-kit/core'
import { type SwipeAction, SwipeReveal } from '../ui/SwipeReveal'
import type { Budget, Currency, Operation } from '../api/types'
import { useDragClickGuard } from '../ui/dnd'
import { ROW_MOTION } from '../ui/motion'
import { type HomeDrag, operationDragId } from './homeDrag'
import { AskChip } from '../ask/AskChip'
import { budgetColor, needsAttention } from '../budgets/budgetTone'
import { useBudgets } from '../budgets/useBudgets'
import { useDebts } from '../debts/useDebts'
import { formatDayLabel, formatMoney, formatNumber, formatSignedMoney } from '../format'
import { FULL_PERCENT } from '../percent'
import { strings } from '../strings'
import { ArrowDownIcon, ChevronRightIcon, SwapIcon, TrashIcon } from '../ui/icons'
import { GlassIcon } from '../ui/GlassIcon'
import { cn } from '../ui/cn'
import { ICON_SHORTER, ROW_LAYOUT } from './homeStyles'
import { AMOUNT } from '../ui/textStyles'

const SECTION = 'flex flex-col gap-4 short:gap-2.5 shorter:gap-2'

const BUDGET_TILES = 3

export function HomeDebt({ groupId, currency, language, onOpen }: {
  groupId: string
  currency: Currency
  language: string
  onOpen: () => void
}) {
  const debts = useDebts(groupId)
  if (debts.state.status !== 'ready') return null
  const balance = Number(debts.state.data.balance)
  if (balance === 0) return null
  const owed = balance > 0
  return (
    <button type="button" className={cn('glass pressable flex min-h-15 w-full items-center gap-3 rounded-[1.875rem] py-0 pr-3.5 pl-2.5 text-left text-[1rem] text-text short:min-h-13 shorter:min-h-11 shorter:rounded-[1.375rem] [&_svg]:text-muted', ICON_SHORTER)} aria-label={strings.debtsTitle} onClick={onOpen}>
      <GlassIcon kind="debts" />
      <span className="flex-1">{owed ? strings.homeDebtOwed : strings.homeDebtMine}</span>
      <span className={AMOUNT} data-secret>{formatMoney(String(Math.abs(balance)), currency, language)}</span>
      <ChevronRightIcon />
    </button>
  )
}

export function HomeBudgets({ groupId, language, onOpenAll, onAsk }: {
  groupId: string
  language: string
  onOpenAll: () => void
  onAsk: (question: string) => void
}) {
  const budgets = useBudgets(groupId)
  if (budgets.state.status !== 'ready' || budgets.state.data.length === 0) return null
  const all = budgets.state.data
  const shown = [...all].sort((left, right) => right.percent - left.percent).slice(0, BUDGET_TILES)
  const attention = all.find(needsAttention)
  return (
    <section className={SECTION} aria-label={strings.budgetsTitle}>
      <SectionHead title={strings.budgetsTitle} action={strings.seeAll} actionLabel={strings.budgetsTitle} onAction={onOpenAll} />
      <div className="grid grid-cols-3 gap-2.5">
        {shown.map((budget) => <BudgetTile key={budget.categoryId} budget={budget} language={language} onOpen={onOpenAll} />)}
      </div>
      {attention && <AskChip place="budget" question={strings.askBudgetChip(attention.name)} onAsk={onAsk} />}
    </section>
  )
}

function BudgetTile({ budget, language, onOpen }: { budget: Budget; language: string; onOpen: () => void }) {
  return (
    <button type="button" className={cn('glass pressable flex min-w-0 flex-col gap-2 rounded-[1.5rem] p-3 text-left text-text short:gap-1.5 short:p-2.5 short:[&_[data-slot=glass-icon]]:size-8 shorter:gap-1 shorter:rounded-[1.125rem] shorter:px-2.5 shorter:py-2', ICON_SHORTER)} onClick={onOpen}>
      <GlassIcon emoji={budget.icon} />
      <span className="truncate text-md font-label shorter:text-sm">{budget.name}</span>
      <span className="block h-1.5 overflow-hidden rounded-[0.1875rem] bg-(--tint)" aria-hidden="true">
        <i className="block h-full rounded-[inherit]" style={{ width: `${Math.min(FULL_PERCENT, budget.percent)}%`, background: budgetColor(budget.percent) }} />
      </span>
      <span className={cn(AMOUNT, 'text-xs leading-[1.3] text-muted')} data-secret>{`${formatNumber(budget.spent, language)} / ${formatNumber(budget.limit, language)}`}</span>
    </button>
  )
}

export function HomeRecent({ operations, accountNames = {}, currency, language, draggable = false, onOpenOperations, onSelectOperation, onPickAccount, onDelete }: {
  operations: Operation[]
  accountNames?: Record<string, string>
  currency: Currency
  language: string
  onOpenOperations: () => void
  onSelectOperation: (operation: Operation) => void
  draggable?: boolean
  onPickAccount?: (operation: Operation) => void
  onDelete?: (operation: Operation) => void
}) {
  const today = new Date()
  return (
    <section className={SECTION} aria-label={strings.recentOperationsTitle}>
      <SectionHead title={strings.recentOperationsTitle} action={operations.length > 0 ? strings.seeAll : null} actionLabel={strings.allOperations} onAction={onOpenOperations} />
      {operations.length === 0
        ? (
          <>
            <p className="glass m-0 rounded-[1.5rem] px-[1.125rem] py-4 leading-[1.5] text-muted">{strings.recentOperationsEmpty}</p>
            <span className="flex justify-center text-accent"><ArrowDownIcon /></span>
          </>
        )
        : (
          <ul className="glass m-0 list-none rounded-[1.75rem] px-3.5 py-1.5">
            <AnimatePresence initial={false}>
            {operations.map((operation) => (
              <RecentRow key={operation.id} operation={operation} subtitle={[formatDayLabel(operation.operationDate, today, language), operation.accountId ? accountNames[operation.accountId] : null, operation.description].filter(Boolean).join(', ')}
                currency={currency} language={language} draggable={draggable} onSelect={() => onSelectOperation(operation)}
                onPickAccount={onPickAccount && (() => onPickAccount(operation))} onDelete={onDelete && (() => onDelete(operation))} />
            ))}
            </AnimatePresence>
          </ul>
        )}
    </section>
  )
}

export function OperationRowBody({ operation, subtitle, currency, language, trailing }: { operation: Operation; subtitle: string; currency: Currency; language: string; trailing?: ReactNode }) {
  return (
    <>
      <GlassIcon emoji={operation.categoryIcon} />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="text-[1rem] font-label shorter:text-lg">{operation.categoryName}</span>
        <span className="truncate text-sm text-muted">{subtitle}</span>
      </span>
      {trailing ?? (
        <span className={cn(AMOUNT, operation.type === 'INCOME' && 'text-accent')} data-secret>
          {formatSignedMoney(operation.type, operation.amount, currency, language)}
        </span>
      )}
    </>
  )
}

function RecentRow({ operation, subtitle, currency, language, draggable, onSelect, onPickAccount, onDelete }: {
  operation: Operation
  subtitle: string
  currency: Currency
  language: string
  draggable: boolean
  onSelect: () => void
  onPickAccount?: () => void
  onDelete?: () => void
}) {
  const swipe = useDragControls()
  const [open, setOpen] = useState(false)
  const dragId = operationDragId(operation.id)
  const { setNodeRef, isDragging, listeners } = useDraggable({ id: dragId, data: { kind: 'operation', operation, subtitle } satisfies HomeDrag, disabled: !draggable })
  const justDragged = useDragClickGuard((activeId) => { if (activeId === dragId) swipe.cancel() })
  const select = () => { if (!justDragged()) onSelect() }
  const actions: SwipeAction[] = [
    ...(onPickAccount ? [{ label: strings.accountPickTitle, icon: <SwapIcon />, onClick: onPickAccount }] : []),
    ...(onDelete ? [{ label: strings.delete, icon: <TrashIcon />, tone: 'danger' as const, onClick: onDelete }] : []),
  ]
  const row = <button type="button" className={cn(ROW_LAYOUT, 'border-0 bg-transparent', ICON_SHORTER)} data-home-row onClick={select}><OperationRowBody operation={operation} subtitle={subtitle} currency={currency} language={language} /></button>
  return (
    <motion.li ref={setNodeRef} className={cn('relative touch-manipulation overflow-hidden border-line select-none not-first:border-t [-webkit-touch-callout:none]', isDragging && '[&_[data-home-row]]:opacity-35')} {...listeners}
      {...ROW_MOTION}>
      {actions.length > 0
        ? <SwipeReveal controls={swipe} open={open} onOpenChange={setOpen} actions={actions}>{row}</SwipeReveal>
        : row}
    </motion.li>
  )
}

function SectionHead({ title, action, actionLabel, onAction }: { title: string; action: string | null; actionLabel?: string; onAction: () => void }) {
  return (
    <span className="flex items-baseline justify-between [&_h2]:m-0 [&_h2]:text-[1.25rem] [&_h2]:font-heading short:[&_h2]:text-[1.125rem] shorter:[&_h2]:text-[1.0625rem]">
      <h2>{title}</h2>
      {action && <button type="button" className="-my-[0.8125rem] min-h-touch border-0 bg-transparent p-0 text-lg font-action text-accent" aria-label={actionLabel} onClick={onAction}>{action}</button>}
    </span>
  )
}
