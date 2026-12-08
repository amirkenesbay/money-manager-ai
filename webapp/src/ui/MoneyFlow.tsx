import NumberFlow from '@number-flow/react'
import type { Currency } from '../api/types'
import { currencySymbol, fractionDigitsOf, NEGATIVE_SIGN, NO_BREAK_SPACE } from '../format'

export function MoneyFlow({ amount, currency, language, className, secret = false }: {
  amount: number | string
  currency: Currency
  language: string
  className?: string
  secret?: boolean
}) {
  const value = Number(amount)
  const digits = fractionDigitsOf(Math.abs(value))
  return (
    <NumberFlow
      className={className}
      data-secret={secret || undefined}
      value={Math.abs(value)}
      locales={language}
      format={{ minimumFractionDigits: digits, maximumFractionDigits: digits }}
      prefix={value < 0 ? NEGATIVE_SIGN : undefined}
      suffix={`${NO_BREAK_SPACE}${currencySymbol(currency)}`}
    />
  )
}
