import type { Account } from '../api/types'
import { strings } from '../strings'
import { useSubmit } from '../ui/useSubmit'
import { type AccountChange, accountToast } from './accountChange'
import { setAccountLimit } from './accountsApi'

export function useAccountLimit(groupId: string, account: Account, onDone: (change: AccountChange) => void) {
  const submit = useSubmit()
  const save = async (limit: number | null) => {
    const result = await submit.run(() => setAccountLimit(groupId, account.id, limit), strings.saveFailed)
    if (result.ok) onDone({ overview: result.value, toast: accountToast(limit === null ? strings.limitRemoved : strings.limitSaved, limit === null ? 'deleted' : 'saved', account.name) })
  }
  return { pending: submit.pending, error: submit.error, save }
}
