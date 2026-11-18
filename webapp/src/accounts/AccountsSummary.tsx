import { motion } from 'motion/react'
import type { Account, AccountsOverview, Currency } from '../api/types'
import { LIQUID_SPRING, useLiquidKick } from '../ui/liquid'
import { strings } from '../strings'
import { MoneyFlow } from '../ui/MoneyFlow'
import { totalsOf } from './accountLook'
import { ownerName, ownerOrder, type Owners, ALL_OWNERS, type OwnerFilter } from './owners'
import { cn } from '../ui/cn'
import { AMOUNT, CAPTION } from '../ui/textStyles'

const SPLIT = 'glass flex flex-col gap-px rounded-[0.875rem] px-2.5 py-[0.4375rem] text-[0.6875rem] text-muted'

const SPLIT_VALUE = cn(AMOUNT, 'text-md font-semibold text-text')

export function OwnerFilterChips({ owners, accounts, value, onChange }: { owners: Owners; accounts: Account[]; value: OwnerFilter; onChange: (filter: OwnerFilter) => void }) {
  const kick = useLiquidKick(value)
  const present = new Set(accounts.map((account) => account.ownerId).filter((id): id is number => id !== null))
  const options: OwnerFilter[] = [ALL_OWNERS, ...ownerOrder(owners).filter((id): id is number => id !== null && present.has(id))]
  return (
    <div className="flex gap-1.5" role="radiogroup" aria-label={strings.accountOwnerLabel}>
      {options.map((option) => (
        <button key={String(option)} type="button" role="radio" aria-checked={value === option} className={cn('pressable relative min-h-touch rounded-[22px] border-0 bg-glass px-4 text-lg font-semibold text-muted', value === option && 'bg-transparent text-text')} onClick={() => onChange(option)}>
          {value === option && <motion.span layoutId="acc-filter-pill" className={cn('absolute inset-0 rounded-[inherit] border-2 border-accent bg-glass-strong shadow-[inset_0_1px_0_var(--glass-rim),0_6px_18px_var(--glass-accent-glow)]', kick)} transition={LIQUID_SPRING} />}
          <span className="relative">{option === ALL_OWNERS ? strings.accountsFilterAll : ownerName(owners, option)}</span>
        </button>
      ))}
    </div>
  )
}

export function AccountsSummary({ overview, shared, currency, language, money }: { overview: AccountsOverview; shared: boolean; currency: Currency; language: string; money: (value: number | string) => string }) {
  const totals = totalsOf(overview.accounts)
  const unassigned = Number(overview.unassigned)
  return (
    <div className="flex flex-col gap-0.5">
      <span className={CAPTION}>{shared ? strings.accountsGroupTotal : strings.accountsTotal}</span>
      <MoneyFlow amount={overview.total} currency={currency} language={language} memoryKey="acc-total" className={cn(AMOUNT, 'text-[2.125rem] tracking-[-0.02em]')} />
      <div className="mt-2 flex flex-wrap gap-1.5">
        <span className={SPLIT}>{strings.accountsAvailable}<b className={SPLIT_VALUE}>{money(totals.available)}</b></span>
        {totals.deposits > 0 && <span className={SPLIT}>{strings.accountsDeposits}<b className={SPLIT_VALUE}>{money(totals.deposits)}</b></span>}
        {totals.debt > 0 && <span className={SPLIT}>{strings.accountsDebt}<b className={cn(SPLIT_VALUE, 'text-negative')}>{money(totals.debt)}</b></span>}
        {unassigned !== 0 && <span className={SPLIT}>{strings.accountsUnassigned}<b className={SPLIT_VALUE}>{money(unassigned)}</b></span>}
      </div>
    </div>
  )
}
