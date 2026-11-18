import { useCallback } from 'react'
import type { Group } from '../api/types'
import { useAsync } from '../api/useAsync'
import { fetchRecentOperations } from '../dashboard/dashboardApi'
import { formatSignedMoney } from '../format'
import { strings } from '../strings'
import { GlassIcon } from '../ui/GlassIcon'
import { SkeletonRows } from '../ui/Skeleton'
import { type Bank, bankIds } from './accountLook'
import { OwnerAvatars } from './OwnerAvatars'
import type { Owners } from './owners'
import { cn } from '../ui/cn'
import { ROW, ROW_MAIN, ROW_NAME, ROW_NOTE, ROW_SUM, ROWS } from './accountStyles'

const SKELETON_ROWS = 2

export function BankRecent({ group, bank, owners, language }: { group: Group; bank: Bank; owners: Owners | null; language: string }) {
  const ids = bankIds(bank).join()
  const load = useCallback((signal: AbortSignal) => fetchRecentOperations(group.id, signal, ids.split(',')), [group.id, ids])
  const recent = useAsync(load)
  const names = new Map(bank.accounts.map((account) => [account.id, account.name]))
  if (recent.state.status === 'loading') return <SkeletonRows count={SKELETON_ROWS} />
  if (recent.state.status !== 'ready' || recent.state.data.items.length === 0) return null
  return (
    <section className="flex flex-col gap-2" aria-label={strings.recentOperationsTitle}>
      <h2 className="px-1 text-md font-semibold text-muted">{strings.recentOperationsTitle}</h2>
      <div className={ROWS}>
        {recent.state.data.items.map((operation) => (
          <div key={operation.id} className={ROW}>
            <GlassIcon emoji={operation.categoryIcon} size="sm" />
            <span className={ROW_MAIN}>
              <span className={ROW_NAME}>{operation.categoryName}</span>
              <span className={ROW_NOTE}>{operation.accountId ? names.get(operation.accountId) : bank.name}</span>
            </span>
            <OwnerAvatars owners={owners} ownerIds={[operation.creatorId]} className="ml-auto" />
            <span className={cn(ROW_SUM, operation.type === 'INCOME' ? 'text-accent' : 'text-negative')}>
              {formatSignedMoney(operation.type, operation.amount, group.currency, language)}
            </span>
          </div>
        ))}
      </div>
    </section>
  )
}
