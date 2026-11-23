import { type CSSProperties, useState } from 'react'
import { motion, type Transition } from 'motion/react'
import type { AccountColor, AccountKind, Currency } from '../../api/types'
import { strings } from '../../strings'
import { cn } from '../../ui/cn'
import { useLiquidKick } from '../../ui/liquid'
import { MoneyFlow } from '../../ui/MoneyFlow'
import { PencilIcon } from '../../ui/icons'
import { AMOUNT } from '../../ui/textStyles'
import { AccountIcon } from '../AccountIcon'
import { bankShape, tintOf } from '../accountLook'
import { MAX_NAME_LENGTH } from '../accountNaming'
import { BANK_SURFACE, CARD_TEXT_SHADOW } from '../accountStyles'

const FACE = cn(BANK_SURFACE, 'relative flex h-[124px] flex-col justify-between overflow-hidden rounded-[26px] px-4 py-3.5 animate-[acc-float_4.5s_ease-in-out_infinite] motion-reduce:animate-none')
const SHINE = 'pointer-events-none absolute -inset-x-[60%] -inset-y-[40%] bg-[linear-gradient(115deg,transparent_42%,rgba(255,255,255,0.38)_50%,transparent_58%)]'
const TAG = 'absolute right-4 bottom-4 flex h-7 origin-right items-center rounded-full bg-white/90 px-[11px] text-sm font-bold text-[#1d2b26]'
const PEN = 'pressable grid size-touch flex-none place-items-center rounded-full border-0 bg-white/22 p-0 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.4)]'
const NAME = 'min-w-0 flex-1 truncate text-[1.0625rem] font-semibold'
const SHINE_SWEEP = { duration: 0.9, ease: 'easeOut' } as const
const POUR = { y: [0, -14, 560], scale: [1, 1.03, 0.3], rotate: [0, 0, -6], opacity: [1, 1, 0] }
const POUR_TRANSITION: Transition = { duration: 0.7, times: [0, 0.25, 1], ease: 'easeIn' }
const DIMMED_ZERO = 'opacity-55'

export function NewAccountPreview({ bank, color, kind, name, typedName, amount, currency, language, tag, pouring, onName }: {
  bank: string
  color: AccountColor
  kind: AccountKind
  name: string
  typedName: string
  amount: number
  currency: Currency
  language: string
  tag: string
  pouring: boolean
  onName: (name: string) => void
}) {
  const [renaming, setRenaming] = useState(false)
  const tagKick = useLiquidKick(tag)
  return (
    <motion.div animate={pouring ? POUR : undefined} transition={POUR_TRANSITION}>
      <div className={FACE} style={{ '--t': tintOf(color) } as CSSProperties}>
        <motion.span key={`${bank}-${kind}-${tag}`} className={SHINE} initial={{ x: '-70%' }} animate={{ x: '70%' }} transition={SHINE_SWEEP} aria-hidden="true" />
        <span className="relative flex items-center gap-2.5">
          <AccountIcon shape={bankShape(bank)} tint={tintOf(color)} bank={bank} onCard />
          {renaming
            ? <input className={cn(NAME, 'border-0 bg-transparent p-0 text-white outline-none placeholder:text-white/70')} value={typedName} placeholder={name} maxLength={MAX_NAME_LENGTH} aria-label={strings.accountNameLabel} autoFocus onChange={(event) => onName(event.target.value)} onBlur={() => setRenaming(false)} />
            : <span className={cn(NAME, CARD_TEXT_SHADOW)}>{name}</span>}
          <button type="button" className={PEN} aria-label={strings.accountNameLabel} onClick={() => setRenaming(true)}><PencilIcon /></button>
        </span>
        <MoneyFlow amount={amount} currency={currency} language={language} memoryKey="new-account-preview" className={cn(AMOUNT, 'relative origin-left text-[1.875rem] font-bold', CARD_TEXT_SHADOW, amount === 0 && DIMMED_ZERO)} />
        <span className={cn(TAG, tagKick)}>{tag}</span>
      </div>
    </motion.div>
  )
}
