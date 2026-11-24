import { useCallback } from 'react'
import type { AccountsOverview } from '../api/types'
import { rememberAsync, useAsync } from '../api/useAsync'
import { fetchAccounts } from './accountsApi'

const cacheKeyOf = (groupId: string) => `accounts:${groupId}`

export const rememberAccounts = (groupId: string, overview: AccountsOverview): void => rememberAsync(cacheKeyOf(groupId), overview)

export function useAccounts(groupId: string) {
  const load = useCallback((signal: AbortSignal) => fetchAccounts(groupId, signal), [groupId])
  return useAsync(load, cacheKeyOf(groupId))
}
