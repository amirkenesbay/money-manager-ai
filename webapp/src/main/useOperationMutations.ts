import type { Account, Operation } from '../api/types'
import { moveOperationToAccount } from '../accounts/accountsApi'
import { toIsoDate } from '../format'
import { createOperation, deleteOperation } from '../operations/operationsApi'
import { operationInputOf } from '../operations/operationInput'
import { strings } from '../strings'
import { notifyOutcome } from '../telegram/haptics'
import type { ToastChange, ToastMessage, ToastSubject } from '../ui/Toast'

interface MutationContext {
  groupId: string
  refresh: () => void
  summary: (operation: Operation) => string | undefined
  look: (operation: Operation) => Omit<ToastSubject, 'change'> | undefined
  toast: { show: (message: ToastMessage) => void; hide: () => void }
}

interface Attempt {
  run: () => Promise<ToastMessage>
  failure?: string
  haptic?: boolean
}

export function useOperationMutations({ groupId, refresh, summary, look, toast }: MutationContext) {
  const attempt = async ({ run, failure = strings.saveFailed, haptic = true }: Attempt) => {
    try {
      const message = await run()
      if (haptic) notifyOutcome('success')
      refresh()
      toast.show(message)
    } catch {
      if (haptic) notifyOutcome('error')
      toast.show({ tone: 'error', title: failure })
    }
  }

  const operationToast = (title: string, operations: Operation[], change: ToastChange, action?: ToastMessage['action']): ToastMessage => {
    const single = operations.length === 1 ? look(operations[0]) : undefined
    if (!single) return { title, subject: { kind: 'pay', label: strings.savedCount(operations.length), change }, action }
    return { title, subject: { ...single, change }, action }
  }

  const undo = (operations: Operation[]) => {
    toast.hide()
    return attempt({
      failure: strings.undoFailed,
      run: async () => {
        await Promise.all(operations.map((operation) => deleteOperation(groupId, operation.id)))
        return operationToast(strings.undoneToast, operations, 'deleted')
      },
    })
  }

  const restore = (operation: Operation) => {
    toast.hide()
    return attempt({
      haptic: false,
      run: async () => {
        await createOperation(groupId, operationInputOf(operation))
        return operationToast(strings.restoredToast, [operation], 'saved')
      },
    })
  }

  const remove = (operation: Operation) => attempt({
    run: async () => {
      await deleteOperation(groupId, operation.id)
      return operationToast(strings.deletedToast, [operation], 'deleted', { label: strings.undo, onClick: () => void restore(operation) })
    },
  })

  const moveBack = (operation: Operation, accountId: string | null) => {
    toast.hide()
    return attempt({
      haptic: false,
      run: async () => {
        await moveOperationToAccount(groupId, operation.id, accountId)
        return { title: strings.undoneToast, subject: { emoji: operation.categoryIcon, change: 'deleted' } }
      },
    })
  }

  const moveToAccount = (operation: Operation, account: Account) => {
    toast.hide()
    return attempt({
      run: async () => {
        const moved = await moveOperationToAccount(groupId, operation.id, account.id)
        return { title: strings.accountMoved(operation.categoryName, account.name), subject: { emoji: operation.categoryIcon, label: account.name, change: 'changed' }, action: { label: strings.undo, onClick: () => void moveBack(moved, operation.accountId ?? null) } }
      },
    })
  }

  const repeatToday = (operation: Operation) => attempt({
    run: async () => {
      const created = await createOperation(groupId, operationInputOf(operation, toIsoDate(new Date())))
      return operationToast(strings.repeatedToast, [created], 'saved', { label: strings.undo, onClick: () => void undo([created]) })
    },
  })

  const copy = async (operation: Operation) => {
    const text = summary(operation) ?? ''
    try {
      await navigator.clipboard.writeText(text)
      toast.show({ title: strings.copiedToast, subject: { emoji: operation.categoryIcon, change: 'saved' } })
    } catch {
      toast.show({ tone: 'error', title: strings.saveFailed })
    }
  }

  return { undo, remove, moveToAccount, repeatToday, copy, operationToast }
}
