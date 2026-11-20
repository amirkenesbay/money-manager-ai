import { API_BASE, apiRequest } from '../api/client'

const SETTINGS_PATH = '/me/payment-hook'
const HOOK_PATH = '/hooks/payment'

export const paymentHookUrl = (): string => `${window.location.origin}${API_BASE}${HOOK_PATH}`

export const fetchPaymentHook = (signal?: AbortSignal): Promise<{ enabled: boolean }> => apiRequest(SETTINGS_PATH, {}, signal)

export const issuePaymentHook = (): Promise<{ token: string }> => apiRequest(SETTINGS_PATH, { method: 'POST' })

export const revokePaymentHook = (): Promise<void> => apiRequest(SETTINGS_PATH, { method: 'DELETE' })
