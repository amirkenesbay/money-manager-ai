import { useCallback } from 'react'
import { toast as toasts } from 'sonner'
import { IslandToast, TOAST_DURATION_MS, type ToastMessage } from './Toast'

export type Notify = (toast: ToastMessage) => void

export function useToast() {
  const show: Notify = useCallback((message) => {
    toasts.custom(() => <IslandToast toast={message} />, { duration: TOAST_DURATION_MS })
  }, [])
  const hide = useCallback(() => {
    toasts.dismiss()
  }, [])
  return { show, hide }
}
