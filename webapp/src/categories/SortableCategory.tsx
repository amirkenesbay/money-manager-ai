import { type ReactNode } from 'react'
import type { Budget, Currency } from '../api/types'
import { strings } from '../strings'
import { GripIcon } from '../ui/icons'
import { useSortable } from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { budgetColor } from '../budgets/budgetTone'
import { Meter } from '../ui/Meter'
import { formatMoney } from '../format'
import { CAPTION } from '../ui/textStyles'

const REORDER_ROW = 'flex items-center gap-1'

const REORDER_HANDLE = 'flex size-touch items-center justify-center border-0 bg-transparent text-muted cursor-grab touch-none'

export function CategoryBudget({ budget, currency, language }: { budget: Budget; currency: Currency; language: string }) {
  return (
    <span className="mt-1.5 flex flex-col gap-1">
      <Meter percent={budget.percent} color={budgetColor(budget.percent)} />
      <span className={CAPTION}>{strings.budgetSpentOf(formatMoney(budget.spent, currency, language), formatMoney(budget.limit, currency, language))}</span>
    </span>
  )
}

export function SortableCategory({ id, handleLabel, children }: { id: string; handleLabel: string; children: ReactNode }) {
  const { setNodeRef, setActivatorNodeRef, transform, transition, isDragging, attributes, listeners } = useSortable({ id })
  const style = { transform: CSS.Transform.toString(transform), transition }
  return (
    <li ref={setNodeRef} style={style} data-reorder-id={id} data-dragging={isDragging || undefined}>
      <span className={REORDER_ROW}>
        {children}
        <button type="button" ref={setActivatorNodeRef} className={REORDER_HANDLE} aria-label={handleLabel} {...attributes} {...listeners}>
          <GripIcon />
        </button>
      </span>
    </li>
  )
}
