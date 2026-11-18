import type { Currency, Operation } from '../api/types'
import { formatDayLabel, formatSignedMoney, joinMeta } from '../format'

export function operationSummary(operation: Operation, currency: Currency, language: string): string {
  return joinMeta([
    operation.categoryName,
    formatSignedMoney(operation.type, operation.amount, currency, language),
    formatDayLabel(operation.operationDate, new Date(), language).toLowerCase(),
  ])
}
