import { useCallback } from 'react'
import { useAsync } from '../api/useAsync'
import { fetchAccounts } from './accountsApi'

export function useAccounts(groupId: string) {
  const load = useCallback((signal: AbortSignal) => fetchAccounts(groupId, signal), [groupId])
  return useAsync(load, `accounts:${groupId}`)
}
