import type { AccountsOverview } from '../api/types'

export interface AccountChange {
  overview: AccountsOverview | null
  toast: string
  detail?: string
  createdId?: string
}
