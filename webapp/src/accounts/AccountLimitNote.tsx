import type { Account, Currency, Operation } from '../api/types'
import { budgetColor } from '../budgets/budgetTone'
import { formatMoney } from '../format'
import { strings } from '../strings'
import { cn } from '../ui/cn'
import { limitOf, limitState } from './accountLimit'
import { LIMIT_TEXT } from './accountStyles'

const PERCENT = 100
const FULL_BAR = 1

export function AccountLimitNote({ account, amount, editing, currency, language }: {
  account: Account | null
  amount: string | null
  editing: Operation | null
  currency: Currency
  language: string
}) {
  const current = account ? limitOf(account) : null
  if (!account || !current) return null
  const alreadyCounted = editing?.accountId === account.id && editing.type === 'EXPENSE' ? Number(editing.amount) : 0
  const spentBefore = Math.max(0, current.spent - alreadyCounted)
  const entered = Number(amount ?? 0)
  const after = limitState(current.limit, spentBefore + entered)
  const money = formatMoney(String(Math.abs(after.remaining)), currency, language)
  const beforeShare = Math.min(FULL_BAR, spentBefore / current.limit)
  const expenseShare = Math.min(FULL_BAR - beforeShare, entered / current.limit)
  return (
    <div className="flex flex-col gap-2 rounded-row px-3.5 py-2.5 shadow-glass-well" role="status">
      <span className={cn('text-sm', LIMIT_TEXT[after.tone])}>
        {after.tone === 'over' ? strings.limitNoteOver(account.name, money) : strings.limitNoteLeft(account.name, money)}
      </span>
      <span className="flex h-1.5 overflow-hidden rounded-full bg-line" aria-hidden="true">
        <i className="block h-full bg-muted" style={{ width: `${beforeShare * PERCENT}%` }} />
        <i className="block h-full" style={{ width: `${expenseShare * PERCENT}%`, background: budgetColor(after.share * PERCENT) }} />
      </span>
    </div>
  )
}
