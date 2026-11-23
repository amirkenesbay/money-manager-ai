import { motion } from 'motion/react'
import type { Account } from '../api/types'
import { LIQUID_SPRING, useLiquidKick } from '../ui/liquid'
import { strings } from '../strings'
import { ownerName, ownerOrder, type Owners, ALL_OWNERS, type OwnerFilter } from './owners'
import { cn } from '../ui/cn'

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
