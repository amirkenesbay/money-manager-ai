import { useState } from 'react'
import { LayoutGroup, motion } from 'motion/react'
import type { Account, AccountsOverview, Group } from '../api/types'
import { formatMoney } from '../format'
import { strings } from '../strings'
import { Button } from '../ui/Button'
import { LoadError } from '../ui/LoadError'
import { CheckIcon, PlusIcon } from '../ui/icons'
import { ScreenHeader } from '../ui/ScreenHeader'
import { SkeletonRows } from '../ui/Skeleton'
import { AccountIcon } from './AccountIcon'
import { banksOf, tintOf } from './accountLook'
import type { AccountChange } from './accountChange'
import { reorderAccounts } from './accountsApi'
import { BankScreen } from './BankScreen'
import { NewAccountFlow } from './newAccount/NewAccountFlow'
import { type ReconcileRecord, ReconcileScreen } from './ReconcileScreen'
import { type Owners, useOwners, ALL_OWNERS, type OwnerFilter } from './owners'
import { useAccounts } from './useAccounts'
import { ACCOUNTS_PAGE, SPACER } from './accountStyles'
import { HINT, STATE_TITLE } from '../ui/textStyles'
import { BankStack } from './BankStack'
import { OwnerFilterChips, AccountsSummary } from './AccountsSummary'

const SKELETON_ROWS = 3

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
            onReconcileAll={(list) => setReconciling({ place: null, accounts: list })}
            onReordered={(next, toast) => { setOverview(next); navigation.onChanged(toast) }}
            onChanged={changed}
          />
        )}
    </LayoutGroup>
  )
}

function AccountsList({ group, startCreating, owners, language, overview, loading, error, onBack, onOpenBank, onReconcileAll, onReordered, onChanged }: {
  group: Group
  startCreating: boolean
  owners: Owners | null
  language: string
  overview: AccountsOverview | null
  loading: boolean
  error: { message: string | null; retry: () => void } | null
  onBack: () => void
  onOpenBank: (name: string) => void
  onReconcileAll: (accounts: Account[]) => void
  onReordered: (overview: AccountsOverview, toast: string) => void
  onChanged: (change: AccountChange) => void
}) {
  const [creating, setCreating] = useState(startCreating)
  const [filter, setFilter] = useState<OwnerFilter>(ALL_OWNERS)
  const visible = (overview?.accounts ?? []).filter((account) => filter === ALL_OWNERS || account.ownerId === filter)
  const banks = banksOf(visible)
  const money = (value: number | string) => formatMoney(String(value), group.currency, language)
  const addButton = (
    <button type="button" className="glass pressable grid size-touch place-items-center rounded-full p-0 text-text" aria-label={strings.accountsNew} onClick={() => setCreating(true)}><PlusIcon /></button>
  )

  const saveOrder = async (names: string[]) => {
    if (!overview) return
    const ordered = names.flatMap((name) => overview.accounts.filter((account) => account.bank === name))
    const rest = overview.accounts.filter((account) => !names.includes(account.bank))
    const firstBefore = banksOf(overview.accounts)[0]?.name
    try {
      const next = await reorderAccounts(group.id, [...ordered, ...rest].map((account) => account.id))
      onReordered(next, names[0] !== firstBefore ? strings.accountsFirst(names[0]) : strings.accountsOrderSaved)
    } catch {
      onReordered(overview, strings.saveFailed)
    }
  }

  return (
    <div className={ACCOUNTS_PAGE}>
      <ScreenHeader title={strings.accountsTitle} onBack={onBack} action={addButton} />
      {loading && <SkeletonRows count={SKELETON_ROWS} />}
      {error && <LoadError message={error.message} onRetry={error.retry} />}
      {overview && overview.accounts.length === 0 && (
        <section className="flex flex-col items-center gap-2 py-8 text-center" role="status">
          <AccountIcon shape="card" tint={tintOf('GREEN')} size="big" />
          <h2 className={STATE_TITLE}>{strings.accountsEmptyTitle}</h2>
          <p className={HINT}>{strings.accountsEmptyHint}</p>
          <Button className="mt-3 self-stretch" onClick={() => setCreating(true)}>{strings.accountsNew}</Button>
        </section>
      )}
      {overview && overview.accounts.length > 0 && (
        <>
          <AccountsSummary overview={overview} shared={owners !== null} currency={group.currency} language={language} money={money} />
          {owners && <OwnerFilterChips owners={owners} accounts={overview.accounts} value={filter} onChange={setFilter} />}
          <BankStack key={String(filter)} banks={banks} owners={owners} currency={group.currency} language={language} onOpen={onOpenBank} onReorder={(names) => void saveOrder(names)} />
          <motion.button type="button" layout className="glass pressable mt-3.5 flex min-h-[60px] items-center gap-3 rounded-[24px] px-4 text-[1rem] font-semibold text-muted [&>span]:grid [&>span]:size-9 [&>span]:place-items-center [&>span]:rounded-xl [&>span]:border-[1.5px] [&>span]:border-dashed [&>span]:border-muted" onClick={() => setCreating(true)}>
            <span aria-hidden="true"><PlusIcon /></span>{strings.accountsNew}
          </motion.button>
          <span className={SPACER} />
          <Button onClick={() => onReconcileAll(visible)}><CheckIcon />{strings.accountReconcileAll}</Button>
        </>
      )}
      {creating && overview && (
        <NewAccountFlow groupId={group.id} banks={banksOf(overview.accounts)} owners={owners} currency={group.currency} language={language} initialBank={null}
          onDone={(result) => { setCreating(false); onChanged(result) }} onClose={() => setCreating(false)} />
      )}
    </div>
  )
}

