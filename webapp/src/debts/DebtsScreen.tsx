import { useState } from 'react'
import { tourTarget } from '../onboarding/tourTarget'
import { ScreenTour } from '../onboarding/ScreenTour'
import { serverMessage } from '../api/client'
import type { Group, Loan, LoanDirection, Me } from '../api/types'
import { formatMoney, joinMeta } from '../format'
import { strings } from '../strings'
import { notifyOutcome } from '../telegram/haptics'
import { BottomBar } from '../ui/BottomBar'
import { Button } from '../ui/Button'
import { PlusIcon } from '../ui/icons'
import { LoadError } from '../ui/LoadError'
import { ScreenHeader } from '../ui/ScreenHeader'
import { SkeletonRows } from '../ui/Skeleton'
import type { ToastMessage } from '../ui/Toast'
import type { Notify } from '../ui/useToast'
import { AmountSheet } from './AmountSheet'
import { burstConfetti, flyCoins } from '../ui/celebrate'
import { recordSettlement, remindDebtor, undoSettlement } from './debtsApi'
import { LoanDetail } from './LoanDetail'
import { LoanForm } from './LoanForm'
import { repayLoan, undoRepayment } from './loansApi'
import { useDebts } from './useDebts'
import { type Repayment } from './DebtRows'
import { DebtsBody } from './DebtsBody'

const SKELETON_ROWS = 3
type View = { kind: 'list' } | { kind: 'new'; person?: string; direction?: LoanDirection } | { kind: 'loan'; loanId: string }

const TOTAL_SELECTOR = '[data-debts-total]'

export function DebtsScreen({ me, group, notify, onBack }: { me: Me; group: Group; notify: Notify; onBack: () => void }) {
  const debts = useDebts(group.id)
  const [view, setView] = useState<View>({ kind: 'list' })
  const [repayment, setRepayment] = useState<Repayment | null>(null)
  const money = (amount: string) => formatMoney(amount, group.currency, me.language)
  const toList = () => setView({ kind: 'list' })

  const run = async <T,>(action: () => Promise<T>, toastOf: (result: T) => Omit<ToastMessage, 'id'>) => {
    try {
      const result = await action()
      notifyOutcome('success')
      notify(toastOf(result))
      debts.reload()
    } catch (error) {
      notifyOutcome('error')
      notify({ title: serverMessage(error) ?? strings.saveFailed })
    }
  }

  const undoSettled = (settlementId: string) => void run(() => undoSettlement(group.id, settlementId), () => ({ title: strings.debtUndone }))

  const repay = (loan: Loan, amount: string) => void run(() => repayLoan(group.id, loan.id, amount).then((saved) => {
    if (!saved.open) burstConfetti()
    return saved
  }), (saved) => ({
    title: saved.open ? strings.loanRepaid : strings.loanClosed,
    detail: money(amount),
    celebrate: !saved.open,
    action: { label: strings.undo, onClick: () => void run(() => undoRepayment(group.id, loan.id, saved.repayments[0].id), () => ({ title: strings.debtUndone })) },
  }))

  if (view.kind === 'new') {
    return (
      <LoanForm
        group={group}
        language={me.language}
        initialPerson={view.person}
        initialDirection={view.direction}
        onBack={toList}
        onSaved={(loan) => {
          notify({ title: strings.loanSaved, detail: joinMeta([loan.person, money(loan.amount)]) })
          debts.reload()
          toList()
        }}
      />
    )
  }

  const loan = view.kind === 'loan' && debts.state.status === 'ready' ? debts.state.data.loans.find((candidate) => candidate.id === view.loanId) : undefined
  if (loan) {
    return (
      <LoanDetail
        group={group}
        loan={loan}
        language={me.language}
        onBack={toList}
        onRepay={repay}
        onDeleted={() => {
          notify({ title: strings.loanDeleted })
          debts.reload()
          toList()
        }}
        onNewFor={(person, direction) => setView({ kind: 'new', person, direction })}
      />
    )
  }

  return (
    <>
      <ScreenHeader title={strings.debtsTitle} onBack={onBack} />
      {debts.state.status === 'loading' && <SkeletonRows count={SKELETON_ROWS} />}
      {debts.state.status === 'error' && <LoadError message={debts.state.message} onRetry={debts.reload} />}
      {debts.state.status === 'ready' && (
        <DebtsBody
          debts={debts.state.data}
          group={group}
          userId={me.userId}
          language={me.language}
          onOpenLoan={(loanId) => setView({ kind: 'loan', loanId })}
          onRemind={(debt) => void run(() => remindDebtor(group.id, debt.userId), () => ({ title: strings.debtReminded }))}
          onRepay={setRepayment}
          onUndo={undoSettled}
        />
      )}
      <BottomBar>
        <Button {...tourTarget('debts-add')} onClick={() => setView({ kind: 'new' })}><PlusIcon />{strings.loanAdd}</Button>
        <ScreenTour hint="DEBTS" />
      </BottomBar>
      {repayment && (
        <AmountSheet
          title={strings.debtAmountTitle}
          max={repayment.amount}
          currency={group.currency}
          language={me.language}
          onSave={(amount) => {
            setRepayment(null)
            void run(() => recordSettlement(group.id, repayment.fromId, repayment.toId, amount).then((settlement) => {
              const total = document.querySelector(TOTAL_SELECTOR)
              if (total && repayment.toId === me.userId) flyCoins(repayment.origin, total)
              else if (total) flyCoins(total, repayment.origin)
              return settlement
            }), (settlement) => ({
              title: strings.debtSaved,
              detail: money(amount),
              action: { label: strings.undo, onClick: () => undoSettled(settlement.id) },
            }))
          }}
          onClose={() => setRepayment(null)}
        />
      )}
    </>
  )
}
