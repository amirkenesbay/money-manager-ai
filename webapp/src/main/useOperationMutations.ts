import type { Account, Operation } from '../api/types'
import { moveOperationToAccount } from '../accounts/accountsApi'
import { toIsoDate } from '../format'
import { createOperation, deleteOperation } from '../operations/operationsApi'
import { operationInputOf } from '../operations/operationInput'
import { strings } from '../strings'
import { notifyOutcome } from '../telegram/haptics'
import type { ToastMessage } from '../ui/Toast'

interface MutationContext {
  groupId: string
  refresh: () => void
  summary: (operation: Operation) => string | undefined
  toast: { show: (message: ToastMessage) => void; hide: () => void }
}

interface Attempt {
  run: () => Promise<ToastMessage>
  failure?: string
  haptic?: boolean
}

export function useOperationMutations({ groupId, refresh, summary, toast }: MutationContext) {
  const attempt = async ({ run, failure = strings.saveFailed, haptic = true }: Attempt) => {
    try {
      const message = await run()
      if (haptic) notifyOutcome('success')
      refresh()
      toast.show(message)
    } catch {
      if (haptic) notifyOutcome('error')
      toast.show({ title: failure })
    }
  }

  const listDetail = (operations: Operation[]) => (operations.length === 1 ? summary(operations[0]) : strings.savedCount(operations.length))

  const undo = (operations: Operation[]) => {
    toast.hide()
    return attempt({
      failure: strings.undoFailed,
      run: async () => {
        await Promise.all(operations.map((operation) => deleteOperation(groupId, operation.id)))
        return { title: strings.undoneToast, detail: listDetail(operations) }
      },
    })
  }

  const restore = (operation: Operation) => {
    toast.hide()
    return attempt({
      haptic: false,
      run: async () => {
        await createOperation(groupId, operationInputOf(operation))
        return { title: strings.restoredToast, detail: summary(operation) }
      },
    })
  }

  const remove = (operation: Operation) => attempt({
    run: async () => {
      await deleteOperation(groupId, operation.id)
      return { title: strings.deletedToast, detail: summary(operation), action: { label: strings.undo, onClick: () => void restore(operation) } }
    },
  })

  const moveBack = (operation: Operation, accountId: string | null) => {
    toast.hide()
    return attempt({
      haptic: false,
      run: async () => {
        await moveOperationToAccount(groupId, operation.id, accountId)
        return { title: strings.undoneToast }
      },
    })
  }

  const moveToAccount = (operation: Operation, account: Account) => {
    toast.hide()
    return attempt({
      run: async () => {
        const moved = await moveOperationToAccount(groupId, operation.id, account.id)
        return { title: strings.accountMoved(operation.categoryName, account.name), action: { label: strings.undo, onClick: () => void moveBack(moved, operation.accountId ?? null) } }
      },
    })
  }

  const repeatToday = (operation: Operation) => attempt({
    run: async () => {
      const created = await createOperation(groupId, operationInputOf(operation, toIsoDate(new Date())))
      return { title: strings.repeatedToast, detail: summary(created), action: { label: strings.undo, onClick: () => void undo([created]) } }
    },
  })

  const copy = async (operation: Operation) => {
    const text = summary(operation) ?? ''
    try {
      await navigator.clipboard.writeText(text)
      toast.show({ title: strings.copiedToast, detail: text })
    } catch {
      toast.show({ title: strings.saveFailed })
    }
  }

  return { undo, remove, moveToAccount, repeatToday, copy, listDetail }
}
