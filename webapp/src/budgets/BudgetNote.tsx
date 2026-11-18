import type { Category, Currency, Operation } from '../api/types'
import { formatMoney } from '../format'
import { strings } from '../strings'
import { GlassIcon } from '../ui/GlassIcon'
import { useBudgets } from './useBudgets'
import { AMOUNT, CAPTION } from '../ui/textStyles'
import { cn } from '../ui/cn'

export function BudgetNote({ groupId, category, amount, editing, currency, language }: {
  groupId: string
  category: Category
  amount: string | null
  editing: Operation | null
  currency: Currency
  language: string
}) {
  const budgets = useBudgets(groupId)
  const budget = budgets.state.status === 'ready' ? budgets.state.data.find((candidate) => candidate.categoryId === category.id) : undefined
  if (!budget) return null
  const alreadyCounted = editing?.categoryId === category.id && editing.type === 'EXPENSE' ? Number(editing.amount) : 0
  const left = Number(budget.remaining) + alreadyCounted - Number(amount ?? 0)
  const money = (value: number) => formatMoney(String(Math.abs(value)), currency, language)
  const limit = formatMoney(budget.limit, currency, language)
  if (left >= 0) return <p className="rounded-row px-3.5 py-2.5 text-sm shadow-glass-well" role="status">{strings.budgetAfterOperation(category.name, money(left), limit)}</p>
  return (
    <div className="glass flex items-center gap-3 rounded-[1.25rem] px-3.5 py-3" role="status">
      <span className="relative flex-none after:absolute after:-top-[0.3125rem] after:-right-[0.3125rem] after:grid after:size-[1.125rem] after:place-items-center after:rounded-full after:bg-negative after:text-xs after:font-hero after:text-on-negative after:shadow-[0_0_0_2px_var(--bg)] after:content-['!']">
        <GlassIcon emoji={category.icon} />
      </span>
      <span className="flex min-w-0 flex-col gap-1">
        <b className={cn(AMOUNT, 'font-action text-negative')}>{strings.budgetOverTitle(money(left))}</b>
        <span className={CAPTION}>{strings.budgetLimitLine(category.name, limit)}</span>
      </span>
    </div>
  )
}
