import { useState } from 'react'
import { banksOf, primaryAccountOf } from '../accounts/accountLook'
import { useOwners } from '../accounts/owners'
import { useAccounts } from '../accounts/useAccounts'
import type { Group, Operation } from '../api/types'

export function useEntryAccount({ group, userId, operation, initialBank, initialAccountId }: {
  group: Group
  userId: number
  operation: Operation | null
  initialBank?: string
  initialAccountId?: string
}) {
  const accounts = useAccounts(group.id)
  const owners = useOwners(group, userId)
  const [chosenAccountId, chooseAccount] = useState<string | null | undefined>(operation ? operation.accountId ?? null : initialAccountId)
  const overview = accounts.state.status === 'ready' ? accounts.state.data : null
  const accountList = overview?.accounts ?? []
  const initialBankGroup = initialBank ? banksOf(accountList).find((bank) => bank.name === initialBank) : undefined
  const startingAccountId = (initialBankGroup ? primaryAccountOf(initialBankGroup).id : null) ?? overview?.lastUsedAccountId ?? accountList[0]?.id ?? null
  const accountId = chosenAccountId !== undefined ? chosenAccountId : startingAccountId
  const account = accountList.find((candidate) => candidate.id === accountId) ?? null
  return { owners, accountList, hasAccounts: accountList.length > 0, accountId, account, chooseAccount }
}
