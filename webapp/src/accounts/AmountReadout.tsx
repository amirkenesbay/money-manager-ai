import type { Currency } from '../api/types'
import { currencySymbol, formatNumber } from '../format'
import { displayExpression } from '../operation/calc'
import { cn } from '../ui/cn'
import { useLiquidKick } from '../ui/liquid'
import { AMOUNT } from '../ui/textStyles'
import { amountOfText } from './useAmountText'

const CURRENCY_MARK = '[&>i]:ml-1 [&>i]:text-[0.62em] [&>i]:text-muted [&>i]:not-italic'

export function AmountReadout({ text, currency, language, className }: { text: string; currency: Currency; language: string; className?: string }) {
  const kick = useLiquidKick(text)
  const amount = amountOfText(text)
  return (
    <span className={cn(AMOUNT, 'inline-block origin-right', CURRENCY_MARK, kick, className)}>
      {amount === null ? displayExpression(text) : formatNumber(amount, language)}
      <i>{currencySymbol(currency)}</i>
    </span>
  )
}
