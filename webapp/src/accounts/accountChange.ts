import type { AccountsOverview } from '../api/types'
import type { ToastChange, ToastMessage } from '../ui/Toast'

export interface AccountChange {
  overview: AccountsOverview | null
  toast: ToastMessage
  createdId?: string
}

export const accountToast = (title: string, change: ToastChange, label?: string): ToastMessage => ({
  title,
  subject: { kind: 'wallet', label, change },
})
