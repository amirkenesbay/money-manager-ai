import { tourTarget } from '../onboarding/tourTarget'
import type { Debts, Group, Loan, PersonalDebt } from '../api/types'
import { formatDayLabel, formatMoney, parseLocalDate, joinMeta } from '../format'
import { strings } from '../strings'
import { StateView } from '../ui/StateView'
import { cn } from '../ui/cn'
import { DEBT_ITEM, DEBT_ITEMS, DEBT_PEOPLE, MINE, OWED } from './debtStyles'
import { LoanRow, PersonDebt, type Repayment } from './DebtRows'
import { LINK_BUTTON } from '../ui/styles'
import { AMOUNT, CAPTION } from '../ui/textStyles'

const EMPTY_ICON = '🤝'

export function DebtsBody({ debts, group, userId, language, onOpenLoan, onRemind, onRepay, onUndo }: {
  debts: Debts
  group: Group
  userId: number
  language: string
  onOpenLoan: (loanId: string) => void
  onRemind: (debt: PersonalDebt) => void
  onRepay: (repayment: Repayment) => void
  onUndo: (settlementId: string) => void
}) {
  const currency = group.currency
  const money = (amount: string) => formatMoney(amount, currency, language)
  const today = new Date()
  const loans = debts.loans.filter((loan) => loan.open).sort((left, right) => dueOrder(left) - dueOrder(right))
  const groupDebts = debts.mine.filter((debt) => Number(debt.amount) !== 0)
  const closed = debts.loans.filter((loan) => !loan.open)
  const empty = debts.loans.length === 0 && debts.mine.length === 0 && debts.others.length === 0
  const net = Number(debts.owedToMe) - Number(debts.iOwe)

  if (empty) return <StateView icon={EMPTY_ICON} title={strings.debtsNone} />
  return (
    <>
      <section className="flex flex-col gap-1 pt-2 pb-4" {...tourTarget('debts-tabs')}>
        <span className="text-muted">{net >= 0 ? strings.debtsOwedToMe : strings.debtsMine}</span>
        <span className={cn(AMOUNT, 'font-hero text-[2.5rem] leading-[1.1] tracking-[-0.04em]', net >= 0 ? OWED : MINE)} data-debts-total>{money(String(Math.abs(net)))}</span>
        <span className={CAPTION}>{strings.debtsSplit(money(debts.owedToMe), money(debts.iOwe))}</span>
      </section>
      {loans.length === 0 && groupDebts.length === 0
        ? <p className={cn(CAPTION, 'text-center')}>{strings.debtsNone}</p>
        : (
          <ul className={DEBT_PEOPLE}>
            {groupDebts.map((debt) => (
              <li key={debt.userId}>
                <PersonDebt debt={debt} groupName={group.name} userId={userId} currency={currency} language={language} onRemind={onRemind} onRepay={onRepay} />
              </li>
            ))}
            {loans.map((loan) => <li key={loan.id}><LoanRow loan={loan} currency={currency} language={language} onOpen={() => onOpenLoan(loan.id)} /></li>)}
          </ul>
        )}
      {closed.length > 0 && (
        <details className="mt-4">
          <summary className={cn(LINK_BUTTON, 'mb-2 cursor-pointer')}>{strings.loansClosed(closed.length)}</summary>
          <ul className={DEBT_PEOPLE}>
            {closed.map((loan) => <li key={loan.id}><LoanRow loan={loan} currency={currency} language={language} onOpen={() => onOpenLoan(loan.id)} /></li>)}
          </ul>
        </details>
      )}
      {debts.others.length > 0 && (
        <details className="mt-4">
          <summary className={cn(LINK_BUTTON, 'mb-2 cursor-pointer')}>{strings.debtsOthers}</summary>
          <ul className={DEBT_ITEMS}>
            {debts.others.map((transfer) => (
              <li key={`${transfer.fromId}-${transfer.toId}`} className={DEBT_ITEM}>
                <span>{`${transfer.fromName} → ${transfer.toName}`}</span>
                <span className="font-num">{money(transfer.amount)}</span>
              </li>
            ))}
          </ul>
        </details>
      )}
      {debts.history.length > 0 && (
        <details className="mt-4">
          <summary className={cn(LINK_BUTTON, 'mb-2 cursor-pointer')}>{strings.debtsHistory}</summary>
          <ul className={DEBT_ITEMS}>
            {debts.history.map((settlement) => (
              <li key={settlement.id} className={DEBT_ITEM}>
                <span>{joinMeta([formatDayLabel(settlement.date, today, language), `${settlement.fromName} → ${settlement.toName}`])}</span>
                <span className="font-num">{money(settlement.amount)}</span>
                {settlement.canUndo && <button type="button" className={LINK_BUTTON} onClick={() => onUndo(settlement.id)}>{strings.undo}</button>}
              </li>
            ))}
          </ul>
        </details>
      )}
    </>
  )
}

const dueOrder = (loan: Loan): number => (loan.dueDate ? parseLocalDate(loan.dueDate).getTime() : Number.MAX_SAFE_INTEGER)
