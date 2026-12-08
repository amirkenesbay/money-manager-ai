import { useEffect, useRef, useState } from 'react'
import type { Account } from '../api/types'
import { strings } from '../strings'
import { TOAST_DURATION_MS } from '../ui/Toast'
import { useToast } from '../ui/useToast'
import { deleteAccount } from './accountsApi'

export function useDeferredAccountDelete(groupId: string, onDeleted: () => void) {
  const toast = useToast()
  const [hiddenIds, setHiddenIds] = useState<string[]>([])
  const timers = useRef(new Map<string, ReturnType<typeof setTimeout>>())
  const latest = useRef({ groupId, onDeleted })

  useEffect(() => {
    latest.current = { groupId, onDeleted }
  })

  useEffect(() => {
    const pending = timers.current
    return () => {
      pending.forEach((timer, accountId) => {
        clearTimeout(timer)
        deleteAccount(latest.current.groupId, accountId).catch(() => undefined)
      })
      pending.clear()
    }
  }, [])

  const restore = (accountId: string) => setHiddenIds((ids) => ids.filter((id) => id !== accountId))

  const commit = async (accountId: string) => {
    timers.current.delete(accountId)
    try {
      await deleteAccount(latest.current.groupId, accountId)
      latest.current.onDeleted()
    } catch {
      restore(accountId)
      toast.show({ tone: 'error', title: strings.deleteFailed })
    }
  }

  const undo = (accountId: string) => {
    clearTimeout(timers.current.get(accountId))
    timers.current.delete(accountId)
    toast.hide()
    restore(accountId)
  }

  const remove = (account: Account) => {
    setHiddenIds((ids) => [...ids, account.id])
    toast.show({ title: strings.accountDeletedNamed(account.name), subject: { kind: 'wallet', label: account.name, change: 'deleted' }, action: { label: strings.undo, onClick: () => undo(account.id) } })
    timers.current.set(account.id, setTimeout(() => void commit(account.id), TOAST_DURATION_MS))
  }

  return { hiddenIds, remove }
}
