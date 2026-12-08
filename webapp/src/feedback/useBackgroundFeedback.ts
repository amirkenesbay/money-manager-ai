import { useCallback } from 'react'
import { serverMessage } from '../api/client'
import { strings } from '../strings'
import { notifyOutcome } from '../telegram/haptics'
import { useToast } from '../ui/useToast'
import { sendFeedback } from './feedbackApi'
import type { FeedbackType } from './feedbackRules'

const TOAST_ID_PREFIX = 'feedback-'

export interface FeedbackPayload {
  type: FeedbackType
  text: string
  files: File[]
}

export function useBackgroundFeedback() {
  const { show } = useToast()

  return useCallback((payload: FeedbackPayload) => {
    const id = `${TOAST_ID_PREFIX}${Date.now()}`
    const deliver = async () => {
      show({ id, tone: 'pending', title: strings.feedbackSendingToast })
      try {
        await sendFeedback(payload.type, payload.text, payload.files)
        notifyOutcome('success')
        show({ id, title: strings.feedbackSentToast, subject: { kind: 'chat', change: 'saved' } })
      } catch (failure) {
        notifyOutcome('error')
        show({ id, tone: 'error', title: serverMessage(failure) ?? strings.feedbackFailed, action: { label: strings.feedbackRetry, onClick: () => void deliver() } })
      }
    }
    void deliver()
  }, [show])
}
