import type { Currency } from '../api/types'
import { CURRENCY_CATALOG } from '../currencies'

export const unitAmounts = (currency: Currency, units: number[]): number[] => units.map((count) => count * CURRENCY_CATALOG[currency].unit)
