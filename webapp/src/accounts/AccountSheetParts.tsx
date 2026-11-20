import { type CSSProperties } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import { LIQUID_SPRING, useLiquidKick } from '../ui/liquid'
import { strings } from '../strings'
import { CheckIcon, ChevronRightIcon } from '../ui/icons'
import { AccountIcon } from './AccountIcon'
import { isCashBank, type PresetBank, tintOf } from './accountLook'
import { OwnerAvatars } from './OwnerAvatars'
import { type OwnerId, ownerName, ownerOrder, type Owners } from './owners'
import { cn } from '../ui/cn'
import { AccountGlows } from './AccountGlows'
import { CARD_TEXT_SHADOW, RING } from './accountStyles'
import { FIELD_LABEL } from '../ui/fieldStyles'
import { AMOUNT } from '../ui/textStyles'
import { BANK_PRESET } from './accountStyles'
import { selectionTick } from '../telegram/haptics'

const TICK_SPRING = { type: 'spring', stiffness: 600, damping: 22 } as const

export function BankChoice({ preset, count, selected, onPick }: { preset: PresetBank; count: number; selected: boolean; onPick: () => void }) {
  const cash = isCashBank(preset.bank)
  return (
    <button type="button" className={cn(BANK_PRESET, selected && 'shadow-[inset_0_1px_0_rgba(255,255,255,0.6),0_0_0_2px_var(--bg),0_0_0_4px_var(--accent),0_10px_22px_var(--glass-accent-glow)]')} aria-pressed={selected} style={{ '--t': tintOf(preset.color) } as CSSProperties} onClick={() => { selectionTick(); onPick() }}>
      <AccountGlows place="bank" />
      <AccountIcon shape={cash ? 'cash' : 'card'} tint={tintOf(preset.color)} bank={preset.bank} size="mini" onCard />
      <AnimatePresence>
        {selected && (
          <motion.span key="tick" className="absolute top-2 right-2 grid size-5 place-items-center rounded-[10px] bg-white text-accent" aria-hidden="true" initial={{ scale: 0 }} animate={{ scale: 1 }} exit={{ scale: 0 }} transition={TICK_SPRING}><CheckIcon /></motion.span>
        )}
      </AnimatePresence>
      <b className={cn('relative truncate text-md font-semibold', CARD_TEXT_SHADOW)}>{preset.bank}</b>
      <small className="relative text-[0.6875rem] opacity-88">{count > 0 ? strings.accountsCount(count) : cash ? strings.accountCashNote : strings.accountKind('CARD')}</small>
    </button>
  )
}

export function AmountRow({ label, value, onClick }: { label: string; value: string; onClick: () => void }) {
  return (
    <button type="button" className="glass pressable flex min-h-[52px] items-center justify-between rounded-[18px] px-4 text-lg text-muted" onClick={onClick}>
      <span>{label}</span>
      <b className={cn(AMOUNT, 'flex items-center gap-1.5 text-[1.1875rem] text-text')}>{value}<ChevronRightIcon /></b>
    </button>
  )
}

export function OwnerChoice({ owners, value, onChange }: { owners: Owners; value: OwnerId; onChange: (ownerId: OwnerId) => void }) {
  const kick = useLiquidKick(value)
  return (
    <>
      <span className={FIELD_LABEL}>{strings.accountOwnerLabel}</span>
      <div className="flex flex-wrap gap-2" role="radiogroup" aria-label={strings.accountOwnerLabel}>
        {ownerOrder(owners).map((ownerId) => (
          <button key={String(ownerId)} type="button" role="radio" aria-checked={value === ownerId} className={cn('glass pressable relative flex min-h-touch flex-none items-center gap-2 rounded-[22px] py-0 pr-4 pl-2 text-lg font-semibold text-muted', value === ownerId && 'text-text')} onClick={() => { selectionTick(); onChange(ownerId) }}>
            {value === ownerId && <motion.span layoutId="acc-owner-ring" className={cn(RING, kick)} transition={LIQUID_SPRING} />}
            <OwnerAvatars owners={owners} ownerIds={[ownerId]} />
            {ownerId === owners.userId ? strings.accountOwnerMine : ownerId === null ? strings.accountOwnerShared : ownerName(owners, ownerId)}
          </button>
        ))}
      </div>
    </>
  )
}
