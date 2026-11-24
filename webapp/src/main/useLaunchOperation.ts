import { useEffect, useEffectEvent } from 'react'
import type { Operation } from '../api/types'
import { fetchOperation } from '../operations/operationsApi'
import { launchOperationId } from './launchScreen'

export function useLaunchOperation(groupId: string, onFound: (operation: Operation) => void, onMissing: () => void) {
  const found = useEffectEvent(onFound)
  const missing = useEffectEvent(onMissing)
  useEffect(() => {
    const operationId = launchOperationId()
    if (!operationId) return undefined
    let cancelled = false
    fetchOperation(groupId, operationId).then(
      (operation) => !cancelled && found(operation),
      () => !cancelled && missing(),
    )
    return () => {
      cancelled = true
    }
  }, [groupId])
}
