import { type ReactNode, useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import type { Account, Currency } from '../api/types'
import { AmountPad } from '../operation/AmountPad'
import { FORM_KEYPAD } from '../operation/operationStyles'
import { strings } from '../strings'
import { playHaptic } from '../telegram/haptics'
import { Button } from '../ui/Button'
import { cn } from '../ui/cn'
import { CheckIcon } from '../ui/icons'
import { LIQUID_SPRING } from '../ui/liquid'
import { CAPTION } from '../ui/textStyles'
import { AccountIcon } from './AccountIcon'
import { shapeOf, tintOf } from './accountLook'
import { SLIDE_ENTER, SLIDE_SHOWN } from './accountMotion'
import { ACCOUNTS_PAGE, SPACER } from './accountStyles'
import { AmountReadout } from './AmountReadout'
import { type DiffKind, diffKindOf, diffTextOf, isCredit, shownBalance, tubeWidths } from './reconcileMath'
import { useAmountText } from './useAmountText'
import { VoiceAmountButton } from './VoiceAmountButton'

const TUBE = 'relative h-3.5 overflow-hidden rounded-[7px] bg-line after:absolute after:inset-x-0 after:top-0 after:h-1/2 after:bg-[linear-gradient(rgba(255,255,255,0.45),transparent)] after:content-[\'\']'
const TUBE_BAR = 'absolute inset-y-0 left-0 origin-left rounded-[7px]'
const DIFF = 'glass flex min-h-10 items-center gap-2 self-end rounded-full px-3.5 text-[0.9375rem] font-semibold [&>svg]:size-[18px]'
const DIFF_TONE: Record<DiffKind, string> = { same: 'text-accent', minus: 'text-negative', plus: 'text-accent' }
const BAR_TONE: Record<DiffKind, string> = { same: 'bg-accent', minus: 'bg-negative', plus: 'bg-accent' }
const DIFF_ICON: Record<DiffKind, string> = { same: 'M5 12l5 5 9-10', minus: 'M12 5v14M6 13l6 6 6-6', plus: 'M12 19V5M6 11l6-6 6 6' }
const DIFF_ENTER = { opacity: 0, scale: 0.85 }
const DIFF_SHOWN = { opacity: 1, scale: 1 }

export function ReconcileStep({ groupId, account, currency, language, money, header, onResolved }: {
  groupId: string
  account: Account
  currency: Currency
  language: string
  money: (value: number) => string
  header: ReactNode
  onResolved: (actualBalance: number) => void
}) {
  const [editing, setEditing] = useState(false)
  const entry = useAmountText('0')
  const recorded = Number(account.balance)
  const shownRecorded = shownBalance(account, recorded)
  const shownActual = editing ? Number(entry.amount ?? 0) : shownRecorded
  const actual = shownBalance(account, shownActual)
  const difference = actual - recorded
  const kind = diffKindOf(difference)
  const widths = tubeWidths(shownRecorded, shownActual)
  const confirm = () => {
    playHaptic(difference === 0 ? 'bubblePop' : 'liquidMerge')
    onResolved(actual)
  }
  return (
    <motion.div className={ACCOUNTS_PAGE} initial={SLIDE_ENTER} animate={SLIDE_SHOWN} transition={LIQUID_SPRING}>
      {header}
      <div className="glass flex items-center gap-3.5 rounded-[28px] p-4">
        <AccountIcon shape={shapeOf(account)} tint={tintOf(account.color)} bank={account.bank} size="big" />
        <span className="flex min-w-0 flex-1 flex-col">
          <b className="truncate text-[1.125rem] font-semibold">{account.name}</b>
          <span className={CAPTION}>{strings.accountRecorded(money(shownRecorded))}</span>
        </span>
      </div>
      <p className="m-0 mt-1.5 font-num text-[1.375rem] font-bold">{isCredit(account) ? strings.accountQuestionDebt : strings.accountQuestionBank}</p>
      <div className="flex justify-end">
        <AmountReadout text={editing ? entry.text : String(shownRecorded)} currency={currency} language={language} className="text-[3.125rem] font-bold tracking-[-0.02em]" />
      </div>
      <div className={TUBE} aria-hidden="true">
        <motion.span className={cn(TUBE_BAR, 'bg-accent/45')} animate={{ scaleX: widths.recorded }} initial={false} transition={LIQUID_SPRING} style={{ width: '100%' }} />
        <motion.span className={cn(TUBE_BAR, BAR_TONE[kind])} animate={{ scaleX: widths.actual }} initial={false} transition={LIQUID_SPRING} style={{ width: '100%' }} />
      </div>
      <div className="-mt-1.5 flex justify-between text-sm text-muted"><span>{strings.accountLegendRecorded}</span><span>{strings.accountLegendBank}</span></div>
      <AnimatePresence mode="wait" initial={false}>
        <motion.div key={kind} className={cn(DIFF, DIFF_TONE[kind])} role="status" initial={DIFF_ENTER} animate={DIFF_SHOWN} exit={DIFF_ENTER} transition={LIQUID_SPRING}>
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={DIFF_ICON[kind]} /></svg>
          {diffTextOf(account, difference, money)}
        </motion.div>
      </AnimatePresence>
      <span className={SPACER} />
      {editing
        ? (
          <div className={FORM_KEYPAD}>
            <div className="flex items-center"><VoiceAmountButton groupId={groupId} onAmount={entry.set} /></div>
            <AmountPad onPress={entry.press} />
            <Button disabled={entry.amount === null} onClick={confirm}>{difference === 0 ? strings.accountAgree : strings.accountSaveDifference}</Button>
          </div>
        )
        : (
          <div className="flex gap-2.5">
            <Button variant="secondary" className="flex-1" onClick={() => setEditing(true)}>{strings.accountOtherAmount}</Button>
            <Button className="flex-1" onClick={confirm}><CheckIcon />{strings.accountAgree}</Button>
          </div>
        )}
    </motion.div>
  )
}
