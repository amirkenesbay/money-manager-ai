import type { ToastChange, ToastMessage } from '../ui/Toast'

export const loanToast = (title: string, change: ToastChange, amount?: string, action?: ToastMessage['action']): ToastMessage => ({
  title,
  subject: { kind: 'debts', label: amount, money: true, change },
  action,
})
