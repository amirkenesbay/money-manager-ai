import { useState } from 'react'
import { AnimatePresence, motion } from 'motion/react'
import type { Account, AccountsOverview, Group } from '../api/types'
import { formatNumber, POSITIVE_SIGN } from '../format'
import { strings } from '../strings'
import { notifyOutcome } from '../telegram/haptics'
import { Button } from '../ui/Button'
import { Chip } from '../ui/Chip'
import { cn } from '../ui/cn'
import { CheckIcon } from '../ui/icons'
import { LIQUID_SPRING } from '../ui/liquid'
import { SNAPPY_SPRING } from '../ui/motion'
import { ScreenHeader } from '../ui/ScreenHeader'
import { useSubmit } from '../ui/useSubmit'
import { AMOUNT, CAPTION, ERROR_TEXT } from '../ui/textStyles'
import { AccountIcon } from './AccountIcon'
import { shapeOf, tintOf } from './accountLook'
import { ACCOUNTS_PAGE, ROW, ROW_MAIN, ROW_NAME, ROW_NOTE, ROW_SUM, ROWS, SPACER } from './accountStyles'
import { reconcileAccount } from './accountsApi'
import type { ReconcileRecord } from './ReconcileScreen'
import { shownBalance } from './reconcileMath'

const ROW_STAGGER_S = 0.08
const TICK_STAGGER_S = 0.12
const BUBBLE = 'grid size-24 place-items-center rounded-full bg-[radial-gradient(circle_at_35%_30%,#5fd4c4,var(--accent)_55%,#004040)] text-white shadow-[inset_0_2px_0_rgba(255,255,255,0.5),0_16px_36px_var(--glass-accent-glow)] [&>svg]:size-11'
const BUBBLE_ENTER = { scale: 0.3 }
const BUBBLE_SHOWN = { scale: 1 }
const TICK = 'grid size-7 place-items-center rounded-full bg-glass-accent text-on-glass-accent shadow-glass-accent [&>svg]:size-4'
const TICK_ENTER = { scale: 0 }
const TICK_SHOWN = { scale: 1 }

export function ReconcileSummary({ group, place, accounts, actual, language, money, onBack, onRecord, onFinished }: {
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
  const open = accounts.filter((account) => differenceOf(account) !== 0)
  const missing = accounts.reduce((sum, account) => sum + Math.abs(differenceOf(account)), 0)
  const net = accounts.reduce((sum, account) => sum + differenceOf(account), 0)

  const toUntracked = async (account: Account): Promise<AccountsOverview | null> => {
    const result = await submit.run(() => reconcileAccount(group.id, account.id, String(actual[account.id])), strings.saveFailed)
    if (!result.ok) return null
    setOverview(result.value)
    setSettled((current) => [...current, account.id])
    return result.value
  }

  const finish = async () => {
    let latest = overview
    for (const account of open) {
      const next = await toUntracked(account)
      if (!next) return
      latest = next
    }
    onFinished(latest)
  }

  return (
    <div className={ACCOUNTS_PAGE}>
      <ScreenHeader title={strings.accountReconcileSummary} onBack={onBack} />
      <motion.section className="flex flex-col items-center gap-2.5 pt-3 pb-1.5" layout transition={SNAPPY_SPRING}>
        {open.length === 0
          ? (
            <>
              <motion.span className={BUBBLE} initial={BUBBLE_ENTER} animate={BUBBLE_SHOWN} transition={LIQUID_SPRING} onAnimationStart={() => notifyOutcome('success')} aria-hidden="true"><CheckIcon /></motion.span>
              <b className="text-[1.5rem]">{place ? strings.accountReconciledTitle(place) : strings.accountAllMatch}</b>
            </>
          )
          : (
            <>
              <span className={CAPTION}>{place ? strings.accountNotRecordedIn(place) : strings.accountNotRecorded}</span>
              <span className={cn(AMOUNT, 'text-[2.25rem] font-bold tracking-[-0.02em]', net < 0 ? 'text-negative' : 'text-accent')}>{money(missing)}</span>
            </>
          )}
        {(open.length === 0 || settled.length > 0) && <small className={CAPTION}>{settled.length === 0 ? strings.accountAllMatch : strings.accountFixedCount(settled.length)}</small>}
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
      <Button disabled={submit.pending} onClick={() => void finish()}>{strings.accountDone}</Button>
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
    <motion.div className="border-line not-first:border-t" layout initial={{ opacity: 0, y: 16 }} animate={{ opacity: 1, y: 0 }} transition={{ ...LIQUID_SPRING, delay: index * ROW_STAGGER_S }}>
      <div className={ROW}>
        <AccountIcon shape={shapeOf(account)} tint={tintOf(account.color)} bank={account.bank} />
        <span className={ROW_MAIN}>
          <span className={ROW_NAME}>{account.name}</span>
          <span className={ROW_NOTE}>{difference === 0 ? money(shownBalance(account, actual)) : strings.accountInsteadOf(plain(actual), money(shownBalance(account, recorded)))}</span>
        </span>
        {difference === 0
          ? <motion.span className={TICK} initial={TICK_ENTER} animate={TICK_SHOWN} transition={{ ...LIQUID_SPRING, delay: index * TICK_STAGGER_S }} role="img" aria-label={strings.accountMatches}><CheckIcon /></motion.span>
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
