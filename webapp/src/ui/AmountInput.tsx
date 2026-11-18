import { useId } from 'react'
import type { Currency } from '../api/types'
import { currencySymbol } from '../format'
import { groupAmountInput } from '../operation/amount'
import { strings } from '../strings'
import { AMOUNT_CURRENCY, AMOUNT_FIELD, AMOUNT_INPUT, AMOUNT_INPUT_ROW, FIELD_INVALID, FIELD_LABEL, FIELD_MESSAGE } from './fieldStyles'
import { AMOUNT } from './textStyles'
import { cn } from './cn'

const DOT = '.'
const COMMA = ','

const displayed = (value: string) => groupAmountInput(value.replace(DOT, COMMA))

export function AmountInput({ label, value, currency, invalid, onChange }: {
  label: string
  value: string
  currency: Currency
  invalid: boolean
  onChange: (value: string) => void
}) {
  const id = useId()
  return (
    <>
      <label className={cn(AMOUNT_FIELD, invalid && FIELD_INVALID)} htmlFor={id}>
        <span className={FIELD_LABEL}>{label}</span>
        <span className={AMOUNT_INPUT_ROW}>
          <input id={id} className={cn(AMOUNT, AMOUNT_INPUT)} inputMode="decimal" autoComplete="off" placeholder="0" aria-invalid={invalid} value={displayed(value)} onChange={(event) => onChange(groupAmountInput(event.target.value))} />
          <span className={AMOUNT_CURRENCY} aria-hidden="true">{currencySymbol(currency)}</span>
        </span>
      </label>
      {invalid && <p className={cn('text-negative', FIELD_MESSAGE)} role="alert">{strings.amountInvalid}</p>}
    </>
  )
}
