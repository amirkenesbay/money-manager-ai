import { useState } from 'react'
import { LayoutGroup } from 'motion/react'
import type { Account, AccountsOverview, Group } from '../api/types'
import { strings } from '../strings'
import type { ToastMessage } from '../ui/Toast'
import { banksOf } from './accountLook'
import { type AccountChange, accountToast } from './accountChange'
import { type AccountPanel, AccountScreen } from './AccountScreen'
import { AccountsList } from './AccountsList'
import { BankScreen } from './BankScreen'
import { type ReconcileRecord, ReconcileScreen } from './ReconcileScreen'
import { useOwners } from './owners'
import { useDeferredAccountDelete } from './useDeferredAccountDelete'
import { rememberAccounts, useAccounts } from './useAccounts'

export interface AccountsNavigation {
  onBack: () => void
  onTransfer: (fromAccountId: string | null, toAccountId?: string | null) => void
  onChanged: (toast: ToastMessage) => void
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
  const [initialPanel, setInitialPanel] = useState<AccountPanel | null>(null)
  const [overview, setOverview] = useState<AccountsOverview | null>(null)
  const [reconciling, setReconciling] = useState<Reconciling | null>(null)
  const [freshId, setFreshId] = useState<string | null>(null)
  const showOverview = (next: AccountsOverview | null) => {
    setOverview(next)
    if (next) rememberAccounts(group.id, next)
  }
  const loaded = overview ?? (accounts.state.status === 'ready' ? accounts.state.data : null)
  const deletion = useDeferredAccountDelete(group.id, () => { showOverview(null); accounts.reload() })
  const current = loaded && { ...loaded, accounts: loaded.accounts.filter((candidate) => !deletion.hiddenIds.includes(candidate.id)) }
  const account = current?.accounts.find((candidate) => candidate.id === accountId) ?? null
  const openBankName = account?.bank ?? bankName
  const banks = current ? banksOf(current.accounts) : []
  const bank = banks.find((candidate) => candidate.name === openBankName) ?? null

  const changed = (change: AccountChange) => {
    showOverview(change.overview)
    if (!change.overview) {
      accounts.reload()
      setAccountId(null)
    }
    setFreshId(change.createdId ?? null)
    const created = change.overview?.accounts.find((account) => account.id === change.createdId)
    if (created) setBankName(created.bank)
    navigation.onChanged(change.toast)
  }

  const finishReconcile = (next: AccountsOverview | null) => {
    setReconciling(null)
    if (!next) return
    showOverview(next)
    navigation.onChanged(accountToast(strings.accountReconciled, 'saved'))
  }

  if (reconciling) {
    return (
      <ReconcileScreen group={group} title={reconciling.place ? strings.accountReconcileTitle(reconciling.place) : strings.accountReconcileAllTitle} place={reconciling.place}
        accounts={reconciling.accounts} language={language} onBack={() => setReconciling(null)} onRecord={navigation.onRecord} onFinished={finishReconcile} />
    )
  }

  const reconcile = (list: Account[]) => setReconciling({ place: list.length === 1 ? list[0].name : openBankName, accounts: list })

  const openAccount = (id: string, panel: AccountPanel | null = null) => {
    setInitialPanel(panel)
    setAccountId(id)
  }

  const leaveBank = () => (initialBank ? navigation.onBack() : setBankName(null))

  return (
    <LayoutGroup>
      {bank && account && (
        <AccountScreen group={group} account={account} banks={banks} owners={owners} language={language} initialPanel={initialPanel} onBack={() => setAccountId(null)} onTransfer={navigation.onTransfer} onReconcile={reconcile} onChanged={changed} />
      )}
      {bank && !account && (
        <BankScreen group={group} bank={bank} freshId={freshId} banks={banks} owners={owners} language={language} onBack={leaveBank} onOpenAccount={openAccount} onDeleteAccount={deletion.remove} onTransfer={navigation.onTransfer} onReconcile={reconcile} onChanged={changed} />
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
