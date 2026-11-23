import type { Account, Currency } from '../api/types'
import { formatMoney } from '../format'
import { CheckIcon } from '../ui/icons'
import { AccountIcon } from './AccountIcon'
import { accountNote, shapeOf, tintOf } from './accountLook'
import { cn } from '../ui/cn'
import { LIMIT_TEXT, ROW, ROW_MAIN, ROW_NAME, ROW_NOTE, ROW_SUM } from './accountStyles'
import { limitOf, limitRowNote } from './accountLimit'
import { RowLimitRing } from './LimitRing'

const PICKED = 'animate-[acc-lens_0.5s_var(--acc-spring)] bg-glass-strong shadow-[inset_0_1px_0_var(--glass-rim),inset_0_0_0_1.5px_color-mix(in_srgb,var(--accent)_55%,transparent),0_8px_22px_var(--glass-accent-glow)] before:hidden motion-reduce:animate-none'
const TICK = 'absolute -right-[5px] -bottom-[5px] grid size-[18px] animate-[acc-pop_0.4s_0.12s_cubic-bezier(0.2,0.9,0.25,1.4)_both] place-items-center rounded-[9px] bg-glass-accent text-on-glass-accent shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_0_0_2px_var(--glass-sheet),0_4px_10px_var(--glass-accent-glow)] motion-reduce:animate-none [&>svg]:size-[11px] [&>svg]:[stroke-width:3]'

const FULL_PERCENT = 100

export function AccountRow({ account, currency, language, note, selected = false, disabled = false, tag, onClick }: {
  account: Account
  currency: Currency
  language: string
  note?: string
  selected?: boolean
  disabled?: boolean
  tag?: string
  onClick: () => void
}) {
  const debt = Number(account.balance) < 0
  const limit = limitOf(account)
  const icon = <AccountIcon shape={shapeOf(account)} tint={tintOf(account.color)} bank={account.bank} />
  const used = account.creditLimit === null ? null : Math.min(FULL_PERCENT, (Math.max(0, -Number(account.balance)) * FULL_PERCENT) / Number(account.creditLimit))
  return (
    <button type="button" className={cn(ROW, selected && PICKED, '[[aria-pressed=true]+&]:before:hidden')} disabled={disabled} aria-pressed={selected} onClick={onClick}>
      <span className="relative flex-none">
        {limit ? <RowLimitRing limit={limit}>{icon}</RowLimitRing> : icon}
        {selected && <span className={TICK} aria-hidden="true"><CheckIcon /></span>}
      </span>
      <span className={ROW_MAIN}>
        <span className={ROW_NAME}>{account.name}</span>
        <span className={cn(ROW_NOTE, !note && limit && LIMIT_TEXT[limit.tone])}>{note ?? (limit ? limitRowNote(limit, currency, language) : accountNote(account, currency, language))}</span>
      </span>
      {tag && <span className="rounded-lg bg-glass-strong px-2 py-0.5 text-[0.6875rem] font-semibold text-muted">{tag}</span>}
      <span className={cn(ROW_SUM, debt && 'text-negative')}>
        {formatMoney(account.balance, currency, language)}
        {used !== null && <span className="mt-[5px] ml-auto block h-1 w-[110px] overflow-hidden rounded-[2px] bg-line [&>i]:block [&>i]:h-full [&>i]:rounded-[2px] [&>i]:bg-negative" aria-hidden="true"><i style={{ width: `${used}%` }} /></span>}
      </span>
    </button>
  )
}
