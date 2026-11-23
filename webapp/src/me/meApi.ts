import { apiRequest } from '../api/client'
import type { AppHint, AppTheme, Currency, DigestKind, Me } from '../api/types'

export const fetchMe = (signal?: AbortSignal): Promise<Me> => apiRequest<Me>('/me', {}, signal)

export const updateMe = (changes: { language?: string; timezone?: string; timezoneAuto?: boolean; theme?: AppTheme; recurringHeadsUp?: boolean }): Promise<Me> =>
  apiRequest<Me>('/me', { method: 'PATCH', body: JSON.stringify(changes) })

export interface OnboardingChoice {
  language: string
  currency: Currency
  initialBalance?: string
}

export const completeOnboarding = (choice: OnboardingChoice): Promise<Me> =>
  apiRequest<Me>('/me/onboarding', { method: 'POST', body: JSON.stringify(choice) })

export const markHintSeen = (hint: AppHint): Promise<Me> =>
  apiRequest<Me>('/me/hints', { method: 'POST', body: JSON.stringify({ hint }) })

export const reportOpenedFrom = (source: string): Promise<void> =>
  apiRequest<void>('/me/opened', { method: 'POST', body: JSON.stringify({ source }) })

export const setDigestMuted = (kind: DigestKind, muted: boolean): Promise<Me> =>
  apiRequest<Me>('/me/digests', { method: 'POST', body: JSON.stringify({ kind, muted }) })
