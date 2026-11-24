import { useState } from 'react'
import { LayoutGroup } from 'motion/react'
import type { Account, AccountsOverview, Group } from '../api/types'
import { strings } from '../strings'
import { banksOf } from './accountLook'
import type { AccountChange } from './accountChange'
import { AccountScreen } from './AccountScreen'
import { AccountsList } from './AccountsList'
import { BankScreen } from './BankScreen'
import { type ReconcileRecord, ReconcileScreen } from './ReconcileScreen'
import { useOwners } from './owners'
import { rememberAccounts, useAccounts } from './useAccounts'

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
  const [accountId, setAccountId] = useState<string | null>(null)
  const [overview, setOverview] = useState<AccountsOverview | null>(null)
  const [reconciling, setReconciling] = useState<Reconciling | null>(null)
  const [freshId, setFreshId] = useState<string | null>(null)
  const current = overview ?? (accounts.state.status === 'ready' ? accounts.state.data : null)
  const account = current?.accounts.find((candidate) => candidate.id === accountId) ?? null
  const openBankName = account?.bank ?? bankName
  const banks = current ? banksOf(current.accounts) : []
  const bank = banks.find((candidate) => candidate.name === openBankName) ?? null

  const showOverview = (next: AccountsOverview | null) => {
    setOverview(next)
    if (next) rememberAccounts(group.id, next)
  }

  const changed = (change: AccountChange) => {
    showOverview(change.overview)
    if (!change.overview) {
      accounts.reload()
      setAccountId(null)
    }
    setFreshId(change.createdId ?? null)
    const created = change.overview?.accounts.find((account) => account.id === change.createdId)
    if (created) setBankName(created.bank)
    navigation.onChanged(change.toast, change.detail)
  }

  const finishReconcile = (next: AccountsOverview | null) => {
    setReconciling(null)
    if (!next) return
    showOverview(next)
    navigation.onChanged(strings.accountReconciled)
  }

  if (reconciling) {
    return (
      <ReconcileScreen group={group} title={reconciling.place ? strings.accountReconcileTitle(reconciling.place) : strings.accountReconcileAllTitle} place={reconciling.place}
        accounts={reconciling.accounts} language={language} onBack={() => setReconciling(null)} onRecord={navigation.onRecord} onFinished={finishReconcile} />
    )
  }

  const reconcile = (list: Account[]) => setReconciling({ place: list.length === 1 ? list[0].name : openBankName, accounts: list })

  const leaveBank = () => (initialBank ? navigation.onBack() : setBankName(null))

  return (
    <LayoutGroup>
      {bank && account && (
        <AccountScreen group={group} account={account} banks={banks} owners={owners} language={language} onBack={() => setAccountId(null)} onTransfer={navigation.onTransfer} onReconcile={reconcile} onChanged={changed} />
      )}
      {bank && !account && (
        <BankScreen group={group} bank={bank} freshId={freshId} banks={banks} owners={owners} language={language} onBack={leaveBank} onOpenAccount={setAccountId} onTransfer={navigation.onTransfer} onReconcile={reconcile} onChanged={changed} />
      )}
      {!bank && (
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
          onReordered={(next, toast) => { showOverview(next); navigation.onChanged(toast) }}
          onChanged={changed}
        />
      )}
    </LayoutGroup>
  )
}
