import { type ReactNode, useState } from 'react'
import type { Currency } from '../api/types'
import { currencySymbol, formatNumber } from '../format'
import { AmountPad } from '../operation/AmountPad'
import { amountOfExpression, displayExpression, hasOperator } from '../operation/calc'
import { applyPadKey, type PadKey } from '../operation/padKeys'
import { strings } from '../strings'
import { Button } from '../ui/Button'
import { ScreenHeader } from '../ui/ScreenHeader'
import { FORM_KEYPAD } from '../operation/operationStyles'
import { SPACER } from './accountStyles'
import { AMOUNT, CAPTION } from '../ui/textStyles'
import { cn } from '../ui/cn'
import { SCREEN } from '../ui/styles'

export function AmountScreen({ title, initial, currency, language, caption, doneLabel = strings.accountDone, note, tool, children, onDone, onBack }: {
  title: string
  initial: string
  currency: Currency
  language: string
  caption?: string
  doneLabel?: string
  note?: (amount: string | null) => ReactNode
  tool?: (setAmount: (amount: string) => void) => ReactNode
  children: ReactNode
  onDone: (amount: string) => void
  onBack: () => void
}) {
  const [text, setText] = useState(Number(initial) === 0 ? '' : initial)
  const amount = text.trim() === '' ? '0' : amountOfExpression(text)
  const press = (key: PadKey) => setText((current) => applyPadKey(current, key))
  return (
    <div className={cn(SCREEN, 'fixed inset-0 z-60 bg-bg')} data-screen role="dialog" aria-modal="true" aria-label={title}>
      <ScreenHeader title={title} onBack={onBack} />
      <div className="flex flex-col items-center gap-1.5 [&_b]:text-[1.1875rem] [&_b]:font-semibold">{children}</div>
      <span className={SPACER} />
      <div className="flex flex-col items-end gap-0.5 px-1">
        {caption && <span className={CAPTION}>{caption}</span>}
        {hasOperator(text) && <span className={cn(AMOUNT, 'text-[1.0625rem] text-muted')}>{displayExpression(text)}</span>}
        <span className={cn(AMOUNT, 'text-[3.25rem] tracking-[-0.02em] [&>i]:ml-1 [&>i]:text-[2rem] [&>i]:text-muted [&>i]:not-italic')}>
          {amount === null ? displayExpression(text) : formatNumber(amount, language)}
          <i>{currencySymbol(currency)}</i>
        </span>
      </div>
      {(tool || note) && (
        <div className="flex min-h-touch items-center gap-2 px-1">
          {tool?.(setText)}
          <span className={SPACER} />
          {note?.(amount)}
        </div>
      )}
      <div className={FORM_KEYPAD}>
        <AmountPad onPress={press} />
        <Button disabled={amount === null} onClick={() => amount !== null && onDone(amount)}>{doneLabel}</Button>
      </div>
    </div>
  )
}
