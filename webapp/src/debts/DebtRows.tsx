import { useState } from 'react'
import type { Currency, DebtItem, Loan, PersonalDebt } from '../api/types'
import { formatDayLabel, formatSignedMoney } from '../format'
import { strings } from '../strings'
import { Button } from '../ui/Button'
import { MemberFace } from './MemberFace'
import { overdueDays } from './loanDates'
import { cn } from '../ui/cn'
import { DEBT_ITEM, DEBT_ITEMS, DEBT_ROW, DEBT_ROW_MAIN, MINE, MINE_TONE, OWED, OWED_TONE } from './debtStyles'
import { AMOUNT, CAPTION } from '../ui/textStyles'
import { ROW_TITLE } from '../ui/rowStyles'

export interface Repayment {
  fromId: number
  toId: number
  amount: string
  origin: Element
}

const signedMoney = (owed: boolean, amount: string, currency: Currency, language: string): string =>
  formatSignedMoney(owed ? 'INCOME' : 'EXPENSE', amount, currency, language)

export function LoanRow({ loan, currency, language, onOpen }: { loan: Loan; currency: Currency; language: string; onOpen: () => void }) {
  const today = new Date()
  const late = loan.open ? overdueDays(loan.dueDate, today) : 0
  const owed = loan.direction === 'LENT'
  return (
    <button type="button" className={DEBT_ROW} onClick={onOpen}>
      <MemberFace name={loan.person} size="large" />
      <span className={DEBT_ROW_MAIN}>
        <span className={ROW_TITLE}>{loan.person}</span>
        {loan.open && loan.dueDate
          ? <span className={cn('shrink-0 rounded-pill border border-line px-2 py-0.5 text-xs font-action text-muted', late > 0 && 'border-negative text-negative')}>{late > 0 ? strings.loanOverdue(late) : strings.loanDueOn(formatDayLabel(loan.dueDate, today, language))}</span>
          : <span className={CAPTION}>{loan.note ?? strings.loanLabel}</span>}
      </span>
      <span className={cn(AMOUNT, owed ? OWED : MINE)} data-tone={owed ? OWED_TONE : MINE_TONE}>{signedMoney(owed, loan.open ? loan.remaining : loan.amount, currency, language)}</span>
    </button>
  )
}

export function PersonDebt({ debt, groupName, userId, currency, language, onRemind, onRepay }: {
  debt: PersonalDebt
  groupName: string
  userId: number
  currency: Currency
  language: string
  onRemind: (debt: PersonalDebt) => void
  onRepay: (repayment: Repayment) => void
}) {
  const [open, setOpen] = useState(false)
  const amount = Number(debt.amount)
  const owed = amount > 0
  const settle = (origin: Element) => onRepay({ fromId: owed ? debt.userId : userId, toId: owed ? userId : debt.userId, amount: String(Math.abs(amount)), origin })
  return (
    <>
      <button type="button" className={DEBT_ROW} aria-expanded={open} onClick={() => setOpen((value) => !value)}>
        <MemberFace name={debt.name} size="large" />
        <span className={DEBT_ROW_MAIN}>
          <span className={ROW_TITLE}>{debt.name}</span>
          <span className={CAPTION}>{groupName}</span>
        </span>
        <span className={cn(AMOUNT, owed ? OWED : MINE)} data-tone={owed ? OWED_TONE : MINE_TONE}>{signedMoney(owed, String(Math.abs(amount)), currency, language)}</span>
      </button>
      {open && (
        <div className="flex flex-col gap-3 border-b border-line pt-2 pr-0 pb-4 pl-[4.125rem]">
          <ul className={DEBT_ITEMS}>
            {debt.items.map((item, index) => <DebtLine key={`${item.kind}-${index}`} item={item} currency={currency} language={language} />)}
          </ul>
          <div className="flex gap-2">
            {owed && <Button size="small" variant="secondary" onClick={() => onRemind(debt)}>{strings.debtRemind}</Button>}
            <Button size="small" onClick={(event) => settle(event.currentTarget)}>{strings.debtSettle}</Button>
          </div>
        </div>
      )}
    </>
  )
}

function DebtLine({ item, currency, language }: { item: DebtItem; currency: Currency; language: string }) {
  const label = {
    EXPENSE: [item.icon, item.title].filter(Boolean).join(' '),
    SETTLEMENT: strings.debtRepayment,
    OFFSET: strings.debtOffset,
    EARLIER: strings.debtEarlier,
  }[item.kind]
  const date = item.date ? `, ${formatDayLabel(item.date, new Date(), language)}` : ''
  const amount = Number(item.amount)
  return (
    <li className={DEBT_ITEM}>
      <span>{label + date}</span>
      <span className="font-num">{formatSignedMoney(amount >= 0 ? 'INCOME' : 'EXPENSE', String(Math.abs(amount)), currency, language)}</span>
    </li>
  )
}
