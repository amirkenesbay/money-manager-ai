import { useState } from 'react'
import { serverMessage } from '../api/client'
import type { Operation, RecurrenceUnit } from '../api/types'
import { createOperation, type OperationInput, replaceOperation } from '../operations/operationsApi'
import { startRepeating } from '../recurring/repeatOperation'
import { strings } from '../strings'
import { notifyOutcome, playHaptic } from '../telegram/haptics'
import { useShake } from '../ui/useShake'
import type { SaveResult } from './OperationForm'

export function useOperationSave({ groupId, operation, onSaved }: {
  groupId: string
  operation: Operation | null
  onSaved: (result: SaveResult) => void
}) {
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [attempted, setAttempted] = useState(false)
  const amountShake = useShake()

  const rejectAmount = () => {
    setAttempted(true)
    amountShake.shake()
  }

  const submit = async (input: OperationInput, repeat: RecurrenceUnit | null, afterSave: () => void) => {
    setSaving(true)
    setSaveError(null)
    try {
      const saved = operation ? await replaceOperation(groupId, operation.id, input) : await createOperation(groupId, input)
      playHaptic('coinDrop')
      afterSave()
      const repeated = repeat === null ? undefined : await startRepeating(groupId, saved, { unit: repeat, interval: 1 })
      onSaved({ operation: saved, created: operation === null, repeat: repeated })
    } catch (error) {
      notifyOutcome('error')
      setSaveError(serverMessage(error) ?? strings.saveFailed)
      setSaving(false)
    }
  }

  return { saving, saveError, attempted, shakeProps: amountShake.shakeProps, rejectAmount, submit }
}
