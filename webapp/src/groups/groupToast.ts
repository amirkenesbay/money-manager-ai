import type { Group } from '../api/types'
import { strings } from '../strings'
import type { ToastChange, ToastMessage } from '../ui/Toast'
import { currencyBadge } from './currencies'

export const groupToast = (title: string, change: ToastChange, label?: string, action?: ToastMessage['action']): ToastMessage => ({
  title,
  subject: { kind: 'groups', label, change },
  action,
})

export const currencyToast = (group: Group, action?: ToastMessage['action']): ToastMessage => ({
  title: strings.currencyChangedToast,
  subject: { kind: 'currency', label: currencyBadge(group.currency), change: 'changed' },
  action,
})
