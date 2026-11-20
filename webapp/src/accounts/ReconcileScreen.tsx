import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import type { Account, AccountsOverview, CategoryType, Group } from '../api/types'
import { formatMoney, formatNumber, POSITIVE_SIGN } from '../format'
import { SNAPPY_SPRING } from '../ui/motion'
import { strings } from '../strings'
import { Button } from '../ui/Button'
import { CheckIcon } from '../ui/icons'
import { ScreenHeader } from '../ui/ScreenHeader'
import { useSubmit } from '../ui/useSubmit'
import { AccountIcon } from './AccountIcon'
import { shapeOf, tintOf } from './accountLook'
import { reconcileAccount } from './accountsApi'
import { AmountScreen } from './AmountScreen'
import { VoiceAmountButton } from './VoiceAmountButton'
import { Chip } from '../ui/Chip'
import { cn } from '../ui/cn'
import { ACCOUNTS_PAGE, ROW, ROW_MAIN, ROW_NAME, ROW_NOTE, ROW_SUM, ROWS, SPACER } from './accountStyles'
import { AMOUNT, CAPTION, ERROR_TEXT } from '../ui/textStyles'

const ROW_STAGGER_S = 0.05

export interface ReconcileRecord {
  accountId: string
  amount: string
  type: CategoryType
}

const isCredit = (account: Account) => account.kind === 'CREDIT'

const shownBalance = (account: Account, balance: number) => (isCredit(account) ? -balance : balance)

export function ReconcileScreen({ group, title, place, accounts, language, onBack, onRecord, onFinished }: {
  group: Group
  title: string
  place: string | null
  accounts: Account[]
  language: string
  onBack: () => void
  onRecord: (record: ReconcileRecord) => void
  onFinished: (overview: AccountsOverview | null) => void
}) {
  const [step, setStep] = useState(0)
  const [actual, setActual] = useState<Record<string, number>>({})
  const money = (value: number) => formatMoney(String(value), group.currency, language)

  if (step < accounts.length) {
    const account = accounts[step]
    const recorded = Number(account.balance)
    const entered = actual[account.id] ?? recorded
    return (
      <AmountScreen
        key={account.id}
        title={title}
        initial={String(shownBalance(account, entered))}
        currency={group.currency}
        language={language}
        caption={isCredit(account) ? strings.accountDebtInBank : strings.accountInBank}
        doneLabel={strings.accountNext}
        tool={(setAmount) => <VoiceAmountButton groupId={group.id} onAmount={setAmount} />}
        note={(amount) => <DifferenceChip difference={amount === null ? 0 : shownBalance(account, Number(amount)) - recorded} money={money} />}
        onBack={() => (step === 0 ? onBack() : setStep(step - 1))}
        onDone={(amount) => {
          setActual((current) => ({ ...current, [account.id]: shownBalance(account, Number(amount)) }))
          setStep(step + 1)
        }}
      >
        <StepDashes step={step} total={accounts.length} />
        <AccountIcon shape={shapeOf(account)} tint={tintOf(account.color)} bank={account.bank} size="big" />
        <b>{account.name}</b>
        <span className={CAPTION}>{strings.accountRecorded(money(shownBalance(account, recorded)))}</span>
      </AmountScreen>
    )
  }

  return (
    <ReconcileSummary group={group} place={place} accounts={accounts} actual={actual} language={language} money={money}
      onBack={() => setStep(accounts.length - 1)} onRecord={onRecord} onFinished={onFinished} />
  )
}

function StepDashes({ step, total }: { step: number; total: number }) {
  if (total < 2) return null
  return (
    <span className="mb-2 flex gap-1.5" role="img" aria-label={strings.accountStep(step + 1, total)}>
      {Array.from({ length: total }, (_, index) => <i key={index} className={cn('h-1 w-[22px] rounded-[2px] bg-line [transition:background_0.3s]', index <= step && 'bg-accent')} />)}
    </span>
  )
}

function DifferenceChip({ difference, money }: { difference: number; money: (value: number) => string }) {
  return (
    <AnimatePresence>
      {difference !== 0 && (
        <motion.span key="diff" className={cn('mt-0 rounded-2xl bg-glass-strong px-3 py-[0.3125rem] text-md font-semibold shadow-[inset_0_1px_0_var(--glass-rim)]', difference < 0 ? 'text-negative' : 'text-accent')} initial={{ opacity: 0, scale: 0.8 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.8 }} transition={SNAPPY_SPRING}>
          {difference > 0 ? POSITIVE_SIGN : ''}{money(difference)}
        </motion.span>
      )}
    </AnimatePresence>
  )
}

function ReconcileSummary({ group, place, accounts, actual, language, money, onBack, onRecord, onFinished }: {
  group: Group
  place: string | null
  accounts: Account[]
  actual: Record<string, number>
  language: string
  money: (value: number) => string
  onBack: () => void
  onRecord: (record: ReconcileRecord) => void
  onFinished: (overview: AccountsOverview | null) => void
}) {
  const [settled, setSettled] = useState<string[]>([])
  const [overview, setOverview] = useState<AccountsOverview | null>(null)
  const submit = useSubmit()
  const differenceOf = (account: Account) => (settled.includes(account.id) ? 0 : (actual[account.id] ?? Number(account.balance)) - Number(account.balance))
  const missing = accounts.reduce((sum, account) => sum + Math.abs(differenceOf(account)), 0)
  const net = accounts.reduce((sum, account) => sum + differenceOf(account), 0)

  const toUntracked = async (account: Account) => {
    const result = await submit.run(() => reconcileAccount(group.id, account.id, String(actual[account.id])), strings.saveFailed)
    if (!result.ok) return
    setOverview(result.value)
    setSettled((current) => [...current, account.id])
  }

  return (
    <div className={ACCOUNTS_PAGE}>
      <ScreenHeader title={strings.accountReconcileSummary} onBack={onBack} />
      <motion.section className="glass flex flex-col gap-0.5 rounded-[24px] px-[1.125rem] pt-4 pb-[1.125rem]" layout transition={SNAPPY_SPRING}>
        {missing === 0
          ? <span className="flex items-center gap-2.5 text-[1.25rem] font-bold"><span className="grid size-9 place-items-center rounded-full bg-glass-accent text-on-glass-accent shadow-glass-accent" aria-hidden="true"><CheckIcon /></span>{strings.accountAllMatch}</span>
          : (
            <>
              <span className={CAPTION}>{place ? strings.accountNotRecordedIn(place) : strings.accountNotRecorded}</span>
              <span className={cn(AMOUNT, 'text-[2.25rem] tracking-[-0.02em]', net < 0 ? 'text-negative' : 'text-accent')}>{money(missing)}</span>
            </>
          )}
      </motion.section>
      <div className={ROWS}>
        {accounts.map((account, index) => (
          <SummaryRow key={account.id} account={account} index={index} actual={actual[account.id] ?? Number(account.balance)} difference={differenceOf(account)} language={language} money={money}
            busy={submit.pending}
            onRecord={() => onRecord({ accountId: account.id, amount: String(Math.abs(differenceOf(account))), type: differenceOf(account) < 0 ? 'EXPENSE' : 'INCOME' })}
            onUntracked={() => void toUntracked(account)} />
        ))}
      </div>
      {submit.error && <p className={ERROR_TEXT} role="alert">{submit.error.message}</p>}
      <span className={SPACER} />
      <Button onClick={() => onFinished(overview)}>{strings.accountDone}</Button>
    </div>
  )
}

function SummaryRow({ account, index, actual, difference, language, money, busy, onRecord, onUntracked }: {
  account: Account
  index: number
  actual: number
  difference: number
  language: string
  money: (value: number) => string
  busy: boolean
  onRecord: () => void
  onUntracked: () => void
}) {
  const recorded = Number(account.balance)
  const plain = (value: number) => formatNumber(String(shownBalance(account, value)), language)
  return (
    <motion.div className="border-line not-first:border-t" layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ ...SNAPPY_SPRING, delay: index * ROW_STAGGER_S }}>
      <div className={ROW}>
        <AccountIcon shape={shapeOf(account)} tint={tintOf(account.color)} bank={account.bank} />
        <span className={ROW_MAIN}>
          <span className={ROW_NAME}>{account.name}</span>
          <span className={ROW_NOTE}>{difference === 0 ? money(shownBalance(account, actual)) : strings.accountInsteadOf(plain(actual), money(shownBalance(account, recorded)))}</span>
        </span>
        {difference === 0
          ? <span className="text-md font-semibold text-accent">{strings.accountMatches}</span>
          : <span className={cn(ROW_SUM, difference < 0 ? 'text-negative' : 'text-accent')}>{difference > 0 ? POSITIVE_SIGN : ''}{money(difference)}</span>}
      </div>
      <AnimatePresence initial={false}>
        {difference !== 0 && (
          <motion.div className="flex gap-2 overflow-hidden pr-3 pb-3 pl-[3.625rem]" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
            <Chip disabled={busy} onClick={onRecord}>{difference < 0 ? strings.accountRecordSpending : strings.accountRecordIncome}</Chip>
            <Chip disabled={busy} onClick={onUntracked}>{strings.accountToUntracked}</Chip>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  )
}
