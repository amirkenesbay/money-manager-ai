import { type ReactNode, useEffect, useState } from 'react'
import type { CategoryType, Currency } from '../api/types'
import { fetchBalance } from '../dashboard/dashboardApi'
import { formatMoney } from '../format'
import { strings } from '../strings'
import { GlassIcon } from '../ui/GlassIcon'
import { cn } from '../ui/cn'
import { ENTRY_BALANCE, ENTRY_HEAD } from './operationStyles'
import { AMOUNT, CAPTION } from '../ui/textStyles'

export function EntryHead({ groupId, showBalance, version, type, amount, currency, language, onEditBalance, children }: {
  groupId: string
  showBalance: boolean
  version: number
  type: CategoryType
  amount: string | null
  currency: Currency
  language: string
  onEditBalance: () => void
  children: ReactNode
}) {
  const [total, setTotal] = useState<number | null>(null)

  useEffect(() => {
    if (!showBalance) return undefined
    const controller = new AbortController()
    fetchBalance(groupId, controller.signal)
      .then((balance) => setTotal(Number(balance.total)))
      .catch(() => setTotal(null))
    return () => controller.abort()
  }, [groupId, showBalance, version])

  const money = (value: number) => formatMoney(String(value), currency, language)
  const change = amount === null ? 0 : Number(amount) * (type === 'INCOME' ? 1 : -1)
  return (
    <div className={ENTRY_HEAD}>
      {total !== null && (
        <button type="button" className={cn(ENTRY_BALANCE, 'pressable')} aria-label={strings.changeBalance(money(total))} onClick={onEditBalance}>
          <GlassIcon kind="wallet" size="sm" className="rounded-full" />
          <span className={AMOUNT}>{money(total)}</span>
        </button>
      )}
      {children}
      {total !== null && change !== 0 && <span className={cn(CAPTION, AMOUNT, 'basis-full pl-1')}>{strings.balanceAfter(money(total + change))}</span>}
    </div>
  )
}
