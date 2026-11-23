import { useDroppable } from '@dnd-kit/core'
import type { CSSProperties } from 'react'
import { AccountIcon } from '../accounts/AccountIcon'
import { type Bank, bankShape, tintOf } from '../accounts/accountLook'
import type { Currency, Operation } from '../api/types'
import { formatMoney } from '../format'
import { strings } from '../strings'
import { AMOUNT } from '../ui/textStyles'
import { cn } from '../ui/cn'
import { type BankDrop, dockDropId } from './homeDrag'

const POP_STEP_MS = 60
const DOCK = 'fixed inset-x-0 bottom-[calc(max(1.375rem,var(--inset-bottom))+5rem)] z-5 mx-auto flex w-[min(100%-2rem,var(--column))] animate-[dock-in_0.5s_var(--liquid-settle)_both] justify-around gap-1 overflow-x-auto rounded-[2rem] bg-glass-strong px-2 py-3 shadow-glass backdrop-glass'
const ITEM = 'group flex w-22 flex-none animate-[bubble-pop_0.6s_var(--liquid-settle)_both] flex-col items-center gap-1 data-current:opacity-45'
const BUBBLE = 'rounded-full [transition:transform_0.45s_var(--liquid-settle),box-shadow_0.3s] group-data-over:scale-x-118 group-data-over:scale-y-112 group-data-over:shadow-[0_0_0_3px_var(--bg),0_0_0_5px_var(--accent),0_10px_26px_var(--glass-accent-glow)]'

export function AccountDock({ banks, operation, currency, language }: { banks: Bank[]; operation: Operation; currency: Currency; language: string }) {
  const change = operation.type === 'INCOME' ? Number(operation.amount) : -Number(operation.amount)
  return (
    <div className={DOCK} data-pinned role="group" aria-label={strings.moveToAccount}>
      {banks.map((bank, index) => (
        <DockBank key={bank.name} bank={bank} index={index} current={bank.accounts.some((account) => account.id === operation.accountId)} change={change} currency={currency} language={language} />
      ))}
    </div>
  )
}

function DockBank({ bank, index, current, change, currency, language }: { bank: Bank; index: number; current: boolean; change: number; currency: Currency; language: string }) {
  const { setNodeRef, isOver } = useDroppable({ id: dockDropId(bank.name), data: { bank: bank.name } satisfies BankDrop, disabled: current })
  const balance = isOver ? bank.balance + change : bank.balance
  return (
    <span ref={setNodeRef} className={ITEM} data-over={isOver || undefined} data-current={current || undefined} style={{ animationDelay: `${index * POP_STEP_MS}ms` } as CSSProperties}>
      <span className={BUBBLE}><AccountIcon shape={bankShape(bank.name)} tint={tintOf(bank.color)} bank={bank.name} size="bubble" onCard /></span>
      <span className="max-w-full truncate text-xs font-action">{bank.name}</span>
      {current
        ? <small className="text-xs text-muted">{strings.accountCurrent}</small>
        : <small className={cn(AMOUNT, 'text-xs text-muted [transition:color_0.3s] group-data-over:text-accent')} data-secret>{formatMoney(String(balance), currency, language)}</small>}
    </span>
  )
}
