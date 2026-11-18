import { useState } from 'react'
import type { Currency } from '../api/types'
import { currencySymbol, formatMoney } from '../format'
import { groupAmountInput, parseAmount } from '../operation/amount'
import { strings } from '../strings'
import { Button } from '../ui/Button'
import { Sheet } from '../ui/Sheet'
import { Chip } from '../ui/Chip'
import { AMOUNT_CURRENCY, AMOUNT_FIELD, AMOUNT_INPUT, AMOUNT_INPUT_ROW } from '../ui/fieldStyles'
import { AMOUNT, SHEET_TITLE } from '../ui/textStyles'
import { cn } from '../ui/cn'

export function AmountSheet({ title, max, currency, language, onSave, onClose }: {
  title: string
  max: string
  currency: Currency
  language: string
  onSave: (amount: string) => void
  onClose: () => void
}) {
  const [text, setText] = useState(max)
  const amount = parseAmount(text)
  const tooMuch = amount !== null && Number(amount) > Number(max)
  return (
    <Sheet label={title} onClose={onClose}>
      <h2 className={SHEET_TITLE}>{title}</h2>
      <label className={AMOUNT_FIELD}>
        <span className={AMOUNT_INPUT_ROW}>
          <input className={cn(AMOUNT, AMOUNT_INPUT)} inputMode="decimal" autoComplete="off" aria-label={title} value={text} onChange={(event) => setText(groupAmountInput(event.target.value))} />
          <span className={AMOUNT_CURRENCY} aria-hidden="true">{currencySymbol(currency)}</span>
        </span>
      </label>
      <div className="flex gap-2">
        <Chip onClick={() => setText(max)}>{strings.loanAll(formatMoney(max, currency, language))}</Chip>
      </div>
      <Button disabled={amount === null || tooMuch} onClick={() => amount && onSave(amount)}>{strings.save}</Button>
      <Button variant="secondary" onClick={onClose}>{strings.cancel}</Button>
    </Sheet>
  )
}
