import type { Currency, Group, Operation } from '../api/types'
import { lastCurrency, type RateChoice, rememberedRate } from './foreign'

export const accountOf = (accountId: string | null) => (accountId === null ? {} : { accountId })

export function startingCurrency(group: Group, operation: Operation | null): Currency {
  if (operation) return operation.original?.currency ?? group.currency
  return lastCurrency(group.id) ?? group.currency
}

export function startingRate(groupId: string, operation: Operation | null, currency: Currency): RateChoice | null {
  if (operation?.original) return { value: Number(operation.amount) / Number(operation.original.amount), custom: false }
  if (operation) return null
  const remembered = rememberedRate(groupId, currency)
  return remembered === null ? null : { value: remembered, custom: true }
}
