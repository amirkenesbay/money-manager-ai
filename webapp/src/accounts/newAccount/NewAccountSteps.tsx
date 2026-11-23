import { AnimatePresence, motion } from 'motion/react'
import type { ReactNode } from 'react'
import type { AccountColor, AccountKind, Currency } from '../../api/types'
import { formatMoney, formatNumber } from '../../format'
import { AmountPad } from '../../operation/AmountPad'
import type { PadKey } from '../../operation/padKeys'
import { strings } from '../../strings'
import { selectionTick } from '../../telegram/haptics'
import { cn } from '../../ui/cn'
import { CheckIcon } from '../../ui/icons'
import { LIQUID_SPRING, useLiquidKick } from '../../ui/liquid'
import { HINT } from '../../ui/textStyles'
import { AccountIcon } from '../AccountIcon'
import { ACCOUNT_KINDS, type Bank, kindShape, type PresetBank, tintOf } from '../accountLook'
import { RING, SPACER } from '../accountStyles'
import { OwnerChoice } from '../AccountSheetParts'
import { AmountReadout } from '../AmountReadout'
import { BankPicker } from '../BankPicker'
import type { OwnerId, Owners } from '../owners'
import { isCustomLimit } from './newAccountPlan'

const QUESTION = 'm-0 font-num text-[1.5rem] font-bold tracking-[-0.01em]'
const OPTION = 'glass pressable relative flex h-[76px] items-center gap-3.5 rounded-[24px] px-4 text-left'
const OPTION_PICKED = cn(RING, 'bg-[color-mix(in_srgb,var(--accent)_14%,transparent)]')
const OPTION_TICK = 'grid size-7 place-items-center rounded-full bg-glass-accent text-on-glass-accent shadow-glass-accent'
const OPTION_ICON_PICKED = { scale: 1.1, rotate: -6 }
const OPTION_ICON_REST = { scale: 1, rotate: 0 }
const TICK_ENTER = { scale: 0 }
const TICK_SHOWN = { scale: 1 }
const LIMIT_CHIP = 'glass pressable relative h-[50px] rounded-full px-[19px] text-[1rem] font-semibold'
const LIMIT_PILL = 'absolute inset-0 rounded-full bg-glass-accent shadow-glass-accent'
const CUSTOM_ROW = 'glass flex h-14 items-center gap-2.5 rounded-[22px] px-[18px] text-left text-text'
const CUSTOM_ENTER = { opacity: 0, y: 16, scale: 0.94 }
const CUSTOM_SHOWN = { opacity: 1, y: 0, scale: 1 }

export function BankStep({ banks, currency, bank, onPick, onType }: {
  banks: Bank[]
  currency: Currency
  bank: string
  onPick: (preset: PresetBank) => void
  onType: (bank: string) => void
}) {
  return (
    <>
      <p className={QUESTION}>{strings.accountNewBankQuestion}</p>
      <BankPicker banks={banks} currency={currency} value={bank} onPick={onPick} onType={onType} />
    </>
  )
}

function KindOption({ kind, color, selected, onPick }: { kind: AccountKind; color: AccountColor; selected: boolean; onPick: () => void }) {
  const kick = useLiquidKick(selected)
  return (
    <button type="button" role="radio" aria-checked={selected} className={OPTION} onClick={() => { selectionTick(); onPick() }}>
      {selected && <motion.span layoutId="new-account-kind" className={cn(OPTION_PICKED, kick)} transition={LIQUID_SPRING} />}
      <motion.span className="relative flex" animate={selected ? OPTION_ICON_PICKED : OPTION_ICON_REST} transition={LIQUID_SPRING}>
        <AccountIcon shape={kindShape(kind)} tint={tintOf(color)} size="lg" />
      </motion.span>
      <span className="relative flex min-w-0 flex-1 flex-col">
        <b className="text-[1.0625rem] font-semibold">{strings.accountKind(kind)}</b>
        <span className="text-md text-muted">{strings.accountKindHint(kind)}</span>
      </span>
      <AnimatePresence>
        {selected && <motion.span key="tick" className={cn('relative', OPTION_TICK)} initial={TICK_ENTER} animate={TICK_SHOWN} exit={TICK_ENTER} transition={LIQUID_SPRING} aria-hidden="true"><CheckIcon /></motion.span>}
      </AnimatePresence>
    </button>
  )
}

export function KindStep({ bank, kind, color, owners, ownerId, onKind, onOwner }: {
  bank: string
  kind: AccountKind
  color: AccountColor
  owners: Owners | null
  ownerId: OwnerId
  onKind: (kind: AccountKind) => void
  onOwner: (ownerId: OwnerId) => void
}) {
  return (
    <>
      <p className={QUESTION}>{strings.accountNewKindQuestion(bank)}</p>
      <div className="flex flex-col gap-2.5" role="radiogroup" aria-label={strings.accountNewKindQuestion(bank)}>
        {ACCOUNT_KINDS.map((option) => <KindOption key={option} kind={option} color={color} selected={kind === option} onPick={() => onKind(option)} />)}
      </div>
      {owners && <OwnerChoice owners={owners} value={ownerId} onChange={onOwner} />}
    </>
  )
}

export function AmountStep({ question, text, currency, language, onPress }: {
  question: string
  text: string
  currency: Currency
  language: string
  onPress: (key: PadKey) => void
}) {
  return (
    <>
      <p className={QUESTION}>{question}</p>
      <div className="flex justify-end"><AmountReadout text={text} currency={currency} language={language} className="text-[3rem] tracking-[-0.02em]" /></div>
      <span className={SPACER} />
      <AmountPad onPress={onPress} />
    </>
  )
}

export function LimitStep({ limit, presets, currency, language, onPick, onCustom }: {
  limit: number | null
  presets: number[]
  currency: Currency
  language: string
  onPick: (limit: number | null) => void
  onCustom: () => void
}) {
  const custom = isCustomLimit(limit, presets)
  const options: { key: string; label: ReactNode; selected: boolean; onPick: () => void }[] = [
    { key: 'none', label: strings.accountLimitNone, selected: limit === null, onPick: () => onPick(null) },
    ...presets.map((preset) => ({ key: String(preset), label: formatNumber(String(preset), language), selected: limit === preset, onPick: () => onPick(preset) })),
    { key: 'custom', label: strings.accountLimitCustom, selected: custom, onPick: onCustom },
  ]
  return (
    <>
      <p className={QUESTION}>{strings.accountNewLimitQuestion}</p>
      <p className={cn(HINT, '-mt-1.5 m-0')}>{strings.accountNewLimitHint}</p>
      <div className="flex flex-wrap gap-2.5" role="radiogroup" aria-label={strings.accountNewLimitQuestion}>
        {options.map((option) => (
          <button key={option.key} type="button" role="radio" aria-checked={option.selected} className={cn(LIMIT_CHIP, option.selected && 'text-on-glass-accent')} onClick={() => { selectionTick(); option.onPick() }}>
            {option.selected && <motion.span layoutId="new-account-limit" className={LIMIT_PILL} transition={LIQUID_SPRING} />}
            <span className="relative">{option.label}</span>
          </button>
        ))}
      </div>
      <AnimatePresence>
        {custom && limit !== null && (
          <motion.button key="custom" type="button" className={CUSTOM_ROW} initial={CUSTOM_ENTER} animate={CUSTOM_SHOWN} exit={CUSTOM_ENTER} transition={LIQUID_SPRING} onClick={onCustom}>
            <span>{strings.accountLimitCustom}</span>
            <b className="ml-auto font-num text-[1.375rem]">{formatMoney(String(limit), currency, language)}</b>
          </motion.button>
        )}
      </AnimatePresence>
    </>
  )
}
