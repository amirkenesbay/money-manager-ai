import { useEffect, useState } from 'react'
import NumberFlow from '@number-flow/react'
import type { Currency } from '../api/types'
import { currencySymbol, fractionDigitsOf, NEGATIVE_SIGN, NO_BREAK_SPACE } from '../format'

const remembered = new Map<string, number>()

export function MoneyFlow({ amount, currency, language, memoryKey, className, secret = false }: {
  amount: number | string
  currency: Currency
  language: string
  memoryKey: string
  className?: string
  secret?: boolean
}) {
  const value = Number(amount)
  const [shown, setShown] = useState(() => remembered.get(memoryKey) ?? value)

  useEffect(() => {
    remembered.set(memoryKey, value)
    const frame = requestAnimationFrame(() => setShown(value))
    return () => cancelAnimationFrame(frame)
  }, [memoryKey, value])

  const digits = fractionDigitsOf(Math.abs(shown))
  return (
    <NumberFlow
      className={className}
      data-secret={secret || undefined}
      value={Math.abs(shown)}
      locales={language}
      format={{ minimumFractionDigits: digits, maximumFractionDigits: digits }}
      prefix={shown < 0 ? NEGATIVE_SIGN : undefined}
      suffix={`${NO_BREAK_SPACE}${currencySymbol(currency)}`}
    />
  )
}
