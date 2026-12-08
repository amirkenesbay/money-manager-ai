import { useState } from 'react'
import type { Account, AccountsOverview, Group } from '../api/types'
import { formatMoney } from '../format'
import { strings } from '../strings'
import { Button } from '../ui/Button'
import { BottomBar } from '../ui/BottomBar'
import { LoadError } from '../ui/LoadError'
import { CheckIcon, PlusIcon, SwapIcon } from '../ui/icons'
import { ScreenHeader } from '../ui/ScreenHeader'
import { SkeletonRows } from '../ui/Skeleton'
import { HINT, STATE_TITLE } from '../ui/textStyles'
import type { ToastMessage } from '../ui/Toast'
import { AccountIcon } from './AccountIcon'
import { type AccountChange, accountToast } from './accountChange'
import { banksOf, tintOf } from './accountLook'
import { ACCOUNTS_PAGE } from './accountStyles'
import { reorderAccounts } from './accountsApi'
import { AccountsHero } from './AccountsHero'
import { BankList } from './BankList'
import { NewAccountFlow } from './newAccount/NewAccountFlow'
import { ALL_OWNERS, canManageAccount, type OwnerFilter, type Owners } from './owners'
import { OwnerFilterChips } from './OwnerFilterChips'
import { WobbleDrop } from './WobbleDrop'

const SKELETON_ROWS = 3

export function AccountsList({ group, startCreating, owners, language, overview, loading, error, onBack, onOpenBank, onTransfer, onReconcileAll, onReordered, onChanged }: {
  group: Group
  startCreating: boolean
  owners: Owners | null
  language: string
  overview: AccountsOverview | null
  loading: boolean
  error: { message: string | null; retry: () => void } | null
  onBack: () => void
  onOpenBank: (name: string) => void
  onTransfer: () => void
  onReconcileAll: (accounts: Account[]) => void
  onReordered: (overview: AccountsOverview, toast: ToastMessage) => void
  onChanged: (change: AccountChange) => void
}) {
  const [creating, setCreating] = useState(startCreating)
  const [filter, setFilter] = useState<OwnerFilter>(ALL_OWNERS)
  const visible = (overview?.accounts ?? []).filter((account) => filter === ALL_OWNERS || account.ownerId === filter)
  const manageable = visible.filter((account) => canManageAccount(group, owners, account))
  const money = (value: number | string) => formatMoney(String(value), group.currency, language)

  const saveOrder = async (names: string[]) => {
    if (!overview) return
    const ordered = names.flatMap((name) => overview.accounts.filter((account) => account.bank === name))
    const rest = overview.accounts.filter((account) => !names.includes(account.bank))
    const firstBefore = banksOf(overview.accounts)[0]?.name
    try {
      const next = await reorderAccounts(group.id, [...ordered, ...rest].map((account) => account.id))
      onReordered(next, names[0] !== firstBefore ? accountToast(strings.accountsFirst(names[0]), 'changed', names[0]) : accountToast(strings.accountsOrderSaved, 'saved'))
    } catch {
      onReordered(overview, { tone: 'error', title: strings.saveFailed })
    }
  }

  return (
    <div className={ACCOUNTS_PAGE}>
      <ScreenHeader title={strings.accountsTitle} onBack={onBack} />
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
          <AccountsHero overview={overview} banks={banksOf(overview.accounts)} shared={owners !== null} currency={group.currency} language={language} money={money} />
          {owners && <OwnerFilterChips owners={owners} accounts={overview.accounts} value={filter} onChange={setFilter} />}
          <BankList key={String(filter)} groupId={group.id} onChanged={onChanged} canManage={(bank) => bank.accounts.every((account) => canManageAccount(group, owners, account))} banks={banksOf(visible)} owners={owners} currency={group.currency} language={language} onOpen={onOpenBank} onReorder={(names) => void saveOrder(names)} />
          <button type="button" className="glass pressable flex min-h-[60px] items-center gap-3 rounded-[24px] px-4 text-[1rem] font-semibold text-accent" onClick={() => setCreating(true)}>
            <WobbleDrop><PlusIcon /></WobbleDrop>{strings.accountsNew}
          </button>
          <BottomBar>
            <Button variant="secondary" onClick={onTransfer}><SwapIcon />{strings.accountTransfer}</Button>
            {manageable.length > 0 && <Button variant="secondary" onClick={() => onReconcileAll(manageable)}><CheckIcon />{strings.accountReconcileAll}</Button>}
          </BottomBar>
        </>
      )}
      {creating && overview && (
        <NewAccountFlow groupId={group.id} banks={banksOf(overview.accounts)} owners={owners} currency={group.currency} language={language} initialBank={null}
          onDone={(change) => { setCreating(false); onChanged(change) }} onClose={() => setCreating(false)} />
      )}
    </div>
  )
}
