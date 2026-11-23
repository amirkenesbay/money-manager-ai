import type { Currency } from '../api/types'
import { currencySymbol, formatNumber } from '../format'
import { HUGE_AMOUNT } from '../operation/amount'
import { AmountPad } from '../operation/AmountPad'
import { amountOfExpression, displayExpression, hasOperator } from '../operation/calc'
import { applyPadKey, type PadKey } from '../operation/padKeys'
import { strings } from '../strings'
import { Button } from '../ui/Button'
import { cn } from '../ui/cn'
import { AMOUNT, CAPTION, ERROR_TEXT } from '../ui/textStyles'
import { fillPercent } from './setupChoices'
import { POT, POT_LEVEL, STEP, STEP_HINT, STEP_TITLE } from './setupStyles'

const EMPTY_AMOUNT = '0'

export function AmountStep({ amountText, currency, language, pending, error, onChange, onFinish }: {
  amountText: string
  currency: Currency
  language: string
  pending: boolean
  error: string | null
  onChange: (text: string) => void
  onFinish: () => void
}) {
  const amount = amountOfExpression(amountText)
  const huge = amount !== null && Number(amount) >= HUGE_AMOUNT
  return (
    <div className={STEP}>
      <h1 className={STEP_TITLE}>{strings.setupAmountTitle}</h1>
      <p className={STEP_HINT}>{strings.setupAmountHint}</p>
      <div className={POT} role="group" aria-label={strings.setupAmountTotal}>
        <span className={POT_LEVEL} style={{ height: `${fillPercent(Number(amount ?? 0))}%` }} aria-hidden="true" />
        <span className={cn(CAPTION, 'relative text-md')}>{strings.setupAmountTotal}</span>
        <output className={cn(AMOUNT, 'relative text-[2.875rem] tracking-[-0.02em]', amountText === '' && 'text-muted', huge && 'text-warning')}>
          {displayExpression(amountText) || EMPTY_AMOUNT} <span className="text-[1.75rem] text-muted">{currencySymbol(currency)}</span>
        </output>
        {hasOperator(amountText) && amount !== null && <span className={cn(CAPTION, AMOUNT, 'relative')}>= {formatNumber(amount, language)}</span>}
      </div>
      <div className="mt-auto flex flex-col gap-3.5">
        <AmountPad onPress={(key: PadKey) => onChange(applyPadKey(amountText, key))} />
        {error && <p className={ERROR_TEXT} role="alert">{error}</p>}
        <Button disabled={pending || huge} onClick={onFinish}>{pending ? strings.saving : strings.done}</Button>
      </div>
    </div>
  )
}
