import { strings } from '../strings'
import { useSubmit } from '../ui/useSubmit'
import type { AccountChange } from './accountChange'
import { setAccountLimit } from './accountsApi'

export function useAccountLimit(groupId: string, accountId: string, onDone: (change: AccountChange) => void) {
  const submit = useSubmit()
  const save = async (limit: number | null) => {
    const result = await submit.run(() => setAccountLimit(groupId, accountId, limit), strings.saveFailed)
    if (result.ok) onDone({ overview: result.value, toast: limit === null ? strings.limitRemoved : strings.limitSaved })
  }
  return { pending: submit.pending, error: submit.error, save }
}
