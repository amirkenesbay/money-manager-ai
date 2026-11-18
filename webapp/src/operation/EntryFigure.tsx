import type { AnimationEventHandler } from 'react'
import type { Currency } from '../api/types'
import { currencySymbol } from '../format'
import { strings } from '../strings'
import { cn } from '../ui/cn'
import { useFitText } from '../ui/useFitText'
import { displayExpression, normalizeExpression } from './calc'
import { ENTRY_AMOUNT, ENTRY_AMOUNT_ROW, ENTRY_CURRENCY, ENTRY_FIGURE } from './operationStyles'
import { FIELD_INVALID, FIELD_WARNING } from '../ui/fieldStyles'
import { AMOUNT } from '../ui/textStyles'

export function EntryFigure({ amountText, resultText, currency, income, invalid, warning, shake, onChange }: {
  amountText: string
  resultText: string
  currency: Currency
  income: boolean
  invalid: boolean
  warning: boolean
  shake: { shakeClass: string; onAnimationEnd: AnimationEventHandler }
  onChange: (text: string) => void
}) {
  const displayed = displayExpression(amountText)
  const calculated = resultText !== ''
  const amountRef = useFitText<HTMLInputElement>(displayed)
  const resultRef = useFitText<HTMLOutputElement>(resultText)
  return (
    <label className={cn(ENTRY_FIGURE, invalid && FIELD_INVALID, warning && FIELD_WARNING, shake.shakeClass)} onAnimationEnd={shake.onAnimationEnd}>
      <span className={ENTRY_AMOUNT_ROW}>
        <input
          ref={amountRef}
          className={cn(ENTRY_AMOUNT, 'data-clipped:mask-fade-start', income && 'text-accent', calculated ? 'text-[calc(1.5rem*var(--fit-scale,1))] font-label text-muted' : 'font-hero')}
          aria-label={strings.amountLabel}
          inputMode="none"
          autoComplete="off"
          placeholder="0"
          aria-invalid={invalid}
          value={displayed}
          size={Math.max(displayed.length, 1)}
          onChange={(event) => onChange(normalizeExpression(event.target.value))}
        />
        <span className={cn(ENTRY_CURRENCY, calculated && 'text-[1.125rem]')} aria-hidden="true">{currencySymbol(currency)}</span>
      </span>
      {resultText && <output ref={resultRef} className={cn(AMOUNT, 'font-hero max-w-full overflow-hidden text-[calc(clamp(2.25rem,7dvh,3.5rem)*var(--fit-scale,1))] leading-[1.05] tracking-[-0.02em] text-text data-clipped:mask-fade-start', income && 'text-accent')}>{resultText}</output>}
    </label>
  )
}
