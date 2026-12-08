import { apiRequest } from '../api/client'
import type { AccountColor, AccountKind, AccountsOverview, Operation, Transfer } from '../api/types'

const accountsPath = (groupId: string) => `/groups/${groupId}/accounts`

export interface AccountInput {
  name: string
  bank: string
  kind: AccountKind
  color: AccountColor
  ownerId: number | null
  initialBalance: string
  creditLimit: string | null
}

export interface TransferInput {
  fromAccountId: string
  toAccountId: string
  amount: string
  date: string
  note: string | null
}

export const fetchAccounts = (groupId: string, signal?: AbortSignal): Promise<AccountsOverview> =>
  apiRequest<AccountsOverview>(accountsPath(groupId), {}, signal)

export const createAccount = (groupId: string, input: AccountInput): Promise<AccountsOverview> =>
  apiRequest<AccountsOverview>(accountsPath(groupId), { method: 'POST', body: JSON.stringify(input) })

export const updateAccount = (groupId: string, accountId: string, input: AccountInput): Promise<AccountsOverview> =>
  apiRequest<AccountsOverview>(`${accountsPath(groupId)}/${accountId}`, { method: 'PUT', body: JSON.stringify(input) })

export const deleteAccount = (groupId: string, accountId: string): Promise<void> =>
  apiRequest<void>(`${accountsPath(groupId)}/${accountId}`, { method: 'DELETE' })

export const deleteBank = (groupId: string, bankName: string): Promise<void> =>
  apiRequest<void>(`${accountsPath(groupId)}/banks?name=${encodeURIComponent(bankName)}`, { method: 'DELETE' })

export const renameBank = (groupId: string, name: string, newName: string): Promise<AccountsOverview> =>
  apiRequest<AccountsOverview>(`${accountsPath(groupId)}/banks`, { method: 'PATCH', body: JSON.stringify({ name, newName }) })

export const createTransfer = (groupId: string, input: TransferInput): Promise<Transfer> =>
  apiRequest<Transfer>(`${accountsPath(groupId)}/transfers`, { method: 'POST', body: JSON.stringify(input) })

export const moveOperationToAccount = (groupId: string, operationId: string, accountId: string | null): Promise<Operation> =>
  apiRequest<Operation>(`/groups/${groupId}/operations/${operationId}/account`, { method: 'PUT', body: JSON.stringify({ accountId }) })

export const reorderAccounts = (groupId: string, accountIds: string[]): Promise<AccountsOverview> =>
  apiRequest<AccountsOverview>(`${accountsPath(groupId)}/order`, { method: 'PUT', body: JSON.stringify({ accountIds }) })

export const reconcileAccount = (groupId: string, accountId: string, actualBalance: string): Promise<AccountsOverview> =>
  apiRequest<AccountsOverview>(`${accountsPath(groupId)}/${accountId}/reconcile`, { method: 'POST', body: JSON.stringify({ actualBalance }) })

export const setAccountLimit = (groupId: string, accountId: string, limit: number | null): Promise<AccountsOverview> =>
  apiRequest<AccountsOverview>(`${accountsPath(groupId)}/${accountId}/limit`, { method: 'PUT', body: JSON.stringify({ limit }) })
