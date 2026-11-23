import { useState } from 'react'
import { LayoutGroup } from 'motion/react'
import type { Account, AccountsOverview, Group } from '../api/types'
import { strings } from '../strings'
import { banksOf } from './accountLook'
import type { AccountChange } from './accountChange'
import { AccountsList } from './AccountsList'
import { BankScreen } from './BankScreen'
import { type ReconcileRecord, ReconcileScreen } from './ReconcileScreen'
import { useOwners } from './owners'
import { useAccounts } from './useAccounts'

export interface AccountsNavigation {
  onBack: () => void
  onTransfer: (fromAccountId: string | null, toAccountId?: string | null) => void
  onChanged: (toast: string, detail?: string) => void
  onRecord: (record: ReconcileRecord) => void
}

interface Reconciling {
  place: string | null
  accounts: Account[]
}

export function AccountsScreen({ group, userId, language, initialBank, startCreating = false, navigation }: {
  group: Group
  userId: number
  language: string
  initialBank: string | null
  startCreating?: boolean
  navigation: AccountsNavigation
}) {
  const accounts = useAccounts(group.id)
  const owners = useOwners(group, userId)
  const [bankName, setBankName] = useState<string | null>(initialBank)
  const [overview, setOverview] = useState<AccountsOverview | null>(null)
  const [reconciling, setReconciling] = useState<Reconciling | null>(null)
  const [freshId, setFreshId] = useState<string | null>(null)
  const current = overview ?? (accounts.state.status === 'ready' ? accounts.state.data : null)
  const bank = current && bankName ? banksOf(current.accounts).find((candidate) => candidate.name === bankName) ?? null : null

  const changed = (change: AccountChange) => {
    setOverview(change.overview)
    if (!change.overview) accounts.reload()
    setFreshId(change.createdId ?? null)
    const created = change.overview?.accounts.find((account) => account.id === change.createdId)
    if (created) setBankName(created.bank)
    navigation.onChanged(change.toast, change.detail)
  }

  const finishReconcile = (next: AccountsOverview | null) => {
    setReconciling(null)
    if (!next) return
    setOverview(next)
    navigation.onChanged(strings.accountReconciled)
  }

  if (reconciling) {
    return (
      <ReconcileScreen group={group} title={reconciling.place ? strings.accountReconcileTitle(reconciling.place) : strings.accountReconcileAllTitle} place={reconciling.place}
        accounts={reconciling.accounts} language={language} onBack={() => setReconciling(null)} onRecord={navigation.onRecord} onFinished={finishReconcile} />
    )
  }

  return (
    <LayoutGroup>
      {bank && current
        ? <BankScreen group={group} bank={bank} freshId={freshId} banks={banksOf(current.accounts)} owners={owners} language={language} onBack={() => (initialBank ? navigation.onBack() : setBankName(null))} onTransfer={navigation.onTransfer}
            onReconcile={(list) => setReconciling({ place: list.length === 1 ? list[0].name : bank.name, accounts: list })} onChanged={changed} />
        : (
          <AccountsList
            group={group}
            startCreating={startCreating}
            owners={owners}
            language={language}
            overview={current}
            loading={accounts.state.status === 'loading' && current === null}
            error={accounts.state.status === 'error' ? { message: accounts.state.message, retry: accounts.reload } : null}
            onBack={navigation.onBack}
            onOpenBank={setBankName}
            onTransfer={() => navigation.onTransfer(null)}
            onReconcileAll={(list) => setReconciling({ place: null, accounts: list })}
            onReordered={(next, toast) => { setOverview(next); navigation.onChanged(toast) }}
            onChanged={changed}
          />
        )}
    </LayoutGroup>
  )
}
