import { useState } from 'react'
import { motion } from 'motion/react'
import type { Currency } from '../../api/types'
import { formatMoney } from '../../format'
import { strings } from '../../strings'
import { Button } from '../../ui/Button'
import { ChevronLeftIcon, CloseIcon } from '../../ui/icons'
import { LIQUID_SPRING } from '../../ui/liquid'
import { Sheet } from '../../ui/Sheet'
import { ERROR_TEXT } from '../../ui/textStyles'
import type { AccountChange } from '../accountChange'
import { type Bank, bankShape, tintOf } from '../accountLook'
import { accountCaption } from '../accountNaming'
import { AmountScreen } from '../AmountScreen'
import { AmountSubject } from '../AmountSubject'
import type { Owners } from '../owners'
import { StepDots } from '../StepDots'
import { NewAccountPreview } from './NewAccountPreview'
import { AmountStep, BankStep, KindStep, LimitStep } from './NewAccountSteps'
import { isCustomLimit, limitPresetsOf } from './newAccountPlan'
import { useNewAccountFlow } from './useNewAccountFlow'

const FLOW = 'flex h-[calc(var(--app-height)-var(--inset-top)-4.5rem)] flex-col gap-3.5'
const ROUND = 'glass pressable grid size-touch place-items-center rounded-full p-0 text-text'
const STEP_ENTER = { opacity: 0, x: 24 }
const STEP_SHOWN = { opacity: 1, x: 0 }

export function NewAccountFlow({ groupId, banks, owners, currency, language, initialBank, onDone, onClose }: {
  groupId: string
  banks: Bank[]
  owners: Owners | null
  currency: Currency
  language: string
  initialBank: string | null
  onDone: (change: AccountChange) => void
  onClose: () => void
}) {
  const flow = useNewAccountFlow({ groupId, banks, currency, ownerId: owners?.userId ?? null, initialBank, onDone })
  const [customLimitOpen, setCustomLimitOpen] = useState(false)
  const { draft } = flow
  const presets = limitPresetsOf(currency)
  const last = flow.stepIndex === flow.steps.length - 1
  const debt = draft.kind === 'CREDIT'
  const amount = Number(flow.balance.amount ?? 0)

  if (customLimitOpen) {
    return (
      <AmountScreen title={strings.limitScreenTitle(flow.name)} initial={String(isCustomLimit(draft.monthlyLimit, presets) ? draft.monthlyLimit : 0)} currency={currency} language={language}
        onDone={(value) => { flow.patch({ monthlyLimit: Number(value) > 0 ? Number(value) : null }); setCustomLimitOpen(false) }} onBack={() => setCustomLimitOpen(false)}>
        <AmountSubject shape={bankShape(draft.bank)} tint={tintOf(draft.color)} bank={draft.bank} name={flow.name} caption={accountCaption(draft.bank, draft.kind)} />
      </AmountScreen>
    )
  }

  const bodies = {
    bank: <BankStep banks={banks} currency={currency} bank={draft.bank} onPick={flow.pickBank} onType={(bank) => flow.patch({ bank })} />,
    kind: <KindStep bank={draft.bank} kind={draft.kind} color={draft.color} owners={owners} ownerId={draft.ownerId} onKind={flow.pickKind} onOwner={(ownerId) => flow.patch({ ownerId })} />,
    balance: <AmountStep question={debt ? strings.accountNewDebtQuestion : strings.accountNewAmountQuestion} text={flow.balance.text} currency={currency} language={language} onPress={flow.balance.press} />,
    creditLimit: <AmountStep question={strings.accountNewCreditLimitQuestion} text={flow.creditLimit.text} currency={currency} language={language} onPress={flow.creditLimit.press} />,
    limit: <LimitStep limit={draft.monthlyLimit} presets={presets} currency={currency} language={language} onPick={(monthlyLimit) => flow.patch({ monthlyLimit })} onCustom={() => setCustomLimitOpen(true)} />,
  }

  return (
    <Sheet label={strings.accountAddTo(draft.bank)} onClose={onClose}>
      <div className={FLOW}>
        <div className="flex items-center gap-2">
          <button type="button" className={ROUND} aria-label={flow.stepIndex === 0 ? strings.cancel : strings.back} onClick={() => flow.back(onClose)}>
            {flow.stepIndex === 0 ? <CloseIcon /> : <ChevronLeftIcon />}
          </button>
          <StepDots count={flow.steps.length} current={flow.stepIndex} />
          <span className="w-touch" aria-hidden="true" />
        </div>
        <NewAccountPreview bank={draft.bank} color={draft.color} kind={draft.kind} name={flow.name} typedName={draft.name} amount={debt ? -amount : amount} currency={currency} language={language}
          tag={draft.monthlyLimit !== null && flow.step === 'limit' ? strings.accountLimit(formatMoney(String(draft.monthlyLimit), currency, language)) : strings.accountKind(draft.kind)}
          pouring={flow.pouring} onName={(name) => flow.patch({ name })} />
        <motion.div key={flow.step} className="-mx-gutter -my-1.5 flex min-h-0 flex-1 flex-col gap-3.5 overflow-x-hidden overflow-y-auto overscroll-contain px-gutter py-1.5 *:shrink-0" initial={STEP_ENTER} animate={STEP_SHOWN} transition={LIQUID_SPRING}>
          {bodies[flow.step]}
        </motion.div>
        {flow.error && <p className={ERROR_TEXT} role="alert">{flow.error.message}</p>}
        <Button disabled={!flow.canNext || flow.pending} onClick={flow.next}>{flow.pending ? strings.saving : last ? strings.accountAddTo(draft.bank) : strings.accountNext}</Button>
      </div>
    </Sheet>
  )
}
