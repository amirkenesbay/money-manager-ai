import { useContext, useEffect, useState } from 'react'
import { RefreshEpoch } from '../api/refreshEpoch'
import type { MonthSummary, OperationsPage } from '../api/types'
import { fetchMonthSummary, fetchRecentOperations } from './dashboardApi'

const ID_SEPARATOR = ','

export interface BankView {
  summary: MonthSummary
  operations: OperationsPage
}

export function useBankView(groupId: string, accountIds: string[] | null): BankView | null {
  const key = accountIds?.join(ID_SEPARATOR) ?? null
  const [view, setView] = useState<BankView | null>(null)
  const epoch = useContext(RefreshEpoch)

  useEffect(() => {
    if (key === null) return undefined
    const ids = key.split(ID_SEPARATOR)
    const controller = new AbortController()
    Promise.all([fetchMonthSummary(groupId, controller.signal, ids), fetchRecentOperations(groupId, controller.signal, ids)])
      .then(([summary, operations]) => setView({ summary, operations }))
      .catch(() => undefined)
    return () => controller.abort()
  }, [groupId, key, epoch])

  return key === null ? null : view
}
