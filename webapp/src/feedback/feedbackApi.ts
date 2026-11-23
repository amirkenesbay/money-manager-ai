import { apiRequest } from '../api/client'
import type { FeedbackType } from './feedbackRules'

const FILES_FIELD = 'files'

export function sendFeedback(type: FeedbackType, text: string, files: File[]): Promise<void> {
  const form = new FormData()
  form.append('type', type)
  form.append('text', text.trim())
  files.forEach((file) => form.append(FILES_FIELD, file))
  return apiRequest<void>('/feedback', { method: 'POST', body: form })
}
