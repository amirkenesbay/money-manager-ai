import { strings } from '../strings'
import { Button } from '../ui/Button'
import type { Account } from '../api/types'
import { AmountRow } from './AccountSheetParts'
import { AMOUNT_ROW } from './accountStyles'
import { AMOUNT } from '../ui/textStyles'
import { cn } from '../ui/cn'

export function AccountLimitRows({ account, month, money, disabled, onEdit, onRemove }: {
  account: Account
  month: string
  money: (value: string) => string
  disabled: boolean
  onEdit: () => void
  onRemove: () => void
}) {
  const limited = Boolean(account.monthlyLimit)
  return (
    <div className="flex flex-col gap-2">
      <AmountRow label={strings.limitMonthly} value={account.monthlyLimit ? money(account.monthlyLimit) : strings.limitNone} onClick={onEdit} />
      <div className={AMOUNT_ROW}>
        <span>{strings.limitSpentIn(month)}</span>
        <b className={cn(AMOUNT, 'text-[1.1875rem] text-text')}>{money(account.monthSpent)}</b>
      </div>
      {limited && <Button variant="secondary" className="text-negative" disabled={disabled} onClick={onRemove}>{strings.limitRemove}</Button>}
    </div>
  )
}
