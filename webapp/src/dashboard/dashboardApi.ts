import { apiRequest } from '../api/client'
import type { Balance, MonthSummary, OperationsPage } from '../api/types'
import { fetchOperations, NO_FILTERS } from '../operations/operationsApi'

export const RECENT_OPERATIONS_LIMIT = 3

export const fetchBalance = (groupId: string, signal?: AbortSignal): Promise<Balance> =>
  apiRequest<Balance>(`/groups/${groupId}/balance`, {}, signal)

const accountParams = (accountIds: string[]): string => {
  const params = new URLSearchParams()
  accountIds.forEach((accountId) => params.append('accountIds', accountId))
  return accountIds.length > 0 ? `?${params}` : ''
}

export const fetchMonthSummary = (groupId: string, signal?: AbortSignal, accountIds: string[] = []): Promise<MonthSummary> =>
  apiRequest<MonthSummary>(`/groups/${groupId}/summary${accountParams(accountIds)}`, {}, signal)

export const fetchRecentOperations = (groupId: string, signal?: AbortSignal, accountIds: string[] = []): Promise<OperationsPage> =>
  fetchOperations(groupId, { ...NO_FILTERS, accountIds }, 0, signal, RECENT_OPERATIONS_LIMIT)
