import type { AccountKind, Currency } from '../../api/types'
import { CURRENCY_CATALOG } from '../../currencies'

export type NewAccountStep = 'bank' | 'kind' | 'balance' | 'creditLimit' | 'limit'

const LIMIT_PRESET_UNITS = [100, 200, 400]

export function stepsOf(kind: AccountKind, withBankStep: boolean): NewAccountStep[] {
  const steps: NewAccountStep[] = withBankStep ? ['bank', 'kind', 'balance'] : ['kind', 'balance']
  if (kind === 'CREDIT') steps.push('creditLimit')
  if (kind !== 'DEPOSIT') steps.push('limit')
  return steps
}

export const limitPresetsOf = (currency: Currency): number[] => LIMIT_PRESET_UNITS.map((units) => units * CURRENCY_CATALOG[currency].unit)

export const initialBalanceOf = (kind: AccountKind, amount: string): string => (kind === 'CREDIT' ? String(-Number(amount)) : amount)

export const isCustomLimit = (limit: number | null, presets: number[]): boolean => limit !== null && !presets.includes(limit)
