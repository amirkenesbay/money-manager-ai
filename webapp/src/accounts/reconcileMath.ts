import type { Account } from '../api/types'
import { strings } from '../strings'

export type DiffKind = 'same' | 'minus' | 'plus'

export const isCredit = (account: Account): boolean => account.kind === 'CREDIT'

export const shownBalance = (account: Account, balance: number): number => (isCredit(account) ? -balance : balance)

export const diffKindOf = (difference: number): DiffKind => (difference === 0 ? 'same' : difference < 0 ? 'minus' : 'plus')

export function diffTextOf(account: Account, difference: number, money: (value: number) => string): string {
  const amount = money(Math.abs(difference))
  if (difference === 0) return strings.accountMatches
  if (isCredit(account)) return difference < 0 ? strings.accountDebtMore(amount) : strings.accountDebtLess(amount)
  return difference < 0 ? strings.accountDiffLess(amount) : strings.accountDiffMore(amount)
}

export function tubeWidths(recorded: number, actual: number): { recorded: number; actual: number } {
  const scale = Math.max(Math.abs(recorded), Math.abs(actual)) || 1
  return { recorded: Math.abs(recorded) / scale, actual: Math.abs(actual) / scale }
}
