import { useCallback } from 'react'
import { toast as toasts } from 'sonner'
import { ERROR_TOAST_DURATION_MS, IslandToast, TOAST_DURATION_MS, type ToastMessage } from './Toast'

const toastDuration = (toast: ToastMessage): number =>
  toast.tone === 'pending' ? Infinity : toast.tone === 'error' ? ERROR_TOAST_DURATION_MS : TOAST_DURATION_MS

export type Notify = (toast: ToastMessage) => void

export function useToast() {
  const show: Notify = useCallback((message) => {
    toasts.custom(() => <IslandToast toast={message} />, { id: message.id, duration: toastDuration(message) })
  }, [])
  const hide = useCallback(() => {
    toasts.dismiss()
  }, [])
  return { show, hide }
}
