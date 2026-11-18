import { useCallback } from 'react'
import { useAsync } from '../api/useAsync'
import type { ReportContext } from './ReportsScreen'

export function useMonthReport<T>(kind: string, fetcher: (groupId: string, month: string, signal: AbortSignal) => Promise<T>, context: ReportContext) {
  const { group, month } = context
  const load = useCallback((signal: AbortSignal) => fetcher(group.id, month, signal), [fetcher, group.id, month])
  return useAsync(load, `report:${kind}:${group.id}:${month}`)
}
