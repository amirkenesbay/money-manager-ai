import { useState } from 'react'
import type { Account, AccountsOverview, CategoryType, Group } from '../api/types'
import { formatMoney } from '../format'
import { ScreenHeader } from '../ui/ScreenHeader'
import { ReconcileStep } from './ReconcileStep'
import { ReconcileSummary } from './ReconcileSummary'
import { StepDots } from './StepDots'

export interface ReconcileRecord {
  accountId: string
  amount: string
  type: CategoryType
}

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
    const header = (
      <ScreenHeader title={title} onBack={() => (step === 0 ? onBack() : setStep(step - 1))} action={accounts.length > 1 ? <StepDots count={accounts.length} current={step} /> : undefined} />
    )
    return (
      <ReconcileStep key={account.id} groupId={group.id} account={account} currency={group.currency} language={language} money={money} header={header}
        onResolved={(value) => {
          setActual((current) => ({ ...current, [account.id]: value }))
          setStep(step + 1)
        }} />
    )
  }

  return (
    <ReconcileSummary group={group} place={place} accounts={accounts} actual={actual} language={language} money={money}
      onBack={() => setStep(accounts.length - 1)} onRecord={onRecord} onFinished={onFinished} />
  )
}
